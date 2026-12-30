import { FOOD_CATEGORIES, SMART_MEAL_IDEAS, classifyShoppingAisle, getNaturalPortions } from '../data/catalog.js';
import { FOODS_DB } from '../data/foodsDb.js';

export const CURATED_FOODS_DB = FOODS_DB;
import {
  ensureDayLog,
  getDayTotals,
  getWorkoutKcalForDate,
  integrations,
  saveState,
  state
} from '../state/store.js';
import {
  computeBodyFatValue,
  escapeAttr,
  escapeHtml,
  formatDateLabel,
  formatLocalDateKey,
  getLastNDaysKeys,
  getShortWeekday,
  getTodayKey,
  parseDateKey,
  vibrate
} from '../utils/helpers.js';
import { closeModal, openModal } from './modals.js';
import { lookupOpenFoodFactsBarcode, searchOpenFoodFacts } from '../utils/openFoodFacts.js';

let offAutoSearchTimer = null;
let lastOffAutoQuery = '';

const PHOTO_QUICK_MEALS = [
  { id: 'chicken_rice', label: 'Hähnchen & Reis', grams: 420, kcal: 560, p: 48, c: 62, fat: 11, f: 4, items: ['Hähnchenbrust', 'Basmatireis', 'Gemüse'] },
  { id: 'protein_bowl', label: 'Protein Bowl', grams: 380, kcal: 510, p: 38, c: 48, fat: 16, f: 8, items: ['Quinoa', 'Edamame', 'Hähnchen/Tofu', 'Avocado'] },
  { id: 'oats_skyr', label: 'Haferflocken & Skyr', grams: 340, kcal: 410, p: 31, c: 52, fat: 6.5, f: 7, items: ['Haferflocken', 'Skyr', 'Beeren'] },
  { id: 'salmon_salad', label: 'Salat & Lachs', grams: 320, kcal: 430, p: 32, c: 16, fat: 26, f: 5, items: ['Lachsfilet', 'Blattsalat', 'Dressing'] },
  { id: 'pasta_bolo', label: 'Pasta Bolognese', grams: 400, kcal: 590, p: 33, c: 74, fat: 18, f: 6, items: ['Pasta', 'Hackfleisch', 'Tomatensauce'] },
  { id: 'doner', label: 'Döner Kebab', grams: 350, kcal: 740, p: 42, c: 75, fat: 29, f: 6, items: ['Fladenbrot', 'Fleisch', 'Salat', 'Soße'] },
  { id: 'wrap', label: 'Protein-Wrap', grams: 280, kcal: 465, p: 34, c: 44, fat: 16, f: 6, items: ['Tortilla', 'Hähnchen', 'Frischkäse', 'Salat'] },
  { id: 'skyr_berries', label: 'Skyr + Beeren', grams: 280, kcal: 210, p: 28, c: 20, fat: 1.0, f: 4, items: ['Skyr Natur', 'Blaubeeren/Erdbeeren'] }
];

function getAiEndpoint() {
  const apiKey = (integrations?.ai?.apiKey || '').trim();
  const proxyUrl = (integrations?.ai?.proxyUrl || (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APEX_AI_PROXY_URL) || '').trim();
  const model = integrations?.ai?.model || 'gemini-2.5-flash';
  return { apiKey, proxyUrl, model, hasCloud: Boolean(apiKey || proxyUrl) };
}

let toastFn = () => {};
let hasActiveWorkoutFn = () => false;
let scannedPhotoResult = null;

let activeDateKey = getTodayKey();
let lastKnownTodayKey = getTodayKey();
let onlineFoods = [];
let selectedFood = CURATED_FOODS_DB[0];
let selectedFoodCat = 'Alle';
let selectedMealSlot = 'Frühstück';
let currentDisplayedFoods = [];
let weeklyChartMetric = 'kcal';
let customFoodTab = 'food';
let recipeDraftIngredients = [];

let html5QrScanner = null;
let scannerActive = false;

// v8: Smart Macro-Chef State
let macroChefSlot = 'all';
let aiChefSuggestions = [];
let aiChefBusy = false;
let lastDayComboMeals = [];

export function configureNutrition({ showToast, hasActiveWorkout }) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof hasActiveWorkout === 'function') hasActiveWorkoutFn = hasActiveWorkout;
}

export function isTrainingDay(dateKey = activeDateKey) {
  const inHistory = (state.workoutHistory || []).some((w) => w && w.date === dateKey);
  if (inHistory) return true;
  if (dateKey === getTodayKey() && hasActiveWorkoutFn()) return true;
  return false;
}

export function getAllLocalFoods() {
  return [...(state.customFoods || []), ...CURATED_FOODS_DB];
}

export function getAllFoods() {
  return [...onlineFoods, ...(state.customFoods || []), ...CURATED_FOODS_DB];
}

export function checkDayRollover() {
  const nowKey = getTodayKey();
  if (nowKey !== lastKnownTodayKey) {
    if (activeDateKey === lastKnownTodayKey) activeDateKey = nowKey;
    lastKnownTodayKey = nowKey;
    ensureDayLog(nowKey);
    return true;
  }
  return false;
}

export function getActiveDateKey() {
  return activeDateKey;
}

export function shiftNutritionDay(deltaDays) {
  const dt = parseDateKey(activeDateKey);
  dt.setDate(dt.getDate() + deltaDays);
  const nextKey = formatLocalDateKey(dt);
  if (nextKey > getTodayKey()) return;
  activeDateKey = nextKey;
  ensureDayLog(activeDateKey);
  renderDiaryAndShopping();
  renderSupplements();
  renderSavedMeals();
  renderWeeklyNutritionChart();
  renderMacroChefPreview();
}

export function jumpNutritionToday() {
  activeDateKey = getTodayKey();
  ensureDayLog(activeDateKey);
  renderDiaryAndShopping();
  renderSupplements();
  renderSavedMeals();
  renderWeeklyNutritionChart();
  renderMacroChefPreview();
}

// Kalorien- & Makroziele
export function openNutritionGoalsModal() {
  const g = state.nutritionGoals || {
    kcal: 2400, p: 160, c: 260, fat: 75, water: 2500, goalMode: 'maintain', activity: 1.55,
    includeBurnedKcal: false, carbCycling: false, trainingDayBonusKcal: 250, trainingDayBonusCarbs: 55
  };
  const setV = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v;
  };
  setV('ng-goal-mode', g.goalMode || 'maintain');
  setV('ng-activity', String(g.activity || 1.55));
  setV('ng-kcal', g.kcal);
  setV('ng-p', g.p);
  setV('ng-c', g.c);
  setV('ng-fat', g.fat);
  setV('ng-water', g.water);
  setV('ng-cc-kcal', g.trainingDayBonusKcal ?? 250);
  setV('ng-cc-carbs', g.trainingDayBonusCarbs ?? 55);
  const inc = document.getElementById('ng-include-burned');
  if (inc) inc.checked = Boolean(g.includeBurnedKcal);
  const cc = document.getElementById('ng-carb-cycling');
  if (cc) cc.checked = Boolean(g.carbCycling);
  openModal('nutrition-goals-modal');
}

export function closeNutritionGoalsModal() {
  closeModal('nutrition-goals-modal');
}

export function autoCalculateNutritionGoals() {
  const curW = state.weightLogs && state.weightLogs.length ? state.weightLogs[state.weightLogs.length - 1] : 78;
  const kfa = computeBodyFatValue(state.bodyStats);
  const leanMass = curW * (1 - kfa / 100);
  const bmr = 370 + 21.6 * leanMass;
  const act = parseFloat(document.getElementById('ng-activity')?.value) || 1.55;
  const mode = document.getElementById('ng-goal-mode')?.value || 'maintain';
  const adjust = mode === 'cut' ? -400 : mode === 'bulk' ? 300 : 0;
  const kcal = Math.max(1300, Math.round((bmr * act + adjust) / 10) * 10);
  const p = Math.round(curW * (mode === 'cut' ? 2.2 : 2.0));
  const fat = Math.round(curW * 0.9);
  const carbKcal = Math.max(200, kcal - p * 4 - fat * 9);
  const c = Math.round(carbKcal / 4);
  const water = Math.round((curW * 35) / 100) * 100;

  document.getElementById('ng-kcal').value = kcal;
  document.getElementById('ng-p').value = p;
  document.getElementById('ng-c').value = c;
  document.getElementById('ng-fat').value = fat;
  document.getElementById('ng-water').value = Math.max(2000, water);
  toastFn(`Berechnet für ${curW} kg (${kfa.toFixed(1)}% KFA)`);
}

export function saveNutritionGoals() {
  state.nutritionGoals = {
    kcal: Math.max(1000, Math.min(6000, Number(document.getElementById('ng-kcal')?.value) || 2400)),
    p: Math.max(40, Math.min(400, Number(document.getElementById('ng-p')?.value) || 160)),
    c: Math.max(20, Math.min(700, Number(document.getElementById('ng-c')?.value) || 260)),
    fat: Math.max(20, Math.min(200, Number(document.getElementById('ng-fat')?.value) || 75)),
    water: Math.max(1000, Math.min(6000, Number(document.getElementById('ng-water')?.value) || 2500)),
    goalMode: document.getElementById('ng-goal-mode')?.value || 'maintain',
    activity: parseFloat(document.getElementById('ng-activity')?.value) || 1.55,
    includeBurnedKcal: Boolean(document.getElementById('ng-include-burned')?.checked),
    carbCycling: Boolean(document.getElementById('ng-carb-cycling')?.checked),
    trainingDayBonusKcal: Math.max(0, Math.min(1200, Number(document.getElementById('ng-cc-kcal')?.value) || 250)),
    trainingDayBonusCarbs: Math.max(0, Math.min(250, Number(document.getElementById('ng-cc-carbs')?.value) || 55))
  };
  closeNutritionGoalsModal();
  saveState();
  toastFn('Ernährungsziele gespeichert!');
}

// Kategorien, Favoriten, Zuletzt gegessen & Suche
export function renderFoodCategories() {
  const box = document.getElementById('food-cat-chips');
  if (!box) return;
  box.innerHTML = FOOD_CATEGORIES.map(
    (cat, idx) =>
      `<button type="button" onclick="setFoodCategoryByIdx(${idx})" class="px-3 py-1 rounded-full shrink-0 whitespace-nowrap transition ${selectedFoodCat === cat ? 'accent-bg' : 'surface-soft text-muted'}">${escapeHtml(cat)}</button>`
  ).join('');
}

export function setFoodCategoryByIdx(idx) {
  selectedFoodCat = FOOD_CATEGORIES[idx] || 'Alle';
  renderFoodCategories();
  renderFoodList();
}

export function selectMealSlot(slot) {
  selectedMealSlot = slot;
  ['Frühstück', 'Mittag', 'Abend', 'Snack'].forEach((m) => {
    const b = document.getElementById(`meal-btn-${m}`);
    if (b) b.className = m === slot ? 'py-1.5 rounded-full accent-bg' : 'py-1.5 rounded-full text-muted';
  });
  const lbl = document.getElementById('calc-meal-label');
  if (lbl) lbl.textContent = slot;
}

export function addWater(delta) {
  const log = ensureDayLog(activeDateKey);
  log.waterMl = Math.max(0, Math.min(8000, (log.waterMl || 0) + delta));
  vibrate([15], state.settings?.haptics !== false);
  saveState();
}

export function toggleFavoriteFood(foodId) {
  if (!Array.isArray(state.favoriteFoodIds)) state.favoriteFoodIds = [];
  const idx = state.favoriteFoodIds.indexOf(foodId);
  if (idx !== -1) {
    state.favoriteFoodIds.splice(idx, 1);
  } else {
    state.favoriteFoodIds.unshift(foodId);
  }
  saveState();
}

export function deleteCustomFood(foodId) {
  if (!Array.isArray(state.customFoods)) return;
  const idx = state.customFoods.findIndex((f) => f.id === foodId);
  if (idx === -1) return;
  const removed = state.customFoods[idx];
  const wasFav = (state.favoriteFoodIds || []).includes(foodId);
  const wasRecent = (state.recentFoodIds || []).includes(foodId);
  state.customFoods = state.customFoods.filter((f) => f.id !== foodId);
  state.favoriteFoodIds = (state.favoriteFoodIds || []).filter((id) => id !== foodId);
  state.recentFoodIds = (state.recentFoodIds || []).filter((id) => id !== foodId);
  if (selectedFood?.id === foodId) selectedFood = CURATED_FOODS_DB[0];
  saveState();
  toastFn(`"${removed.name}" entfernt.`, () => {
    state.customFoods.splice(Math.min(idx, state.customFoods.length), 0, removed);
    if (wasFav && !state.favoriteFoodIds.includes(foodId)) state.favoriteFoodIds.unshift(foodId);
    if (wasRecent && !state.recentFoodIds.includes(foodId)) state.recentFoodIds.unshift(foodId);
    saveState();
    toastFn(`↩ "${removed.name}" wiederhergestellt.`);
  });
}

export function renderFoodList() {
  const q = (document.getElementById('food-search')?.value || '').trim().toLowerCase();
  const all = getAllFoods();
  let filtered;

  if (!q && selectedFoodCat === '★ Favoriten') {
    const favSet = new Set(state.favoriteFoodIds || []);
    filtered = all.filter((f) => favSet.has(f.id));
  } else if (!q && selectedFoodCat === '🕒 Zuletzt') {
    const byId = new Map(all.map((f) => [f.id, f]));
    filtered = (state.recentFoodIds || []).map((id) => byId.get(id)).filter(Boolean);
  } else if (!q && selectedFoodCat === '🥣 Eigene & Rezepte') {
    filtered = [...(state.customFoods || [])];
  } else {
    filtered = all.filter((f) => {
      const matchCat = q || selectedFoodCat === 'Alle' || f.cat === selectedFoodCat;
      const matchText = !q || f.name.toLowerCase().includes(q) || (f.cat || '').toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }

  const sorted = q
    ? [
        ...filtered.filter((f) => f.name.toLowerCase().startsWith(q)),
        ...filtered.filter((f) => !f.name.toLowerCase().startsWith(q))
      ]
    : filtered;

  currentDisplayedFoods = sorted.slice(0, 45);
  const favSet = new Set(state.favoriteFoodIds || []);
  const box = document.getElementById('food-results');
  if (!box) return;

  if (!currentDisplayedFoods.length) {
    let emptyMsg = `Lokal nicht gefunden (${CURATED_FOODS_DB.length}+ Produkte) – Live-Suche über OpenFoodFacts läuft oder tippe auf <b>Online</b>!`;
    if (!q && selectedFoodCat === '★ Favoriten') emptyMsg = 'Noch keine Favoriten – tippe auf ☆ neben einem Lebensmittel.';
    if (!q && selectedFoodCat === '🕒 Zuletzt') emptyMsg = 'Noch nichts geloggt – deine letzten Lebensmittel erscheinen hier.';
    if (!q && selectedFoodCat === '🥣 Eigene & Rezepte') emptyMsg = 'Noch keine eigenen Lebensmittel – tippe oben auf <b>+ Rezept</b>.';
    box.innerHTML = `<div class="text-xs text-muted text-center py-3">${emptyMsg}</div>`;
  } else {
    box.innerHTML = currentDisplayedFoods
      .map((f, idx) => {
        const isFav = favSet.has(f.id);
        const isCustom = String(f.id || '').startsWith('custom_') || String(f.id || '').startsWith('recipe_');
        const isOff = f.source === 'off' || String(f.id || '').startsWith('off_') || String(f.id || '').startsWith('ean_');
        const badge = f.isRecipe
          ? `<span class="text-[9px] px-1.5 py-0.5 rounded-full bg-indigo-500/20 accent-text font-extrabold mr-1">Rezept</span>`
          : isOff
            ? `<span class="text-[8px] px-1 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-extrabold mr-1">OFF${f.nutriscore ? ` ${escapeHtml(f.nutriscore)}` : ''}</span>`
            : '';
        return `<div class="w-full p-2 rounded-2xl surface-soft flex items-center gap-1.5 text-xs">
          <button type="button" onclick="toggleFavoriteDisplayedFood(${idx})" aria-label="Favorit umschalten" class="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-sm ${isFav ? 'text-amber-400' : 'text-muted opacity-60'}">${isFav ? '★' : '☆'}</button>
          <button type="button" onclick="selectDisplayedFood(${idx})" class="flex-1 min-w-0 flex justify-between items-center gap-2 text-left">
            <span class="font-bold truncate">${badge}${escapeHtml(f.name)}</span>
            <span class="font-mono text-muted shrink-0">${f.kcal} kcal • P:${f.p}g</span>
          </button>
          ${f.isRecipe && Array.isArray(f.ingredients) && f.ingredients.length ? `<button type="button" onclick="addRecipeToShoppingList('${escapeAttr(f.id)}')" title="Zutaten auf Einkaufsliste" class="px-1.5 h-6 rounded-full surface-card border text-[10px] font-bold shrink-0">🛒</button>` : ''}
          ${isCustom ? `<button type="button" onclick="deleteCustomFoodDisplayed(${idx})" aria-label="Eigenes Lebensmittel löschen" class="w-6 h-6 rounded-full text-[11px] text-rose-400 shrink-0">🗑️</button>` : ''}
        </div>`;
      })
      .join('');
  }

  // Automatische, gedrosselte Live-Suche bei OpenFoodFacts ab 3 Zeichen und wenig lokalen Treffern
  clearTimeout(offAutoSearchTimer);
  if (q && q.length >= 3 && sorted.length < 4 && q !== lastOffAutoQuery && typeof navigator !== 'undefined' && navigator.onLine) {
    offAutoSearchTimer = setTimeout(() => {
      lastOffAutoQuery = q;
      searchFoodOnline({ silent: true });
    }, 450);
  }
}

export function selectDisplayedFood(idx) {
  const item = currentDisplayedFoods[idx];
  if (item) selectFood(item.id);
}

export function toggleFavoriteDisplayedFood(idx) {
  const item = currentDisplayedFoods[idx];
  if (!item) return;
  // Online-Lebensmittel als Favorit lokal sichern, falls noch nicht in customFoods
  if (String(item.id).startsWith('off_') || String(item.id).startsWith('ean_')) {
    if (!(state.customFoods || []).some((c) => c.id === item.id)) {
      state.customFoods.unshift({ ...item, cat: 'Eigene' });
    }
  }
  toggleFavoriteFood(item.id);
}

export function deleteCustomFoodDisplayed(idx) {
  const item = currentDisplayedFoods[idx];
  if (item) deleteCustomFood(item.id);
}

export async function searchFoodOnline({ silent = false } = {}) {
  const q = (document.getElementById('food-search')?.value || '').trim();
  if (!q) {
    if (!silent) toastFn('Bitte zuerst ein Lebensmittel eingeben.');
    return;
  }
  const st = document.getElementById('food-online-status');
  if (st) st.textContent = 'Suche online (OpenFoodFacts DE/World)...';
  try {
    const { items, fromCache, endpoint } = await searchOpenFoodFacts(q, { pageSize: 18 });
    const seen = new Set(items.map((x) => x.id));
    onlineFoods = [...items, ...onlineFoods.filter((x) => !seen.has(x.id))].slice(0, 48);
    lastOffAutoQuery = q.toLowerCase();
    renderFoodList();
    if (!silent && items.length) selectFood(items[0].id);
    if (st) {
      st.textContent = items.length
        ? `${items.length} Treffer (${fromCache ? 'Offline-Cache' : endpoint})`
        : `0 Online-Treffer • ${CURATED_FOODS_DB.length}+ lokale Lebensmittel`;
    }
    if (!silent && !items.length) toastFn('Online leider keine Treffer gefunden.');
  } catch (e) {
    if (st) st.textContent = `Offline • ${CURATED_FOODS_DB.length}+ lokale Lebensmittel aktiv`;
    if (!silent) toastFn('Online-Suche aktuell offline — lokale Datenbank aktiv.');
  }
}

export function selectFood(id) {
  selectedFood = getAllFoods().find((f) => f.id === id) || CURATED_FOODS_DB[0];
  const el = document.getElementById('calc-name');
  if (el) el.textContent = selectedFood.name;
  const gEl = document.getElementById('calc-grams');
  if (gEl && selectedFood.defaultGrams) {
    gEl.value = selectedFood.defaultGrams;
  }
  const rShopBtn = document.getElementById('calc-recipe-shop-btn');
  if (rShopBtn) {
    const hasIngs = Boolean(selectedFood?.isRecipe && Array.isArray(selectedFood.ingredients) && selectedFood.ingredients.length);
    rShopBtn.classList.toggle('hidden', !hasIngs);
  }
  renderPortionChips();
  updateFoodCalc();
}

export function renderPortionChips() {
  const box = document.getElementById('calc-portions');
  if (!box) return;
  const portions = getNaturalPortions(selectedFood);
  box.innerHTML = portions
    .map(
      (p) =>
        `<button type="button" onclick="setCalcGrams(${p.grams})" class="py-1 px-1 rounded-full surface-card border truncate text-[10px] font-bold">${escapeHtml(p.label)}</button>`
    )
    .join('');
}

export function saveMealSlotAsFavorite(slot) {
  const log = ensureDayLog(activeDateKey);
  const items = (log.diary || []).filter((x) => (x.meal || 'Snack') === slot);
  if (!items.length) {
    toastFn(`Keine Einträge unter ${slot} vorhanden.`);
    return null;
  }
  const totalKcal = Math.round(items.reduce((s, x) => s + (Number(x.kcal) || 0), 0));
  const totalP = Number(items.reduce((s, x) => s + (Number(x.p) || 0), 0).toFixed(1));
  const shortNames = items.map((x) => String(x.name || '').replace(/\s*\(\d+g\)\s*$/, '')).slice(0, 2).join(' + ');
  const label = `${slot}: ${shortNames}${items.length > 2 ? ` +${items.length - 2}` : ''}`;
  if (!Array.isArray(state.savedMeals)) state.savedMeals = [];
  const meal = {
    id: 'sm_' + Date.now(),
    name: label.slice(0, 52),
    slot,
    kcal: totalKcal,
    p: totalP,
    items: JSON.parse(JSON.stringify(items))
  };
  state.savedMeals.unshift(meal);
  state.savedMeals = state.savedMeals.slice(0, 20);
  vibrate([20], state.settings?.haptics !== false);
  saveState();
  toastFn(`⭐ "${meal.name}" als Favorit gespeichert!`);
  return meal;
}

export function logSavedMeal(mealId) {
  const meal = (state.savedMeals || []).find((m) => m.id === mealId);
  if (!meal || !Array.isArray(meal.items) || !meal.items.length) return 0;
  const log = ensureDayLog(activeDateKey);
  const slot = selectedMealSlot || meal.slot || 'Snack';
  const clones = meal.items.map((x) => ({ ...JSON.parse(JSON.stringify(x)), meal: slot }));
  log.diary.unshift(...clones);
  vibrate([25], state.settings?.haptics !== false);
  saveState();
  toastFn(`⚡ "${meal.name}" (${meal.kcal} kcal) mit 1 Klick geloggt!`);
  return clones.length;
}

export function deleteSavedMeal(mealId) {
  if (!Array.isArray(state.savedMeals)) return;
  const idx = state.savedMeals.findIndex((m) => m.id === mealId);
  if (idx === -1) return;
  const removed = state.savedMeals[idx];
  state.savedMeals.splice(idx, 1);
  saveState();
  toastFn(`Favorit "${removed.name}" entfernt.`, () => {
    state.savedMeals.splice(Math.min(idx, state.savedMeals.length), 0, removed);
    saveState();
    toastFn('↩ Favorit wiederhergestellt.');
  });
}

export function renderSavedMeals() {
  const box = document.getElementById('saved-meals-list');
  if (!box) return;
  const list = Array.isArray(state.savedMeals) ? state.savedMeals : [];
  if (!list.length) {
    box.innerHTML = `<div class="text-[11px] text-muted text-center py-2">Tippe im Tagebuch auf <b>★ Favorit</b>, um ganze Mahlzeiten mit 1 Klick erneut zu loggen.</div>`;
    return;
  }
  box.innerHTML = list
    .map(
      (m) => `<div class="surface-soft p-2.5 rounded-2xl flex items-center justify-between gap-2 text-xs">
        <div class="min-w-0 flex-1">
          <div class="font-extrabold truncate">⭐ ${escapeHtml(m.name)}</div>
          <div class="text-[10px] font-mono text-muted">${m.kcal} kcal • P:${m.p}g • ${m.items?.length || 0} Zutaten</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" onclick="logSavedMeal('${escapeAttr(m.id)}')" class="px-2.5 py-1.5 rounded-full accent-bg text-[10px] font-extrabold">+ Log</button>
          <button type="button" onclick="deleteSavedMeal('${escapeAttr(m.id)}')" aria-label="Favorit löschen" class="w-6 h-6 rounded-full text-[11px] text-rose-400">🗑️</button>
        </div>
      </div>`
    )
    .join('');
}

export function updateFoodCalc() {
  const g = Math.max(1, Number(document.getElementById('calc-grams')?.value) || 100) / 100;
  const fatVal = Number(selectedFood.fat || 0);
  const box = document.getElementById('calc-preview');
  if (!box) return;
  box.innerHTML = `
    <div class="surface-card p-1.5 rounded-xl"><div>Kcal</div><div>${Math.round(selectedFood.kcal * g)}</div></div>
    <div class="surface-card p-1.5 rounded-xl"><div>P</div><div>${(selectedFood.p * g).toFixed(1)}g</div></div>
    <div class="surface-card p-1.5 rounded-xl"><div>KH</div><div>${(selectedFood.c * g).toFixed(1)}g</div></div>
    <div class="surface-card p-1.5 rounded-xl"><div>Fett</div><div>${(fatVal * g).toFixed(1)}g</div></div>
    <div class="surface-card p-1.5 rounded-xl"><div>Ba</div><div>${((selectedFood.f || 0) * g).toFixed(1)}g</div></div>`;
}

export function logSelectedFood() {
  const grams = Math.max(1, Number(document.getElementById('calc-grams')?.value) || 100);
  const g = grams / 100;
  const fatVal = Number(selectedFood.fat || 0);
  const log = ensureDayLog(activeDateKey);
  log.diary.unshift({
    meal: selectedMealSlot,
    foodId: selectedFood.id,
    name: `${selectedFood.name} (${grams}g)`,
    kcal: Math.round(selectedFood.kcal * g),
    p: Number((selectedFood.p * g).toFixed(1)),
    c: Number((selectedFood.c * g).toFixed(1)),
    fat: Number((fatVal * g).toFixed(1)),
    f: Number(((selectedFood.f || 0) * g).toFixed(1))
  });
  // Zuletzt gegessen aktualisieren
  if (!Array.isArray(state.recentFoodIds)) state.recentFoodIds = [];
  state.recentFoodIds = [selectedFood.id, ...state.recentFoodIds.filter((id) => id !== selectedFood.id)].slice(0, 12);
  vibrate([15], state.settings?.haptics !== false);
  saveState();
  toastFn(`Als ${selectedMealSlot} (${formatDateLabel(activeDateKey)}) eingetragen!`);
}

export function setCalcGrams(grams) {
  const gEl = document.getElementById('calc-grams');
  if (gEl) gEl.value = String(grams);
  updateFoodCalc();
}

export function copyYesterdayMeals() {
  const dt = parseDateKey(activeDateKey);
  dt.setDate(dt.getDate() - 1);
  const prevKey = formatLocalDateKey(dt);
  const prevLog = state.dailyLogs?.[prevKey];
  if (!prevLog || !Array.isArray(prevLog.diary) || prevLog.diary.length === 0) {
    toastFn(`Keine Einträge für ${formatDateLabel(prevKey)} gefunden.`);
    return 0;
  }
  const curLog = ensureDayLog(activeDateKey);
  const clones = JSON.parse(JSON.stringify(prevLog.diary));
  curLog.diary.push(...clones);
  vibrate([20], state.settings?.haptics !== false);
  saveState();
  toastFn(`📋 ${clones.length} Einträge von ${formatDateLabel(prevKey)} kopiert!`);
  return clones.length;
}

export function removeDiaryItem(idx) {
  const dateSnapshot = activeDateKey;
  const log = ensureDayLog(dateSnapshot);
  const removed = log.diary[idx];
  if (!removed) return;
  log.diary.splice(idx, 1);
  saveState();
  toastFn(`"${removed.name}" gelöscht.`, () => {
    const targetLog = ensureDayLog(dateSnapshot);
    targetLog.diary.splice(Math.min(idx, targetLog.diary.length), 0, removed);
    saveState();
    toastFn('↩ Eintrag wiederhergestellt.');
  });
}

export function addSelectedToShoppingList() {
  if (selectedFood?.isRecipe && Array.isArray(selectedFood.ingredients) && selectedFood.ingredients.length) {
    addRecipeToShoppingList(selectedFood.id);
    return;
  }
  const aisle = classifyShoppingAisle(selectedFood.name, selectedFood.cat || '');
  const exists = state.shoppingList.some((x) => x && x.name.toLowerCase() === selectedFood.name.toLowerCase());
  if (!exists) {
    state.shoppingList.unshift({ name: selectedFood.name, aisle, done: false });
    saveState();
    toastFn(`🛒 Auf Einkaufsliste (${aisle})!`);
  } else {
    toastFn('Bereits auf der Einkaufsliste.');
  }
}

export function addRecipeToShoppingList(foodId) {
  const id = foodId || selectedFood?.id;
  const recipe = getAllFoods().find((f) => f.id === id);
  if (!recipe || !Array.isArray(recipe.ingredients) || !recipe.ingredients.length) {
    toastFn('Keine Einzelzutaten für dieses Rezept hinterlegt.');
    return 0;
  }
  let added = 0;
  for (const ing of recipe.ingredients) {
    const label = ing.grams ? `${ing.name} (${ing.grams}g)` : ing.name;
    const aisle = classifyShoppingAisle(ing.name, ing.cat || '');
    const exists = state.shoppingList.some((x) => x && x.name.toLowerCase().startsWith(ing.name.toLowerCase()));
    if (!exists) {
      state.shoppingList.unshift({ name: label, aisle, done: false });
      added++;
    }
  }
  saveState();
  toastFn(added > 0 ? `🛒 ${added} Zutaten aus "${recipe.name}" hinzugefügt!` : 'Alle Zutaten stehen bereits auf der Liste.');
  return added;
}

function applyPhotoScanResult(res, sourceText = '') {
  scannedPhotoResult = res;
  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('fp-res-name', res.name);
  setT('fp-res-grams', `${res.grams} g`);
  setT('fp-res-macros', `${res.kcal} kcal • P:${res.p}g • KH:${res.c}g • F:${res.fat}g`);
  setT('fp-res-items', res.items?.length ? `Erkannt: ${res.items.join(', ')}` : '');
  const picksBox = document.getElementById('fp-quick-picks');
  if (picksBox) {
    picksBox.innerHTML = PHOTO_QUICK_MEALS.map((pm) =>
      `<button type="button" onclick="estimateMealQuickPick('${pm.id}')" class="px-2 py-1 rounded-full surface-card border text-[9px] font-bold shrink-0">${escapeHtml(pm.label)}</button>`
    ).join('');
  }
  document.getElementById('fp-result-box')?.classList.remove('hidden');
  if (sourceText) setT('fp-status', sourceText);
}

export function estimateMealQuickPick(presetId) {
  const pm = PHOTO_QUICK_MEALS.find((x) => x.id === presetId) || PHOTO_QUICK_MEALS[0];
  applyPhotoScanResult(
    { name: pm.label, grams: pm.grams, kcal: pm.kcal, p: pm.p, c: pm.c, fat: pm.fat, f: pm.f, items: [...pm.items] },
    '✓ Auswahl übernommen — bereit zum Loggen!'
  );
}

function estimateMealPhotoLocally(file) {
  const fn = String(file?.name || '').toLowerCase();
  if (/döner|doner|kebab|dürüm/.test(fn)) return PHOTO_QUICK_MEALS.find((x) => x.id === 'doner');
  if (/lachs|salmon|salat|salad/.test(fn)) return PHOTO_QUICK_MEALS.find((x) => x.id === 'salmon_salad');
  if (/hafer|oat|porridge|müsli/.test(fn)) return PHOTO_QUICK_MEALS.find((x) => x.id === 'oats_skyr');
  if (/pasta|nudel|spaghetti|bolo/.test(fn)) return PHOTO_QUICK_MEALS.find((x) => x.id === 'pasta_bolo');
  if (/wrap|tortilla|burrito/.test(fn)) return PHOTO_QUICK_MEALS.find((x) => x.id === 'wrap');
  if (/skyr|quark|joghurt|beere/.test(fn)) return PHOTO_QUICK_MEALS.find((x) => x.id === 'skyr_berries');
  if (/hähn|chicken|reis|rice/.test(fn)) return PHOTO_QUICK_MEALS.find((x) => x.id === 'chicken_rice');
  return PHOTO_QUICK_MEALS.find((x) => x.id === 'protein_bowl');
}

// Smart Mahlzeit-Foto-Scanner (Gemini 2.5 Vision via Proxy/Key ODER sofortiger On-Device Smart-Matcher)
export function openFoodPhotoModal() {
  scannedPhotoResult = null;
  document.getElementById('fp-result-box')?.classList.add('hidden');
  document.getElementById('fp-preview')?.classList.add('hidden');
  const st = document.getElementById('fp-status');
  const { hasCloud } = getAiEndpoint();
  if (st) {
    st.textContent = hasCloud
      ? 'Foto aufnehmen oder auswählen – Gemini 2.5 Vision schätzt die Makros.'
      : 'Foto aufnehmen oder auswählen – sofortiger Smart-Matcher ohne API-Key!';
  }
  const fi = document.getElementById('fp-file-input');
  if (fi) fi.value = '';
  openModal('food-photo-modal');
}

function resizeImageToJpegBase64(file, maxSide = 800) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const cw = Math.max(1, Math.round(img.width * scale));
        const ch = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, cw, ch);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({ dataUrl, base64: dataUrl.split(',')[1] });
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function handleFoodPhotoFile(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  const st = document.getElementById('fp-status');
  const prev = document.getElementById('fp-preview');
  const resBox = document.getElementById('fp-result-box');
  if (resBox) resBox.classList.add('hidden');
  if (st) st.textContent = 'Bild wird verkleinert & vorbereitet...';

  let imgData;
  try {
    imgData = await resizeImageToJpegBase64(file, 800);
    if (prev) {
      prev.src = imgData.dataUrl;
      prev.classList.remove('hidden');
    }
  } catch {
    if (st) st.textContent = 'Bild konnte nicht geladen werden.';
    return;
  }

  const { apiKey, proxyUrl, model, hasCloud } = getAiEndpoint();
  if (!hasCloud || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    const est = estimateMealPhotoLocally(file);
    applyPhotoScanResult(
      { name: est.label, grams: est.grams, kcal: est.kcal, p: est.p, c: est.c, fat: est.fat, f: est.f, items: [...est.items] },
      '✓ Lokal vorgewählt — tippe ggf. unten auf die passende Mahlzeit & logge!'
    );
    return;
  }

  if (st) st.textContent = '🤖 Gemini 2.5 Vision analysiert deine Mahlzeit...';
  try {
    const prompt = 'Analysiere das Essen auf diesem Foto und schätze realistisch Portionsgröße und Makronährstoffe. Antworte AUSSCHLIESSLICH als JSON ohne Markdown: {"name":"Gerichtname","grams":350,"kcal":520,"p":32,"c":55,"fat":18,"f":6,"items":["Zutat 1","Zutat 2"]}';
    const bodyPayload = {
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: 'image/jpeg', data: imgData.base64 } }
          ]
        }
      ]
    };
    const url = proxyUrl
      ? `${proxyUrl.replace(/\/+$/, '')}/ai`
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(proxyUrl ? { model, body: bodyPayload } : bodyPayload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Kein JSON in Antwort');
    const parsed = JSON.parse(jsonMatch[0]);
    applyPhotoScanResult({
      name: String(parsed.name || 'Foto-Mahlzeit').slice(0, 48),
      grams: Math.max(10, Math.round(Number(parsed.grams) || 300)),
      kcal: Math.max(0, Math.round(Number(parsed.kcal) || 0)),
      p: Math.max(0, Number((Number(parsed.p) || 0).toFixed(1))),
      c: Math.max(0, Number((Number(parsed.c) || 0).toFixed(1))),
      fat: Math.max(0, Number((Number(parsed.fat) || 0).toFixed(1))),
      f: Math.max(0, Number((Number(parsed.f) || 0).toFixed(1))),
      items: Array.isArray(parsed.items) ? parsed.items.slice(0, 8).map(String) : []
    }, '✓ Gemini 2.5 Analyse abgeschlossen! Jetzt prüfen & loggen.');
  } catch (err) {
    const est = estimateMealPhotoLocally(file);
    applyPhotoScanResult(
      { name: est.label, grams: est.grams, kcal: est.kcal, p: est.p, c: est.c, fat: est.fat, f: est.f, items: [...est.items] },
      '✓ Smart-Fallback geladen — unten ggf. anpassen & loggen.'
    );
  }
}

export function logScannedPhotoFood() {
  if (!scannedPhotoResult) return;
  const r = scannedPhotoResult;
  const log = ensureDayLog(activeDateKey);
  log.diary.unshift({
    meal: selectedMealSlot,
    foodId: 'photo_' + Date.now(),
    name: `📸 ${r.name} (${r.grams}g)`,
    kcal: r.kcal,
    p: r.p,
    c: r.c,
    fat: r.fat,
    f: r.f
  });
  vibrate([25], state.settings?.haptics !== false);
  closeModal('food-photo-modal');
  saveState();
  toastFn(`📸 "${r.name}" (${r.kcal} kcal) als ${selectedMealSlot} geloggt!`);
  scannedPhotoResult = null;
}

// Eigene Lebensmittel & Kombi-Rezepte
export function openCustomFoodModal() {
  recipeDraftIngredients = [];
  const fields = ['cf-name', 'cf-kcal', 'cf-p', 'cf-c', 'cf-fat', 'cf-f', 'rc-name', 'rc-search'];
  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const gEl = document.getElementById('rc-grams');
  if (gEl) gEl.value = '100';
  switchCustomFoodTab('food');
  renderRecipeSuggestions();
  renderRecipeDraft();
  openModal('custom-food-modal');
}

export function closeCustomFoodModal() {
  closeModal('custom-food-modal');
}

export function switchCustomFoodTab(tab) {
  customFoodTab = tab;
  document.getElementById('cf-panel-food')?.classList.toggle('hidden', tab !== 'food');
  document.getElementById('cf-panel-recipe')?.classList.toggle('hidden', tab !== 'recipe');
  const bf = document.getElementById('cf-tab-food');
  const br = document.getElementById('cf-tab-recipe');
  if (bf) bf.className = tab === 'food' ? 'py-1.5 rounded-full accent-bg' : 'py-1.5 rounded-full text-muted';
  if (br) br.className = tab === 'recipe' ? 'py-1.5 rounded-full accent-bg' : 'py-1.5 rounded-full text-muted';
}

export function saveSingleCustomFood() {
  const name = (document.getElementById('cf-name')?.value || '').trim();
  if (!name) return toastFn('Bitte einen Namen eingeben.');
  const item = {
    id: 'custom_' + Date.now(),
    cat: 'Eigene',
    name,
    kcal: Math.max(0, Math.round(Number(document.getElementById('cf-kcal')?.value) || 0)),
    p: Math.max(0, Number((Number(document.getElementById('cf-p')?.value) || 0).toFixed(1))),
    c: Math.max(0, Number((Number(document.getElementById('cf-c')?.value) || 0).toFixed(1))),
    fat: Math.max(0, Number((Number(document.getElementById('cf-fat')?.value) || 0).toFixed(1))),
    f: Math.max(0, Number((Number(document.getElementById('cf-f')?.value) || 0).toFixed(1)))
  };
  if (!Array.isArray(state.customFoods)) state.customFoods = [];
  state.customFoods.unshift(item);
  closeCustomFoodModal();
  saveState();
  selectFood(item.id);
  toastFn(`"${name}" gespeichert!`);
}

let currentRecipeSuggestions = [];
export function renderRecipeSuggestions() {
  const q = (document.getElementById('rc-search')?.value || '').trim().toLowerCase();
  const box = document.getElementById('rc-suggestions');
  if (!box) return;
  currentRecipeSuggestions = getAllLocalFoods()
    .filter((f) => !q || f.name.toLowerCase().includes(q))
    .slice(0, 6);
  box.innerHTML = currentRecipeSuggestions
    .map(
      (f, idx) =>
        `<button type="button" onclick="addRecipeIngredientByIdx(${idx})" class="px-2.5 py-1 rounded-full surface-soft text-[10px] font-bold">+ ${escapeHtml(f.name)}</button>`
    )
    .join('');
}

export function addRecipeIngredientByIdx(idx) {
  const food = currentRecipeSuggestions[idx];
  if (!food) return;
  const grams = Math.max(1, Number(document.getElementById('rc-grams')?.value) || 100);
  recipeDraftIngredients.push({ food, grams });
  renderRecipeDraft();
}

export function removeRecipeIngredient(idx) {
  recipeDraftIngredients.splice(idx, 1);
  renderRecipeDraft();
}

export function renderRecipeDraft() {
  const box = document.getElementById('rc-draft-list');
  const sumEl = document.getElementById('rc-summary');
  if (!box || !sumEl) return;
  if (!recipeDraftIngredients.length) {
    box.innerHTML = `<div class="text-[11px] text-muted text-center py-1">Noch keine Zutaten gewählt.</div>`;
    sumEl.textContent = '0 g • 0 kcal • P:0g';
    return;
  }
  const totals = recipeDraftIngredients.reduce(
    (a, x) => {
      const m = x.grams / 100;
      return {
        grams: a.grams + x.grams,
        kcal: a.kcal + x.food.kcal * m,
        p: a.p + x.food.p * m,
        c: a.c + x.food.c * m,
        fat: a.fat + (x.food.fat || 0) * m,
        f: a.f + (x.food.f || 0) * m
      };
    },
    { grams: 0, kcal: 0, p: 0, c: 0, fat: 0, f: 0 }
  );
  sumEl.textContent = `Gesamt: ${Math.round(totals.grams)} g • ${Math.round(totals.kcal)} kcal • P:${totals.p.toFixed(1)}g`;
  box.innerHTML = recipeDraftIngredients
    .map(
      (x, i) => `<div class="surface-soft px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[11px]">
        <span class="truncate"><b>${escapeHtml(x.food.name)}</b> • ${x.grams} g</span>
        <button type="button" onclick="removeRecipeIngredient(${i})" class="text-rose-400 font-bold">✕</button>
      </div>`
    )
    .join('');
}

export function saveRecipe() {
  const name = (document.getElementById('rc-name')?.value || '').trim();
  if (!name) return toastFn('Bitte einen Rezeptnamen eingeben.');
  if (!recipeDraftIngredients.length) return toastFn('Bitte mindestens eine Zutat hinzufügen.');
  const totals = recipeDraftIngredients.reduce(
    (a, x) => {
      const m = x.grams / 100;
      return {
        grams: a.grams + x.grams,
        kcal: a.kcal + x.food.kcal * m,
        p: a.p + x.food.p * m,
        c: a.c + x.food.c * m,
        fat: a.fat + (x.food.fat || 0) * m,
        f: a.f + (x.food.f || 0) * m
      };
    },
    { grams: 0, kcal: 0, p: 0, c: 0, fat: 0, f: 0 }
  );
  const factor = totals.grams > 0 ? 100 / totals.grams : 1;
  const item = {
    id: 'recipe_' + Date.now(),
    cat: 'Eigene',
    isRecipe: true,
    name,
    defaultGrams: Math.round(totals.grams),
    kcal: Math.round(totals.kcal * factor),
    p: Number((totals.p * factor).toFixed(1)),
    c: Number((totals.c * factor).toFixed(1)),
    fat: Number((totals.fat * factor).toFixed(1)),
    f: Number((totals.f * factor).toFixed(1)),
    ingredients: recipeDraftIngredients.map((x) => ({
      name: x.food.name,
      grams: Math.round(x.grams),
      cat: x.food.cat || ''
    }))
  };
  if (!Array.isArray(state.customFoods)) state.customFoods = [];
  state.customFoods.unshift(item);
  closeCustomFoodModal();
  saveState();
  selectFood(item.id);
  toastFn(`🥣 Rezept "${name}" (${Math.round(totals.grams)}g) gespeichert!`);
}

// Cross-Browser Barcode Scanner (html5-qrcode — funktioniert auch auf iOS/Safari)
async function stopQrScannerSafe() {
  if (!html5QrScanner) {
    scannerActive = false;
    return;
  }
  const inst = html5QrScanner;
  html5QrScanner = null;
  const wasActive = scannerActive;
  scannerActive = false;
  try {
    if (wasActive) await inst.stop();
  } catch (e) {}
  try {
    await inst.clear();
  } catch (e) {}
}

export async function openBarcodeScanner() {
  const msg = document.getElementById('barcode-cam-msg');
  const resBox = document.getElementById('barcode-result-box');
  if (resBox) resBox.classList.add('hidden');
  if (msg) msg.textContent = 'Kamera wird gestartet (iOS / Android / Desktop)...';
  renderBarcodeHistoryChips();

  openModal('barcode-modal', () => {
    stopQrScannerSafe();
  });

  await stopQrScannerSafe();

  try {
    const readerEl = document.getElementById('barcode-reader');
    if (!readerEl) return;
    if (msg) msg.textContent = 'Scanner-Modul wird geladen...';
    const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
    const scanner = new Html5Qrcode('barcode-reader', {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E
      ],
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      verbose: false
    });
    html5QrScanner = scanner;

    await scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 240, height: 110 }, aspectRatio: 1.5 },
      async (decodedText) => {
        if (!decodedText) return;
        vibrate([35], state.settings?.haptics !== false);
        const inp = document.getElementById('barcode-ean-input');
        if (inp) inp.value = decodedText;
        if (msg) msg.textContent = `Erkannt: ${decodedText}`;
        await stopQrScannerSafe();
        lookupBarcode(decodedText);
      },
      () => {}
    );
    scannerActive = true;
    if (msg) msg.textContent = 'Barcode mittig ins Bild halten...';
  } catch (err) {
    scannerActive = false;
    if (msg) msg.textContent = 'Kamera nicht verfügbar/erlaubt • EAN einfach unten eingeben!';
  }
}

export async function closeBarcodeScanner() {
  await stopQrScannerSafe();
  closeModal('barcode-modal', { skipCallback: true });
}

export async function lookupBarcode(rawCode) {
  const ean = String(rawCode || '').replace(/\D/g, '');
  const resBox = document.getElementById('barcode-result-box');
  if (!ean || ean.length < 6) return toastFn('Bitte gültige Barcode-Nummer (EAN) eingeben.');
  if (resBox) {
    resBox.classList.remove('hidden');
    resBox.innerHTML = `<div class="text-center text-muted">Suche Produkt ${escapeHtml(ean)}...</div>`;
  }
  try {
    const { item, fromCache } = await lookupOpenFoodFactsBarcode(ean);
    if (item) {
      onlineFoods = [item, ...onlineFoods.filter((x) => x.id !== item.id)].slice(0, 48);
      if (!Array.isArray(state.barcodeHistory)) state.barcodeHistory = [];
      state.barcodeHistory = [
        { ean, name: item.name, kcal: item.kcal, p: item.p, c: item.c, fat: item.fat },
        ...state.barcodeHistory.filter((x) => x.ean !== ean)
      ].slice(0, 8);
      saveState();
      renderBarcodeHistoryChips();
      selectFood(item.id);
      renderFoodList();
      if (resBox) {
        resBox.innerHTML = `
          <div class="font-extrabold">${escapeHtml(item.name)}${item.nutriscore ? ` <span class="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[9px] font-black">Nutri ${escapeHtml(item.nutriscore)}</span>` : ''}</div>
          <div class="font-mono text-[11px] text-muted">${item.kcal} kcal • P:${item.p}g • KH:${item.c}g • Fett:${item.fat}g (pro 100g)${fromCache ? ' • Cache' : ''}</div>
          <button type="button" onclick="closeBarcodeScanner();showToast('Produkt in den Rechner geladen!')" class="w-full py-2 rounded-full accent-bg text-xs font-extrabold mt-1">Übernehmen & schließen</button>
        `;
      }
    } else if (resBox) {
      resBox.innerHTML = `<div class="text-center text-rose-400 font-bold">Kein Produkt zu EAN ${escapeHtml(ean)} gefunden.</div>`;
    }
  } catch (e) {
    if (resBox) resBox.innerHTML = `<div class="text-center text-rose-400 font-bold">Online-Abfrage fehlgeschlagen (Cache geprüft).</div>`;
  }
}

// 7-Tage-Trend (Kalorien & Protein)
export function setWeeklyChartMetric(metric) {
  weeklyChartMetric = metric === 'p' ? 'p' : 'kcal';
  const bk = document.getElementById('nw-btn-kcal');
  const bp = document.getElementById('nw-btn-p');
  if (bk) bk.className = weeklyChartMetric === 'kcal' ? 'px-2.5 py-1 rounded-full accent-bg' : 'px-2.5 py-1 rounded-full text-muted';
  if (bp) bp.className = weeklyChartMetric === 'p' ? 'px-2.5 py-1 rounded-full accent-bg' : 'px-2.5 py-1 rounded-full text-muted';
  renderSavedMeals();
  renderWeeklyNutritionChart();
  renderMacroChefPreview();
}

export function renderBarcodeHistoryChips() {
  const box = document.getElementById('barcode-history-chips');
  if (!box) return;
  const list = Array.isArray(state.barcodeHistory) ? state.barcodeHistory : [];
  if (!list.length) {
    box.innerHTML = '';
    return;
  }
  box.innerHTML = list
    .map((h) => `<button type="button" onclick="lookupBarcode('${escapeAttr(h.ean)}')" class="px-2 py-0.5 rounded-full surface-soft border text-[9px] font-bold truncate max-w-[140px]">🕒 ${escapeHtml(h.name)}</button>`)
    .join('');
}

export async function shareShoppingListChecklist() {
  const list = Array.isArray(state.shoppingList) ? state.shoppingList : [];
  if (!list.length) {
    toastFn('Deine Einkaufsliste ist noch leer.');
    return;
  }
  const text = `🛒 APEX LIFE Einkaufsliste\n` + list.map((it) => `${it.done ? '☑' : '☐'} ${it.name}${it.grams ? ` (${it.grams}g)` : ''}`).join('\n');
  try {
    if (navigator.share) {
      await navigator.share({ title: 'APEX LIFE Einkaufsliste', text });
      toastFn('📋 Einkaufsliste geteilt!');
      return;
    }
  } catch {}
  try {
    await navigator.clipboard.writeText(text);
    toastFn('📋 Einkaufsliste als Checkliste kopiert (WhatsApp / Notizen)!');
  } catch {
    toastFn('Teilen fehlgeschlagen.');
  }
}

export function renderNutritionTabAll() {
  renderFoodCategories();
  renderFoodList();
  renderPortionChips();
  updateFoodCalc();
  renderDiaryAndShopping();
  renderSavedMeals();
  renderWeeklyNutritionChart();
  renderSupplements();
  updateFastingUI();
  renderMacroChefPreview();
}

export function renderWeeklyNutritionChart() {
  const box = document.getElementById('nutrition-weekly-chart');
  const avgEl = document.getElementById('nutrition-weekly-avg');
  if (!box) return;
  const goals = state.nutritionGoals || { kcal: 2400, p: 160 };
  const keys = getLastNDaysKeys(activeDateKey, 7);
  const metric = weeklyChartMetric;
  const goalVal = metric === 'p' ? Math.max(40, goals.p) : Math.max(500, goals.kcal);
  const values = keys.map((k) => {
    const t = getDayTotals(k);
    return metric === 'p' ? Math.round(t.p) : Math.round(t.kcal);
  });
  const loggedVals = values.filter((v) => v > 0);
  const avg = loggedVals.length ? Math.round(loggedVals.reduce((a, b) => a + b, 0) / loggedVals.length) : 0;
  if (avgEl) avgEl.textContent = `Ø ${avg} ${metric === 'p' ? 'g' : 'kcal'}`;

  const maxVal = Math.max(goalVal * 1.15, ...values, 10);
  const goalPct = Math.round((goalVal / maxVal) * 100);

  box.innerHTML = `
    <div class="relative h-24 w-full flex items-end justify-between gap-1.5 pt-4">
      <div class="absolute left-0 right-0 border-t border-dashed border-indigo-400/60 pointer-events-none" style="bottom:${Math.min(92, goalPct)}%">
        <span class="absolute right-0 -top-3.5 text-[8px] font-mono font-bold accent-text">Ziel ${goalVal}</span>
      </div>
      ${keys
        .map((k, i) => {
          const v = values[i];
          const pct = v > 0 ? Math.max(8, Math.round((v / maxVal) * 100)) : 4;
          const isCurrent = k === activeDateKey;
          const cls = v === 0 ? 'bg-slate-400/20' : metric === 'p' ? 'bg-emerald-500/80' : isCurrent ? 'accent-bg' : 'bg-indigo-400/65';
          return `<div class="flex-1 flex flex-col items-center justify-end h-full gap-1">
            <span class="text-[8px] font-mono text-muted">${v > 0 ? v : ''}</span>
            <div class="w-full rounded-t-lg ${cls} transition-all" style="height:${pct}%"></div>
            <span class="text-[9px] font-bold ${isCurrent ? 'accent-text' : 'text-muted'}">${getShortWeekday(k)}</span>
          </div>`;
        })
        .join('')}
    </div>`;
}

// Tagebuch, Wasser, Einkaufsliste, Supplements & Fasten
export function renderDiaryAndShopping() {
  const goals = state.nutritionGoals || {
    kcal: 2400, p: 160, c: 260, fat: 75, water: 2500,
    includeBurnedKcal: false, carbCycling: false, trainingDayBonusKcal: 250, trainingDayBonusCarbs: 55
  };
  const log = ensureDayLog(activeDateKey);
  const tot = getDayTotals(activeDateKey);
  const todayTot = getDayTotals(getTodayKey());
  const isToday = activeDateKey === getTodayKey();
  const dayLbl = formatDateLabel(activeDateKey);
  const trainingDay = isTrainingDay(activeDateKey);
  const ccBonusKcal = goals.carbCycling && trainingDay ? (Number(goals.trainingDayBonusKcal) || 250) : 0;
  const ccBonusCarbs = goals.carbCycling && trainingDay ? (Number(goals.trainingDayBonusCarbs) || 55) : 0;
  const burnedBonus = goals.includeBurnedKcal ? getWorkoutKcalForDate(activeDateKey) : 0;
  const effectiveKcalGoal = goals.kcal + burnedBonus + ccBonusKcal;
  const effectiveCarbGoal = goals.c + ccBonusCarbs;

  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('nutri-date-label', dayLbl);
  setT('diary-day-title', dayLbl);
  setT('water-day-hint', dayLbl.toLowerCase());
  document.getElementById('nutri-today-btn')?.classList.toggle('hidden', isToday);
  const nextBtn = document.getElementById('nutri-next-day-btn');
  if (nextBtn) nextBtn.disabled = isToday;

  const dayTypeEl = document.getElementById('nutri-daytype-badge');
  if (dayTypeEl) {
    if (goals.carbCycling) {
      dayTypeEl.classList.remove('hidden');
      dayTypeEl.textContent = trainingDay
        ? `⚡ Trainingstag (+${ccBonusKcal} kcal / +${ccBonusCarbs}g KH)`
        : '🛌 Ruhetag (Basis-KH)';
      dayTypeEl.className = trainingDay
        ? 'px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 text-[9px] font-extrabold'
        : 'px-2 py-0.5 rounded-full surface-soft text-muted text-[9px] font-extrabold';
    } else {
      dayTypeEl.classList.add('hidden');
    }
  }

  const bonusEl = document.getElementById('nutri-bonus-badge');
  if (bonusEl) {
    bonusEl.classList.toggle('hidden', burnedBonus <= 0);
    bonusEl.textContent = `+${burnedBonus} Training`;
  }

  setT('nutri-kcal', Math.round(tot.kcal));
  setT('nutri-kcal-goal', effectiveKcalGoal);
  setT('nutri-left', Math.max(0, effectiveKcalGoal - Math.round(tot.kcal)));
  setT('home-kcal-badge', Math.round(todayTot.kcal));
  setT('nutri-p', tot.p.toFixed(1));
  setT('nutri-p-goal', goals.p);
  setT('nutri-c', tot.c.toFixed(1));
  setT('nutri-c-goal', effectiveCarbGoal);
  setT('nutri-fat', tot.fat.toFixed(1));
  setT('nutri-fat-goal', goals.fat);
  setT('nutri-f', tot.f.toFixed(1));
  setT('water-ml-val', log.waterMl || 0);
  setT('water-ml-goal', goals.water);

  const bar = document.getElementById('nutri-bar');
  if (bar) bar.style.width = `${Math.min(100, Math.round((tot.kcal / Math.max(1, effectiveKcalGoal)) * 100))}%`;
  const bp = document.getElementById('bar-p');
  if (bp) bp.style.width = `${Math.min(100, Math.round((tot.p / Math.max(1, goals.p)) * 100))}%`;
  const bc = document.getElementById('bar-c');
  if (bc) bc.style.width = `${Math.min(100, Math.round((tot.c / Math.max(1, effectiveCarbGoal)) * 100))}%`;
  const bf = document.getElementById('bar-fat');
  if (bf) bf.style.width = `${Math.min(100, Math.round((tot.fat / Math.max(1, goals.fat)) * 100))}%`;

  const diaryEl = document.getElementById('food-diary-list');
  if (diaryEl) {
    if (!log.diary.length) {
      diaryEl.innerHTML = `<div class="text-center text-muted py-1">Für ${escapeHtml(dayLbl)} noch nichts eingetragen.</div>`;
    } else {
      const slotMeta = [
        { key: 'Frühstück', icon: '🌅' },
        { key: 'Mittag', icon: '☀️' },
        { key: 'Abend', icon: '🌙' },
        { key: 'Snack', icon: '🍎' }
      ];
      const grouped = slotMeta
        .map((slot) => {
          const items = log.diary
            .map((x, origIdx) => ({ x, origIdx }))
            .filter(({ x }) => (x.meal || 'Snack') === slot.key);
          if (!items.length) return '';
          const subKcal = Math.round(items.reduce((s, { x }) => s + (x.kcal || 0), 0));
          const subP = items.reduce((s, { x }) => s + (x.p || 0), 0).toFixed(1);
          return `<div class="space-y-1">
            <div class="flex items-center justify-between gap-1 px-1 text-[10px] font-extrabold text-muted">
              <span>${slot.icon} ${slot.key}</span>
              <div class="flex items-center gap-1.5">
                <span class="font-mono">${subKcal} kcal • P:${subP}g</span>
                <button type="button" onclick="saveMealSlotAsFavorite('${slot.key}')" title="Als Lieblings-Mahlzeit speichern" class="px-1.5 py-0.5 rounded-full surface-soft text-[9px] font-bold text-amber-500">★ Favorit</button>
              </div>
            </div>
            ${items
              .map(
                ({ x, origIdx }) =>
                  `<div class="surface-soft px-3 py-2 rounded-2xl flex justify-between items-center gap-2"><span class="truncate"><b>${escapeHtml(x.name)}</b> • ${x.kcal} kcal <span class="text-muted font-mono text-[10px]">P:${x.p}g</span></span><button type="button" onclick="removeDiaryItem(${origIdx})" aria-label="Eintrag löschen" class="text-rose-400 shrink-0">✕</button></div>`
              )
              .join('')}
          </div>`;
        })
        .join('');
      // Sonstige Einträge mit unbekanntem meal-Label ebenfalls anzeigen
      const known = new Set(slotMeta.map((s) => s.key));
      const others = log.diary
        .map((x, origIdx) => ({ x, origIdx }))
        .filter(({ x }) => !known.has(x.meal || 'Snack'));
      const otherHtml = others.length
        ? others
            .map(
              ({ x, origIdx }) =>
                `<div class="surface-soft px-3 py-2 rounded-2xl flex justify-between items-center gap-2"><span class="truncate"><b>${escapeHtml(x.name)}</b> • ${x.kcal} kcal</span><button type="button" onclick="removeDiaryItem(${origIdx})" aria-label="Eintrag löschen" class="text-rose-400 shrink-0">✕</button></div>`
            )
            .join('')
        : '';
      diaryEl.innerHTML = grouped + otherHtml;
    }
  }

  const shopEl = document.getElementById('shopping-list-box');
  if (shopEl) {
    if (!state.shoppingList.length) {
      shopEl.innerHTML = `<div class="text-center text-muted py-1">Liste ist leer.</div>`;
    } else {
      const AISLE_ORDER = [
        '🥬 Obst & Gemüse',
        '🥛 Kühlregal',
        '🍗 Protein',
        '🌾 Vorrat & Beilagen',
        '🛒 Sonstiges'
      ];
      const buckets = new Map();
      state.shoppingList.forEach((s, i) => {
        const aisle = s.aisle || classifyShoppingAisle(s.name, s.cat || '');
        if (!buckets.has(aisle)) buckets.set(aisle, []);
        buckets.get(aisle).push({ s, i });
      });
      const orderedKeys = [
        ...AISLE_ORDER.filter((k) => buckets.has(k)),
        ...[...buckets.keys()].filter((k) => !AISLE_ORDER.includes(k))
      ];
      shopEl.innerHTML = orderedKeys
        .map((aisle) => {
          const rows = buckets.get(aisle)
            .map(
              ({ s, i }) =>
                `<button type="button" onclick="toggleShoppingItem(${i})" class="w-full surface-soft px-3 py-2 rounded-2xl flex justify-between items-center ${s.done ? 'opacity-50 line-through' : ''}"><span class="truncate text-left">${escapeHtml(s.name)}</span><span class="shrink-0 ml-2">${s.done ? '✓' : '○'}</span></button>`
            )
            .join('');
          return `<div class="space-y-1">
            <div class="text-[10px] font-extrabold text-muted px-1 pt-1">${escapeHtml(aisle)}</div>
            ${rows}
          </div>`;
        })
        .join('');
    }
  }
  renderSavedMeals();
  renderWeeklyNutritionChart();
  renderMacroChefPreview();
  renderTdeeCalibratorCard();
}

export function toggleShoppingItem(idx) {
  if (!state.shoppingList?.[idx]) return;
  state.shoppingList[idx].done = !state.shoppingList[idx].done;
  saveState();
}

export function clearShoppingList() {
  if (!state.shoppingList?.length) return;
  const prev = JSON.parse(JSON.stringify(state.shoppingList));
  state.shoppingList = [];
  saveState();
  toastFn('Einkaufsliste geleert.', () => {
    state.shoppingList = prev;
    saveState();
    toastFn('↩ Einkaufsliste wiederhergestellt.');
  });
}

export function toggleFasting(h) {
  state.fastingStart = state.fastingStart ? null : Date.now() + h * 3600000;
  saveState();
  updateFastingUI();
}

export function updateFastingUI() {
  const el = document.getElementById('fasting-clock');
  if (!el) return;
  if (!state.fastingStart) {
    el.textContent = 'Bereit';
    return;
  }
  const left = Math.max(0, state.fastingStart - Date.now());
  if (left === 0) {
    el.textContent = 'Geschafft!';
    return;
  }
  const hh = Math.floor(left / 3600000);
  const mm = Math.floor((left % 3600000) / 60000);
  el.textContent = `Noch ${hh}h ${mm}m`;
}

export function toggleSupplement(k) {
  const log = ensureDayLog(activeDateKey);
  log.supplements[k] = !log.supplements[k];
  vibrate([12], state.settings?.haptics !== false);
  saveState();
}

export function renderSupplements() {
  const log = ensureDayLog(activeDateKey);
  ['creatin', 'omega', 'vitd'].forEach((k) => {
    const b = document.getElementById(`sup-${k}`);
    if (b) b.className = log.supplements[k] ? 'py-2 rounded-2xl accent-bg font-extrabold' : 'py-2 rounded-2xl surface-soft';
  });
}

// =========================================================
// APEX GYM v8: SMART MACRO-CHEF & TAGESZIEL-REZEPTE (Point 4)
// =========================================================
export function getRemainingDayMacros(dateKey = activeDateKey) {
  const goals = state.nutritionGoals || {
    kcal: 2400, p: 160, c: 260, fat: 75, water: 2500,
    includeBurnedKcal: false, carbCycling: false, trainingDayBonusKcal: 250, trainingDayBonusCarbs: 55
  };
  const tot = getDayTotals(dateKey);
  const trainingDay = isTrainingDay(dateKey);
  const ccBonusKcal = goals.carbCycling && trainingDay ? (Number(goals.trainingDayBonusKcal) || 250) : 0;
  const ccBonusCarbs = goals.carbCycling && trainingDay ? (Number(goals.trainingDayBonusCarbs) || 55) : 0;
  const burnedBonus = goals.includeBurnedKcal ? getWorkoutKcalForDate(dateKey) : 0;

  const goalKcal = Math.round(goals.kcal + burnedBonus + ccBonusKcal);
  const goalP = Math.round(goals.p);
  const goalC = Math.round(goals.c + ccBonusCarbs);
  const goalFat = Math.round(goals.fat);

  return {
    dateKey,
    goalKcal,
    goalP,
    goalC,
    goalFat,
    eatenKcal: Math.round(tot.kcal),
    eatenP: Number(tot.p.toFixed(1)),
    eatenC: Number(tot.c.toFixed(1)),
    eatenFat: Number(tot.fat.toFixed(1)),
    leftKcal: Math.max(0, Math.round(goalKcal - tot.kcal)),
    leftP: Math.max(0, Number((goalP - tot.p).toFixed(1))),
    leftC: Math.max(0, Number((goalC - tot.c).toFixed(1))),
    leftFat: Math.max(0, Number((goalFat - tot.fat).toFixed(1)))
  };
}

function scaleMealIdea(meal, scale) {
  const s = Number(scale) || 1;
  return {
    ...meal,
    scale: s,
    sKcal: Math.round(meal.kcal * s),
    sP: Number((meal.p * s).toFixed(1)),
    sC: Number((meal.c * s).toFixed(1)),
    sFat: Number((meal.fat * s).toFixed(1)),
    sF: Number(((meal.f || 0) * s).toFixed(1)),
    scaledIngredients: (meal.ingredients || []).map((ing) => ({
      name: ing.name,
      grams: Math.max(5, Math.round((Number(ing.grams) || 50) * s))
    }))
  };
}

export function suggestMealsForRemainingMacros({
  dateKey = activeDateKey,
  fridgeQuery = '',
  slotFilter = 'all',
  limit = 6
} = {}) {
  const remaining = getRemainingDayMacros(dateKey);
  const tokens = String(fridgeQuery || '')
    .toLowerCase()
    .split(/[,;\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const scales = remaining.leftKcal >= 900
    ? [1, 1.25, 1.5]
    : remaining.leftKcal <= 180
      ? [0.5, 0.75, 1]
      : [0.75, 1, 1.25];

  const pool = SMART_MEAL_IDEAS.filter((m) => slotFilter === 'all' || m.slot === slotFilter);

  const scored = pool.map((meal) => {
    const haystack = [
      meal.name,
      ...(meal.tags || []),
      ...(meal.ingredients || []).map((i) => i.name)
    ].join(' ').toLowerCase();

    const matchedIngredients = tokens.filter((t) => haystack.includes(t));

    // Optimale Portionsgröße wählen
    let bestScaled = scaleMealIdea(meal, 1);
    let bestScaleScore = -Infinity;
    for (const sc of scales) {
      const cand = scaleMealIdea(meal, sc);
      const overshoot = Math.max(0, cand.sKcal - (remaining.leftKcal + 40));
      const pCov = remaining.leftP > 0 ? Math.min(1, cand.sP / remaining.leftP) : 0.4;
      const kcalDiff = Math.abs(cand.sKcal - Math.min(cand.sKcal, remaining.leftKcal));
      const sScore = pCov * 55 - overshoot * 0.16 - kcalDiff * 0.04 - (sc === 1 ? -4 : 0);
      if (sScore > bestScaleScore) {
        bestScaleScore = sScore;
        bestScaled = cand;
      }
    }

    const pDensity = bestScaled.sKcal > 0 ? bestScaled.sP / bestScaled.sKcal : 0; // g P per kcal
    const pCoverage = remaining.leftP > 0 ? Math.min(1, bestScaled.sP / remaining.leftP) : 0.2;
    const kcalOver = Math.max(0, bestScaled.sKcal - (remaining.leftKcal + 80));
    const fatOver = Math.max(0, bestScaled.sFat - (remaining.leftFat + 12));

    let rawScore = 62;
    if (remaining.leftP >= 15) {
      rawScore += pCoverage * 24 + Math.min(14, pDensity * 150);
    } else {
      rawScore += Math.max(0, 18 - Math.abs(bestScaled.sKcal - Math.max(150, remaining.leftKcal)) * 0.04);
    }
    rawScore -= kcalOver * 0.08;
    rawScore -= fatOver * 0.8;
    rawScore += matchedIngredients.length * 35;

    const fitPct = Math.max(45, Math.min(99, Math.round(rawScore)));
    const pSharePct = remaining.leftP > 0 ? Math.min(100, Math.round((bestScaled.sP / remaining.leftP) * 100)) : 0;

    let reason = '⚡ Ausgewogen für dein Tagesziel';
    if (matchedIngredients.length > 0) {
      reason = `🧊 Passt zu deinen Zutaten (${matchedIngredients.length} Treffer)`;
    } else if (remaining.leftP >= 25 && pSharePct >= 40) {
      reason = `🎯 Deckt ${pSharePct}% deines Rest-Proteins`;
    } else if (remaining.leftKcal <= 400 && pDensity >= 0.09) {
      reason = '⚡ High-Protein im knappen Kalorien-Budget';
    } else if (remaining.leftKcal >= 900 && bestScaled.sKcal >= 550) {
      reason = '💪 Power-Mahlzeit für dein Tagesziel';
    }

    return {
      ...bestScaled,
      fitPct,
      matchedIngredients,
      reason,
      _sortScore: rawScore
    };
  }).sort((a, b) => b._sortScore - a._sortScore);

  // Tagesziel-Kombi (Hauptgericht + Snack) wenn noch ≥ 650 kcal offen und keine Zutatensuche
  let dayCombo = null;
  if (remaining.leftKcal >= 650 && tokens.length === 0) {
    const mains = SMART_MEAL_IDEAS.filter((m) => m.slot !== 'Snack');
    const snacks = SMART_MEAL_IDEAS.filter((m) => m.slot === 'Snack');
    let bestComboScore = -Infinity;
    for (const main of mains) {
      for (const sn of snacks) {
        const totKcal = main.kcal + sn.kcal;
        const totP = Number((main.p + sn.p).toFixed(1));
        const kcalErr = Math.abs(remaining.leftKcal - totKcal);
        const pBonus = remaining.leftP > 0 ? Math.min(1.1, totP / remaining.leftP) * 320 : 120;
        const overshootPen = totKcal > remaining.leftKcal + 90 ? (totKcal - remaining.leftKcal) * 0.6 : 0;
        const score = pBonus - kcalErr * 0.45 - overshootPen;
        if (score > bestComboScore) {
          bestComboScore = score;
          dayCombo = {
            meals: [scaleMealIdea(main, 1), scaleMealIdea(sn, 1)],
            totalKcal: totKcal,
            totalP: totP,
            totalC: Math.round(main.c + sn.c),
            totalFat: Number((main.fat + sn.fat).toFixed(1))
          };
        }
      }
    }
  }

  lastDayComboMeals = dayCombo ? dayCombo.meals : [];
  return {
    remaining,
    suggestions: scored.slice(0, limit),
    dayCombo
  };
}

export function renderMacroChefPreview() {
  const card = document.getElementById('macro-chef-preview-card');
  if (!card) return;
  const { remaining, suggestions } = suggestMealsForRemainingMacros({ dateKey: activeDateKey, limit: 1 });
  const top = suggestions[0];
  const gapHeadline = remaining.leftKcal <= 80 && remaining.leftP <= 10
    ? '🎉 Tagesziel fast erreicht! Leichte Protein-Ideen:'
    : `Noch ${remaining.leftKcal} kcal • ${Math.round(remaining.leftP)}g Protein • ${Math.round(remaining.leftC)}g Carbs`;

  card.innerHTML = `<div class="flex items-center justify-between gap-2">
    <div>
      <div class="text-[10px] font-bold uppercase tracking-wider text-muted">Smart Macro-Chef</div>
      <h3 class="text-sm font-black">👨‍🍳 Essensideen für heute</h3>
    </div>
    <span class="px-2 py-0.5 rounded-full surface-soft text-[9px] font-mono font-bold accent-text">${SMART_MEAL_IDEAS.length} Rezepte</span>
  </div>
  <div class="text-[11px] font-bold accent-text">${escapeHtml(gapHeadline)}</div>
  ${top ? `<div class="surface-soft p-2.5 rounded-2xl flex items-center justify-between gap-2 text-xs">
    <div class="min-w-0 flex-1">
      <div class="font-extrabold truncate">${escapeHtml(top.name)}${top.scale !== 1 ? ` (${top.scale}×)` : ''}</div>
      <div class="text-[10px] font-mono text-muted">${top.sKcal} kcal • P:${top.sP}g • KH:${top.sC}g • ${top.prepMin} Min</div>
    </div>
    <button type="button" onclick="logMacroChefMeal('${escapeAttr(top.id)}', ${top.scale})" class="px-3 py-1.5 rounded-full accent-bg text-[10px] font-extrabold shrink-0">+ Loggen</button>
  </div>` : ''}
  <div class="grid grid-cols-2 gap-1.5">
    <button type="button" onclick="openMacroChefModal()" class="py-2 rounded-full surface-soft border text-[11px] font-extrabold accent-text">👨‍🍳 Essensideen</button>
    <button type="button" onclick="openMealPrepModal()" class="py-2 rounded-full accent-bg text-[11px] font-extrabold">📅 Wochenplan</button>
  </div>`;
}

export function openMacroChefModal() {
  macroChefSlot = 'all';
  renderMacroChefModal();
  openModal('macro-chef-modal');
}

export function setMacroChefSlot(slot) {
  macroChefSlot = slot || 'all';
  renderMacroChefModal();
}

export function addMacroChefFridgeChip(word) {
  const inp = document.getElementById('mc-fridge-input');
  if (!inp) return;
  const cur = inp.value.trim();
  const low = cur.toLowerCase();
  if (!low.includes(String(word).toLowerCase())) {
    inp.value = cur ? `${cur}, ${word}` : word;
  }
  renderMacroChefModal();
}

export function logMacroChefMeal(mealId, scale = 1) {
  const meal = SMART_MEAL_IDEAS.find((m) => m.id === mealId);
  if (!meal) return;
  const sc = scaleMealIdea(meal, scale);
  const log = ensureDayLog(activeDateKey);
  log.diary.unshift({
    meal: meal.slot || selectedMealSlot || 'Mittag',
    foodId: meal.id,
    name: `👨‍🍳 ${meal.name}${sc.scale !== 1 ? ` (${sc.scale}×)` : ''}`,
    kcal: sc.sKcal,
    p: sc.sP,
    c: sc.sC,
    fat: sc.sFat,
    f: sc.sF
  });
  vibrate([20], state.settings?.haptics !== false);
  saveState();
  renderMacroChefModal();
  toastFn(`🍽️ "${meal.name}" (+${sc.sKcal} kcal, ${sc.sP}g P) geloggt!`);
}

export function logMacroChefCombo() {
  if (!lastDayComboMeals.length) return;
  const log = ensureDayLog(activeDateKey);
  let totKcal = 0;
  for (const m of lastDayComboMeals) {
    log.diary.unshift({
      meal: m.slot || 'Mittag',
      foodId: m.id,
      name: `👨‍🍳 ${m.name}`,
      kcal: m.sKcal,
      p: m.sP,
      c: m.sC,
      fat: m.sFat,
      f: m.sF
    });
    totKcal += m.sKcal;
  }
  vibrate([25, 30, 25], state.settings?.haptics !== false);
  saveState();
  renderMacroChefModal();
  toastFn(`🎯 Tagesziel-Kombi (+${totKcal} kcal) komplett geloggt!`);
}

export function addMacroChefToShopping(mealId, scale = 1) {
  const meal = SMART_MEAL_IDEAS.find((m) => m.id === mealId);
  if (!meal) return 0;
  const sc = scaleMealIdea(meal, scale);
  let added = 0;
  for (const ing of sc.scaledIngredients) {
    const label = `${ing.name} (${ing.grams}g)`;
    const aisle = classifyShoppingAisle(ing.name, '');
    const exists = state.shoppingList.some((x) => x && x.name.toLowerCase().startsWith(ing.name.toLowerCase()));
    if (!exists) {
      state.shoppingList.unshift({ name: label, aisle, done: false });
      added++;
    }
  }
  saveState();
  toastFn(added > 0 ? `🛒 ${added} Zutaten auf die Einkaufsliste gesetzt!` : 'Alle Zutaten stehen bereits auf der Liste.');
  return added;
}

export function renderMacroChefModal() {
  const fridgeQuery = document.getElementById('mc-fridge-input')?.value || '';
  const { remaining, suggestions, dayCombo } = suggestMealsForRemainingMacros({
    dateKey: activeDateKey,
    fridgeQuery,
    slotFilter: macroChefSlot,
    limit: 6
  });

  ['all', 'Frühstück', 'Mittag', 'Abend', 'Snack'].forEach((s) => {
    const btn = document.getElementById(`mc-slot-${s}`);
    if (btn) btn.className = s === macroChefSlot ? 'py-1 rounded-full accent-bg' : 'py-1 rounded-full text-muted';
  });

  const remBox = document.getElementById('mc-remaining-summary');
  if (remBox) {
    remBox.innerHTML = `
      <div class="surface-soft p-2 rounded-xl text-center"><div class="text-[9px] text-muted font-bold">Offen</div><div class="font-mono font-black text-xs accent-text">${remaining.leftKcal} kcal</div></div>
      <div class="surface-soft p-2 rounded-xl text-center"><div class="text-[9px] text-muted font-bold">Protein</div><div class="font-mono font-black text-xs text-emerald-500">${Math.round(remaining.leftP)}g</div></div>
      <div class="surface-soft p-2 rounded-xl text-center"><div class="text-[9px] text-muted font-bold">Carbs</div><div class="font-mono font-black text-xs text-indigo-500">${Math.round(remaining.leftC)}g</div></div>
      <div class="surface-soft p-2 rounded-xl text-center"><div class="text-[9px] text-muted font-bold">Fett</div><div class="font-mono font-black text-xs text-amber-500">${Math.round(remaining.leftFat)}g</div></div>
    `;
  }

  const comboBox = document.getElementById('mc-combo-box');
  if (comboBox) {
    if (dayCombo) {
      comboBox.classList.remove('hidden');
      comboBox.innerHTML = `<div class="p-3 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 space-y-2 text-xs">
        <div class="flex items-center justify-between gap-2">
          <span class="font-extrabold text-emerald-500">🎯 Perfekte 2-Mahlzeiten-Kombi für heute</span>
          <span class="font-mono text-[10px] font-black">${dayCombo.totalKcal} kcal • P:${dayCombo.totalP}g</span>
        </div>
        <div class="text-[11px] font-semibold">
          ${dayCombo.meals.map((m) => `${escapeHtml(m.slot)}: <b>${escapeHtml(m.name)}</b>`).join(' + ')}
        </div>
        <button type="button" onclick="logMacroChefCombo()" class="w-full py-1.5 rounded-full bg-emerald-500 text-white text-[10px] font-black">+ Kombi komplett loggen</button>
      </div>`;
    } else {
      comboBox.classList.add('hidden');
    }
  }

  const aiBox = document.getElementById('mc-ai-results');
  if (aiBox) {
    if (aiChefBusy) {
      aiBox.innerHTML = `<div class="surface-soft p-3 rounded-2xl text-[11px] text-center font-bold accent-text">✨ Gemini kreiert Rezepte für deine Rest-Makros…</div>`;
      aiBox.classList.remove('hidden');
    } else if (aiChefSuggestions.length > 0) {
      aiBox.classList.remove('hidden');
      aiBox.innerHTML = `<div class="text-[10px] font-bold uppercase text-muted px-1">✨ KI-Vorschläge</div>` +
        aiChefSuggestions.map((r, idx) => `<div class="surface-soft p-3 rounded-2xl border border-purple-400/35 space-y-1.5 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="font-extrabold truncate">✨ ${escapeHtml(r.name)}</span>
            <span class="font-mono text-[10px] font-black accent-text shrink-0">${r.kcal} kcal</span>
          </div>
          <div class="text-[10px] font-mono text-muted">P:${r.p}g • KH:${r.c}g • F:${r.fat}g • ${escapeHtml(r.slot || 'Mittag')}</div>
          <div class="text-[10px] text-muted">${escapeHtml(r.steps || '')}</div>
          <div class="grid grid-cols-2 gap-1.5 pt-0.5">
            <button type="button" onclick="logAiMacroChefRecipe(${idx})" class="py-1.5 rounded-full accent-bg text-[10px] font-extrabold">+ Ins Tagebuch</button>
            <button type="button" onclick="addAiMacroChefToShopping(${idx})" class="py-1.5 rounded-full surface-card border text-[10px] font-extrabold">🛒 Zutaten</button>
          </div>
        </div>`).join('');
    } else {
      aiBox.classList.add('hidden');
      aiBox.innerHTML = '';
    }
  }

  const list = document.getElementById('mc-suggestions-list');
  if (!list) return;
  if (!suggestions.length) {
    list.innerHTML = `<div class="text-xs text-muted text-center py-3">Keine Rezepte in dieser Kategorie gefunden.</div>`;
    return;
  }

  list.innerHTML = suggestions.map((m) => {
    const ingTxt = m.scaledIngredients.map((i) => `${i.name} (${i.grams}g)`).join(', ');
    return `<div class="surface-soft p-3 rounded-2xl space-y-1.5 text-xs border">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="font-extrabold truncate">${escapeHtml(m.name)}${m.scale !== 1 ? ` <span class="text-muted">(${m.scale}×)</span>` : ''}</div>
          <div class="text-[10px] text-muted">${escapeHtml(m.slot)} • ⏱️ ${m.prepMin} Min • ${escapeHtml(m.reason)}</div>
        </div>
        <span class="px-2 py-0.5 rounded-full surface-card font-mono text-[10px] font-black text-emerald-500 shrink-0">${m.fitPct}% Fit</span>
      </div>
      <div class="text-[10px] font-mono font-bold accent-text">${m.sKcal} kcal • P:${m.sP}g • KH:${m.sC}g • Fett:${m.sFat}g</div>
      <div class="text-[10px] text-muted"><b>Zutaten:</b> ${escapeHtml(ingTxt)}</div>
      <div class="text-[10px] text-muted"><b>Kurz-Rezept:</b> ${escapeHtml(m.steps)}</div>
      <div class="grid grid-cols-2 gap-1.5 pt-0.5">
        <button type="button" onclick="logMacroChefMeal('${escapeAttr(m.id)}', ${m.scale})" class="py-1.5 rounded-full accent-bg text-[10px] font-extrabold">+ Ins Tagebuch</button>
        <button type="button" onclick="addMacroChefToShopping('${escapeAttr(m.id)}', ${m.scale})" class="py-1.5 rounded-full surface-card border text-[10px] font-extrabold">🛒 Zutaten</button>
      </div>
    </div>`;
  }).join('');
}

export async function generateAiMacroChefRecipe() {
  const { apiKey, proxyUrl, model, hasCloud } = getAiEndpoint();
  const fridgeQuery = document.getElementById('mc-fridge-input')?.value || '';
  const rem = getRemainingDayMacros(activeDateKey);
  if (!hasCloud || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    const picks = (SMART_MEAL_IDEAS || []).slice(0, 2);
    aiChefSuggestions = picks.map((r) => ({
      name: r.name,
      slot: r.slot || 'Mittag',
      kcal: Math.round(r.kcal || 450),
      p: Number((r.p || 35).toFixed(1)),
      c: Number((r.c || 40).toFixed(1)),
      fat: Number((r.fat || 12).toFixed(1)),
      f: Number((r.f || 5).toFixed(1)),
      ingredients: Array.isArray(r.ingredients) ? r.ingredients.slice(0, 8) : [],
      steps: String(r.steps || 'Schnell & proteinreich zubereiten.').slice(0, 240)
    }));
    renderMacroChefModal();
    toastFn('👨‍🍳 2 passende Smart-Rezepte vorgeschlagen!');
    return;
  }
  aiChefBusy = true;
  renderMacroChefModal();
  try {
    const prompt = `Erstelle genau 2 schnelle, leckere deutsche Fitness-Rezepte passend zu diesen restlichen Tagesmakros: ${rem.leftKcal} kcal, ${rem.leftP}g Protein, ${rem.leftC}g Carbs, ${rem.leftFat}g Fett. Vorhandene Zutaten: ${fridgeQuery || 'beliebig'}. Antworte AUSSCHLIESSLICH als JSON-Array ohne Markdown: [{"name":"","slot":"Mittag","kcal":500,"p":45,"c":45,"fat":12,"f":6,"ingredients":[{"name":"","grams":150}],"steps":"Kurzbeschreibung"}]`;
    const bodyPayload = { contents: [{ parts: [{ text: prompt }] }] };
    const url = proxyUrl
      ? `${proxyUrl.replace(/\/+$/, '')}/ai`
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(proxyUrl ? { model, body: bodyPayload } : bodyPayload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = rawText.match(/\[[\s\S]*\]/);
    if (!match) throw new Error('Kein JSON-Array');
    const parsed = JSON.parse(match[0]);
    aiChefSuggestions = (Array.isArray(parsed) ? parsed : []).slice(0, 2).map((r) => ({
      name: String(r.name || 'KI-Fitness-Rezept').slice(0, 54),
      slot: String(r.slot || 'Mittag'),
      kcal: Math.max(50, Math.round(Number(r.kcal) || 400)),
      p: Math.max(0, Number((Number(r.p) || 0).toFixed(1))),
      c: Math.max(0, Number((Number(r.c) || 0).toFixed(1))),
      fat: Math.max(0, Number((Number(r.fat) || 0).toFixed(1))),
      f: Math.max(0, Number((Number(r.f) || 0).toFixed(1))),
      ingredients: Array.isArray(r.ingredients) ? r.ingredients.slice(0, 8) : [],
      steps: String(r.steps || '').slice(0, 240)
    }));
    toastFn(`✨ ${aiChefSuggestions.length} KI-Rezepte generiert!`);
  } catch {
    toastFn('KI-Rezept-Abfrage fehlgeschlagen – Offline-Rezepte bleiben aktiv.');
  } finally {
    aiChefBusy = false;
    renderMacroChefModal();
  }
}

export function logAiMacroChefRecipe(idx) {
  const r = aiChefSuggestions[idx];
  if (!r) return;
  const log = ensureDayLog(activeDateKey);
  log.diary.unshift({
    meal: r.slot || selectedMealSlot || 'Mittag',
    foodId: 'ai_mc_' + Date.now(),
    name: `✨ ${r.name}`,
    kcal: r.kcal,
    p: r.p,
    c: r.c,
    fat: r.fat,
    f: r.f
  });
  saveState();
  renderMacroChefModal();
  toastFn(`✨ "${r.name}" (+${r.kcal} kcal) geloggt!`);
}

export function addAiMacroChefToShopping(idx) {
  const r = aiChefSuggestions[idx];
  if (!r || !Array.isArray(r.ingredients)) return 0;
  let added = 0;
  for (const ing of r.ingredients) {
    const name = String(ing?.name || '').trim();
    if (!name) continue;
    const grams = Math.round(Number(ing?.grams) || 100);
    const aisle = classifyShoppingAisle(name, '');
    if (!state.shoppingList.some((x) => x && x.name.toLowerCase().startsWith(name.toLowerCase()))) {
      state.shoppingList.unshift({ name: `${name} (${grams}g)`, aisle, done: false });
      added++;
    }
  }
  saveState();
  toastFn(added > 0 ? `🛒 ${added} KI-Zutaten hinzugefügt!` : 'Zutaten stehen bereits auf der Liste.');
  return added;
}

// =========================================================
// APEX GYM v9: WOCHEN-MEAL-PREP-PLANER (Mo–So) & SCHRITTE
// =========================================================
const WEEKDAYS_DE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export function generateWeeklyMealPlan() {
  const goals = state.nutritionGoals || { kcal: 2400, p: 160, c: 260, fat: 75, carbCycling: false, trainingDayBonusKcal: 250 };
  const trainDaysCount = Math.max(1, Math.min(7, Number(state.settings?.weeklyGoalWorkouts) || 4));
  const bySlot = {
    Frühstück: SMART_MEAL_IDEAS.filter((m) => m.slot === 'Frühstück'),
    Mittag: SMART_MEAL_IDEAS.filter((m) => m.slot === 'Mittag'),
    Abend: SMART_MEAL_IDEAS.filter((m) => m.slot === 'Abend'),
    Snack: SMART_MEAL_IDEAS.filter((m) => m.slot === 'Snack')
  };

  const days = WEEKDAYS_DE.map((dayLabel, idx) => {
    const isTrain = idx < trainDaysCount;
    const targetKcal = Math.round(goals.kcal + (goals.carbCycling && isTrain ? (Number(goals.trainingDayBonusKcal) || 250) : 0));
    const meals = [
      bySlot.Frühstück[idx % bySlot.Frühstück.length],
      bySlot.Mittag[idx % bySlot.Mittag.length],
      bySlot.Abend[idx % bySlot.Abend.length],
      bySlot.Snack[(isTrain ? idx : idx + 1) % bySlot.Snack.length]
    ].filter(Boolean);

    const baseKcal = meals.reduce((s, m) => s + (m.kcal || 0), 0) || 1;
    const scale = Math.max(0.75, Math.min(1.4, Number((targetKcal / baseKcal).toFixed(2))));
    const scaledMeals = meals.map((m) => scaleMealIdea(m, scale));

    return {
      day: dayLabel,
      isTrain,
      targetKcal,
      totalKcal: scaledMeals.reduce((s, m) => s + m.sKcal, 0),
      totalP: Number(scaledMeals.reduce((s, m) => s + m.sP, 0).toFixed(1)),
      meals: scaledMeals.map((m) => ({
        id: m.id,
        name: m.name,
        slot: m.slot,
        scale: m.scale,
        kcal: m.sKcal,
        p: m.sP,
        c: m.sC,
        fat: m.sFat,
        f: m.sF,
        ingredients: m.scaledIngredients
      }))
    };
  });

  state.weeklyMealPlan = { generatedAt: Date.now(), days };
  saveState();
  renderWeeklyMealPlanModal();
  toastFn('📅 7-Tage Meal-Prep-Plan erstellt!');
  return state.weeklyMealPlan;
}

export function openMealPrepModal() {
  if (!state.weeklyMealPlan || !Array.isArray(state.weeklyMealPlan.days) || !state.weeklyMealPlan.days.length) {
    generateWeeklyMealPlan();
  } else {
    renderWeeklyMealPlanModal();
  }
  openModal('meal-prep-modal');
}

export function logWeeklyPlanDay(dayIdx) {
  const day = state.weeklyMealPlan?.days?.[dayIdx];
  if (!day || !Array.isArray(day.meals)) return 0;
  const log = ensureDayLog(activeDateKey);
  for (const m of day.meals) {
    log.diary.unshift({
      meal: m.slot || 'Mittag',
      foodId: m.id,
      name: `📅 ${m.name}`,
      kcal: m.kcal,
      p: m.p,
      c: m.c,
      fat: m.fat,
      f: m.f || 0
    });
  }
  vibrate([25], state.settings?.haptics !== false);
  saveState();
  toastFn(`📅 ${day.day}-Plan (${day.totalKcal} kcal, ${day.totalP}g P) geloggt!`);
  return day.meals.length;
}

export function addWeeklyPlanToShoppingList() {
  const days = state.weeklyMealPlan?.days;
  if (!Array.isArray(days) || !days.length) return 0;
  const totals = new Map();
  for (const d of days) {
    for (const m of d.meals || []) {
      for (const ing of m.ingredients || []) {
        const key = String(ing.name || '').trim().toLowerCase();
        if (!key) continue;
        const prev = totals.get(key) || { name: ing.name, grams: 0 };
        prev.grams += Number(ing.grams) || 0;
        totals.set(key, prev);
      }
    }
  }
  let added = 0;
  for (const [, item] of totals.entries()) {
    const qty = item.grams >= 1000 ? `${(item.grams / 1000).toFixed(1)} kg` : `${Math.round(item.grams)} g`;
    const label = `${item.name} (${qty})`;
    const aisle = classifyShoppingAisle(item.name, '');
    const idx = state.shoppingList.findIndex((x) => x && x.name.toLowerCase().startsWith(item.name.toLowerCase()));
    if (idx !== -1) {
      state.shoppingList[idx] = { name: label, aisle, done: false };
    } else {
      state.shoppingList.unshift({ name: label, aisle, done: false });
      added++;
    }
  }
  saveState();
  toastFn(`🛒 Wochen-Einkaufsliste aktualisiert (${totals.size} Zutaten gebündelt)!`);
  return totals.size;
}

export function renderWeeklyMealPlanModal() {
  const box = document.getElementById('mp-days-list');
  if (!box) return;
  const days = state.weeklyMealPlan?.days || [];
  if (!days.length) {
    box.innerHTML = `<div class="text-xs text-muted text-center py-4">Tippe auf „Neu generieren“, um deinen 7-Tage-Plan zu erstellen.</div>`;
    return;
  }
  box.innerHTML = days.map((d, idx) => `<div class="surface-soft p-3 rounded-2xl space-y-1.5 text-xs border">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5">
        <span class="font-black">${escapeHtml(d.day)}</span>
        <span class="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${d.isTrain ? 'bg-amber-500/20 text-amber-500' : 'surface-card text-muted'}">${d.isTrain ? '⚡ Training' : '🛌 Ruhetag'}</span>
      </div>
      <div class="flex items-center gap-1.5">
        <span class="font-mono text-[10px] font-bold accent-text">${d.totalKcal} kcal • P:${d.totalP}g</span>
        <button type="button" onclick="logWeeklyPlanDay(${idx})" class="px-2 py-0.5 rounded-full accent-bg text-[9px] font-extrabold">+ Log</button>
      </div>
    </div>
    <div class="space-y-0.5 text-[10px] text-muted">
      ${d.meals.map((m) => `<div><b>${escapeHtml(m.slot)}:</b> ${escapeHtml(m.name)} <span class="font-mono">(${m.kcal} kcal)</span></div>`).join('')}
    </div>
  </div>`).join('');
}

export function addSteps(delta) {
  const log = ensureDayLog(getTodayKey());
  log.steps = Math.max(0, Math.min(60000, (Number(log.steps) || 0) + (Number(delta) || 0)));
  vibrate([12], state.settings?.haptics !== false);
  saveState();
}

export function setStepsManual(val) {
  const log = ensureDayLog(getTodayKey());
  const n = Math.max(0, Math.min(60000, Math.round(Number(val) || 0)));
  log.steps = n;
  saveState();
  toastFn(`👟 ${n.toLocaleString('de-DE')} Schritte gespeichert (~${Math.round(n * 0.04)} kcal).`);
}

// =========================================================
// APEX GYM v10: SELBSTKALIBRIERENDER TDEE-RECHNER (Point 1)
// =========================================================
export function computeAdaptiveTdee(days = 14) {
  const curW = (Array.isArray(state.weightLogs) && state.weightLogs.length
    ? Number(state.weightLogs[state.weightLogs.length - 1])
    : 78) || 78;
  const kfa = computeBodyFatValue(state.bodyStats);
  const leanMass = Math.max(30, curW * (1 - kfa / 100));
  const goals = state.nutritionGoals || { kcal: 2400, p: 160, c: 260, fat: 75, goalMode: 'maintain', activity: 1.55 };
  const act = Number(goals.activity) || 1.55;
  const bmr = 370 + 21.6 * leanMass;
  const baselineTdee = Math.round(bmr * act);

  const todayKey = getTodayKey();
  const keys = getLastNDaysKeys(todayKey, days);
  const loggedKcalVals = keys
    .map((k) => Math.round(getDayTotals(k).kcal))
    .filter((v) => v >= 500);
  const loggedDaysCount = loggedKcalVals.length;
  const avgKcal = loggedDaysCount > 0
    ? Math.round(loggedKcalVals.reduce((a, b) => a + b, 0) / loggedDaysCount)
    : 0;

  let weightDeltaKg = 0;
  let spanDays = 0;
  const cutoff28 = parseDateKey(todayKey);
  cutoff28.setDate(cutoff28.getDate() - 28);
  const cutoff28Key = formatLocalDateKey(cutoff28);

  const datedEntries = (Array.isArray(state.weightEntries) ? state.weightEntries : [])
    .filter((e) => e && e.date && Number.isFinite(Number(e.w)) && e.date >= cutoff28Key)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (datedEntries.length >= 2) {
    const mid = Math.max(1, Math.floor(datedEntries.length / 2));
    const firstHalf = datedEntries.slice(0, mid);
    const secondHalf = datedEntries.slice(datedEntries.length - mid);
    const avg1 = firstHalf.reduce((s, e) => s + Number(e.w), 0) / firstHalf.length;
    const avg2 = secondHalf.reduce((s, e) => s + Number(e.w), 0) / secondHalf.length;
    weightDeltaKg = avg2 - avg1;
    const d1 = parseDateKey(datedEntries[0].date).getTime();
    const d2 = parseDateKey(datedEntries[datedEntries.length - 1].date).getTime();
    spanDays = Math.max(3, Math.round((d2 - d1) / 86400000));
  } else if (Array.isArray(state.weightLogs) && state.weightLogs.length >= 2) {
    weightDeltaKg = Number(state.weightLogs[state.weightLogs.length - 1]) - Number(state.weightLogs[0]);
    spanDays = Math.max(7, Math.min(14, (state.weightLogs.length - 1) * 3));
  }

  let mode = 'baseline';
  let confidence = 'low';
  let estimatedTdee = Math.round(baselineTdee / 10) * 10;

  if (loggedDaysCount >= 3 && spanDays >= 3) {
    const dailyImbalance = (weightDeltaKg * 7700) / spanDays;
    const rawTdee = Math.round(avgKcal - dailyImbalance);
    const clamped = Math.max(
      1200,
      Math.min(4800, Math.max(baselineTdee - 650, Math.min(baselineTdee + 650, rawTdee)))
    );
    estimatedTdee = Math.round(clamped / 10) * 10;
    mode = 'calibrated';
    confidence = (loggedDaysCount >= 7 && spanDays >= 7) ? 'high' : 'medium';
  }

  const goalMode = goals.goalMode || 'maintain';
  const adj = goalMode === 'cut' ? -400 : goalMode === 'bulk' ? 280 : 0;
  const recommendedKcal = Math.max(1300, Math.round((estimatedTdee + adj) / 10) * 10);
  const recommendedP = Math.round(curW * (goalMode === 'cut' ? 2.2 : 2.0));
  const recommendedFat = Math.round(curW * 0.85);
  const recommendedC = Math.round(Math.max(200, recommendedKcal - recommendedP * 4 - recommendedFat * 9) / 4);
  const currentGoalKcal = Number(goals.kcal) || 2400;
  const kcalDiff = recommendedKcal - currentGoalKcal;

  const deltaRounded = Number(weightDeltaKg.toFixed(2));
  const deltaStr = `${deltaRounded > 0 ? '+' : ''}${deltaRounded.toFixed(1)} kg`;
  const summaryText = mode === 'calibrated'
    ? `Ø ${avgKcal.toLocaleString('de-DE')} kcal über ${loggedDaysCount} Tage bei ${deltaStr} Trend (${spanDays}T) → dein echter Verbrauch liegt bei ~${estimatedTdee.toLocaleString('de-DE')} kcal.`
    : `Basis-Formel (${curW} kg, ${kfa.toFixed(1)}% KFA). Tracke mind. 3 Tage Kalorien + Gewicht, dann kalibriert sich dein echter Verbrauch automatisch!`;

  return {
    mode,
    confidence,
    loggedDaysCount,
    avgKcal,
    weightDeltaKg: deltaRounded,
    spanDays,
    estimatedTdee,
    recommendedKcal,
    recommendedP,
    recommendedC,
    recommendedFat,
    currentGoalKcal,
    kcalDiff,
    summaryText
  };
}

export function applyCalibratedTdee() {
  const res = computeAdaptiveTdee(14);
  if (!state.nutritionGoals) state.nutritionGoals = {};
  state.nutritionGoals.kcal = res.recommendedKcal;
  state.nutritionGoals.p = res.recommendedP;
  state.nutritionGoals.c = res.recommendedC;
  state.nutritionGoals.fat = res.recommendedFat;
  vibrate([20], state.settings?.haptics !== false);
  saveState();
  toastFn(`🧠 Ziel auf ${res.recommendedKcal} kcal kalibriert (TDEE ~${res.estimatedTdee} kcal)!`);
  return res;
}

export function renderTdeeCalibratorCard() {
  const card = document.getElementById('tdee-calibrator-card');
  if (!card) return;
  const res = computeAdaptiveTdee(14);
  const badgeText = res.mode === 'calibrated'
    ? (res.confidence === 'high' ? 'Kalibriert • Hoch' : 'Kalibriert • Mittel')
    : 'Basis-Formel';
  const badgeCls = res.mode === 'calibrated'
    ? (res.confidence === 'high' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500')
    : 'surface-soft text-muted';
  const trendStr = `${res.weightDeltaKg > 0 ? '+' : ''}${res.weightDeltaKg.toFixed(1)} kg`;
  const diffStr = res.kcalDiff === 0
    ? 'bereits optimal'
    : `${res.kcalDiff > 0 ? '+' : ''}${res.kcalDiff} kcal vs. aktuell`;

  card.innerHTML = `<div class="flex items-center justify-between gap-2">
    <div>
      <div class="text-[10px] font-bold uppercase tracking-wider text-muted">Adaptive Kalorien (14 Tage)</div>
      <h3 class="text-sm font-black">🧠 Echter Verbrauch (TDEE)</h3>
    </div>
    <span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${badgeCls}">${escapeHtml(badgeText)}</span>
  </div>
  <div class="grid grid-cols-3 gap-1.5 text-center text-[10px]">
    <div class="surface-soft p-2 rounded-2xl"><div class="text-muted font-bold">Ø Zufuhr</div><div class="font-mono font-black text-xs mt-0.5">${res.avgKcal > 0 ? res.avgKcal.toLocaleString('de-DE') : '—'}</div></div>
    <div class="surface-soft p-2 rounded-2xl"><div class="text-muted font-bold">Trend</div><div class="font-mono font-black text-xs mt-0.5">${escapeHtml(trendStr)}</div></div>
    <div class="surface-soft p-2 rounded-2xl"><div class="text-muted font-bold">Echter TDEE</div><div class="font-mono font-black text-xs mt-0.5 accent-text">${res.estimatedTdee.toLocaleString('de-DE')}</div></div>
  </div>
  <p class="text-[11px] text-muted leading-snug">${escapeHtml(res.summaryText)}</p>
  <div class="flex items-center justify-between gap-2 surface-soft px-3 py-2 rounded-2xl text-[11px]">
    <span class="font-bold">Empfohlen: <b class="font-mono accent-text">${res.recommendedKcal} kcal</b></span>
    <span class="text-[10px] font-mono text-muted">${escapeHtml(diffStr)}</span>
  </div>
  <button type="button" onclick="applyCalibratedTdee()" class="w-full py-2 rounded-full accent-bg text-[11px] font-extrabold">✨ Ziel automatisch anpassen (${res.recommendedKcal} kcal)</button>`;
}
