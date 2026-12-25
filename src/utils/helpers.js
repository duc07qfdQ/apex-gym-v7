// Sicherheits-Hilfsfunktionen gegen XSS / fehlerhaftes Markup
export function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeAttr(val) {
  return escapeHtml(val).replace(/`/g, '&#96;');
}

// Datums-Hilfsfunktionen (lokale Zeitzone)
export function formatLocalDateKey(d) {
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${da}`;
}

export function getTodayKey() {
  return formatLocalDateKey(new Date());
}

export function parseDateKey(key) {
  const [y, m, d] = String(key || getTodayKey()).split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function formatDateLabel(key) {
  const today = getTodayKey();
  if (key === today) return 'Heute';
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  if (key === formatLocalDateKey(yest)) return 'Gestern';
  const dt = parseDateKey(key);
  return `${String(dt.getDate()).padStart(2, '0')}.${String(dt.getMonth() + 1).padStart(2, '0')}.${dt.getFullYear()}`;
}

export function getLastNDaysKeys(endKey = getTodayKey(), n = 7) {
  const keys = [];
  const base = parseDateKey(endKey);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base.getTime());
    d.setDate(base.getDate() - i);
    keys.push(formatLocalDateKey(d));
  }
  return keys;
}

export function getShortWeekday(dateKey) {
  const names = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  return names[parseDateKey(dateKey).getDay()] || '';
}

export function normalizeExName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

// Audio & Haptik
export function playBeep(freq = 880, duration = 0.24) {
  try {
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  } catch (e) {}
}

export function vibrate(pattern, enabled = true) {
  if (!enabled) return;
  try {
    globalThis.navigator?.vibrate?.(pattern);
  } catch (e) {}
}

// Screen Wake Lock Manager (hält Display im Fokus-Modus wach)
let wakeLockSentinel = null;
let wakeLockWanted = false;
let wakeLockListenerBound = false;
let wakeLockStatusCb = null;

export function setWakeLockStatusListener(cb) {
  wakeLockStatusCb = cb;
}

function notifyWakeLockStatus() {
  wakeLockStatusCb?.(isWakeLockActive());
}

export function isWakeLockActive() {
  return Boolean(wakeLockSentinel && !wakeLockSentinel.released);
}

function bindWakeLockVisibility() {
  if (wakeLockListenerBound || typeof document === 'undefined') return;
  wakeLockListenerBound = true;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && wakeLockWanted && !isWakeLockActive()) {
      acquireWakeLock().catch(() => {});
    }
  });
}

export async function acquireWakeLock() {
  wakeLockWanted = true;
  bindWakeLockVisibility();
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
    notifyWakeLockStatus();
    return false;
  }
  if (isWakeLockActive()) return true;
  try {
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    wakeLockSentinel.addEventListener?.('release', () => {
      wakeLockSentinel = null;
      notifyWakeLockStatus();
    });
    notifyWakeLockStatus();
    return true;
  } catch (e) {
    notifyWakeLockStatus();
    return false;
  }
}

export async function releaseWakeLock() {
  wakeLockWanted = false;
  if (wakeLockSentinel) {
    try {
      await wakeLockSentinel.release();
    } catch (e) {}
    wakeLockSentinel = null;
  }
  notifyWakeLockStatus();
}

// Fitness- & Ernährungs-Berechnungen
export function calcEpley1RM(weight, reps) {
  const w = Math.max(0, Number(weight) || 0);
  const r = Math.max(1, Math.min(30, Number(reps) || 1));
  if (w === 0) return 0;
  return r === 1 ? w : w * (1 + r / 30);
}

export function computeBodyFatValue(bodyStats) {
  const gender = bodyStats?.gender || 'm';
  const height = Math.max(100, Number(bodyStats?.height) || 180);
  const neck = Math.max(20, Number(bodyStats?.neck) || 39);
  const waist = Math.max(40, Number(bodyStats?.waist) || 84);
  const hip = Math.max(50, Number(bodyStats?.hip) || 96);
  let kfa = 0;
  if (gender === 'f') {
    const diff = Math.max(1, waist + hip - neck);
    kfa = 163.205 * Math.log10(diff) - 97.684 * Math.log10(height) - 78.387;
  } else {
    const diff = Math.max(1, waist - neck);
    kfa = 86.010 * Math.log10(diff) - 70.041 * Math.log10(height) + 36.76;
  }
  return Math.max(4, Math.min(50, kfa));
}

const STANDARD_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const DEFAULT_PLATE_COLORS = {
  25: '#DC2626',
  20: '#2563EB',
  15: '#EAB308',
  10: '#16A34A',
  5: '#E2E8F0',
  2.5: '#0F172A',
  1.25: '#64748B'
};

export function calculateBarbellPlates(targetWeight, barWeight = 20, plateColors = DEFAULT_PLATE_COLORS) {
  const target = Math.max(0, Number(targetWeight) || 0);
  const bar = Math.max(0, Number(barWeight) || 20);
  if (target < bar) {
    return {
      valid: false,
      barWeight: bar,
      targetWeight: target,
      perSideKg: 0,
      plates: [],
      achievedWeight: bar,
      remainder: Number((bar - target).toFixed(2))
    };
  }

  let remainingPerSide = (target - bar) / 2;
  const plates = [];
  for (const w of STANDARD_PLATES) {
    const count = Math.floor((remainingPerSide + 1e-6) / w);
    if (count > 0) {
      plates.push({ weight: w, count, color: plateColors[w] || '#64748B' });
      remainingPerSide -= count * w;
    }
  }
  const perSideAchieved = plates.reduce((s, p) => s + p.weight * p.count, 0);
  const achievedWeight = Number((bar + perSideAchieved * 2).toFixed(2));
  const remainder = Number(Math.max(0, remainingPerSide).toFixed(2));
  return {
    valid: true,
    barWeight: bar,
    targetWeight: target,
    perSideKg: Number(perSideAchieved.toFixed(2)),
    plates,
    achievedWeight,
    remainder
  };
}

// Einheiten-Umrechnung (kg / lb)
export const KG_TO_LB = 2.20462262;

export function toDisplayWeight(kg, unit = 'kg') {
  const v = Number(kg) || 0;
  if (unit === 'lb') return Number((v * KG_TO_LB).toFixed(1));
  return Number(v.toFixed(1));
}

export function fromDisplayWeight(val, unit = 'kg') {
  const v = Number(val) || 0;
  if (unit === 'lb') return Number((v / KG_TO_LB).toFixed(1));
  return Number(v.toFixed(1));
}

export function formatWeight(kg, unit = 'kg') {
  const u = unit === 'lb' ? 'lb' : 'kg';
  const v = toDisplayWeight(kg, u);
  const str = Number.isInteger(v) ? String(v) : v.toFixed(1).replace(/\.0$/, '');
  return `${str} ${u}`;
}

export function formatVolume(kg, unit = 'kg') {
  const u = unit === 'lb' ? 'lb' : 'kg';
  const v = u === 'lb' ? (Number(kg) || 0) * KG_TO_LB : (Number(kg) || 0);
  return `${Math.round(v).toLocaleString('de-DE')} ${u}`;
}

// UTF-8-sichere Base64URL-Kodierung für Trainingsplan-Sharing (APEX1:...)
function utf8ToBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUtf8(b64url) {
  const norm = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '==='.slice((norm.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeSharePlan(planObj) {
  if (!planObj || !Array.isArray(planObj.exercises) || !planObj.exercises.length) {
    throw new Error('Plan enthält keine Übungen');
  }
  const compact = {
    n: String(planObj.name || 'Geteilter Plan').slice(0, 60),
    e: planObj.exercises.slice(0, 20).map((ex) => ({
      n: String(ex.name || 'Übung').slice(0, 60),
      g: String(ex.group || 'Brust').slice(0, 30),
      m: ex.mode || undefined,
      r: Number(ex.restSec) || undefined,
      ss: ex.supersetWithNext ? 1 : undefined,
      s: (ex.sets || []).slice(0, 12).map((s) => ({
        w: Number(s.w) || 0,
        r: Number(s.r) || 10,
        t: s.type || 'N'
      }))
    }))
  };
  return 'APEX1:' + utf8ToBase64Url(JSON.stringify(compact));
}

export function decodeSharePlan(raw) {
  let input = String(raw || '').trim();
  if (!input) throw new Error('Leerer Plan-Code');
  // Falls eine komplette URL eingefügt wurde, ?plan= extrahieren
  if (input.includes('plan=')) {
    try {
      const url = new URL(input);
      input = url.searchParams.get('plan') || input;
    } catch {
      const m = input.match(/[?&]plan=([^&#]+)/);
      if (m) input = decodeURIComponent(m[1]);
    }
  }
  if (!input.startsWith('APEX1:')) throw new Error('Ungültiges Format (muss mit APEX1: beginnen)');
  const parsed = JSON.parse(base64UrlToUtf8(input.slice(6)));
  if (!parsed || typeof parsed.n !== 'string' || !Array.isArray(parsed.e) || !parsed.e.length) {
    throw new Error('Plan-Daten unvollständig');
  }
  return {
    name: parsed.n.trim().slice(0, 60) || 'Geteilter Plan',
    exercises: parsed.e.map((ex) => ({
      name: String(ex.n || 'Übung').slice(0, 60),
      group: String(ex.g || 'Brust').slice(0, 30),
      mode: ex.m || undefined,
      restSec: Number(ex.r) || undefined,
      supersetWithNext: Boolean(ex.ss),
      sets: (Array.isArray(ex.s) && ex.s.length ? ex.s : [{ w: 20, r: 10, t: 'N' }]).map((s) => ({
        w: Number(s.w) || 0,
        r: Number(s.r) || 10,
        type: s.t || 'N',
        done: false
      }))
    }))
  };
}
