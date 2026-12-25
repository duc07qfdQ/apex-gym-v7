import {
  DEFAULT_REST_BY_GROUP,
  EXERCISE_ALTS,
  EXERCISE_CATALOG,
  MOBILITY_STEPS,
  PLATE_COLORS,
  PRESET_PLANS,
  getExerciseGuide,
  inferExerciseTrackingMode
} from '../data/catalog.js';
import { addMuscleLoad, persistStateOnly, saveState, state } from '../state/store.js';
import {
  acquireWakeLock,
  calcEpley1RM,
  calculateBarbellPlates,
  computeBodyFatValue,
  decodeSharePlan,
  encodeSharePlan,
  escapeAttr,
  escapeHtml,
  formatDateLabel,
  formatLocalDateKey,
  formatVolume,
  formatWeight,
  getTodayKey,
  normalizeExName,
  playBeep,
  releaseWakeLock,
  setWakeLockStatusListener,
  vibrate
} from '../utils/helpers.js';
import { closeModal, isModalOpen, openModal } from './modals.js';

let toastFn = () => {};
let switchTabFn = () => {};
let onHeatmapChanged = () => {};

function notifyHeatmapChanged() {
  try { onHeatmapChanged(); } catch {}
}

function getUnit() {
  return state.settings?.weightUnit === 'lb' ? 'lb' : 'kg';
}

let editingTemplateId = null;
let draftExercises = [];
let activeSession = null;
let activeAddExOpen = false;
let fmEx = 0;
let fmSet = 0;
let fmRestSec = 0;
let fmRestInt = null;
let mobIdx = 0;
let mobSec = 60;
let mobInt = null;
let expandedHistoryIds = new Set();
let lastSummaryText = '';
let lastSummaryRecord = null;
let selectedProgressEx = '';
let bodyHistoryMetric = 'kfa';

const SET_TYPE_CYCLE = ['N', 'W', 'D', 'F'];
const RPE_CYCLE = [null, 6, 7, 8, 9, 10];
const REST_PRESETS = [60, 90, 120, 150, 180];
const MODE_CYCLE = ['weight', 'bodyweight', 'time'];

export function getLastSummaryRecord() {
  return lastSummaryRecord || (state.workoutHistory || [])[0] || null;
}

function getExMode(ex) {
  return ex?.mode || inferExerciseTrackingMode(ex?.name || '');
}

function getExRestSec(ex) {
  if (Number.isFinite(Number(ex?.restSec)) && Number(ex.restSec) > 0) return Number(ex.restSec);
  const saved = state.exerciseRestSec?.[normalizeExName(ex?.name || '')];
  if (Number.isFinite(Number(saved)) && Number(saved) > 0) return Number(saved);
  return DEFAULT_REST_BY_GROUP[ex?.group] || 90;
}

function formatRestShort(sec) {
  const s = Math.max(15, Number(sec) || 90);
  if (s >= 60 && s % 60 === 0) return `${s / 60}m`;
  return `${s}s`;
}

function getLatestBodyWeight() {
  const logs = state.weightLogs || [];
  return logs.length ? (Number(logs[logs.length - 1]) || 78) : 78;
}
let activeSessionListener = () => {};

export function configureTraining({ showToast, switchTab, onActiveSessionChange, onHeatmapChanged: hmCb }) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof switchTab === 'function') switchTabFn = switchTab;
  if (typeof onActiveSessionChange === 'function') activeSessionListener = onActiveSessionChange;
  if (typeof hmCb === 'function') onHeatmapChanged = hmCb;
  setWakeLockStatusListener((active) => {
    const badge = document.getElementById('fm-wakelock-badge');
    if (badge) {
      badge.classList.toggle('hidden', !active);
      badge.textContent = '🔆 Display aktiv';
    }
  });
}

export function getActiveSessionMeta() {
  if (!activeSession) return null;
  const elapsedMin = Math.max(0, Math.floor((Date.now() - (activeSession.startedAt || Date.now())) / 60000));
  return { name: activeSession.name, startedAt: activeSession.startedAt, elapsedMin };
}

export function inferMuscleGroup(exName) {
  const q = String(exName || '').trim().toLowerCase();
  const exact = EXERCISE_CATALOG.find((e) => e.name.toLowerCase() === q);
  if (exact) return exact.group;
  const partial = EXERCISE_CATALOG.find(
    (e) => e.name.toLowerCase().includes(q) || q.includes(e.name.toLowerCase().split(' (')[0])
  );
  if (partial) return partial.group;
  if (q.includes('brust') || q.includes('bank') || q.includes('liegestütz') || q.includes('dip')) return 'Brust';
  if (q.includes('rücken') || q.includes('lat') || q.includes('klimm') || q.includes('ruder')) return 'Lat / Rücken';
  if (q.includes('schulter') || q.includes('seitheben')) return 'Vordere Schulter';
  if (q.includes('bizeps') || q.includes('curl')) return 'Bizeps';
  if (q.includes('trizeps') || q.includes('skull')) return 'Trizeps';
  if (q.includes('bauch') || q.includes('plank') || q.includes('crunch') || q.includes('pilates')) return 'Core / Bauch';
  if (q.includes('bein') || q.includes('kniebeug') || q.includes('squat') || q.includes('lauf')) return 'Quadrizeps';
  if (q.includes('po') || q.includes('glute') || q.includes('hip')) return 'Glutes / Po';
  if (q.includes('wade')) return 'Waden';
  return 'Core / Bauch';
}

export function mapGroupToHeatmapKey(g) {
  const map = { Schultern: 'Vordere Schulter', Rücken: 'Lat / Rücken', Beine: 'Quadrizeps' };
  return map[g] || g || 'Brust';
}

function formatSetTypeBadge(type, idx) {
  if (type === 'W') return { label: 'W', cls: 'bg-amber-500/20 text-amber-400 border-amber-400/40' };
  if (type === 'D') return { label: 'D', cls: 'bg-sky-500/20 text-sky-400 border-sky-400/40' };
  if (type === 'F') return { label: 'F', cls: 'bg-rose-500/20 text-rose-400 border-rose-400/40' };
  return { label: `#${idx + 1}`, cls: 'surface-soft text-muted border-transparent' };
}

export function calcSetKcal(setObj, mode = 'weight') {
  const w = Number(setObj?.w) || 0;
  const r = Number(setObj?.r) || 8;
  const mult = setObj?.type === 'W' ? 0.65 : setObj?.type === 'F' ? 1.25 : setObj?.type === 'D' ? 1.2 : 1.0;
  if (mode === 'time') {
    return Math.max(8, Math.round(Math.max(15, r) * 0.14 * mult));
  }
  if (mode === 'bodyweight') {
    const effW = Math.max(20, getLatestBodyWeight() * 0.6 + w);
    return Math.max(6, Math.round((8 + r * 0.45 + effW * 0.06) * mult));
  }
  return Math.max(6, Math.round((8 + r * 0.45 + w * 0.08) * mult));
}

export function cycleExerciseMode(eIdx) {
  const ex = activeSession?.exercises?.[eIdx];
  if (!ex) return;
  const cur = getExMode(ex);
  const next = MODE_CYCLE[(MODE_CYCLE.indexOf(cur) + 1) % MODE_CYCLE.length];
  ex.mode = next;
  if (next === 'time') {
    ex.sets.forEach((s) => {
      if ((Number(s.r) || 0) < 15) s.r = 45;
    });
  }
  renderActiveWorkout();
  if (isModalOpen('focus-mode-modal')) renderFocusMode();
  const labels = { weight: '🏋️ Gewicht × Wdh', bodyweight: '🤸 Körpergewicht (+kg)', time: '⏱️ Zeit (Sekunden)' };
  toastFn(`${ex.name}: ${labels[next]}`);
}

export function cycleExerciseRest(eIdx) {
  const ex = activeSession?.exercises?.[eIdx];
  if (!ex) return;
  const cur = getExRestSec(ex);
  const idx = REST_PRESETS.indexOf(cur);
  const next = REST_PRESETS[(idx + 1) % REST_PRESETS.length];
  ex.restSec = next;
  if (!state.exerciseRestSec) state.exerciseRestSec = {};
  state.exerciseRestSec[normalizeExName(ex.name)] = next;
  persistStateOnly();
  renderActiveWorkout();
  if (isModalOpen('focus-mode-modal')) renderFocusMode();
  toastFn(`⏱️ Pause für ${ex.name}: ${next}s`);
}

export function cycleFocusRestPreset() {
  cycleExerciseRest(fmEx);
}

/**
 * Erzeugt 2–3 sinnvolle Aufwärmsätze (gerundet auf 2,5 kg) vor dem ersten Arbeitssatz.
 */
export function generateWarmupSets(eIdx) {
  const ex = activeSession?.exercises?.[eIdx];
  if (!ex) return 0;
  if (getExMode(ex) !== 'weight') {
    toastFn('Warmup-Generator ist für Gewichtsübungen gedacht.');
    return 0;
  }
  if (ex.sets.some((s) => s.type === 'W')) {
    toastFn('Aufwärmsätze sind bereits vorhanden.');
    return 0;
  }
  const firstWork = ex.sets.find((s) => s.type !== 'W' && (Number(s.w) || 0) > 0);
  const workW = Number(firstWork?.w) || 0;
  if (workW < 25) {
    toastFn('Arbeitsgewicht ≥ 25 kg nötig für Auto-Warmup.');
    return 0;
  }
  const round25 = (val) => Math.max(0, Math.round(val / 2.5) * 2.5);
  const plan = workW >= 60
    ? [
        { w: round25(workW * 0.5), r: 8, type: 'W', done: false, isPR: false },
        { w: round25(workW * 0.7), r: 5, type: 'W', done: false, isPR: false },
        { w: round25(workW * 0.85), r: 2, type: 'W', done: false, isPR: false }
      ]
    : [
        { w: round25(workW * 0.5), r: 8, type: 'W', done: false, isPR: false },
        { w: round25(workW * 0.75), r: 5, type: 'W', done: false, isPR: false }
      ];
  ex.sets.unshift(...plan);
  if (fmEx === eIdx) fmSet = 0;
  renderActiveWorkout();
  if (isModalOpen('focus-mode-modal')) renderFocusMode();
  toastFn(`🔥 ${plan.length} Aufwärmsätze für ${ex.name} erstellt!`);
  return plan.length;
}

// Progressive Overload: Letztes Mal & PR-Erkennung
export function getLastPerformance(exName) {
  const key = normalizeExName(exName);
  const history = Array.isArray(state.workoutHistory) ? state.workoutHistory : [];
  for (const session of history) {
    const found = (session.exercises || []).find((ex) => normalizeExName(ex.name) === key);
    if (found && Array.isArray(found.sets) && found.sets.length > 0) {
      return {
        date: session.date,
        sets: found.sets,
        note: state.exerciseNotes?.[key] || found.note || ''
      };
    }
  }
  return null;
}

export function checkSetIsPR(exName, weight, reps) {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r <= 0) return { isPR: false, isWeightPR: false, is1RMPR: false, est1RM: 0 };
  const key = normalizeExName(exName);
  const existing = state.exercisePRs?.[key];
  const est1RM = Number(calcEpley1RM(w, r).toFixed(1));
  if (!existing) {
    return { isPR: true, isWeightPR: true, is1RMPR: true, est1RM };
  }
  const isWeightPR = w > (Number(existing.bestWeight) || 0);
  const is1RMPR = est1RM > (Number(existing.best1RM) || 0) + 0.1;
  return { isPR: isWeightPR || is1RMPR, isWeightPR, is1RMPR, est1RM };
}

function recordPRIfBetter(exName, weight, reps, dateKey = getTodayKey()) {
  const check = checkSetIsPR(exName, weight, reps);
  if (!check.isPR) return false;
  const key = normalizeExName(exName);
  const prev = state.exercisePRs?.[key] || { bestWeight: 0, best1RM: 0, date: dateKey, reps: 0 };
  if (!state.exercisePRs) state.exercisePRs = {};
  state.exercisePRs[key] = {
    name: exName,
    bestWeight: Math.max(Number(prev.bestWeight) || 0, Number(weight) || 0),
    best1RM: Math.max(Number(prev.best1RM) || 0, check.est1RM),
    reps: check.isWeightPR ? Number(reps) || 0 : prev.reps,
    date: dateKey
  };
  return true;
}

function refreshSessionPRFlags(ex) {
  const key = normalizeExName(ex.name);
  const basePR = state.exercisePRs?.[key];
  let bestW = Number(basePR?.bestWeight) || 0;
  let best1RM = Number(basePR?.best1RM) || 0;
  ex.sets.forEach((s) => {
    const w = Number(s.w) || 0;
    const r = Number(s.r) || 0;
    const est = Number(calcEpley1RM(w, r).toFixed(1));
    if (s.done && w > 0 && r > 0 && (w > bestW || est > best1RM + 0.1)) {
      s.isPR = true;
      bestW = Math.max(bestW, w);
      best1RM = Math.max(best1RM, est);
    } else if (!s.done) {
      s.isPR = false;
    }
  });
}

// Templates CRUD
export function renderTemplates() {
  const templates = state.templates || [];
  const homeHtml = templates
    .map((t, idx) => {
      const exCount = (t.exercises || []).length;
      const estKcal = (t.exercises || []).reduce((sum, ex) => sum + (ex.sets || []).length * 14, 0);
      return `<div class="surface-soft p-3.5 rounded-[22px] flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-xs font-extrabold truncate">${escapeHtml(t.name)}</div>
          <div class="text-[10px] text-muted">${exCount} Übungen • 🔥 ~${estKcal} kcal</div>
        </div>
        <button type="button" onclick="startWorkoutByIdx(${idx})" class="px-3.5 py-1.5 rounded-full accent-bg text-[11px] font-extrabold shrink-0">Start</button>
      </div>`;
    })
    .join('');

  const trainingHtml = templates
    .map((t, idx) => {
      const exCount = (t.exercises || []).length;
      const estKcal = (t.exercises || []).reduce((sum, ex) => sum + (ex.sets || []).length * 14, 0);
      return `<div class="surface-soft p-3.5 rounded-[22px] flex items-center justify-between gap-2">
        <div class="min-w-0 flex-1">
          <div class="text-xs font-extrabold truncate">${escapeHtml(t.name)}</div>
          <div class="text-[10px] text-muted">${exCount} Übungen • 🔥 ~${estKcal} kcal</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" onclick="openPlanShareModal(${idx})" aria-label="Plan teilen" title="Teilen" class="w-8 h-8 rounded-full surface-card border text-xs flex items-center justify-center active:scale-95">🔗</button>
          <button type="button" onclick="openEditWorkoutModal(${idx})" aria-label="Plan bearbeiten" title="Bearbeiten" class="w-8 h-8 rounded-full surface-card border text-xs flex items-center justify-center active:scale-95">✏️</button>
          <button type="button" onclick="deleteTemplateByIdx(${idx})" aria-label="Plan löschen" title="Löschen" class="w-8 h-8 rounded-full surface-card border text-xs text-rose-500 flex items-center justify-center active:scale-95">🗑️</button>
          <button type="button" onclick="startWorkoutByIdx(${idx})" class="px-3 py-1.5 rounded-full accent-bg text-[11px] font-extrabold">Start</button>
        </div>
      </div>`;
    })
    .join('');

  const hEl = document.getElementById('home-templates-list');
  const tEl = document.getElementById('training-templates-list');
  if (hEl) hEl.innerHTML = homeHtml || `<div class="text-xs text-muted text-center py-2">Noch keine Pläne vorhanden.</div>`;
  if (tEl) tEl.innerHTML = trainingHtml || `<div class="text-xs text-muted text-center py-2">Erstelle dein erstes Workout oben rechts.</div>`;
}

export function deleteTemplateByIdx(idx) {
  const tpl = (state.templates || [])[idx];
  if (!tpl) return;
  const removed = JSON.parse(JSON.stringify(tpl));
  state.templates.splice(idx, 1);
  saveState();
  toastFn(`Plan "${removed.name}" gelöscht.`, () => {
    state.templates.splice(Math.min(idx, state.templates.length), 0, removed);
    saveState();
    toastFn(`↩ Plan "${removed.name}" wiederhergestellt.`);
  });
}

// Plan-Sharing per Code (APEX1:...) & Link (?plan=...)
export function openPlanShareModal(idx) {
  const tpl = (state.templates || [])[idx];
  if (!tpl) return;
  try {
    const code = encodeSharePlan(tpl);
    const url = typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?plan=${encodeURIComponent(code)}`
      : `?plan=${encodeURIComponent(code)}`;
    document.getElementById('ps-export-section')?.classList.remove('hidden');
    const nameEl = document.getElementById('ps-plan-name');
    if (nameEl) nameEl.textContent = tpl.name;
    const codeEl = document.getElementById('ps-code-out');
    if (codeEl) codeEl.value = code;
    const linkEl = document.getElementById('ps-link-out');
    if (linkEl) linkEl.value = url;
    const impIn = document.getElementById('ps-import-input');
    if (impIn) impIn.value = '';
    openModal('plan-share-modal');
  } catch (e) {
    toastFn('Plan konnte nicht kodiert werden.');
  }
}

export function openPlanImportModal() {
  document.getElementById('ps-export-section')?.classList.add('hidden');
  const impIn = document.getElementById('ps-import-input');
  if (impIn) impIn.value = '';
  openModal('plan-share-modal');
}

export async function copySharedPlanCode() {
  const val = document.getElementById('ps-code-out')?.value || '';
  if (!val) return;
  try {
    await navigator.clipboard.writeText(val);
    toastFn('📋 Plan-Code kopiert!');
  } catch {
    toastFn('Bitte Code manuell kopieren.');
  }
}

export async function copySharedPlanLink() {
  const val = document.getElementById('ps-link-out')?.value || '';
  if (!val) return;
  try {
    await navigator.clipboard.writeText(val);
    toastFn('🔗 Share-Link kopiert!');
  } catch {
    toastFn('Bitte Link manuell kopieren.');
  }
}

export function importSharedPlanFromInput() {
  const raw = document.getElementById('ps-import-input')?.value || '';
  try {
    const plan = decodeSharePlan(raw);
    if (!Array.isArray(state.templates)) state.templates = [];
    state.templates.unshift({
      id: 'shared_' + Date.now(),
      name: plan.name,
      exercises: plan.exercises
    });
    closeModal('plan-share-modal');
    saveState();
    toastFn(`📥 Plan "${plan.name}" importiert!`);
    return true;
  } catch (err) {
    toastFn(`Import-Fehler: ${err.message || 'Ungültiger Code'}`);
    return false;
  }
}

export function importSharedPlanFromUrl() {
  if (typeof window === 'undefined' || !window.location?.search) return false;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('plan');
  if (!raw) return false;
  try {
    const plan = decodeSharePlan(raw);
    if (!Array.isArray(state.templates)) state.templates = [];
    if (!state.templates.some((t) => t.name === plan.name)) {
      state.templates.unshift({
        id: 'shared_' + Date.now(),
        name: plan.name,
        exercises: plan.exercises
      });
      saveState();
      toastFn(`📥 Geteilter Plan "${plan.name}" hinzugefügt!`);
    }
    params.delete('plan');
    const clean = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}${window.location.hash}`;
    window.history?.replaceState?.({}, '', clean);
    return true;
  } catch {
    return false;
  }
}

export function openTemplatesModal() {
  const box = document.getElementById('templates-modal-list');
  if (box) {
    box.innerHTML = PRESET_PLANS.map(
      (p, i) => `<div class="surface-soft p-3 rounded-2xl flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="font-extrabold truncate">${escapeHtml(p.name)}</div>
          <div class="text-[10px] text-muted">${escapeHtml(p.exercises.map((e) => e.name).join(', '))}</div>
        </div>
        <button type="button" onclick="addPresetPlan(${i})" class="px-3 py-1.5 rounded-full accent-bg text-[11px] font-bold shrink-0">+ Laden</button>
      </div>`
    ).join('');
  }
  openModal('templates-modal');
}

export function addPresetPlan(idx) {
  const p = PRESET_PLANS[idx];
  if (!p) return;
  state.templates.unshift({
    id: 'tpl_' + Date.now(),
    name: p.name,
    exercises: JSON.parse(JSON.stringify(p.exercises))
  });
  closeModal('templates-modal');
  saveState();
  toastFn(`Vorlage "${p.name}" hinzugefügt!`);
}

export function openNewWorkoutModal() {
  editingTemplateId = null;
  draftExercises = [];
  const titleEl = document.getElementById('nw-modal-title');
  if (titleEl) titleEl.textContent = '➕ Eigenes Workout planen';
  const saveBtn = document.getElementById('nw-save-btn');
  if (saveBtn) saveBtn.textContent = 'Workout speichern';
  const nameIn = document.getElementById('nw-name');
  const exIn = document.getElementById('nw-ex-name');
  if (nameIn) nameIn.value = '';
  if (exIn) exIn.value = '';
  setNwWeight(40);
  renderNwExerciseSuggestions();
  renderNwDraft();
  openModal('new-workout-modal');
}

export function openEditWorkoutModal(idx) {
  const tpl = (state.templates || [])[idx];
  if (!tpl) return;
  editingTemplateId = tpl.id;
  draftExercises = JSON.parse(JSON.stringify(tpl.exercises || []));
  const titleEl = document.getElementById('nw-modal-title');
  if (titleEl) titleEl.textContent = '✏️ Workout bearbeiten';
  const saveBtn = document.getElementById('nw-save-btn');
  if (saveBtn) saveBtn.textContent = 'Änderungen speichern';
  const nameIn = document.getElementById('nw-name');
  const exIn = document.getElementById('nw-ex-name');
  if (nameIn) nameIn.value = tpl.name || '';
  if (exIn) exIn.value = '';
  setNwWeight(40);
  renderNwExerciseSuggestions();
  renderNwDraft();
  openModal('new-workout-modal');
}

export function closeNewWorkoutModal() {
  editingTemplateId = null;
  closeModal('new-workout-modal');
}

export function renderNwExerciseSuggestions() {
  const q = (document.getElementById('nw-ex-name')?.value || '').trim().toLowerCase();
  const box = document.getElementById('nw-ex-suggestions');
  if (!box) return;
  const indexed = EXERCISE_CATALOG.map((e, idx) => ({ ...e, idx }));
  if (!q) {
    box.innerHTML = indexed
      .slice(0, 6)
      .map(
        (e) =>
          `<button type="button" onclick="selectNwSuggestionByIdx(${e.idx})" class="px-2.5 py-1 rounded-full surface-soft text-[10px] font-bold hover:opacity-80">${escapeHtml(e.name)}</button>`
      )
      .join('');
    return;
  }
  const starts = indexed.filter((e) => e.name.toLowerCase().startsWith(q));
  const includes = indexed.filter((e) => !e.name.toLowerCase().startsWith(q) && e.name.toLowerCase().includes(q));
  const found = [...starts, ...includes].slice(0, 12);
  box.innerHTML = found.length
    ? found
        .map(
          (e) =>
            `<button type="button" onclick="selectNwSuggestionByIdx(${e.idx})" class="px-2.5 py-1 rounded-full surface-soft border border-indigo-400/25 text-[10px] font-bold hover:opacity-80">${escapeHtml(e.name)}</button>`
        )
        .join('')
    : `<span class="text-[10px] text-muted px-1">Eigene Übung – einfach auf „+ Übung hinzufügen“ tippen.</span>`;
}

export function selectNwSuggestionByIdx(idx) {
  const item = EXERCISE_CATALOG[idx];
  const inp = document.getElementById('nw-ex-name');
  if (inp && item) inp.value = item.name;
  renderNwExerciseSuggestions();
}

export function setNwWeight(val) {
  const vEl = document.getElementById('nw-weight-val');
  const rEl = document.getElementById('nw-weight-range');
  if (vEl) vEl.textContent = val;
  if (rEl) rEl.value = val;
}

export function addExToDraft() {
  const name = (document.getElementById('nw-ex-name')?.value || '').trim();
  if (!name) return toastFn('Bitte zuerst eine Übung eingeben.');
  const weight = Number(document.getElementById('nw-weight-range')?.value) || 0;
  const setsCount = Math.max(1, Math.min(10, Number(document.getElementById('nw-sets')?.value) || 3));
  const reps = Math.max(1, Math.min(100, Number(document.getElementById('nw-reps')?.value) || 10));
  const group = inferMuscleGroup(name);
  const sets = Array.from({ length: setsCount }, () => ({ w: weight, r: reps, type: 'N', done: false }));
  draftExercises.push({ name, group, sets });
  document.getElementById('nw-ex-name').value = '';
  renderNwExerciseSuggestions();
  renderNwDraft();
}

export function moveDraftEx(idx, dir) {
  const next = idx + dir;
  if (next < 0 || next >= draftExercises.length) return;
  const tmp = draftExercises[idx];
  draftExercises[idx] = draftExercises[next];
  draftExercises[next] = tmp;
  renderNwDraft();
}

export function removeDraftEx(idx) {
  draftExercises.splice(idx, 1);
  renderNwDraft();
}

export function getProgressionSuggestion(exName) {
  const last = getLastPerformance(exName);
  if (!last || !Array.isArray(last.sets) || last.sets.length < 2) return null;
  const workingSets = last.sets.filter((s) => s && s.type !== 'W' && (Number(s.w) || 0) > 0);
  if (workingSets.length < 2) return null;
  const maxW = Math.max(...workingSets.map((s) => Number(s.w) || 0));
  const rpeValues = workingSets.map((s) => Number(s.rpe)).filter((v) => Number.isFinite(v) && v > 0);
  const avgRpe = rpeValues.length ? rpeValues.reduce((a, b) => a + b, 0) / rpeValues.length : null;
  if (avgRpe !== null && avgRpe > 8.5) return null;
  const step = 2.5;
  return {
    currentWeight: maxW,
    recommendedWeight: Number((maxW + step).toFixed(1)),
    delta: step,
    avgRpe: avgRpe !== null ? Number(avgRpe.toFixed(1)) : null,
    reason: avgRpe !== null ? `Ø RPE ${avgRpe.toFixed(1)} ≤ 8,5` : `${workingSets.length} Arbeitssätze sauber`
  };
}

export function applyProgressionToActiveEx(eIdx) {
  const ex = activeSession?.exercises?.[eIdx];
  if (!ex) return;
  const sug = getProgressionSuggestion(ex.name);
  if (!sug) return;
  ex.sets.forEach((s) => {
    if (!s.done && s.type !== 'W') s.w = sug.recommendedWeight;
  });
  renderActiveWorkout();
  if (isModalOpen('focus-mode-modal')) renderFocusMode();
  toastFn(`📈 ${ex.name}: +${sug.delta} kg → ${sug.recommendedWeight} kg übernommen!`);
}

export function applyProgressionInFocus() {
  applyProgressionToActiveEx(fmEx);
}

export function openExerciseInfoModal(exName = '', group = '') {
  const name = exName || activeSession?.exercises?.[fmEx]?.name || 'Übung';
  const grp = group || activeSession?.exercises?.[fmEx]?.group || inferMuscleGroup(name);
  const guide = getExerciseGuide(name, grp);
  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('ex-info-title', name);
  setT('ex-info-group', grp);
  setT('ex-info-primary', guide.primary);
  setT('ex-info-secondary', guide.secondary);
  const list = document.getElementById('ex-info-cues');
  if (list) {
    list.innerHTML = (guide.cues || [])
      .map((c, idx) => `<li class="flex items-start gap-2.5 text-xs"><span class="w-5 h-5 rounded-full accent-bg text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</span><span>${escapeHtml(c)}</span></li>`)
      .join('');
  }
  openModal('exercise-info-modal');
}

export function toggleDraftSuperset(idx) {
  const ex = draftExercises[idx];
  if (!ex || idx >= draftExercises.length - 1) return;
  ex.supersetWithNext = !ex.supersetWithNext;
  renderNwDraft();
}

export function toggleActiveSuperset(eIdx) {
  const ex = activeSession?.exercises?.[eIdx];
  if (!ex || eIdx >= activeSession.exercises.length - 1) return;
  ex.supersetWithNext = !ex.supersetWithNext;
  renderActiveWorkout();
  toastFn(ex.supersetWithNext ? `🔗 Supersatz aktiv: ${ex.name} ↔ ${activeSession.exercises[eIdx + 1].name}` : 'Supersatz gelöst');
}

export function renderNwDraft() {
  const box = document.getElementById('nw-draft-list');
  if (!box) return;
  box.innerHTML = draftExercises.length
    ? draftExercises
        .map(
          (ex, i) => {
            const linked = Boolean(ex.supersetWithNext && i < draftExercises.length - 1);
            const prevLinked = i > 0 && Boolean(draftExercises[i - 1]?.supersetWithNext);
            return `<div class="surface-soft px-3 py-2 rounded-2xl flex items-center justify-between gap-2 ${linked || prevLinked ? 'superset-linked' : ''}">
            <div class="truncate flex-1">
              <span><b>${escapeHtml(ex.name)}</b> • ${ex.sets[0]?.w || 0} kg • ${ex.sets.length}×${ex.sets[0]?.r || 10}</span>
              ${linked ? `<span class="ml-1 px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-400 text-[9px] font-extrabold">🔗 A↔B</span>` : ''}
            </div>
            <div class="flex items-center gap-1 shrink-0">
              ${i < draftExercises.length - 1 ? `<button type="button" onclick="toggleDraftSuperset(${i})" title="Supersatz mit nächster Übung" class="w-6 h-6 rounded-full surface-card border text-[10px] font-bold ${linked ? 'bg-violet-500/25 text-violet-300 border-violet-400/50' : ''}">🔗</button>` : ''}
              <button type="button" onclick="moveDraftEx(${i}, -1)" aria-label="Nach oben" class="w-6 h-6 rounded-full surface-card border text-[10px] font-bold">↑</button>
              <button type="button" onclick="moveDraftEx(${i}, 1)" aria-label="Nach unten" class="w-6 h-6 rounded-full surface-card border text-[10px] font-bold">↓</button>
              <button type="button" onclick="removeDraftEx(${i})" aria-label="Entfernen" class="w-6 h-6 rounded-full surface-card border text-[10px] text-rose-400 font-bold">✕</button>
            </div>
          </div>`;
          }
        )
        .join('')
    : `<div class="text-[11px] text-muted text-center py-1">Noch keine Übungen hinzugefügt.</div>`;
}

export function saveCustomWorkout() {
  const name = (document.getElementById('nw-name')?.value || '').trim() || 'Eigenes Workout';
  if (!draftExercises.length) return toastFn('Bitte mindestens eine Übung hinzufügen.');
  if (editingTemplateId) {
    const idx = (state.templates || []).findIndex((t) => t.id === editingTemplateId);
    if (idx !== -1) {
      state.templates[idx] = {
        ...state.templates[idx],
        name,
        exercises: JSON.parse(JSON.stringify(draftExercises))
      };
      closeNewWorkoutModal();
      saveState();
      toastFn(`Plan "${name}" aktualisiert!`);
      return;
    }
  }
  state.templates.unshift({
    id: 'custom_' + Date.now(),
    name,
    exercises: JSON.parse(JSON.stringify(draftExercises))
  });
  closeNewWorkoutModal();
  saveState();
  toastFn(`Workout "${name}" gespeichert!`);
}

// Aktives Workout
export function startWorkoutByIdx(idx) {
  const tpl = (state.templates || [])[idx];
  if (!tpl) return;
  startWorkout(tpl.id);
}

export function startWorkout(id) {
  const tpl = (state.templates || []).find((t) => t.id === id);
  if (!tpl) return;
  activeSession = JSON.parse(JSON.stringify(tpl));
  activeSession.startedAt = Date.now();
  activeSession.exercises.forEach((ex) => {
    ex.group = mapGroupToHeatmapKey(ex.group || inferMuscleGroup(ex.name));
    ex.mode = ex.mode || inferExerciseTrackingMode(ex.name);
    ex.restSec = getExRestSec(ex);
    ex.sets = (ex.sets || []).map((s) => ({
      w: Number(s.w) || 0,
      r: Number(s.r) || (ex.mode === 'time' ? 45 : 10),
      type: s.type || 'N',
      rpe: s.rpe ?? null,
      done: false,
      isPR: false
    }));
  });
  activeAddExOpen = false;
  fmEx = 0;
  fmSet = 0;
  resetFocusRest();
  document.getElementById('training-launcher')?.classList.add('hidden');
  document.getElementById('training-active')?.classList.remove('hidden');
  document.getElementById('active-wo-title').textContent = activeSession.name;
  activeSessionListener(getActiveSessionMeta());
  renderActiveWorkout();
  switchTabFn('training');
  openFocusMode();
}

export function renderActiveWorkout() {
  if (!activeSession) return;
  let burned = 0;
  let totalKcal = 0;
  let doneSets = 0;
  let totalSets = 0;
  activeSession.exercises.forEach((ex) => {
    const mode = getExMode(ex);
    ex.sets.forEach((s) => {
      const k = calcSetKcal(s, mode);
      totalKcal += k;
      totalSets++;
      if (s.done) {
        burned += k;
        doneSets++;
      }
    });
  });

  const pct = totalSets ? Math.round((doneSets / totalSets) * 100) : 0;
  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('active-kcal-burned', burned);
  setT('active-kcal-total', totalKcal);
  setT('active-sets-done', doneSets);
  setT('active-sets-total', totalSets);
  setT('fm-kcal-burned', burned);
  setT('active-kcal-status', pct === 100 ? 'Alle Sätze geschafft!' : pct >= 50 ? 'Starker Pump – weiter!' : 'Jeder Satz zählt!');
  const bar = document.getElementById('active-kcal-bar');
  if (bar) bar.style.width = `${pct}%`;

  const box = document.getElementById('active-wo-exercises');
  if (!box) return;

  const exCards = activeSession.exercises
    .map((ex, eIdx) => {
      const key = normalizeExName(ex.name);
      const last = getLastPerformance(ex.name);
      const note = state.exerciseNotes?.[key] || '';
      const mode = getExMode(ex);
      const restSec = getExRestSec(ex);
      const sug = mode === 'weight' ? getProgressionSuggestion(ex.name) : null;
      const isLinkedNext = Boolean(ex.supersetWithNext && eIdx < activeSession.exercises.length - 1);
      const isLinkedPrev = eIdx > 0 && Boolean(activeSession.exercises[eIdx - 1]?.supersetWithNext);
      const wLabel = mode === 'time' ? 'Lvl' : mode === 'bodyweight' ? '+kg' : 'kg';
      const rLabel = mode === 'time' ? 's' : 'W';
      const modeIcon = mode === 'time' ? '⏱️' : mode === 'bodyweight' ? '🤸' : '🏋️';
      const setsHtml = ex.sets
        .map((s, sIdx) => {
          const b = formatSetTypeBadge(s.type, sIdx);
          const prevSet = last?.sets?.[sIdx];
          const prevHint = prevSet
            ? (mode === 'time' ? `Letztes Mal: ${prevSet.r}s` : `Letztes Mal: ${prevSet.w} kg × ${prevSet.r}`)
            : '';
          return `<div class="space-y-0.5">
            <div class="flex items-center justify-between gap-1 p-2 rounded-2xl ${s.done ? 'bg-indigo-500/15 border border-indigo-400/35' : 'surface-soft'}">
              <button type="button" onclick="cycleActiveSetType(${eIdx},${sIdx})" title="Typ wechseln: # / W / D / F" class="w-7 h-7 rounded-xl border text-[10px] font-mono font-black ${b.cls}">${b.label}</button>
              <input type="number" value="${s.w}" aria-label="${wLabel}" onchange="updateActiveSetVal(${eIdx},${sIdx},'w',this.value)" class="input-field w-13 rounded-xl px-1 py-1 text-center font-mono text-xs font-bold border">
              <span class="text-[9px] text-muted">${wLabel}</span>
              <input type="number" value="${s.r}" aria-label="${rLabel}" onchange="updateActiveSetVal(${eIdx},${sIdx},'r',this.value)" class="input-field w-11 rounded-xl px-1 py-1 text-center font-mono text-xs font-bold border">
              <span class="text-[9px] text-muted">${rLabel}</span>
              <button type="button" onclick="cycleActiveSetRPE(${eIdx},${sIdx})" title="RPE (Belastung 6–10)" class="px-1.5 h-7 rounded-xl border text-[9px] font-mono font-bold ${s.rpe ? 'bg-violet-500/20 text-violet-400 border-violet-400/40' : 'surface-card text-muted'}">${s.rpe ? 'R' + s.rpe : 'RPE'}</button>
              <button type="button" onclick="toggleActiveSet(${eIdx},${sIdx})" class="px-2 py-1 rounded-xl text-xs font-extrabold ${s.done ? 'accent-bg' : 'surface-card border'}">${s.done ? '✓' : 'OK'}</button>
              ${ex.sets.length > 1 ? `<button type="button" onclick="removeSetFromActiveEx(${eIdx},${sIdx})" aria-label="Satz entfernen" class="w-5 h-6 rounded-full text-[11px] text-muted hover:text-rose-400 font-bold">−</button>` : ''}
            </div>
            ${prevHint || s.isPR ? `<div class="flex items-center justify-between px-2 text-[9px] font-semibold">
              <span class="text-muted font-mono">${escapeHtml(prevHint)}</span>
              ${s.isPR ? `<span class="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-500 font-extrabold">🏆 PR</span>` : ''}
            </div>` : ''}
          </div>`;
        })
        .join('');

      return `<div class="surface-card p-3.5 rounded-[24px] border space-y-2 ${isLinkedNext || isLinkedPrev ? 'superset-linked' : ''}">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="text-xs font-black truncate">${escapeHtml(ex.name)}</span>
              ${isLinkedNext ? `<span class="px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-400 text-[9px] font-extrabold shrink-0">🔗 Supersatz</span>` : ''}
            </div>
            <div class="text-[10px] text-muted">${escapeHtml(ex.group)} • Tippe #1 für W/D/F</div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" onclick="openExerciseInfoModal('${escapeAttr(ex.name)}','${escapeAttr(ex.group)}')" title="Technik-Tipps" class="w-7 h-7 rounded-full surface-soft text-[11px] flex items-center justify-center">ℹ️</button>
            ${eIdx < activeSession.exercises.length - 1 ? `<button type="button" onclick="toggleActiveSuperset(${eIdx})" title="Supersatz mit nächster Übung" class="w-7 h-7 rounded-full text-[11px] flex items-center justify-center ${isLinkedNext ? 'bg-violet-500/25 text-violet-300 border border-violet-400/50' : 'surface-soft'}">🔗</button>` : ''}
            <button type="button" onclick="swapExerciseAt(${eIdx})" class="px-2 py-1 rounded-full surface-soft text-[10px] font-bold">🔄</button>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" onclick="cycleExerciseMode(${eIdx})" title="Modus wechseln" class="px-2 py-1 rounded-full surface-soft text-[10px] font-bold">${modeIcon} ${mode === 'time' ? 'Zeit' : mode === 'bodyweight' ? 'Bodyweight' : 'Gewicht'}</button>
          <button type="button" onclick="cycleExerciseRest(${eIdx})" title="Pausenzeit dieser Übung ändern" class="px-2 py-1 rounded-full surface-soft text-[10px] font-mono font-bold">⏱️ ${formatRestShort(restSec)}</button>
          ${mode === 'weight' ? `<button type="button" onclick="generateWarmupSets(${eIdx})" title="Automatische Aufwärmsätze erzeugen" class="px-2 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-500 text-[10px] font-extrabold">🔥 Warmup</button>` : ''}
        </div>
        ${sug ? `<button type="button" onclick="applyProgressionToActiveEx(${eIdx})" class="w-full py-1.5 px-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-500 text-[10px] font-extrabold flex items-center justify-between">
          <span>📈 +${sug.delta} kg empfohlen → ${sug.recommendedWeight} kg</span>
          <span class="opacity-80">${escapeHtml(sug.reason)} · Übernehmen</span>
        </button>` : ''}
        <input type="text" value="${escapeAttr(note)}" placeholder="Notiz (z.B. Sitzhöhe 4, Griff eng...)" onchange="updateExerciseNote('${escapeAttr(ex.name)}', this.value)" class="input-field w-full rounded-xl px-2.5 py-1.5 text-[10px] border">
        <div class="space-y-1.5">${setsHtml}</div>
        <button type="button" onclick="addSetToActiveEx(${eIdx})" class="w-full py-1.5 rounded-xl surface-soft text-[10px] font-extrabold accent-text">+ Satz hinzufügen</button>
      </div>`;
    })
    .join('');

  const addExHtml = activeAddExOpen
    ? `<div class="surface-card p-3.5 rounded-[24px] border space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-black">Spontan Übung ergänzen</span>
          <button type="button" onclick="toggleActiveAddExercise()" class="text-xs font-bold text-muted">✕</button>
        </div>
        <div class="flex gap-1.5">
          <input type="text" id="active-add-ex-input" oninput="renderActiveExSuggestions()" placeholder="Übung suchen oder eingeben..." class="input-field flex-1 rounded-full px-3 py-1.5 text-xs border">
          <button type="button" onclick="addExerciseToActiveSession()" class="px-3.5 py-1.5 rounded-full accent-bg text-xs font-bold">+ Add</button>
        </div>
        <div id="active-add-ex-suggestions" class="flex flex-wrap gap-1 max-h-24 overflow-y-auto"></div>
      </div>`
    : `<button type="button" onclick="toggleActiveAddExercise()" class="w-full py-2.5 rounded-2xl surface-card border border-dashed text-xs font-extrabold accent-text">+ Übung im laufenden Workout hinzufügen</button>`;

  box.innerHTML = exCards + addExHtml;
  if (activeAddExOpen) renderActiveExSuggestions();
}

export function updateExerciseNote(exName, value) {
  const key = normalizeExName(exName);
  if (!state.exerciseNotes) state.exerciseNotes = {};
  const clean = String(value || '').trim();
  if (clean) state.exerciseNotes[key] = clean;
  else delete state.exerciseNotes[key];
  persistStateOnly();
}

export function addSetToActiveEx(eIdx) {
  const ex = activeSession?.exercises?.[eIdx];
  if (!ex) return;
  const last = ex.sets[ex.sets.length - 1] || { w: 20, r: 10, type: 'N' };
  ex.sets.push({ w: last.w, r: last.r, type: 'N', done: false, isPR: false });
  renderActiveWorkout();
}

export function removeSetFromActiveEx(eIdx, sIdx) {
  const ex = activeSession?.exercises?.[eIdx];
  if (!ex || ex.sets.length <= 1) return;
  const removed = JSON.parse(JSON.stringify(ex.sets[sIdx]));
  const grp = mapGroupToHeatmapKey(ex.group || inferMuscleGroup(ex.name));
  if (removed?.done) {
    addMuscleLoad(grp, -1);
    persistStateOnly();
    notifyHeatmapChanged();
  }
  ex.sets.splice(sIdx, 1);
  if (fmEx === eIdx && fmSet >= ex.sets.length) fmSet = Math.max(0, ex.sets.length - 1);
  renderActiveWorkout();
  toastFn('Satz entfernt.', () => {
    const targetEx = activeSession?.exercises?.[eIdx];
    if (!targetEx) return;
    targetEx.sets.splice(Math.min(sIdx, targetEx.sets.length), 0, removed);
    if (removed?.done) {
      addMuscleLoad(grp, 1);
      persistStateOnly();
      notifyHeatmapChanged();
    }
    renderActiveWorkout();
    toastFn('↩ Satz wiederhergestellt.');
  });
}

export function toggleActiveAddExercise() {
  activeAddExOpen = !activeAddExOpen;
  renderActiveWorkout();
  if (activeAddExOpen) {
    setTimeout(() => document.getElementById('active-add-ex-input')?.focus(), 20);
  }
}

export function renderActiveExSuggestions() {
  const q = (document.getElementById('active-add-ex-input')?.value || '').trim().toLowerCase();
  const box = document.getElementById('active-add-ex-suggestions');
  if (!box) return;
  const matches = EXERCISE_CATALOG.map((e, idx) => ({ ...e, idx }))
    .filter((e) => !q || e.name.toLowerCase().includes(q))
    .slice(0, 8);
  box.innerHTML = matches
    .map(
      (e) =>
        `<button type="button" onclick="addExerciseToActiveSessionByIdx(${e.idx})" class="px-2.5 py-1 rounded-full surface-soft text-[10px] font-bold">${escapeHtml(e.name)}</button>`
    )
    .join('');
}

export function addExerciseToActiveSessionByIdx(idx) {
  const item = EXERCISE_CATALOG[idx];
  if (!item || !activeSession) return;
  const last = getLastPerformance(item.name);
  const sets = last?.sets?.length
    ? last.sets.map((s) => ({ w: Number(s.w) || 0, r: Number(s.r) || 10, type: s.type || 'N', done: false, isPR: false }))
    : [{ w: 20, r: 10, type: 'N', done: false, isPR: false }, { w: 20, r: 10, type: 'N', done: false, isPR: false }, { w: 20, r: 10, type: 'N', done: false, isPR: false }];
  activeSession.exercises.push({ name: item.name, group: mapGroupToHeatmapKey(item.group), sets });
  activeAddExOpen = false;
  renderActiveWorkout();
  toastFn(`+ ${item.name} hinzugefügt`);
}

export function addExerciseToActiveSession() {
  const name = (document.getElementById('active-add-ex-input')?.value || '').trim();
  if (!name || !activeSession) return toastFn('Bitte zuerst eine Übung eingeben.');
  const grp = mapGroupToHeatmapKey(inferMuscleGroup(name));
  activeSession.exercises.push({
    name,
    group: grp,
    sets: [
      { w: 20, r: 10, type: 'N', done: false, isPR: false },
      { w: 20, r: 10, type: 'N', done: false, isPR: false },
      { w: 20, r: 10, type: 'N', done: false, isPR: false }
    ]
  });
  activeAddExOpen = false;
  renderActiveWorkout();
  toastFn(`+ ${name} hinzugefügt`);
}

export function cycleActiveSetType(eIdx, sIdx) {
  const s = activeSession?.exercises?.[eIdx]?.sets?.[sIdx];
  if (!s) return;
  const next = SET_TYPE_CYCLE[(SET_TYPE_CYCLE.indexOf(s.type || 'N') + 1) % SET_TYPE_CYCLE.length];
  s.type = next;
  renderActiveWorkout();
  if (isModalOpen('focus-mode-modal')) renderFocusMode();
}

export function cycleActiveSetRPE(eIdx, sIdx) {
  const s = activeSession?.exercises?.[eIdx]?.sets?.[sIdx];
  if (!s) return;
  const curIdx = RPE_CYCLE.indexOf(s.rpe ?? null);
  s.rpe = RPE_CYCLE[(curIdx + 1) % RPE_CYCLE.length];
  renderActiveWorkout();
  if (isModalOpen('focus-mode-modal')) renderFocusMode();
}

export function cycleFocusSetRPE() {
  cycleActiveSetRPE(fmEx, fmSet);
}

export function updateActiveSetVal(eIdx, sIdx, key, val) {
  const ex = activeSession?.exercises?.[eIdx];
  const s = ex?.sets?.[sIdx];
  if (!s) return;
  s[key] = Number(val) || 0;
  refreshSessionPRFlags(ex);
  renderActiveWorkout();
}

export function toggleActiveSet(eIdx, sIdx) {
  const ex = activeSession?.exercises?.[eIdx];
  const s = ex?.sets?.[sIdx];
  if (!s) return;
  s.done = !s.done;
  const grp = mapGroupToHeatmapKey(ex.group || inferMuscleGroup(ex.name));
  addMuscleLoad(grp, s.done ? 1 : -1);
  if (s.done) {
    const pr = checkSetIsPR(ex.name, s.w, s.r);
    refreshSessionPRFlags(ex);
    if (pr.isPR && Number(s.w) > 0) {
      vibrate([40, 40, 80], state.settings?.haptics !== false);
      toastFn(`🏆 NEUER PR bei ${ex.name}! (${s.w} kg × ${s.r})`);
    } else {
      vibrate([25], state.settings?.haptics !== false);
      toastFn(`✓ Satz erledigt (+${calcSetKcal(s)} kcal)!`);
    }
  } else {
    s.isPR = false;
    refreshSessionPRFlags(ex);
  }
  persistStateOnly();
  renderActiveWorkout();
  notifyHeatmapChanged();
}

export function swapExerciseAt(eIdx) {
  const ex = activeSession?.exercises?.[eIdx];
  if (!ex) return;
  const baseKey = Object.keys(EXERCISE_ALTS).find((k) => ex.name.toLowerCase().includes(k.toLowerCase()));
  const alts = baseKey
    ? EXERCISE_ALTS[baseKey]
    : EXERCISE_CATALOG.filter((e) => e.group === ex.group && e.name !== ex.name).map((e) => e.name);
  if (!alts.length) return toastFn('Keine Alternative hinterlegt.');
  const curIdx = alts.indexOf(ex.name);
  ex.name = alts[(curIdx + 1) % alts.length];
  renderActiveWorkout();
  if (isModalOpen('focus-mode-modal')) renderFocusMode();
  toastFn(`🔄 Gewechselt zu: ${ex.name}`);
}

export function openFocusMode() {
  if (!activeSession) return;
  openModal('focus-mode-modal', () => releaseWakeLock());
  if (state.settings?.wakeLock !== false) {
    acquireWakeLock().catch(() => {});
  }
  renderFocusMode();
}

export function closeFocusMode() {
  closeModal('focus-mode-modal');
}

export function renderFocusMode() {
  if (!activeSession) return;
  const ex = activeSession.exercises[fmEx] || activeSession.exercises[0];
  if (!ex) return;
  const setObj = ex.sets[fmSet] || ex.sets[0];
  const last = getLastPerformance(ex.name);
  const prevSet = last?.sets?.[fmSet];
  const note = state.exerciseNotes?.[normalizeExName(ex.name)] || '';

  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('fm-wo-title', activeSession.name);
  setT('fm-progress', `Übung ${fmEx + 1}/${activeSession.exercises.length} • Satz ${fmSet + 1}/${ex.sets.length}`);
  setT('fm-ex-name', ex.name);
  setT('fm-last-perf', prevSet ? `Letztes Mal: ${prevSet.w} kg × ${prevSet.r}` : 'Erste Aufzeichnung dieser Übung');
  const noteEl = document.getElementById('fm-ex-note');
  if (noteEl) {
    noteEl.textContent = note ? `📝 ${note}` : '';
    noteEl.classList.toggle('hidden', !note);
  }
  const progBtn = document.getElementById('fm-progression-btn');
  if (progBtn) {
    const sug = getProgressionSuggestion(ex.name);
    progBtn.classList.toggle('hidden', !sug);
    if (sug) progBtn.textContent = `📈 +${sug.delta} kg empfohlen → ${sug.recommendedWeight} kg übernehmen`;
  }
  const ssBadge = document.getElementById('fm-superset-badge');
  if (ssBadge) {
    const isA = Boolean(ex.supersetWithNext && fmEx < activeSession.exercises.length - 1);
    const isB = fmEx > 0 && Boolean(activeSession.exercises[fmEx - 1]?.supersetWithNext);
    ssBadge.classList.toggle('hidden', !isA && !isB);
    if (isA) ssBadge.textContent = '🔗 Supersatz A → als nächstes B';
    else if (isB) ssBadge.textContent = '🔗 Supersatz B → danach zurück zu A';
  }
  const b = formatSetTypeBadge(setObj.type, fmSet);
  setT('fm-set-type-btn', b.label);
  const mode = getExMode(ex);
  const restSec = getExRestSec(ex);
  setT('fm-weight-label', mode === 'time' ? 'Level / km/h' : mode === 'bodyweight' ? 'Zusatz (+kg)' : 'Gewicht (kg)');
  setT('fm-reps-label', mode === 'time' ? 'Sekunden' : 'Wdh');
  const restTargetBtn = document.getElementById('fm-rest-target-btn');
  if (restTargetBtn) restTargetBtn.textContent = `⏱️ Ziel ${formatRestShort(restSec)}`;
  const rpeBtn = document.getElementById('fm-rpe-btn');
  if (rpeBtn) rpeBtn.textContent = setObj.rpe ? `RPE ${setObj.rpe}` : 'RPE —';
  const wIn = document.getElementById('fm-weight');
  const rIn = document.getElementById('fm-reps');
  if (wIn) wIn.value = setObj.w;
  if (rIn) rIn.value = setObj.r;
}

export function cycleFocusSetType() {
  cycleActiveSetType(fmEx, fmSet);
}

export function swapCurrentExercise() {
  swapExerciseAt(fmEx);
}

export function openPlateModalFromFocus() {
  const w = Number(document.getElementById('fm-weight')?.value) || 60;
  openPlateModal(w);
}

function startFocusRest() {
  clearInterval(fmRestInt);
  fmRestSec = 0;
  const targetSec = getExRestSec(activeSession?.exercises?.[fmEx]);
  const statusEl = document.getElementById('fm-rest-status');
  if (statusEl) statusEl.textContent = `Pause läuft (Ziel ${targetSec}s)...`;
  updateFocusRestUI();
  fmRestInt = setInterval(() => {
    fmRestSec++;
    const curTarget = getExRestSec(activeSession?.exercises?.[fmEx]);
    updateFocusRestUI();
    if (curTarget >= 10 && fmRestSec >= curTarget - 3 && fmRestSec < curTarget) {
      playBeep(520, 0.08);
    } else if (fmRestSec === curTarget) {
      if (statusEl) statusEl.textContent = `${curTarget}s Pause erreicht – bereit!`;
      toastFn(`⏱️ ${curTarget}s Pause erreicht – nächster Satz!`);
      playBeep(880, 0.28);
      vibrate([80, 40, 80], state.settings?.haptics !== false);
    }
  }, 1000);
}

export function resetFocusRest() {
  clearInterval(fmRestInt);
  fmRestInt = null;
  fmRestSec = 0;
  const statusEl = document.getElementById('fm-rest-status');
  if (statusEl) statusEl.textContent = 'Pausen-Stoppuhr bereit';
  updateFocusRestUI();
}

function updateFocusRestUI() {
  const clk = document.getElementById('fm-rest-clock');
  if (!clk) return;
  const targetSec = activeSession?.exercises?.[fmEx] ? getExRestSec(activeSession.exercises[fmEx]) : 90;
  clk.textContent = `${String(Math.floor(fmRestSec / 60)).padStart(2, '0')}:${String(fmRestSec % 60).padStart(2, '0')}`;
  const targetEl = document.getElementById('fm-rest-target-btn');
  if (targetEl) targetEl.textContent = `⏱️ Ziel ${formatRestShort(targetSec)}`;
}

export function completeFocusSet() {
  if (!activeSession) return;
  const ex = activeSession.exercises[fmEx];
  const setObj = ex?.sets?.[fmSet];
  if (!setObj) return;
  setObj.w = Number(document.getElementById('fm-weight')?.value) || setObj.w;
  setObj.r = Number(document.getElementById('fm-reps')?.value) || setObj.r;
  let isNewPR = false;
  if (!setObj.done) {
    setObj.done = true;
    const grp = mapGroupToHeatmapKey(ex.group || inferMuscleGroup(ex.name));
    addMuscleLoad(grp, 1);
    const pr = checkSetIsPR(ex.name, setObj.w, setObj.r);
    isNewPR = pr.isPR && Number(setObj.w) > 0;
    refreshSessionPRFlags(ex);
    persistStateOnly();
  }
  if (isNewPR) {
    vibrate([40, 40, 90], state.settings?.haptics !== false);
    toastFn(`🏆 NEUER PR bei ${ex.name}! (${setObj.w} kg × ${setObj.r})`);
  } else {
    vibrate([25], state.settings?.haptics !== false);
  }
  startFocusRest();
  // Supersatz-Auto-Alternierung (A1 → B1 → A2 → B2)
  const isSupersetA = Boolean(ex.supersetWithNext && fmEx + 1 < activeSession.exercises.length);
  const isSupersetB = fmEx > 0 && Boolean(activeSession.exercises[fmEx - 1]?.supersetWithNext);
  if (isSupersetA) {
    const exB = activeSession.exercises[fmEx + 1];
    if (fmSet < exB.sets.length && !exB.sets[fmSet].done) {
      fmEx = fmEx + 1;
      toastFn(`🔗 Supersatz → direkt weiter zu ${exB.name}!`);
      renderActiveWorkout();
      renderFocusMode();
      notifyHeatmapChanged();
      return;
    }
  } else if (isSupersetB) {
    const exA = activeSession.exercises[fmEx - 1];
    const nextUndoneA = exA.sets.findIndex((s) => !s.done);
    if (nextUndoneA !== -1) {
      fmEx = fmEx - 1;
      fmSet = nextUndoneA;
      toastFn(`🔗 Supersatz → zurück zu ${exA.name} (Satz ${nextUndoneA + 1})!`);
      renderActiveWorkout();
      renderFocusMode();
      notifyHeatmapChanged();
      return;
    }
  }
  if (fmSet + 1 < ex.sets.length) {
    fmSet++;
  } else if (fmEx + 1 < activeSession.exercises.length) {
    fmEx++;
    fmSet = 0;
  } else {
    toastFn('🎉 Letzter Satz erledigt! Beende das Workout zum Speichern.');
  }
  renderActiveWorkout();
  renderFocusMode();
  notifyHeatmapChanged();
}

export function finishActiveWorkout() {
  if (!activeSession) return;
  let vol = 0;
  let burned = 0;
  let prCount = 0;
  const anyDone = activeSession.exercises.some((ex) => ex.sets.some((s) => s.done));
  const todayKey = getTodayKey();
  const recordedExercises = [];

  activeSession.exercises.forEach((ex) => {
    const grp = mapGroupToHeatmapKey(ex.group || inferMuscleGroup(ex.name));
    const mode = getExMode(ex);
    const savedSets = [];
    ex.sets.forEach((s) => {
      if (s.done || !anyDone) {
        if (mode === 'bodyweight') {
          vol += (getLatestBodyWeight() + (Number(s.w) || 0)) * (Number(s.r) || 0);
        } else if (mode === 'weight') {
          vol += (Number(s.w) || 0) * (Number(s.r) || 0);
        }
        burned += calcSetKcal(s, mode);
        if (!anyDone) addMuscleLoad(grp, 1);
        const gotPR = mode === 'weight' ? recordPRIfBetter(ex.name, s.w, s.r, todayKey) : false;
        if (gotPR) prCount++;
        savedSets.push({
          w: Number(s.w) || 0,
          r: Number(s.r) || 0,
          type: s.type || 'N',
          rpe: s.rpe ?? null,
          mode,
          isPR: gotPR || Boolean(s.isPR)
        });
      }
    });
    if (savedSets.length > 0) {
      recordedExercises.push({
        name: ex.name,
        group: grp,
        mode,
        note: state.exerciseNotes?.[normalizeExName(ex.name)] || '',
        sets: savedSets
      });
    }
  });

  const durationMin = Math.max(1, Math.round((Date.now() - (activeSession.startedAt || Date.now())) / 60000));
  const summaryRecord = {
    id: 'wo_' + Date.now(),
    date: todayKey,
    ts: Date.now(),
    name: activeSession.name,
    durationMin,
    volume: Math.round(vol),
    kcal: Math.round(burned),
    prCount,
    exercises: recordedExercises
  };
  if (!Array.isArray(state.workoutHistory)) state.workoutHistory = [];
  state.workoutHistory.unshift(summaryRecord);
  state.workoutHistory = state.workoutHistory.slice(0, 120);

  state.totalWorkouts = (state.totalWorkouts || 0) + 1;
  state.totalVolume = (state.totalVolume || 0) + Math.round(vol);
  if (state.lastWorkoutDate !== todayKey) {
    state.streak = (state.streak || 0) + 1;
    state.lastWorkoutDate = todayKey;
  }
  if (!Array.isArray(state.volumeLogs)) state.volumeLogs = [];
  state.volumeLogs.push(Math.max(Math.round(vol), 250));

  activeSession = null;
  activeAddExOpen = false;
  resetFocusRest();
  closeFocusMode();
  releaseWakeLock();
  activeSessionListener(null);
  document.getElementById('training-active')?.classList.add('hidden');
  document.getElementById('training-launcher')?.classList.remove('hidden');
  vibrate([40, 60, 100], state.settings?.haptics !== false);
  saveState();
  openWorkoutSummaryModal(summaryRecord);
}

// Post-Workout Summary Modal
export function openWorkoutSummaryModal(record) {
  if (!record) return;
  lastSummaryRecord = record;
  document.getElementById('ws-share-preview')?.classList.add('hidden');
  const groups = [...new Set((record.exercises || []).map((e) => e.group).filter(Boolean))];
  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  const unit = getUnit();
  setT('ws-title', record.name);
  setT('ws-duration', `${record.durationMin} Min`);
  setT('ws-volume', formatVolume(record.volume, unit));
  setT('ws-kcal', `${record.kcal} kcal`);
  setT('ws-prs', `${record.prCount} PR${record.prCount === 1 ? '' : 's'}`);
  const muscEl = document.getElementById('ws-muscles');
  if (muscEl) {
    muscEl.innerHTML = groups.length
      ? groups.map((g) => `<span class="px-2.5 py-1 rounded-full surface-soft text-[10px] font-bold">${escapeHtml(g)}</span>`).join('')
      : `<span class="text-xs text-muted">—</span>`;
  }
  lastSummaryText = [
    `💪 ${record.name} abgeschlossen!`,
    `⏱️ Dauer: ${record.durationMin} Min`,
    `🏋️ Volumen: ${record.volume.toLocaleString('de-DE')} kg`,
    `🔥 Verbrannt: ~${record.kcal} kcal`,
    record.prCount > 0 ? `🏆 Neue PRs: ${record.prCount}` : null,
    groups.length ? `🎯 Muskeln: ${groups.join(', ')}` : null
  ]
    .filter(Boolean)
    .join('\n');
  openModal('workout-summary-modal');
}

export async function copyWorkoutSummary() {
  if (!lastSummaryText) return;
  try {
    await navigator.clipboard.writeText(lastSummaryText);
    toastFn('📋 Zusammenfassung kopiert!');
  } catch {
    toastFn('Kopieren hier nicht verfügbar.');
  }
}

// Übungs-Fortschritts-Chart & PR-Wall
export function getTrackedExercises() {
  const seen = new Map();
  for (const wo of state.workoutHistory || []) {
    for (const ex of wo.exercises || []) {
      const k = normalizeExName(ex.name);
      if (!seen.has(k)) seen.set(k, ex.name);
    }
  }
  return Array.from(seen.entries()).map(([key, name]) => ({ key, name }));
}

export function getExerciseProgressSeries(exName) {
  const key = normalizeExName(exName);
  const points = [];
  const historyAsc = [...(state.workoutHistory || [])].reverse();
  for (const wo of historyAsc) {
    const match = (wo.exercises || []).find((e) => normalizeExName(e.name) === key);
    if (!match || !match.sets?.length) continue;
    let maxW = 0;
    let max1RM = 0;
    for (const s of match.sets) {
      const w = Number(s.w) || 0;
      const r = Number(s.r) || 1;
      if (w > maxW) maxW = w;
      const est = calcEpley1RM(w, r);
      if (est > max1RM) max1RM = est;
    }
    if (maxW > 0 || max1RM > 0) {
      points.push({ date: wo.date, maxW, max1RM: Math.round(max1RM) });
    }
  }
  return points;
}

export function selectProgressExercise(exName) {
  selectedProgressEx = exName;
  renderExerciseProgress();
}

export function renderExerciseProgress() {
  const sel = document.getElementById('ex-progress-select');
  const chartBox = document.getElementById('ex-progress-chart');
  const prWall = document.getElementById('pr-wall-list');

  // PR-Wall
  if (prWall) {
    const unit = getUnit();
    const prs = Object.values(state.exercisePRs || {})
      .sort((a, b) => (Number(b.best1RM) || 0) - (Number(a.best1RM) || 0))
      .slice(0, 6);
    prWall.innerHTML = prs.length
      ? prs
          .map(
            (p) => `<div class="surface-soft px-2.5 py-2 rounded-2xl text-left">
              <div class="text-[10px] font-extrabold truncate">${escapeHtml(p.name)}</div>
              <div class="text-xs font-mono font-black accent-text">${formatWeight(p.bestWeight, unit)}</div>
              <div class="text-[9px] font-mono text-muted">e1RM ~${formatWeight(Math.round(p.best1RM), unit)}</div>
            </div>`
          )
          .join('')
      : `<div class="col-span-2 text-[11px] text-muted text-center py-2">Noch keine PRs – absolviere dein erstes Workout!</div>`;
  }

  // Dropdown + Chart
  const tracked = getTrackedExercises();
  if (sel) {
    if (!tracked.length) {
      sel.innerHTML = `<option value="">Noch keine Übungen getrackt</option>`;
      if (chartBox) chartBox.innerHTML = `<div class="text-[11px] text-muted text-center py-6">Starte Workouts, um deine e1RM-Kurve pro Übung zu sehen.</div>`;
      return;
    }
    if (!selectedProgressEx || !tracked.some((t) => t.name === selectedProgressEx)) {
      selectedProgressEx = tracked[0].name;
    }
    sel.innerHTML = tracked
      .map((t) => `<option value="${escapeAttr(t.name)}" ${t.name === selectedProgressEx ? 'selected' : ''}>${escapeHtml(t.name)}</option>`)
      .join('');
  }

  if (chartBox) {
    const pts = getExerciseProgressSeries(selectedProgressEx);
    if (!pts.length) {
      chartBox.innerHTML = `<div class="text-[11px] text-muted text-center py-6">Keine Daten für diese Übung.</div>`;
      return;
    }
    const vals = pts.map((p) => p.max1RM);
    const minV = Math.max(0, Math.min(...vals) - 5);
    const maxV = Math.max(minV + 10, Math.max(...vals) + 5);
    const span = maxV - minV;
    const coords = pts.map((p, i) => ({
      x: 20 + (i / Math.max(1, pts.length - 1)) * 260,
      y: 74 - ((p.max1RM - minV) / span) * 54,
      ...p
    }));
    const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const stroke = state.darkMode ? '#38BDF8' : '#4F46E5';
    const fill = state.darkMode ? 'rgba(56,189,248,0.18)' : 'rgba(79,70,229,0.12)';
    chartBox.innerHTML = `<svg viewBox="0 0 300 90" class="w-full h-24">
      <line x1="16" y1="20" x2="284" y2="20" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3"/>
      <line x1="16" y1="48" x2="284" y2="48" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3"/>
      <line x1="16" y1="76" x2="284" y2="76" stroke="currentColor" stroke-opacity="0.14"/>
      ${coords.length > 1 ? `<polygon fill="${fill}" points="20,76 ${poly} ${coords[coords.length - 1].x.toFixed(1)},76" /><polyline fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />` : ''}
      ${coords
        .map(
          (c) =>
            `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.4" fill="${stroke}" /><text x="${c.x.toFixed(1)}" y="${(c.y - 7).toFixed(1)}" text-anchor="middle" font-size="8" font-family="JetBrains Mono" fill="currentColor" opacity="0.8">${c.max1RM}kg</text>`
        )
        .join('')}
    </svg>`;
  }
}

// Workout-Historie Logbuch
export function toggleHistoryItem(id) {
  if (expandedHistoryIds.has(id)) expandedHistoryIds.delete(id);
  else expandedHistoryIds.add(id);
  renderWorkoutHistory();
}

export function renderWorkoutHistory() {
  const box = document.getElementById('workout-history-list');
  const countEl = document.getElementById('workout-history-count');
  if (!box) return;
  const history = Array.isArray(state.workoutHistory) ? state.workoutHistory : [];
  if (countEl) countEl.textContent = `${history.length} Sessions`;
  if (!history.length) {
    box.innerHTML = `<div class="text-xs text-muted text-center py-2">Noch keine abgeschlossenen Workouts – starte oben eine Session!</div>`;
    return;
  }
  box.innerHTML = history
    .slice(0, 10)
    .map((w) => {
      const expanded = expandedHistoryIds.has(w.id);
      const details = expanded
        ? `<div class="mt-2 pt-2 border-t border-black/10 space-y-1.5 text-[10px]">
            ${(w.exercises || [])
              .map(
                (ex) => `<div>
                  <div class="font-extrabold">${escapeHtml(ex.name)}</div>
                  <div class="font-mono text-muted">${(ex.sets || [])
                    .map((s) => (ex.mode === 'time' || s.mode === 'time' ? `${s.r}s` : `${s.w}×${s.r}${s.isPR ? '🏆' : ''}`))
                    .join(' • ')}</div>
                </div>`
              )
              .join('')}
          </div>`
        : '';
      return `<div class="surface-soft p-3 rounded-2xl">
        <button type="button" onclick="toggleHistoryItem('${escapeAttr(w.id)}')" class="w-full flex items-center justify-between gap-2 text-left">
          <div class="min-w-0">
            <div class="text-xs font-extrabold truncate">${escapeHtml(w.name)}${w.prCount > 0 ? ` <span class="text-amber-500">🏆${w.prCount}</span>` : ''}</div>
            <div class="text-[10px] text-muted font-mono">${escapeHtml(formatDateLabel(w.date))} • ${w.durationMin || 1} Min • ${formatVolume(w.volume, getUnit())} • ~${w.kcal} kcal</div>
          </div>
          <span class="text-xs text-muted shrink-0">${expanded ? '▾' : '▸'}</span>
        </button>
        ${details}
      </div>`;
    })
    .join('');
}

// Hantelscheiben-Rechner (Plate Loader)
export function openPlateModal(prefillWeight = null) {
  const targetInput = document.getElementById('plate-target-weight');
  const barSelect = document.getElementById('plate-bar-weight');
  const defaultW = prefillWeight ?? (Number(document.getElementById('rm-weight')?.value) || 80);
  if (targetInput) targetInput.value = defaultW;
  if (barSelect) barSelect.value = String(state.settings?.barbellWeight || 20);
  renderPlateCalculation();
  openModal('plate-modal');
}

export function renderPlateCalculation() {
  const target = Number(document.getElementById('plate-target-weight')?.value) || 0;
  const bar = Number(document.getElementById('plate-bar-weight')?.value) || 20;
  if (state.settings) state.settings.barbellWeight = bar;
  persistStateOnly({ bumpUpdatedAt: false });

  const res = calculateBarbellPlates(target, bar, PLATE_COLORS);
  const summaryEl = document.getElementById('plate-summary');
  const visualEl = document.getElementById('plate-visual');
  const listEl = document.getElementById('plate-list');
  if (!summaryEl || !visualEl || !listEl) return;

  if (!res.valid) {
    summaryEl.textContent = `Zielgewicht (${target} kg) ist leichter als die Stange (${bar} kg).`;
    visualEl.innerHTML = `<div class="plate-sleeve w-44"></div>`;
    listEl.innerHTML = '';
    return;
  }

  const remHint = res.remainder > 0 ? ` • Rest/Seite: ${res.remainder} kg (erreicht: ${res.achievedWeight} kg)` : '';
  summaryEl.textContent = `Pro Seite: ${res.perSideKg} kg (Stange: ${res.barWeight} kg)${remHint}`;

  if (!res.plates.length) {
    visualEl.innerHTML = `<div class="plate-sleeve w-48"></div>`;
    listEl.innerHTML = `<div class="text-xs text-muted text-center">Nur die leere ${res.barWeight}-kg-Stange!</div>`;
    return;
  }

  const expanded = [];
  res.plates.forEach((p) => {
    for (let i = 0; i < p.count; i++) expanded.push(p);
  });
  const heightMap = { 25: 70, 20: 66, 15: 58, 10: 50, 5: 42, 2.5: 34, 1.25: 28 };
  const widthMap = { 25: 18, 20: 16, 15: 14, 10: 13, 5: 11, 2.5: 10, 1.25: 9 };

  const discsHtml = (arr) =>
    arr
      .map((p) => {
        const h = heightMap[p.weight] || 40;
        const w = widthMap[p.weight] || 12;
        const txtColor = p.weight === 5 || p.weight === 15 ? '#0F172A' : '#FFFFFF';
        return `<div class="plate-disc" style="height:${h}px;width:${w}px;background:${p.color};color:${txtColor};">${p.weight}</div>`;
      })
      .join('');

  visualEl.innerHTML = `
    <div class="plate-sleeve w-4"></div>
    ${discsHtml([...expanded].reverse())}
    <div class="plate-sleeve w-16"></div>
    ${discsHtml(expanded)}
    <div class="plate-sleeve w-4"></div>
  `;

  listEl.innerHTML = res.plates
    .map(
      (p) => `<span class="px-2.5 py-1 rounded-full surface-soft text-[11px] font-mono font-bold inline-flex items-center gap-1.5">
        <span class="w-2.5 h-2.5 rounded-full inline-block" style="background:${p.color}"></span>
        ${p.count}× ${p.weight} kg
      </span>`
    )
    .join('');
}

// 5-Minuten Mobility Flow
export function openMobilityFlow() {
  mobIdx = 0;
  mobSec = 60;
  openModal('mobility-modal', () => {
    clearInterval(mobInt);
    mobInt = null;
  });
  renderMobilityStep();
  clearInterval(mobInt);
  mobInt = setInterval(() => {
    mobSec--;
    if (mobSec <= 0) {
      playBeep(660, 0.2);
      vibrate([30], state.settings?.haptics !== false);
      nextMobilityStep();
    } else {
      renderMobilityStep();
    }
  }, 1000);
}

export function closeMobilityFlow() {
  clearInterval(mobInt);
  mobInt = null;
  closeModal('mobility-modal', { skipCallback: true });
}

export function nextMobilityStep() {
  mobIdx++;
  if (mobIdx >= MOBILITY_STEPS.length) {
    closeMobilityFlow();
    toastFn('🏃 5-Min Mobility-Flow abgeschlossen!');
    return;
  }
  mobSec = 60;
  renderMobilityStep();
}

function renderMobilityStep() {
  const step = MOBILITY_STEPS[mobIdx] || MOBILITY_STEPS[0];
  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('mob-step-name', `${mobIdx + 1}/${MOBILITY_STEPS.length}: ${step.name}`);
  setT('mob-step-desc', step.desc);
  setT('mob-clock', `${String(Math.floor(mobSec / 60)).padStart(2, '0')}:${String(mobSec % 60).padStart(2, '0')}`);
}

// Leistungssteigerung & Gewichtsverlauf
export function logWeightEntry() {
  const inp = document.getElementById('weight-entry-input');
  const val = parseFloat(inp?.value);
  if (!Number.isFinite(val) || val < 30 || val > 250) {
    return toastFn('Bitte gültiges Gewicht (30–250 kg) eingeben.');
  }
  if (!Array.isArray(state.weightLogs)) state.weightLogs = [];
  state.weightLogs.push(Number(val.toFixed(1)));
  inp.value = '';
  saveState();
  toastFn(`Gewicht ${val.toFixed(1)} kg gespeichert!`);
}

export function renderWeightChart() {
  const sBox = document.getElementById('strength-chart-box');
  const vols = Array.isArray(state.volumeLogs) && state.volumeLogs.length ? state.volumeLogs.slice(-7) : [1200, 1550, 1800, 2150];
  const maxV = Math.max(100, ...vols);
  if (sBox) {
    sBox.innerHTML = vols
      .map((v, idx) => {
        const pct = Math.max(16, Math.round((v / maxV) * 82));
        const isLast = idx === vols.length - 1;
        return `<div class="flex-1 flex flex-col items-center justify-end h-full gap-1">
          <span class="text-[8px] font-mono text-muted">${(v / 1000).toFixed(1)}t</span>
          <div class="w-full rounded-t-xl ${isLast ? 'accent-bg' : 'bg-indigo-400/35'} transition-all" style="height:${pct}%"></div>
          <span class="text-[9px] font-mono font-bold text-muted">T${idx + 1}</span>
        </div>`;
      })
      .join('');
  }
  const firstV = vols[0] || 1;
  const lastV = vols[vols.length - 1] || firstV;
  const incPct = Math.round(((lastV - firstV) / firstV) * 100);
  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('perf-growth-badge', `${incPct >= 0 ? '+' : ''}${incPct}%`);
  setT('perf-vol-val', formatVolume(state.totalVolume || 0, getUnit()));
  setT('perf-wo-val', state.totalWorkouts || 0);
  setT('perf-inc-val', `${incPct >= 0 ? '+' : ''}${incPct}%`);

  const wBox = document.getElementById('weight-chart-box');
  const wLogs = Array.isArray(state.weightLogs) && state.weightLogs.length ? state.weightLogs.slice(-8) : [78.8, 78.4, 78.0, 77.6];
  const minW = Math.min(...wLogs) - 0.5;
  const maxW = Math.max(...wLogs) + 0.5;
  const span = Math.max(0.5, maxW - minW);
  const coords = wLogs.map((w, i) => ({
    x: 18 + (i / Math.max(1, wLogs.length - 1)) * 264,
    y: 74 - ((w - minW) / span) * 56,
    w
  }));
  const pts = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const strokeColor = state.darkMode ? '#A5B4FC' : '#4F46E5';
  const fillColor = state.darkMode ? 'rgba(129,140,248,0.22)' : 'rgba(79,70,229,0.12)';
  const delta = (wLogs[wLogs.length - 1] - wLogs[0]).toFixed(1);
  setT('weight-delta-badge', `${Number(delta) > 0 ? '+' : ''}${delta} kg`);
  if (wBox) {
    wBox.innerHTML = `<svg viewBox="0 0 300 92" class="w-full h-full">
      <line x1="16" y1="18" x2="284" y2="18" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3"/>
      <line x1="16" y1="48" x2="284" y2="48" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3"/>
      <line x1="16" y1="78" x2="284" y2="78" stroke="currentColor" stroke-opacity="0.12"/>
      <polygon fill="${fillColor}" points="18,78 ${pts} 282,78" />
      <polyline fill="none" stroke="${strokeColor}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
      ${coords
        .map(
          (p) =>
            `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" fill="${strokeColor}" /><text x="${p.x.toFixed(1)}" y="${(p.y - 7).toFixed(1)}" text-anchor="middle" font-size="8" font-family="JetBrains Mono" fill="currentColor" opacity="0.75">${p.w}</text>`
        )
        .join('')}
    </svg>`;
  }
}

// KFA-Rechner (US-Navy)
export function syncBodyStatsInputs() {
  const bs = state.bodyStats || {};
  const setV = (id, v) => {
    const el = document.getElementById(id);
    if (el && v !== undefined) el.value = v;
  };
  setV('bm-gender', bs.gender || 'm');
  setV('bm-height', bs.height ?? 180);
  setV('bm-neck', bs.neck ?? 39);
  setV('bm-waist', bs.waist ?? 84);
  setV('bm-hip', bs.hip ?? 96);
  setV('bm-bicep', bs.bicep ?? 36);
  setV('bm-chest', bs.chest ?? 100);
  calcBodyFat(true);
}

export function calcBodyFat(silent = false) {
  const gender = document.getElementById('bm-gender')?.value || 'm';
  const height = Math.max(100, Number(document.getElementById('bm-height')?.value) || 180);
  const neck = Math.max(20, Number(document.getElementById('bm-neck')?.value) || 39);
  const waist = Math.max(40, Number(document.getElementById('bm-waist')?.value) || 84);
  const hip = Math.max(50, Number(document.getElementById('bm-hip')?.value) || 96);
  const bicep = Number(document.getElementById('bm-bicep')?.value) || 36;
  const chest = Number(document.getElementById('bm-chest')?.value) || 100;
  state.bodyStats = { gender, height, neck, waist, hip, bicep, chest };

  const kfa = computeBodyFatValue(state.bodyStats);
  const curW = state.weightLogs && state.weightLogs.length ? state.weightLogs[state.weightLogs.length - 1] : 78;
  const leanMass = (curW * (1 - kfa / 100)).toFixed(1);
  const fatMass = (curW * (kfa / 100)).toFixed(1);
  const badge = document.getElementById('kfa-result-badge');
  const det = document.getElementById('kfa-details');
  if (badge) badge.textContent = `${kfa.toFixed(1)} %`;
  if (det) det.textContent = `Magermasse: ${leanMass} kg • Fettmasse: ${fatMass} kg • Bizeps: ${bicep} cm • Brust: ${chest} cm`;
  if (!silent) {
    if (!Array.isArray(state.bodyHistory)) state.bodyHistory = [];
    const todayKey = getTodayKey();
    const entry = {
      date: todayKey,
      kfa: Number(kfa.toFixed(1)),
      waist,
      chest,
      bicep,
      neck,
      hip
    };
    const existingIdx = state.bodyHistory.findIndex((h) => h && h.date === todayKey);
    if (existingIdx !== -1) state.bodyHistory[existingIdx] = entry;
    else state.bodyHistory.push(entry);
    state.bodyHistory = state.bodyHistory.slice(-24);
    persistStateOnly();
    toastFn(`KFA & Körpermaße gespeichert: ${kfa.toFixed(1)} %`);
  }
  renderBodyHistoryChart();
}

export function setBodyHistoryMetric(metric) {
  bodyHistoryMetric = ['kfa', 'waist', 'chest', 'bicep'].includes(metric) ? metric : 'kfa';
  renderBodyHistoryChart();
}

export function renderBodyHistoryChart() {
  const box = document.getElementById('body-history-chart');
  if (!box) return;
  const metaMap = {
    kfa: { label: 'KFA', unit: '%', color: state.darkMode ? '#F472B6' : '#DB2777' },
    waist: { label: 'Taille', unit: 'cm', color: state.darkMode ? '#FBBF24' : '#D97706' },
    chest: { label: 'Brust', unit: 'cm', color: state.darkMode ? '#38BDF8' : '#0284C7' },
    bicep: { label: 'Bizeps', unit: 'cm', color: state.darkMode ? '#34D399' : '#059669' }
  };
  ['kfa', 'waist', 'chest', 'bicep'].forEach((m) => {
    const btn = document.getElementById(`bh-btn-${m}`);
    if (btn) {
      btn.className = m === bodyHistoryMetric
        ? 'px-2 py-0.5 rounded-full accent-bg text-[9px] font-black'
        : 'px-2 py-0.5 rounded-full surface-soft text-[9px] font-bold text-muted';
    }
  });
  const history = Array.isArray(state.bodyHistory) ? state.bodyHistory.slice(-10) : [];
  if (!history.length) {
    box.innerHTML = `<div class="text-[10px] text-muted text-center py-4">Tippe auf „Speichern“, um deinen ${metaMap[bodyHistoryMetric].label}-Verlauf aufzuzeichnen.</div>`;
    return;
  }
  const meta = metaMap[bodyHistoryMetric];
  const vals = history.map((h) => Number(h[bodyHistoryMetric]) || 0);
  const minV = Math.min(...vals) - 1;
  const maxV = Math.max(minV + 2, Math.max(...vals) + 1);
  const span = maxV - minV;
  const coords = history.map((h, i) => ({
    x: 20 + (i / Math.max(1, history.length - 1)) * 260,
    y: 66 - (((Number(h[bodyHistoryMetric]) || 0) - minV) / span) * 46,
    v: Number(h[bodyHistoryMetric]) || 0,
    d: h.date
  }));
  const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  box.innerHTML = `<svg viewBox="0 0 300 80" class="w-full h-20">
    <line x1="16" y1="68" x2="284" y2="68" stroke="currentColor" stroke-opacity="0.12"/>
    ${coords.length > 1 ? `<polyline fill="none" stroke="${meta.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />` : ''}
    ${coords.map((c) => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3" fill="${meta.color}" /><text x="${c.x.toFixed(1)}" y="${(c.y - 6).toFixed(1)}" text-anchor="middle" font-size="8" font-family="JetBrains Mono" fill="currentColor" opacity="0.82">${c.v}${meta.unit}</text>`).join('')}
  </svg>`;
}

// 12-Wochen-Trainingskalender & Wochen-Muskel-Balance Analytics
export function getTrainingCalendarData(days = 84) {
  const byDate = new Map();
  for (const w of state.workoutHistory || []) {
    if (!w || !w.date) continue;
    const prev = byDate.get(w.date) || { count: 0, volume: 0 };
    byDate.set(w.date, {
      count: prev.count + 1,
      volume: prev.volume + (Number(w.volume) || 0)
    });
  }
  const now = new Date();
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = formatLocalDateKey(d);
    const entry = byDate.get(key) || { count: 0, volume: 0 };
    result.push({ date: key, count: entry.count, volume: entry.volume });
  }
  return result;
}

export function getWeeklyMuscleBalance() {
  const now = new Date();
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  const cutoffKey = formatLocalDateKey(cutoff);
  const setsByGroup = {};
  for (const w of state.workoutHistory || []) {
    if (!w || !w.date || w.date < cutoffKey) continue;
    for (const ex of w.exercises || []) {
      const grp = mapGroupToHeatmapKey(ex.group || inferMuscleGroup(ex.name));
      const workSets = (ex.sets || []).filter((s) => s && s.type !== 'W').length;
      setsByGroup[grp] = (setsByGroup[grp] || 0) + workSets;
    }
  }
  const push = (setsByGroup['Brust'] || 0) + (setsByGroup['Vordere Schulter'] || 0) + (setsByGroup['Trizeps'] || 0);
  const pull = (setsByGroup['Lat / Rücken'] || 0) + (setsByGroup['Hintere Schulter'] || 0) + (setsByGroup['Trapez'] || 0) + (setsByGroup['Bizeps'] || 0);
  const upper = push + pull + (setsByGroup['Unterarme'] || 0);
  const lower = (setsByGroup['Quadrizeps'] || 0) + (setsByGroup['Hamstrings'] || 0) + (setsByGroup['Glutes / Po'] || 0) + (setsByGroup['Waden'] || 0);

  let advice = 'Starte Workouts für deine Wochen-Balance.';
  if (push + pull > 0) {
    if (push > pull * 1.6 && push >= 4) advice = `Push/Pull unausgeglichen (${push} vs. ${pull} Sätze) → mehr Rücken!`;
    else if (pull > push * 1.6 && pull >= 4) advice = `Pull dominiert (${pull} vs. ${push} Sätze) → mehr Brust/Schulter!`;
    else if (upper >= 8 && lower < upper * 0.3) advice = `Oberkörper (${upper}) vs. Beine (${lower}) → Beintag einplanen!`;
    else advice = `Starke Balance! Push ${push} · Pull ${pull} · Beine ${lower}`;
  }

  return { setsByGroup, push, pull, upper, lower, advice };
}

export function renderTrainingAnalytics() {
  const calBox = document.getElementById('training-calendar-heatmap');
  const activeBadge = document.getElementById('cal-active-days');
  if (calBox) {
    const data = getTrainingCalendarData(84);
    const activeDays = data.filter((d) => d.count > 0).length;
    if (activeBadge) activeBadge.textContent = `${activeDays} Tage aktiv (12 Wo.)`;
    const maxVol = Math.max(1000, ...data.map((d) => d.volume));
    calBox.innerHTML = `<div class="grid grid-flow-col grid-rows-7 gap-1 w-full">
      ${data
        .map((d) => {
          let cls = 'bg-slate-400/20';
          if (d.count > 0) {
            const ratio = d.volume / maxVol;
            cls = ratio > 0.7 ? 'bg-emerald-500' : ratio > 0.35 ? 'bg-indigo-500' : 'bg-indigo-400/60';
          }
          const title = d.count > 0 ? `${d.date}: ${d.count} Workout(s) • ${d.volume.toLocaleString('de-DE')} kg` : `${d.date}: Ruhetag`;
          return `<div title="${escapeAttr(title)}" class="w-full aspect-square rounded-[4px] ${cls}"></div>`;
        })
        .join('')}
    </div>`;
  }

  const balBox = document.getElementById('muscle-balance-box');
  if (balBox) {
    const bal = getWeeklyMuscleBalance();
    const entries = Object.entries(bal.setsByGroup)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const targetSets = 12;
    const barsHtml = entries.length
      ? entries
          .map(([grp, count]) => {
            const pct = Math.min(100, Math.round((count / targetSets) * 100));
            return `<div class="space-y-0.5">
              <div class="flex justify-between text-[10px] font-bold"><span>${escapeHtml(grp)}</span><span class="font-mono text-muted">${count}/${targetSets} Sätze</span></div>
              <div class="h-1.5 rounded-full bg-black/10 overflow-hidden"><div class="h-full accent-bg transition-all" style="width:${pct}%"></div></div>
            </div>`;
          })
          .join('')
      : `<div class="text-[10px] text-muted text-center py-2">Absolviere Workouts, um dein Wochen-Volumen je Muskelgruppe zu sehen.</div>`;
    balBox.innerHTML = `
      <div class="p-2.5 rounded-2xl surface-soft text-[10px] font-extrabold text-center accent-text">${escapeHtml(bal.advice)}</div>
      <div class="space-y-1.5">${barsHtml}</div>
    `;
  }
}

export function calc1RM() {
  const unit = getUnit();
  const w = Math.max(0, Number(document.getElementById('rm-weight')?.value) || 0);
  const r = Math.max(1, Math.min(30, Number(document.getElementById('rm-reps')?.value) || 1));
  const oneRm = Math.round(calcEpley1RM(w, r));
  const out = document.getElementById('rm-out');
  const wu = document.getElementById('rm-warmup');
  if (out) out.textContent = formatWeight(oneRm, unit);
  if (wu) wu.textContent = `Aufwärmsätze: ${formatWeight(Math.round(w * 0.6), unit)} × 8 • ${formatWeight(Math.round(w * 0.8), unit)} × 4`;
}
