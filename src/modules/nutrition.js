import { FOODS_DB, FOOD_CATEGORIES, classifyShoppingAisle, getNaturalPortions } from '../data/catalog.js';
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

let toastFn = () => {};
let hasActiveWorkoutFn = () => false;
let scannedPhotoResult = null;

let activeDateKey = getTodayKey();
let lastKnownTodayKey = getTodayKey();
let onlineFoods = [];
let selectedFood = FOODS_DB[0];
let selectedFoodCat = 'Alle';
let selectedMealSlot = 'Frühstück';
let currentDisplayedFoods = [];
let weeklyChartMetric = 'kcal';
let customFoodTab = 'food';
let recipeDraftIngredients = [];

let html5QrScanner = null;
let scannerActive = false;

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
  return [...(state.customFoods || []), ...FOODS_DB];
}

export function getAllFoods() {
  return [...onlineFoods, ...(state.customFoods || []), ...FOODS_DB];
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
}

export function jumpNutritionToday() {
  activeDateKey = getTodayKey();
  ensureDayLog(activeDateKey);
  renderDiaryAndShopping();
  renderSupplements();
  renderSavedMeals();
  renderWeeklyNutritionChart();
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
  if (selectedFood?.id === foodId) selectedFood = FOODS_DB[0];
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
    let emptyMsg = 'Lokal nicht gefunden – tippe oben auf <b>Online</b> oder <b>📷 Scannen</b>!';
    if (!q && selectedFoodCat === '★ Favoriten') emptyMsg = 'Noch keine Favoriten – tippe auf ☆ neben einem Lebensmittel.';
    if (!q && selectedFoodCat === '🕒 Zuletzt') emptyMsg = 'Noch nichts geloggt – deine letzten Lebensmittel erscheinen hier.';
    if (!q && selectedFoodCat === '🥣 Eigene & Rezepte') emptyMsg = 'Noch keine eigenen Lebensmittel – tippe oben auf <b>+ Rezept</b>.';
    box.innerHTML = `<div class="text-xs text-muted text-center py-3">${emptyMsg}</div>`;
    return;
  }

  box.innerHTML = currentDisplayedFoods
    .map((f, idx) => {
      const isFav = favSet.has(f.id);
      const isCustom = String(f.id || '').startsWith('custom_') || String(f.id || '').startsWith('recipe_');
      const badge = f.isRecipe ? `<span class="text-[9px] px-1.5 py-0.5 rounded-full bg-indigo-500/20 accent-text font-extrabold mr-1">Rezept</span>` : '';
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

export async function searchFoodOnline() {
  const q = (document.getElementById('food-search')?.value || '').trim();
  if (!q) return toastFn('Bitte zuerst ein Lebensmittel eingeben.');
  const st = document.getElementById('food-online-status');
  if (st) st.textContent = 'Suche online (OpenFoodFacts DE)...';
  const fetchOFF = async (host) => {
    const res = await fetch(
      `https://${host}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=12`
    );
    const data = await res.json();
    return (data.products || [])
      .filter((p) => p.product_name && p.nutriments)
      .map((p, i) => ({
        id: 'off_' + Date.now() + '_' + i,
        cat: 'Online',
        name: `${String(p.product_name).slice(0, 34)} (Online)`,
        kcal: Math.round(Number(p.nutriments['energy-kcal_100g'] || p.nutriments['energy-kcal'] || 0)),
        p: Number(Number(p.nutriments.proteins_100g || 0).toFixed(1)),
        c: Number(Number(p.nutriments.carbohydrates_100g || 0).toFixed(1)),
        fat: Number(Number(p.nutriments.fat_100g || 0).toFixed(1)),
        f: Number(Number(p.nutriments.fiber_100g || 0).toFixed(1))
      }))
      .filter((x) => x.kcal > 0 || x.p > 0 || x.c > 0);
  };
  try {
    let parsed = await fetchOFF('de.openfoodfacts.org');
    if (!parsed.length) parsed = await fetchOFF('world.openfoodfacts.org');
    onlineFoods = [...parsed, ...onlineFoods].slice(0, 30);
    renderFoodList();
    if (parsed.length) selectFood(parsed[0].id);
    if (st) st.textContent = `${parsed.length} Online-Treffer`;
    if (!parsed.length) toastFn('Online leider keine Treffer gefunden.');
  } catch (e) {
    if (st) st.textContent = 'Offline • 135+ lokale Lebensmittel aktiv';
    toastFn('Online-Suche aktuell blockiert/offline.');
  }
}

export function selectFood(id) {
  selectedFood = getAllFoods().find((f) => f.id === id) || FOODS_DB[0];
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

// KI Foto-Scanner (Gemini Vision)
export function openFoodPhotoModal() {
  scannedPhotoResult = null;
  const hasKey = Boolean(integrations?.ai?.apiKey && integrations.ai.apiKey.trim());
  document.getElementById('fp-no-key-hint')?.classList.toggle('hidden', hasKey);
  document.getElementById('fp-result-box')?.classList.add('hidden');
  document.getElementById('fp-preview')?.classList.add('hidden');
  const st = document.getElementById('fp-status');
  if (st) st.textContent = hasKey ? 'Foto aufnehmen oder auswählen – Gemini schätzt die Makros.' : 'Kein Gemini API-Key hinterlegt.';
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

  const apiKey = (integrations?.ai?.apiKey || '').trim();
  if (!apiKey) {
    document.getElementById('fp-no-key-hint')?.classList.remove('hidden');
    if (st) st.textContent = 'Bitte erst deinen Gemini API-Key in den Einstellungen eintragen.';
    return;
  }

  if (st) st.textContent = '🤖 Gemini Vision analysiert deine Mahlzeit...';
  try {
    const model = integrations?.ai?.model || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const prompt = 'Analysiere das Essen auf diesem Foto und schätze realistisch Portionsgröße und Makronährstoffe. Antworte AUSSCHLIESSLICH als JSON ohne Markdown: {"name":"Gerichtname","grams":350,"kcal":520,"p":32,"c":55,"fat":18,"f":6,"items":["Zutat 1","Zutat 2"]}';
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: 'image/jpeg', data: imgData.base64 } }
            ]
          }
        ]
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Kein JSON in Antwort');
    const parsed = JSON.parse(jsonMatch[0]);
    scannedPhotoResult = {
      name: String(parsed.name || 'Foto-Mahlzeit').slice(0, 48),
      grams: Math.max(10, Math.round(Number(parsed.grams) || 300)),
      kcal: Math.max(0, Math.round(Number(parsed.kcal) || 0)),
      p: Math.max(0, Number((Number(parsed.p) || 0).toFixed(1))),
      c: Math.max(0, Number((Number(parsed.c) || 0).toFixed(1))),
      fat: Math.max(0, Number((Number(parsed.fat) || 0).toFixed(1))),
      f: Math.max(0, Number((Number(parsed.f) || 0).toFixed(1))),
      items: Array.isArray(parsed.items) ? parsed.items.slice(0, 8).map(String) : []
    };
    const setT = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    setT('fp-res-name', scannedPhotoResult.name);
    setT('fp-res-grams', `${scannedPhotoResult.grams} g`);
    setT('fp-res-macros', `${scannedPhotoResult.kcal} kcal • P:${scannedPhotoResult.p}g • KH:${scannedPhotoResult.c}g • F:${scannedPhotoResult.fat}g`);
    setT('fp-res-items', scannedPhotoResult.items.length ? `Erkannt: ${scannedPhotoResult.items.join(', ')}` : '');
    if (resBox) resBox.classList.remove('hidden');
    if (st) st.textContent = '✓ Analyse abgeschlossen! Jetzt prüfen & loggen.';
  } catch (err) {
    if (st) st.textContent = 'Fehler bei der Foto-Analyse (API-Key oder Internet prüfen).';
    toastFn('Foto-Analyse fehlgeschlagen.');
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
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(ean)}.json`);
    const data = await res.json();
    if (data && data.status === 1 && data.product) {
      const p = data.product;
      const n = p.nutriments || {};
      const item = {
        id: 'ean_' + ean,
        cat: 'Online',
        name: String(p.product_name || p.brands || `Produkt ${ean}`).slice(0, 36),
        kcal: Math.round(Number(n['energy-kcal_100g'] || n['energy-kcal'] || 0)),
        p: Number(Number(n.proteins_100g || 0).toFixed(1)),
        c: Number(Number(n.carbohydrates_100g || 0).toFixed(1)),
        fat: Number(Number(n.fat_100g || 0).toFixed(1)),
        f: Number(Number(n.fiber_100g || 0).toFixed(1))
      };
      onlineFoods = [item, ...onlineFoods.filter((x) => x.id !== item.id)].slice(0, 30);
      selectFood(item.id);
      renderFoodList();
      if (resBox) {
        resBox.innerHTML = `
          <div class="font-extrabold">${escapeHtml(item.name)}</div>
          <div class="font-mono text-[11px] text-muted">${item.kcal} kcal • P:${item.p}g • KH:${item.c}g • Fett:${item.fat}g (pro 100g)</div>
          <button type="button" onclick="closeBarcodeScanner();showToast('Produkt in den Rechner geladen!')" class="w-full py-2 rounded-full accent-bg text-xs font-extrabold mt-1">Übernehmen & schließen</button>
        `;
      }
    } else if (resBox) {
      resBox.innerHTML = `<div class="text-center text-rose-400 font-bold">Kein Produkt zu EAN ${escapeHtml(ean)} gefunden.</div>`;
    }
  } catch (e) {
    if (resBox) resBox.innerHTML = `<div class="text-center text-rose-400 font-bold">Online-Abfrage fehlgeschlagen.</div>`;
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
