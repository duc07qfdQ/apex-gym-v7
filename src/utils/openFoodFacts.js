/**
 * Zuverlässiger OpenFoodFacts-Client mit:
 * - Persistentem Offline-Cache (localStorage, 14 Tage TTL, max. 120 Einträge)
 * - Multi-Endpoint-Failover (de.openfoodfacts.org -> world.openfoodfacts.org -> search.openfoodfacts.org)
 * - Timeout-Schutz via AbortController (5,5s je Anfrage)
 * - Robuster Nährwert-Normalisierung (inkl. kJ -> kcal Fallback & Nutri-Score)
 */

const CACHE_KEY = 'apex_off_cache_v1';
const CACHE_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_CACHE_PRODUCTS = 120;
const REQUEST_TIMEOUT_MS = 5500;
const OFF_FIELDS = 'code,product_name,product_name_de,brands,nutriments,serving_size,nutriscore_grade';

function readCache() {
  try {
    if (typeof localStorage === 'undefined') return { queries: {}, eans: {} };
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return { queries: {}, eans: {} };
    const parsed = JSON.parse(raw);
    return {
      queries: parsed?.queries && typeof parsed.queries === 'object' ? parsed.queries : {},
      eans: parsed?.eans && typeof parsed.eans === 'object' ? parsed.eans : {}
    };
  } catch {
    return { queries: {}, eans: {} };
  }
}

function writeCache(cache) {
  try {
    if (typeof localStorage === 'undefined') return;
    const eanEntries = Object.entries(cache.eans || {})
      .sort((a, b) => (b[1]?.ts || 0) - (a[1]?.ts || 0))
      .slice(0, MAX_CACHE_PRODUCTS);
    const queryEntries = Object.entries(cache.queries || {})
      .sort((a, b) => (b[1]?.ts || 0) - (a[1]?.ts || 0))
      .slice(0, 40);
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      queries: Object.fromEntries(queryEntries),
      eans: Object.fromEntries(eanEntries)
    }));
  } catch {}
}

function toNum(v) {
  if (v === null || v === undefined || v === '') return 0;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

export function normalizeOffProduct(p = {}, idx = 0) {
  if (!p || typeof p !== 'object') return null;
  const n = p.nutriments || {};
  const rawName = String(p.product_name_de || p.product_name || p.generic_name || '').trim();
  const brand = String(p.brands || '').split(',')[0].trim();
  if (!rawName && !brand) return null;

  const fullName = brand && !rawName.toLowerCase().includes(brand.toLowerCase())
    ? `${rawName || 'Produkt'} (${brand})`
    : (rawName || brand);

  let kcal = toNum(n['energy-kcal_100g']) || toNum(n['energy-kcal_value']) || toNum(n['energy-kcal']);
  if (kcal <= 0) {
    const kj = toNum(n['energy-kj_100g']) || toNum(n.energy_100g) || toNum(n['energy-kj_value']);
    if (kj > 0) {
      // Einige Einträge speichern energy_100g bereits als kJ
      kcal = Math.round(kj / 4.184);
    }
  }
  kcal = Math.max(0, Math.round(kcal));
  const protein = Number(Math.max(0, toNum(n.proteins_100g) || toNum(n.proteins_value)).toFixed(1));
  const carbs = Number(Math.max(0, toNum(n.carbohydrates_100g) || toNum(n.carbohydrates_value)).toFixed(1));
  const fat = Number(Math.max(0, toNum(n.fat_100g) || toNum(n.fat_value)).toFixed(1));
  const fiber = Number(Math.max(0, toNum(n.fiber_100g) || toNum(n.fiber_value)).toFixed(1));

  if (kcal <= 0 && protein <= 0 && carbs <= 0 && fat <= 0) return null;

  const ns = String(p.nutriscore_grade || '').toLowerCase().trim();
  const nutriscore = /^[a-e]$/.test(ns) ? ns.toUpperCase() : '';
  const code = String(p.code || '').replace(/\D/g, '');

  return {
    id: code ? `off_${code}` : `off_${Date.now()}_${idx}`,
    ean: code || '',
    cat: 'Online',
    name: fullName.slice(0, 44),
    kcal,
    p: protein,
    c: carbs,
    fat,
    f: fiber,
    nutriscore,
    servingSize: String(p.serving_size || '').slice(0, 24),
    source: 'off'
  };
}

async function fetchJsonWithTimeout(url, timeoutMs = REQUEST_TIMEOUT_MS) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, {
      signal: ctrl?.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function searchOpenFoodFacts(query, { pageSize = 18, skipCache = false } = {}) {
  const q = String(query || '').trim();
  const qKey = q.toLowerCase();
  if (!q || q.length < 2) return { items: [], fromCache: false, endpoint: '' };

  const cache = readCache();
  if (!skipCache && cache.queries[qKey] && (Date.now() - cache.queries[qKey].ts < CACHE_TTL_MS)) {
    return { items: cache.queries[qKey].items || [], fromCache: true, endpoint: 'cache' };
  }

  const encoded = encodeURIComponent(q);
  const endpoints = [
    { name: 'de.openfoodfacts.org', url: `https://de.openfoodfacts.org/cgi/search.pl?search_terms=${encoded}&search_simple=1&action=process&json=1&page_size=${pageSize}&fields=${OFF_FIELDS}` },
    { name: 'world.openfoodfacts.org', url: `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encoded}&search_simple=1&action=process&json=1&page_size=${pageSize}&fields=${OFF_FIELDS}` },
    { name: 'search.openfoodfacts.org', url: `https://search.openfoodfacts.org/search?q=${encoded}&page_size=${pageSize}&fields=${OFF_FIELDS}` }
  ];

  const dedupe = (list) => {
    const seen = new Set();
    const out = [];
    for (const item of list) {
      if (!item) continue;
      const key = item.ean || `${item.name.toLowerCase()}|${item.kcal}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out;
  };

  let lastErr = null;
  for (const ep of endpoints) {
    try {
      const data = await fetchJsonWithTimeout(ep.url);
      const rawProducts = Array.isArray(data?.products)
        ? data.products
        : (Array.isArray(data?.hits) ? data.hits : []);
      const items = dedupe(rawProducts.map((p, i) => normalizeOffProduct(p, i)));
      if (items.length > 0) {
        cache.queries[qKey] = { ts: Date.now(), items };
        items.forEach((it) => { if (it.ean) cache.eans[it.ean] = { ts: Date.now(), item: it }; });
        writeCache(cache);
        return { items, fromCache: false, endpoint: ep.name };
      }
    } catch (err) {
      lastErr = err;
    }
  }

  // Bei Offline-Fehler trotzdem abgelaufenen Cache als Fallback liefern
  if (cache.queries[qKey]?.items?.length) {
    return { items: cache.queries[qKey].items, fromCache: true, endpoint: 'stale-cache' };
  }
  if (lastErr) throw lastErr;
  return { items: [], fromCache: false, endpoint: '' };
}

export async function lookupOpenFoodFactsBarcode(rawCode) {
  const ean = String(rawCode || '').replace(/\D/g, '');
  if (!ean || ean.length < 6) return { item: null, fromCache: false, endpoint: '' };

  const cache = readCache();
  if (cache.eans[ean]?.item && (Date.now() - cache.eans[ean].ts < CACHE_TTL_MS)) {
    return { item: cache.eans[ean].item, fromCache: true, endpoint: 'cache' };
  }

  const endpoints = [
    { name: 'de.openfoodfacts.org', url: `https://de.openfoodfacts.org/api/v2/product/${encodeURIComponent(ean)}.json?fields=${OFF_FIELDS}` },
    { name: 'world.openfoodfacts.org', url: `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(ean)}.json?fields=${OFF_FIELDS}` }
  ];

  let lastErr = null;
  for (const ep of endpoints) {
    try {
      const data = await fetchJsonWithTimeout(ep.url);
      if (data?.status === 1 && data.product) {
        const item = normalizeOffProduct({ ...data.product, code: data.product.code || ean }, 0);
        if (item) {
          cache.eans[ean] = { ts: Date.now(), item };
          writeCache(cache);
          return { item, fromCache: false, endpoint: ep.name };
        }
      }
    } catch (err) {
      lastErr = err;
    }
  }

  if (cache.eans[ean]?.item) {
    return { item: cache.eans[ean].item, fromCache: true, endpoint: 'stale-cache' };
  }
  if (lastErr) throw lastErr;
  return { item: null, fromCache: false, endpoint: '' };
}

export function getOffCacheStats() {
  const cache = readCache();
  return {
    cachedQueries: Object.keys(cache.queries || {}).length,
    cachedProducts: Object.keys(cache.eans || {}).length
  };
}

export function clearOpenFoodFactsCache() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(CACHE_KEY);
  } catch {}
}
