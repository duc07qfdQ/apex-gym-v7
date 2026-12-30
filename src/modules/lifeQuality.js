// APEX LIFE — Life-Quality Engine (Lazy-loaded)
// Social-Media-Bewusstsein, Lebenszeit-Rechner, Side-Quest-Engine, „Mir ist langweilig“-Generator,
// Smart-Tagesplaner, Quest-Timer-Overlay, Life Wrapped & Erstbesuch-Onboarding.

import { saveState, state } from '../state/store.js';
import {
  escapeAttr,
  escapeHtml,
  formatLocalDateKey,
  getLastNDaysKeys,
  getTodayKey,
  parseDateKey,
  playBeep,
  vibrate
} from '../utils/helpers.js';
import { closeModal, openModal } from './modals.js';
import {
  DAY_TEMPLATES,
  EQUIVALENTS,
  LIFE_TIPS,
  QUEST_CATS,
  QUEST_CAT_MAP,
  SIDE_QUESTS
} from '../data/sideQuests.js';

const APP_TAGS = ['Instagram', 'TikTok', 'YouTube', 'Snapchat', 'X', 'Reddit', 'WhatsApp', 'Sonstige'];
const SCREEN_CHIPS = [0, 15, 30, 45, 60, 90, 120, 180, 240];
const MINDFUL_OPTS = [
  { val: 0, label: 'Kaum' },
  { val: 0.25, label: '~¼' },
  { val: 0.5, label: '~½' },
  { val: 0.75, label: 'Meist' }
];
const KIND_META = {
  routine: { label: 'Routine', color: '#F59E0B', emoji: '☀️' },
  focus: { label: 'Fokus', color: '#6366F1', emoji: '🎯' },
  sport: { label: 'Sport', color: '#10B981', emoji: '🏋️' },
  free: { label: 'Freizeit', color: '#38BDF8', emoji: '🌿' },
  quest: { label: 'Side Quest', color: '#EC4899', emoji: '✨' },
  evening: { label: 'Abend', color: '#8B5CF6', emoji: '🌙' }
};
const EDITOR_EMOJIS = ['☀️', '💻', '🎯', '🥗', '🏋️', '🏃', '📚', '🎨', '🍳', '💬', '🌿', '🌙'];
const ALLOWED_DURS = [5, 10, 15, 20, 30, 45, 60, 90];

const BADGE_DEFS = [
  { id: 'first_quest', emoji: '🌱', title: 'Erste Quest', desc: 'Deine erste bewusste Side Quest geschafft.' },
  { id: 'streak_7', emoji: '🔥', title: '7T Check-in', desc: '7 Tage in Folge Bildschirmzeit reflektiert.' },
  { id: 'reclaim_10h', emoji: '⏳', title: '10 h zurück', desc: 'Insgesamt 10 Stunden bewusst zurückgeholt.' },
  { id: 'under_limit_5', emoji: '🎯', title: '5× im Ziel', desc: '5 Tage unter deinem eigenen Wunsch-Limit.' },
  { id: 'all_cats', emoji: '🌈', title: 'Entdecker', desc: 'Alle 8 Side-Quest-Kategorien ausprobiert.' },
  { id: 'quests_25', emoji: '🏆', title: '25 Quests', desc: '25 Side Quests abgeschlossen.' }
];

let hooks = {
  showToast: () => {},
  switchTab: () => {},
  startNextWorkout: () => {},
  openMacroChef: () => {},
  openExerciseLibrary: () => {}
};

// Ephemerer UI-Status
let uiCheckinDay = 'today'; // 'today' | 'yesterday'
let uiDraftTotal = null;
let uiDraftMindful = null;
let uiDraftApps = null;
let uiCalcRange = 'year'; // 'week' | 'month' | 'year' | 'life'
let uiCalcIncludeMindful = false;
let uiAppsOpen = false;
let uiBoredFilter = { maxMin: 30, cats: [], energy: 'any', currentId: null };
let uiOnboard = { step: 0, baselineMin: 90, limitMin: 60, prefCats: [], age: '' };
let uiEditor = { id: null, start: '14:00', dur: 45, title: '', emoji: '🎯', kind: 'focus' };
let questTimerInterval = null;
let questPaused = false;
let questPausedAt = 0;

export function configureLife(cfg = {}) {
  hooks = { ...hooks, ...cfg };
}

function getLife() {
  if (!state.life || typeof state.life !== 'object') {
    state.life = {
      v: 1,
      onboarded: false,
      baselineMin: null,
      limitMin: 60,
      age: null,
      prefCats: [],
      screenLogs: {},
      questLog: [],
      activeQuest: null,
      rerolls: {},
      dayPlans: {},
      wakeTime: '07:00',
      sleepTime: '23:00',
      badges: []
    };
  }
  return state.life;
}

// --- Datum & Zeit-Helfer ---
function shiftDateKey(key, delta) {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + delta);
  return formatLocalDateKey(d);
}

function toMinOfDay(hhmm) {
  const [h, m] = String(hhmm || '00:00').split(':').map((x) => parseInt(x, 10) || 0);
  return Math.max(0, Math.min(1439, h * 60 + m));
}

function fromMinOfDay(min) {
  const clamped = Math.max(0, Math.min(1439, Math.round(min)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function fmtDur(totalMin) {
  const m = Math.max(0, Math.round(Number(totalMin) || 0));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r} min`;
  if (r === 0) return `${h} h`;
  return `${h} h ${r} min`;
}

function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function hashStr(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function getQuestById(id) {
  return SIDE_QUESTS.find((q) => q.id === id) || SIDE_QUESTS[0];
}

function autopilotMin(entry) {
  if (!entry) return 0;
  const total = Math.max(0, Number(entry.total) || 0);
  const mindful = Math.max(0, Math.min(0.9, Number(entry.mindful) || 0));
  return Math.round(total * (1 - mindful));
}

function getDailyTip(dateKey = getTodayKey()) {
  return LIFE_TIPS[hashStr(`tip:${dateKey}`) % LIFE_TIPS.length];
}

// --- Kern-Berechnungen ---
function calcReclaimedToday(dateKey = getTodayKey()) {
  const life = getLife();
  const qMin = life.questLog
    .filter((q) => q.date === dateKey)
    .reduce((s, q) => s + (Number(q.min) || 0), 0);
  const log = life.screenLogs[dateKey];
  const saved = log && Number.isFinite(Number(life.baselineMin))
    ? Math.max(0, Number(life.baselineMin) - autopilotMin(log))
    : 0;
  return qMin + saved;
}

function calcReclaimedAllTime() {
  const life = getLife();
  const days = new Set([
    ...life.questLog.map((q) => q.date),
    ...Object.keys(life.screenLogs)
  ]);
  let sum = 0;
  days.forEach((d) => { sum += calcReclaimedToday(d); });
  return sum;
}

function calcCheckinStreak() {
  const life = getLife();
  const today = getTodayKey();
  let cur = life.screenLogs[today] ? today : shiftDateKey(today, -1);
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    if (!life.screenLogs[cur]) break;
    streak += 1;
    cur = shiftDateKey(cur, -1);
  }
  return streak;
}

function getPredictedAutopilotMin(excludeToday = true) {
  const life = getLife();
  const today = getTodayKey();
  const keys = getLastNDaysKeys(excludeToday ? shiftDateKey(today, -1) : today, 7);
  const vals = keys
    .map((k) => life.screenLogs[k])
    .filter(Boolean)
    .map((e) => autopilotMin(e));
  if (vals.length) return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  if (Number.isFinite(Number(life.baselineMin)) && life.baselineMin > 0) return Math.round(life.baselineMin);
  return 60;
}

function getCalcDailyMinutes() {
  const life = getLife();
  const keys = getLastNDaysKeys(getTodayKey(), 30);
  const entries = keys.map((k) => life.screenLogs[k]).filter(Boolean);
  if (entries.length) {
    const sum = entries.reduce(
      (s, e) => s + (uiCalcIncludeMindful ? Math.max(0, Number(e.total) || 0) : autopilotMin(e)),
      0
    );
    return sum / entries.length;
  }
  if (Number.isFinite(Number(life.baselineMin)) && life.baselineMin > 0) return Number(life.baselineMin);
  return Number(life.limitMin) || 60;
}

function pickDailyQuest(dateKey = getTodayKey()) {
  const life = getLife();
  const predicted = getPredictedAutopilotMin(true);
  const capped = Math.min(90, Math.max(15, predicted));
  let targetDur = 15;
  for (const d of ALLOWED_DURS) {
    if (d <= capped) targetDur = d;
  }
  const recentKeys = new Set(getLastNDaysKeys(shiftDateKey(dateKey, -1), 7));
  const recentIds = new Set(life.questLog.filter((q) => recentKeys.has(q.date)).map((q) => q.id));

  let pool = SIDE_QUESTS.filter((q) => q.min === targetDur && !recentIds.has(q.id));
  if (pool.length < 3) {
    pool = SIDE_QUESTS.filter((q) => q.min <= targetDur && q.min >= Math.max(10, targetDur - 15) && !recentIds.has(q.id));
  }
  if (!pool.length) pool = SIDE_QUESTS.filter((q) => q.min === targetDur);
  if (!pool.length) pool = SIDE_QUESTS;

  const pref = new Set(life.prefCats || []);
  const weighted = [];
  pool.forEach((q) => {
    weighted.push(q);
    if (pref.has(q.cat)) weighted.push(q);
  });
  const reroll = Number(life.rerolls[dateKey]) || 0;
  const idx = hashStr(`dq:${dateKey}:${reroll}`) % weighted.length;
  return { quest: weighted[idx], predicted, targetDur, reroll };
}

function getWeekComparison() {
  const life = getLife();
  const today = getTodayKey();
  const thisKeys = getLastNDaysKeys(today, 7);
  const prevEnd = shiftDateKey(thisKeys[0], -1);
  const prevKeys = getLastNDaysKeys(prevEnd, 7);
  const avg = (keys) => {
    const vals = keys.map((k) => life.screenLogs[k]).filter(Boolean).map(autopilotMin);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };
  const cur = avg(thisKeys);
  const prev = avg(prevKeys);
  const pct = cur !== null && prev && prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null;

  // Top-App der letzten 7 Tage
  const counts = {};
  thisKeys.forEach((k) => {
    const e = life.screenLogs[k];
    if (!e || !Array.isArray(e.apps)) return;
    e.apps.forEach((a) => { counts[a] = (counts[a] || 0) + 1; });
  });
  const topAppEntry = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || null;

  return {
    curAvg: cur !== null ? Math.round(cur) : null,
    prevAvg: prev !== null ? Math.round(prev) : null,
    pct,
    topApp: topAppEntry ? topAppEntry[0] : null,
    thisTotalMin: thisKeys.reduce((s, k) => s + (Number(life.screenLogs[k]?.total) || 0), 0),
    thisAutoMin: thisKeys.reduce((s, k) => s + autopilotMin(life.screenLogs[k]), 0),
    thisDaysLogged: thisKeys.filter((k) => Boolean(life.screenLogs[k])).length
  };
}

function checkBadges() {
  const life = getLife();
  const have = new Set(life.badges || []);
  const qCount = life.questLog.length;
  const reclaimed = calcReclaimedAllTime();
  const streak = calcCheckinStreak();
  const underLimit = Object.values(life.screenLogs).filter((e) => autopilotMin(e) <= life.limitMin).length;
  const cats = new Set(life.questLog.map((q) => q.cat));

  const checks = {
    first_quest: qCount >= 1,
    streak_7: streak >= 7,
    reclaim_10h: reclaimed >= 600,
    under_limit_5: underLimit >= 5,
    all_cats: cats.size >= QUEST_CATS.length,
    quests_25: qCount >= 25
  };
  let unlocked = null;
  BADGE_DEFS.forEach((b) => {
    if (checks[b.id] && !have.has(b.id)) {
      life.badges.push(b.id);
      unlocked = b;
    }
  });
  if (unlocked) {
    hooks.showToast(`${unlocked.emoji} Badge freigeschaltet: ${unlocked.title}!`);
  }
}

// --- Tagesplaner Helfer ---
function getSortedPlan(dateKey = getTodayKey()) {
  const life = getLife();
  const arr = Array.isArray(life.dayPlans[dateKey]) ? [...life.dayPlans[dateKey]] : [];
  arr.sort((a, b) => toMinOfDay(a.start) - toMinOfDay(b.start));
  return arr;
}

function computeTimelineEntries(dateKey = getTodayKey()) {
  const life = getLife();
  const blocks = getSortedPlan(dateKey);
  const wake = toMinOfDay(life.wakeTime || '07:00');
  const sleep = toMinOfDay(life.sleepTime || '23:00');
  const out = [];
  let cursor = wake;
  let lastEnd = -1;
  blocks.forEach((b) => {
    const st = toMinOfDay(b.start);
    const en = Math.min(1440, st + Math.max(5, Number(b.dur) || 30));
    if (st - cursor >= 20) {
      out.push({ type: 'gap', startMin: cursor, endMin: st, dur: st - cursor });
    }
    const overlap = lastEnd > st;
    out.push({ type: 'block', block: b, startMin: st, endMin: en, overlap });
    cursor = Math.max(cursor, en);
    lastEnd = Math.max(lastEnd, en);
  });
  if (sleep - cursor >= 20) {
    out.push({ type: 'gap', startMin: cursor, endMin: sleep, dur: sleep - cursor });
  }
  return out;
}

function pickQuestForDuration(maxDur, seedStr = 'plan') {
  const isLate = new Date().getHours() >= 21;
  const life = getLife();
  let cands = SIDE_QUESTS.filter((q) => q.min <= maxDur && (!isLate || (q.place !== 'outdoor' && q.energy !== 'high')));
  if (!cands.length) cands = SIDE_QUESTS.filter((q) => q.min <= Math.max(5, maxDur));
  if (!cands.length) cands = SIDE_QUESTS.filter((q) => q.min === 5);
  const bestMin = Math.max(...cands.map((q) => q.min));
  let top = cands.filter((q) => q.min >= Math.max(10, bestMin - 15));
  if (!top.length) top = cands;
  const pref = new Set(life.prefCats || []);
  const weighted = [];
  top.forEach((q) => {
    weighted.push(q);
    if (pref.has(q.cat)) weighted.push(q);
  });
  return weighted[hashStr(seedStr) % weighted.length];
}

// --- Draft Synchronisierung Check-in ---
function getCheckinDateKey() {
  const today = getTodayKey();
  return uiCheckinDay === 'yesterday' ? shiftDateKey(today, -1) : today;
}

function syncDraftFromLog() {
  const life = getLife();
  const key = getCheckinDateKey();
  const e = life.screenLogs[key];
  uiDraftTotal = e ? Number(e.total) || 0 : (Number.isFinite(Number(life.baselineMin)) ? Number(life.baselineMin) : 60);
  uiDraftMindful = e ? Number(e.mindful) || 0 : 0.25;
  uiDraftApps = e && Array.isArray(e.apps) ? [...e.apps] : [];
}

// --- Konfetti CSS einmalig ---
function launchConfetti() {
  if (typeof document === 'undefined') return;
  const wrap = document.createElement('div');
  wrap.className = 'life-confetti-layer';
  const colors = ['#6366F1', '#38BDF8', '#EC4899', '#10B981', '#F59E0B', '#A855F7'];
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('span');
    p.className = 'life-confetti-piece';
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = `${(Math.random() * 0.45).toFixed(2)}s`;
    p.style.animationDuration = `${(1.8 + Math.random() * 1.1).toFixed(2)}s`;
    p.style.transform = `rotate(${Math.round(Math.random() * 360)}deg)`;
    wrap.appendChild(p);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 3300);
}

// --- SVG Helfer ---
function buildRingSvg(val, max, color, size = 76, stroke = 8) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, Math.max(0, val / max)) : 0;
  const off = circ * (1 - pct);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="shrink-0">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"
      transform="rotate(-90 ${size / 2} ${size / 2})" class="life-ring-anim"/>
  </svg>`;
}

function buildChartSvg() {
  const life = getLife();
  const today = getTodayKey();
  const keys = getLastNDaysKeys(today, 14);
  const totals = keys.map((k) => Number(life.screenLogs[k]?.total) || 0);
  const maxVal = Math.max(life.limitMin * 1.25, ...totals, 60);
  const W = 320;
  const H = 122;
  const padT = 10;
  const padB = 22;
  const plotH = H - padT - padB;
  const colW = W / 14;
  const barW = Math.min(14, colW * 0.6);

  const limitY = padT + plotH - (Math.min(maxVal, life.limitMin) / maxVal) * plotH;
  let bars = '';
  keys.forEach((k, i) => {
    const e = life.screenLogs[k];
    const auto = e ? autopilotMin(e) : 0;
    const mind = e ? Math.max(0, (Number(e.total) || 0) - auto) : 0;
    const hAuto = (auto / maxVal) * plotH;
    const hMind = (mind / maxVal) * plotH;
    const x = i * colW + (colW - barW) / 2;
    const yAuto = padT + plotH - hAuto;
    const yMind = yAuto - hMind;
    const isToday = k === today;
    if (!e) {
      bars += `<rect x="${x.toFixed(1)}" y="${(padT + plotH - 3).toFixed(1)}" width="${barW.toFixed(1)}" height="3" rx="1.5" fill="rgba(148,163,184,0.28)"/>`;
    } else {
      if (hAuto > 0.5) {
        bars += `<rect x="${x.toFixed(1)}" y="${yAuto.toFixed(1)}" width="${barW.toFixed(1)}" height="${hAuto.toFixed(1)}" rx="3" fill="${isToday ? '#EC4899' : '#8B5CF6'}"/>`;
      }
      if (hMind > 0.5) {
        bars += `<rect x="${x.toFixed(1)}" y="${yMind.toFixed(1)}" width="${barW.toFixed(1)}" height="${hMind.toFixed(1)}" rx="3" fill="#10B981"/>`;
      }
    }
    if (isToday || i === 0 || i === 6) {
      const label = isToday ? 'Heute' : `${parseInt(k.slice(8, 10), 10)}.`;
      bars += `<text x="${(i * colW + colW / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="8.5" font-weight="${isToday ? '800' : '600'}" fill="${isToday ? '#A5B4FC' : '#94A3B8'}">${label}</text>`;
    }
  });

  return `<svg viewBox="0 0 ${W} ${H}" class="w-full h-auto overflow-visible">
    <line x1="0" x2="${W}" y1="${limitY.toFixed(1)}" y2="${limitY.toFixed(1)}" stroke="#10B981" stroke-opacity="0.55" stroke-width="1" stroke-dasharray="4 3"/>
    <text x="2" y="${(limitY - 3).toFixed(1)}" text-anchor="start" font-size="7.5" font-weight="800" fill="#10B981">Limit ${life.limitMin}m</text>
    ${bars}
  </svg>`;
}

// --- Render: Kompakte Home-Karte ---
export function renderLifeHomeCard() {
  const el = document.getElementById('life-home-card');
  if (!el) return;
  const life = getLife();
  const today = getTodayKey();
  const log = life.screenLogs[today];
  const auto = log ? autopilotMin(log) : 0;
  const over = log && auto > life.limitMin;
  const ringColor = over ? '#F59E0B' : '#10B981';
  const totalReclaimed = calcReclaimedAllTime();
  const dq = pickDailyQuest(today);
  const doneToday = life.questLog.some((q) => q.date === today && q.daily);
  const active = life.activeQuest;

  el.innerHTML = `
    <div onclick="switchTab('life')" role="button" tabindex="0" class="life-home-card surface-card p-3.5 rounded-[24px] border flex items-center gap-3 cursor-pointer active:scale-[0.985] transition">
      <div class="relative shrink-0 flex items-center justify-center">
        ${buildRingSvg(log ? auto : 0, life.limitMin, log ? ringColor : '#6366F1', 50, 5)}
        <div class="absolute inset-0 flex items-center justify-center text-[9px] font-mono font-black">${log ? `${auto}m` : '—'}</div>
      </div>
      <div class="min-w-0 flex-1 space-y-1">
        ${active
          ? `<div class="text-[10px] font-extrabold text-amber-400">⏳ Side Quest läuft – tippen zum Fortsetzen</div>`
          : `<div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-extrabold uppercase tracking-wider accent-text">🌿 Life • Lebenszeit</span>
              <span class="text-[10px] font-mono font-bold text-emerald-500">+${escapeHtml(fmtDur(totalReclaimed))}</span>
            </div>`}
        ${log
          ? `<div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold truncate">${doneToday ? '✅ ' : ''}${escapeHtml(dq.quest.emoji)} ${escapeHtml(dq.quest.title)} (${dq.quest.min}m)</span>
              <button type="button" onclick="event.stopPropagation();lifeAction('startDaily')" class="px-2.5 py-1 rounded-full accent-bg text-[10px] font-black shrink-0">${doneToday ? 'Nochmal' : '▶'}</button>
            </div>`
          : `<div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[10px] text-muted font-semibold">Heute:</span>
              <button type="button" onclick="event.stopPropagation();lifeAction('quickLog',30)" class="px-2 py-0.5 rounded-full surface-soft text-[10px] font-extrabold">30m</button>
              <button type="button" onclick="event.stopPropagation();lifeAction('quickLog',60)" class="px-2 py-0.5 rounded-full surface-soft text-[10px] font-extrabold">60m</button>
              <button type="button" onclick="event.stopPropagation();lifeAction('quickLog',120)" class="px-2 py-0.5 rounded-full surface-soft text-[10px] font-extrabold">120m</button>
            </div>`}
      </div>
    </div>`;
}

// --- Render: Haupt-Tab #life-root ---
export function renderLifeTab() {
  const root = document.getElementById('life-root');
  if (!root) return;
  const life = getLife();
  if (uiDraftTotal === null) syncDraftFromLog();

  const today = getTodayKey();
  const todayLog = life.screenLogs[today];
  const autoToday = todayLog ? autopilotMin(todayLog) : 0;
  const overToday = todayLog && autoToday > life.limitMin;
  const ringColor = overToday ? '#F59E0B' : '#10B981';

  const reclaimedToday = calcReclaimedToday(today);
  const reclaimedTotal = calcReclaimedAllTime();
  const streak = calcCheckinStreak();
  const qDoneTotal = life.questLog.length;

  const showEveningReminder = !todayLog && new Date().getHours() >= 19;
  const cmp = getWeekComparison();
  const dq = pickDailyQuest(today);
  const dqCat = QUEST_CAT_MAP[dq.quest.cat] || QUEST_CATS[0];
  const dailyDone = life.questLog.some((q) => q.date === today && q.daily);
  const rerollsLeft = Math.max(0, 2 - dq.reroll);

  // Rechner
  const dailyCalcMin = getCalcDailyMinutes();
  const mult = uiCalcRange === 'week' ? 7 : uiCalcRange === 'month' ? 30 : uiCalcRange === 'year' ? 365 : 365;
  let totalCalcHours = (dailyCalcMin * mult) / 60;
  let lifeExtraText = '';
  let showAgePicker = false;
  if (uiCalcRange === 'life') {
    if (Number.isFinite(Number(life.age)) && Number(life.age) >= 10 && Number(life.age) <= 79) {
      const remYears = Math.max(1, 80 - Number(life.age));
      totalCalcHours = (dailyCalcMin * 365 * remYears) / 60;
      const awakeYears = totalCalcHours / (16 * 365);
      lifeExtraText = `≈ ${awakeYears.toFixed(1).replace('.', ',')} wache Jahre (bis 80)`;
    } else {
      showAgePicker = true;
    }
  }
  const fullDays = totalCalcHours / 16;
  const rangeLabel = uiCalcRange === 'week' ? 'pro Woche' : uiCalcRange === 'month' ? 'pro Monat' : uiCalcRange === 'year' ? 'pro Jahr' : 'in deiner Restzeit';

  const eqTiles = EQUIVALENTS.slice(0, 6).map((eq) => {
    const raw = totalCalcHours / eq.hoursPerUnit;
    const valStr = eq.mode === 'pct'
      ? (raw >= 1 ? `${raw.toFixed(1).replace('.', ',')}×` : `${Math.round(raw * 100)} %`)
      : `${raw >= 10 ? Math.round(raw) : raw.toFixed(1).replace('.', ',')}×`;
    return `<div class="surface-soft p-2.5 rounded-2xl text-left">
      <div class="text-base leading-none">${eq.emoji}</div>
      <div class="text-sm font-mono font-black mt-1">ca. ${escapeHtml(valStr)}</div>
      <div class="text-[10px] text-muted font-semibold leading-tight">${escapeHtml(eq.label)}</div>
    </div>`;
  }).join('');

  // Timeline
  const timeline = computeTimelineEntries(today);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  let nowLineInserted = false;
  const timelineHtml = timeline.length
    ? timeline.map((entry) => {
        let prefix = '';
        if (!nowLineInserted) {
          const refStart = entry.type === 'block' ? entry.startMin : entry.startMin;
          const refEnd = entry.type === 'block' ? entry.endMin : entry.endMin;
          if (nowMin >= refStart && nowMin <= refEnd) {
            nowLineInserted = true;
            prefix = `<div class="life-now-line my-1"><span>${fromMinOfDay(nowMin)}</span></div>`;
          }
        }
        if (entry.type === 'gap') {
          return `${prefix}<div class="flex items-stretch gap-3 py-1">
            <div class="w-9 flex flex-col items-center shrink-0"><div class="life-tl-line flex-1"></div></div>
            <div class="flex-1 rounded-2xl border border-dashed border-slate-400/35 px-3 py-2 flex items-center justify-between gap-2">
              <div class="text-[11px] text-muted font-semibold">
                <span class="font-mono">${fromMinOfDay(entry.startMin)}–${fromMinOfDay(entry.endMin)}</span> • Freies Fenster · ${entry.dur} Min
              </div>
              <button type="button" onclick="lifeAction('fillGap',${entry.startMin},${entry.dur})" class="px-2.5 py-1 rounded-full surface-soft text-[10px] font-extrabold accent-text shrink-0">✨ Vorschlag</button>
            </div>
          </div>`;
        }
        const b = entry.block;
        const km = KIND_META[b.kind] || KIND_META.focus;
        const endStr = fromMinOfDay(entry.endMin);
        const playBtn = b.kind === 'sport'
          ? `<button type="button" onclick="lifeAction('startBlockSport')" class="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 text-[11px] font-black shrink-0" title="Training starten">▶</button>`
          : b.questId
            ? `<button type="button" onclick="lifeAction('startQuestById','${escapeAttr(b.questId)}')" class="w-7 h-7 rounded-full bg-pink-500/20 text-pink-400 text-[11px] font-black shrink-0" title="Quest starten">▶</button>`
            : '';
        return `${prefix}<div class="flex items-stretch gap-3 py-1">
          <div class="w-9 flex flex-col items-center shrink-0">
            <div class="w-9 h-9 rounded-full flex items-center justify-center text-base shadow-sm shrink-0" style="background:${km.color}26;border:1.5px solid ${km.color}88">${escapeHtml(b.emoji || km.emoji)}</div>
            <div class="life-tl-line flex-1 mt-1"></div>
          </div>
          <div class="flex-1 surface-soft rounded-2xl px-3 py-2.5 border ${entry.overlap ? 'border-amber-400/80' : ''} flex items-center justify-between gap-2 ${b.done ? 'opacity-55' : ''}">
            <div class="min-w-0 flex-1" onclick="lifeAction('toggleBlockDone','${escapeAttr(b.id)}')">
              <div class="text-[10px] font-mono text-muted font-bold">${escapeHtml(b.start)}–${endStr} • ${b.dur}m${entry.overlap ? ' • ⚠️ Überlappt' : ''}</div>
              <div class="text-xs font-extrabold truncate ${b.done ? 'line-through' : ''}">${escapeHtml(b.title)}</div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              ${playBtn}
              <button type="button" onclick="lifeAction('toggleBlockDone','${escapeAttr(b.id)}')" class="w-7 h-7 rounded-full ${b.done ? 'bg-emerald-500 text-white' : 'surface-card border'} text-[11px] font-black" title="Abhaken">${b.done ? '✓' : ''}</button>
              <button type="button" onclick="lifeAction('openBlockEditor','${escapeAttr(b.id)}')" class="w-7 h-7 rounded-full surface-card border text-[11px]" title="Bearbeiten">✎</button>
            </div>
          </div>
        </div>`;
      }).join('')
    : `<div class="text-center py-4 text-xs text-muted">Noch kein Tagesplan für heute – wähle oben eine Vorlage oder tippe auf „+ Block“.</div>`;

  // Badges
  const haveBadges = new Set(life.badges || []);
  const badgesHtml = BADGE_DEFS.map((b) => {
    const on = haveBadges.has(b.id);
    return `<div class="surface-soft p-2.5 rounded-2xl text-center shrink-0 w-[86px] ${on ? 'border border-indigo-400/50' : 'opacity-45 grayscale'}" title="${escapeAttr(b.desc)}">
      <div class="text-xl leading-none">${b.emoji}</div>
      <div class="text-[9.5px] font-black mt-1.5 leading-tight">${escapeHtml(b.title)}</div>
    </div>`;
  }).join('');

  // Check-in Chips
  const checkinKey = getCheckinDateKey();
  const isSavedToday = Boolean(life.screenLogs[checkinKey]);
  const chipHtml = SCREEN_CHIPS.map((m) => {
    const active = uiDraftTotal === m;
    const lbl = m === 240 ? '240+' : m >= 60 && m % 60 === 0 ? `${m / 60}h` : `${m}m`;
    return `<button type="button" onclick="lifeAction('setDraftTotal',${m})" class="px-2.5 py-1.5 rounded-full text-[11px] font-extrabold transition ${active ? 'accent-bg' : 'surface-soft text-muted'}">${lbl}</button>`;
  }).join('');
  const mindfulHtml = MINDFUL_OPTS.map((o) => {
    const active = Math.abs((uiDraftMindful ?? 0) - o.val) < 0.05;
    return `<button type="button" onclick="lifeAction('setDraftMindful',${o.val})" class="flex-1 py-1.5 rounded-full text-[11px] font-extrabold transition ${active ? 'bg-emerald-500 text-white' : 'surface-soft text-muted'}">${o.label}</button>`;
  }).join('');
  const appsHtml = APP_TAGS.map((app) => {
    const on = (uiDraftApps || []).includes(app);
    return `<button type="button" onclick="lifeAction('toggleDraftApp','${escapeAttr(app)}')" class="px-2.5 py-1 rounded-full text-[10px] font-bold transition ${on ? 'accent-bg' : 'surface-soft text-muted'}">${escapeHtml(app)}</button>`;
  }).join('');

  // Link-Button der Tages-Quest
  const linkBtn = dq.quest.link === 'workout'
    ? `<button type="button" onclick="lifeAction('questLink','workout')" class="px-3 py-2 rounded-full bg-white/15 text-white text-[11px] font-extrabold">🏋️ Workout starten</button>`
    : dq.quest.link === 'chef'
      ? `<button type="button" onclick="lifeAction('questLink','chef')" class="px-3 py-2 rounded-full bg-white/15 text-white text-[11px] font-extrabold">👨‍🍳 Rezept-Ideen</button>`
      : dq.quest.link === 'mobility'
        ? `<button type="button" onclick="lifeAction('questLink','mobility')" class="px-3 py-2 rounded-full bg-white/15 text-white text-[11px] font-extrabold">🤸 Mobility</button>`
        : '';

  // Active Quest Banner
  const activeBanner = life.activeQuest
    ? `<button type="button" onclick="lifeAction('resumeQuest')" class="w-full p-3 rounded-[22px] bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white flex items-center justify-between text-xs font-extrabold shadow-lg active:scale-[0.98] transition">
        <span>⏳ Side Quest läuft: ${escapeHtml(getQuestById(life.activeQuest.id).title)}</span>
        <span>Fortsetzen →</span>
      </button>`
    : '';

  root.innerHTML = `
    ${activeBanner}

    <!-- 1) HERO: Lebenszeit-Konto (Opal-Stil) -->
    <div class="life-hero p-5 relative overflow-hidden">
      <div class="flex items-center justify-between gap-3 relative z-10">
        <div class="space-y-1 min-w-0">
          <div class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-indigo-200/90">Heute bewusst zurückgeholt</div>
          <div class="text-3xl font-black tracking-tight font-mono leading-none">${escapeHtml(fmtDur(reclaimedToday))}</div>
          <div class="text-[11px] text-slate-300 font-medium">
            ${todayLog
              ? `Autopilot heute: <b class="text-white">${autoToday} min</b> / ${life.limitMin} min Ziel`
              : `Wunsch-Limit: <b class="text-white">${life.limitMin} min</b> / Tag`}
          </div>
        </div>
        <div class="relative flex items-center justify-center shrink-0">
          ${buildRingSvg(todayLog ? autoToday : 0, life.limitMin, todayLog ? ringColor : '#818CF8', 82, 8)}
          <div class="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
            <span class="text-xs font-mono font-black text-white">${todayLog ? `${autoToday}m` : '—'}</span>
            <span class="text-[8.5px] font-bold text-slate-300 uppercase">Scroll</span>
          </div>
        </div>
      </div>
      <div class="grid grid-cols-3 gap-2 mt-4 pt-3.5 border-t border-white/10 relative z-10 text-center">
        <div>
          <div class="text-sm font-mono font-black text-emerald-300">${escapeHtml(fmtDur(reclaimedTotal))}</div>
          <div class="text-[9.5px] text-slate-300 font-semibold">Gesamt zurück</div>
        </div>
        <div>
          <div class="text-sm font-mono font-black text-amber-300">🔥 ${streak}</div>
          <div class="text-[9.5px] text-slate-300 font-semibold">Check-in Streak</div>
        </div>
        <div>
          <div class="text-sm font-mono font-black text-sky-300">✨ ${qDoneTotal}</div>
          <div class="text-[9.5px] text-slate-300 font-semibold">Quests erledigt</div>
        </div>
      </div>
    </div>

    ${showEveningReminder ? `<div class="px-3.5 py-2 rounded-2xl surface-soft border flex items-center justify-between text-[11px] font-bold">
      <span>🌙 Kurz reflektieren? Wie war deine Bildschirmzeit heute?</span>
      <span class="accent-text">5 Sek.</span>
    </div>` : ''}

    <!-- 2) Check-in-Karte -->
    <div class="surface-card p-4 rounded-[28px] border space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-sm font-black">📱 Bildschirmzeit-Check-in</h3>
        <div class="p-0.5 rounded-full surface-soft flex text-[10px] font-extrabold">
          <button type="button" onclick="lifeAction('setCheckinDay','today')" class="px-2.5 py-1 rounded-full ${uiCheckinDay === 'today' ? 'accent-bg' : 'text-muted'}">Heute</button>
          <button type="button" onclick="lifeAction('setCheckinDay','yesterday')" class="px-2.5 py-1 rounded-full ${uiCheckinDay === 'yesterday' ? 'accent-bg' : 'text-muted'}">Gestern</button>
        </div>
      </div>
      <div class="flex flex-wrap gap-1.5">${chipHtml}</div>
      <div class="flex items-center justify-between gap-2 surface-soft rounded-2xl px-3 py-2">
        <span class="text-[11px] font-bold text-muted">Fein einstellen (Min.)</span>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="lifeAction('stepDraftTotal',-5)" class="w-7 h-7 rounded-full surface-card border text-xs font-black">−5</button>
          <input type="number" id="life-draft-input" min="0" max="960" value="${Math.max(0, Number(uiDraftTotal) || 0)}" onchange="lifeAction('setDraftTotalInput',this.value)" aria-label="Bildschirmzeit in Minuten" class="input-field w-16 rounded-xl px-2 py-1 text-center text-xs font-mono font-black border">
          <button type="button" onclick="lifeAction('stepDraftTotal',5)" class="w-7 h-7 rounded-full surface-card border text-xs font-black">+5</button>
        </div>
      </div>
      <div class="space-y-1.5">
        <div class="text-[11px] font-bold text-muted">Wie viel davon war bewusst (Chats, News, Lernen)?</div>
        <div class="flex gap-1.5">${mindfulHtml}</div>
      </div>
      <details ${uiAppsOpen ? 'open' : ''} ontoggle="lifeAction('setAppsOpen',this.open)" class="rounded-2xl surface-soft px-3 py-2">
        <summary class="text-[11px] font-bold text-muted cursor-pointer list-none flex items-center justify-between">
          <span>Apps markieren (optional${(uiDraftApps || []).length ? ` • ${uiDraftApps.length}` : ''})</span>
          <span>▾</span>
        </summary>
        <div class="flex flex-wrap gap-1.5 pt-2">${appsHtml}</div>
      </details>
      <button type="button" onclick="lifeAction('saveCheckin')" class="w-full py-3 rounded-full accent-bg text-xs font-black active:scale-[0.98] transition">${isSavedToday ? '✓ Eintrag aktualisieren' : '✓ Check-in speichern'} (${Math.round((Number(uiDraftTotal) || 0) * (1 - (Number(uiDraftMindful) || 0)))} min Autopilot)</button>
      <p class="text-[10px] text-muted leading-snug">Tipp: Die genaue Zahl findest du unter iOS → Bildschirmzeit bzw. Android → Digital Wellbeing.</p>
    </div>

    <!-- 3) 14-Tage-Verlauf -->
    <div class="surface-card p-4 rounded-[28px] border space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-sm font-black">📈 Verlauf (14 Tage)</h3>
        <div class="flex items-center gap-2 text-[9.5px] font-bold text-muted">
          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-violet-500 inline-block"></span>Autopilot</span>
          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>Bewusst</span>
        </div>
      </div>
      ${buildChartSvg()}
      <div class="text-[11px] font-bold leading-snug">
        ${cmp.pct !== null
          ? cmp.pct <= 0
            ? `<span class="text-emerald-500">${cmp.pct} % ggü. Vorwoche 🎉</span> – starkes Bewusstsein!`
            : `<span class="text-amber-500">Etwas mehr als letzte Woche – völlig okay.</span> <span class="text-muted font-medium">${escapeHtml(getDailyTip(today))}</span>`
          : `<span class="text-muted font-medium">${escapeHtml(getDailyTip(today))}</span>`}
      </div>
      ${cmp.topApp ? `<div class="text-[10px] text-muted font-semibold">Häufigste App (7T): <b class="text-current">${escapeHtml(cmp.topApp)}</b></div>` : ''}
    </div>

    <!-- 4) „Was wäre drin gewesen?“-Rechner -->
    <div class="surface-card p-4 rounded-[28px] border space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-sm font-black">⏳ Was wäre drin gewesen?</h3>
        <button type="button" onclick="lifeAction('openRecap')" class="px-2.5 py-1 rounded-full surface-soft text-[10px] font-extrabold accent-text">📊 Life Wrapped</button>
      </div>
      <div class="grid grid-cols-4 gap-1 p-1 rounded-full surface-soft">
        ${[['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr'], ['life', 'Leben']].map(([k, lbl]) =>
          `<button type="button" onclick="lifeAction('setCalcRange','${k}')" class="py-1 rounded-full text-[10.5px] font-extrabold ${uiCalcRange === k ? 'accent-bg' : 'text-muted'}">${lbl}</button>`
        ).join('')}
      </div>
      ${showAgePicker
        ? `<div class="surface-soft p-3 rounded-2xl flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold">Dein Alter (für Restzeit-Rechnung):</span>
            <div class="flex items-center gap-1.5">
              <input type="number" id="life-age-input" min="10" max="79" placeholder="z.B. 24" class="input-field w-16 rounded-xl px-2 py-1 text-center text-xs font-mono font-bold border">
              <button type="button" onclick="lifeAction('saveAge')" class="px-2.5 py-1 rounded-full accent-bg text-[10px] font-black">OK</button>
            </div>
          </div>`
        : `<div class="text-center py-1">
            <div class="text-xl font-black font-mono accent-text">${lifeExtraText ? escapeHtml(lifeExtraText) : `≈ ${fullDays >= 10 ? Math.round(fullDays) : fullDays.toFixed(1).replace('.', ',')} volle Tage ${rangeLabel}`}</div>
            <div class="text-[10.5px] text-muted font-semibold mt-0.5">Basis: Ø ${Math.round(dailyCalcMin)} min/Tag (${uiCalcIncludeMindful ? 'gesamt' : 'nur Autopilot'})</div>
          </div>
          <div class="grid grid-cols-2 gap-2">${eqTiles}</div>`}
      <label class="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-muted cursor-pointer pt-1">
        <span>Bewusste Zeit (Chats, News) einrechnen</span>
        <input type="checkbox" ${uiCalcIncludeMindful ? 'checked' : ''} onchange="lifeAction('toggleCalcMindful',this.checked)" class="accent-indigo-500 w-4 h-4">
      </label>
      <p class="text-[10px] text-muted text-center italic">Social Media ist nicht der Feind – hier geht es nur ums Bewusstsein.</p>
    </div>

    <!-- 5) Tages-Side-Quest (Duolingo-Stil) -->
    <div class="life-quest-card p-4 rounded-[28px] text-white space-y-3" style="--qc:${dqCat.color}">
      <div class="flex items-center justify-between gap-2">
        <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider">${dqCat.emoji} Tages-Side-Quest</span>
        <span class="text-[10px] font-mono font-extrabold bg-black/25 px-2 py-0.5 rounded-full">+${dq.quest.min} XP</span>
      </div>
      <div class="text-[11px] text-white/85 font-semibold">Statt ~${escapeHtml(fmtDur(dq.predicted))} Scrollen →</div>
      <div class="flex items-start gap-3">
        <div class="text-3xl leading-none shrink-0">${dq.quest.emoji}</div>
        <div class="min-w-0">
          <h3 class="text-base font-black leading-tight">${escapeHtml(dq.quest.title)}</h3>
          <p class="text-xs text-white/90 mt-1 leading-snug">${escapeHtml(dq.quest.desc)}</p>
        </div>
      </div>
      <div class="flex items-center gap-2 flex-wrap pt-1">
        <button type="button" onclick="lifeAction('startDaily')" class="flex-1 min-w-[140px] py-2.5 rounded-full bg-white text-slate-950 text-xs font-black active:scale-[0.98] transition">${dailyDone ? '✅ Erledigt • Nochmal' : `▶ Quest starten (${dq.quest.min}m)`}</button>
        <button type="button" onclick="lifeAction('rerollDaily')" ${rerollsLeft <= 0 ? 'disabled' : ''} class="px-3.5 py-2.5 rounded-full bg-white/20 text-white text-xs font-extrabold disabled:opacity-40">🎲 Neu (${rerollsLeft})</button>
        ${linkBtn}
      </div>
    </div>

    <!-- 6) „Mir ist langweilig 🎲“ -->
    <button type="button" onclick="lifeAction('openBored')" class="life-bored-btn w-full py-4 px-5 rounded-[28px] text-white flex items-center justify-between shadow-xl active:scale-[0.98] transition">
      <div class="text-left">
        <div class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/80">Sofort-Idee statt Scrollen</div>
        <div class="text-base font-black">Mir ist langweilig 🎲</div>
      </div>
      <span class="px-3 py-1.5 rounded-full bg-white/20 text-xs font-black">Los →</span>
    </button>

    <!-- 7) Smart-Tagesplaner (Structured-Stil) -->
    <div class="surface-card p-4 rounded-[28px] border space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-sm font-black">🗓️ Smart-Tagesplaner</h3>
        <span class="text-[10px] font-mono text-muted font-bold">${escapeHtml(life.wakeTime)}–${escapeHtml(life.sleepTime)}</span>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${Object.values(DAY_TEMPLATES).map((tpl) =>
          `<button type="button" onclick="lifeAction('applyTemplate','${tpl.id}')" class="px-2.5 py-1.5 rounded-full surface-soft text-[10.5px] font-extrabold shrink-0">${tpl.emoji} ${escapeHtml(tpl.label)}</button>`
        ).join('')}
      </div>
      <div class="flex gap-1.5 flex-wrap">
        <button type="button" onclick="lifeAction('smartPlan')" class="flex-1 min-w-[120px] py-2 rounded-full accent-bg text-[11px] font-black">✨ Smart planen</button>
        <button type="button" onclick="lifeAction('openBlockEditor','')" class="px-3 py-2 rounded-full surface-soft text-[11px] font-extrabold">+ Block</button>
        <button type="button" onclick="lifeAction('copyYesterdayPlan')" class="px-3 py-2 rounded-full surface-soft text-[11px] font-extrabold">↩ Gestern</button>
      </div>
      <div class="pt-1">${timelineHtml}</div>
    </div>

    <!-- 8) Badges -->
    <div class="surface-card p-4 rounded-[28px] border space-y-2.5">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-black">🏅 Badges & Meilensteine</h3>
        <span class="text-[10px] font-mono font-bold text-muted">${haveBadges.size}/${BADGE_DEFS.length}</span>
      </div>
      <div class="flex gap-2 overflow-x-auto no-scrollbar pb-1">${badgesHtml}</div>
    </div>

    <div class="flex items-center justify-center pb-2">
      <button type="button" onclick="lifeAction('openOnboarding')" class="text-[10px] text-muted underline">Ziel-Limit & Interessen anpassen</button>
    </div>
  `;

  if (!life.onboarded) {
    setTimeout(() => {
      if (!getLife().onboarded) openOnboardingSheet();
    }, 80);
  }
}

// --- Onboarding Bottom-Sheet ---
function openOnboardingSheet() {
  const life = getLife();
  uiOnboard = {
    step: 0,
    baselineMin: life.baselineMin || 90,
    limitMin: life.limitMin || 60,
    prefCats: [...(life.prefCats || [])],
    age: life.age ? String(life.age) : ''
  };
  renderOnboardingSheet();
  openModal('life-sheet-modal');
}

function renderOnboardingSheet() {
  const body = document.getElementById('life-sheet-body');
  if (!body) return;
  const s = uiOnboard.step;
  const dots = [0, 1, 2, 3, 4].map((i) =>
    `<span class="h-1.5 rounded-full transition-all ${i === s ? 'w-6 accent-bg' : 'w-1.5 bg-slate-500/30'}"></span>`
  ).join('');

  let inner = '';
  if (s === 0) {
    inner = `<div class="text-center space-y-3 py-2">
      <div class="text-4xl">🌿</div>
      <h3 class="text-lg font-black">Willkommen bei APEX LIFE</h3>
      <p class="text-xs text-muted leading-relaxed">Social Media ist super für Chats, News & Unterhaltung. Wir helfen dir nur dabei, die <b>Autopilot-Zeit</b> sichtbar zu machen – und liefern dir richtig gute Alternativen.</p>
      <button type="button" onclick="lifeAction('onbNext')" class="w-full py-3 rounded-full accent-bg text-xs font-black">Kurz einrichten (20 Sek.) →</button>
    </div>`;
  } else if (s === 1) {
    inner = `<div class="space-y-3">
      <h3 class="text-base font-black">Wie viel Zeit verbringst du ungefähr täglich auf Social Media?</h3>
      <div class="flex flex-wrap gap-2">${[30, 60, 90, 120, 180, 240, 300].map((m) =>
        `<button type="button" onclick="lifeAction('onbSetBase',${m})" class="px-3.5 py-2 rounded-full text-xs font-extrabold ${uiOnboard.baselineMin === m ? 'accent-bg' : 'surface-soft text-muted'}">${m >= 60 ? `${m / 60} h` : `${m} min`}</button>`
      ).join('')}</div>
      <button type="button" onclick="lifeAction('onbNext')" class="w-full py-3 rounded-full accent-bg text-xs font-black">Weiter →</button>
    </div>`;
  } else if (s === 2) {
    inner = `<div class="space-y-3">
      <h3 class="text-base font-black">Was wäre dein entspanntes Wunsch-Limit?</h3>
      <p class="text-[11px] text-muted">Kein starres Verbot – einfach dein persönlicher Kompass.</p>
      <div class="flex flex-wrap gap-2">${[30, 45, 60, 90, 120].map((m) =>
        `<button type="button" onclick="lifeAction('onbSetLimit',${m})" class="px-3.5 py-2 rounded-full text-xs font-extrabold ${uiOnboard.limitMin === m ? 'accent-bg' : 'surface-soft text-muted'}">${m >= 60 && m % 60 === 0 ? `${m / 60} h` : `${m} min`}</button>`
      ).join('')}</div>
      <button type="button" onclick="lifeAction('onbNext')" class="w-full py-3 rounded-full accent-bg text-xs font-black">Weiter →</button>
    </div>`;
  } else if (s === 3) {
    inner = `<div class="space-y-3">
      <h3 class="text-base font-black">Welche Side Quests reizen dich am meisten?</h3>
      <div class="grid grid-cols-2 gap-2">${QUEST_CATS.map((c) => {
        const on = uiOnboard.prefCats.includes(c.id);
        return `<button type="button" onclick="lifeAction('onbToggleCat','${c.id}')" class="p-2.5 rounded-2xl border text-left text-xs font-extrabold flex items-center gap-2 ${on ? 'accent-bg' : 'surface-soft'}"><span>${c.emoji}</span><span>${c.label}</span></button>`;
      }).join('')}</div>
      <button type="button" onclick="lifeAction('onbNext')" class="w-full py-3 rounded-full accent-bg text-xs font-black">Weiter →</button>
    </div>`;
  } else {
    inner = `<div class="space-y-3">
      <h3 class="text-base font-black">Optional: Dein Alter</h3>
      <p class="text-[11px] text-muted">Nur für die „Lebenszeit“-Ansicht im Rechner – bleibt 100 % auf deinem Gerät.</p>
      <input type="number" id="life-onb-age" min="10" max="79" value="${escapeAttr(uiOnboard.age)}" oninput="lifeAction('onbSetAge',this.value)" placeholder="z. B. 23 (optional)" class="input-field w-full rounded-2xl px-4 py-3 text-sm font-mono font-bold border">
      <button type="button" onclick="lifeAction('onbFinish')" class="w-full py-3 rounded-full accent-bg text-xs font-black">Los geht's 🚀</button>
    </div>`;
  }

  body.innerHTML = `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex gap-1.5">${dots}</div>
        <button type="button" onclick="lifeAction('onbFinish')" class="text-[11px] font-bold text-muted">Überspringen</button>
      </div>
      ${inner}
    </div>`;
}

// --- „Mir ist langweilig“ Bottom-Sheet mit Swipe-Karte ---
function pickBoredQuest(excludeId = null) {
  const isLate = new Date().getHours() >= 21;
  const f = uiBoredFilter;
  let pool = SIDE_QUESTS.filter((q) => {
    if (q.min > f.maxMin) return false;
    if (f.cats.length && !f.cats.includes(q.cat)) return false;
    if (f.energy !== 'any' && q.energy !== f.energy) return false;
    if (isLate && (q.place === 'outdoor' || q.energy === 'high')) return false;
    return true;
  });
  if (!pool.length) {
    pool = SIDE_QUESTS.filter((q) => q.min <= f.maxMin && (!isLate || (q.place !== 'outdoor' && q.energy !== 'high')));
  }
  if (!pool.length) pool = SIDE_QUESTS;
  const filtered = pool.length > 1 && excludeId ? pool.filter((q) => q.id !== excludeId) : pool;
  const chosen = filtered[Math.floor(Math.random() * filtered.length)];
  uiBoredFilter.currentId = chosen.id;
  return chosen;
}

function openBoredSheet() {
  if (!uiBoredFilter.currentId) pickBoredQuest();
  renderBoredSheet();
  openModal('life-sheet-modal');
}

function renderBoredSheet() {
  const body = document.getElementById('life-sheet-body');
  if (!body) return;
  const q = getQuestById(uiBoredFilter.currentId);
  const cat = QUEST_CAT_MAP[q.cat] || QUEST_CATS[0];
  const isLate = new Date().getHours() >= 21;

  body.innerHTML = `
    <div class="space-y-3.5">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-black">Mir ist langweilig 🎲</h3>
          <div class="text-[10px] text-muted font-semibold">Wisch links = neu würfeln • rechts = starten${isLate ? ' • Ruhe-Modus nach 21 Uhr' : ''}</div>
        </div>
        <button type="button" onclick="closeModal('life-sheet-modal')" class="w-8 h-8 rounded-full surface-soft text-xs font-black">✕</button>
      </div>
      <div class="flex gap-1.5">
        ${[5, 15, 30, 60].map((m) =>
          `<button type="button" onclick="lifeAction('boredSetMax',${m})" class="flex-1 py-1.5 rounded-full text-[11px] font-extrabold ${uiBoredFilter.maxMin === m ? 'accent-bg' : 'surface-soft text-muted'}">≤ ${m}m</button>`
        ).join('')}
      </div>
      <div class="flex gap-1.5">
        ${[['any', 'Egal'], ['low', 'Ruhig'], ['mid', 'Mittel'], ['high', 'Aktiv']].map(([k, lbl]) =>
          `<button type="button" onclick="lifeAction('boredSetEnergy','${k}')" class="flex-1 py-1 rounded-full text-[10.5px] font-extrabold ${uiBoredFilter.energy === k ? 'bg-indigo-500 text-white' : 'surface-soft text-muted'}">${lbl}</button>`
        ).join('')}
      </div>
      <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        ${QUEST_CATS.map((c) => {
          const on = uiBoredFilter.cats.includes(c.id);
          return `<button type="button" onclick="lifeAction('boredToggleCat','${c.id}')" class="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${on ? 'accent-bg' : 'surface-soft text-muted'}">${c.emoji} ${c.label}</button>`;
        }).join('')}
      </div>
      <div id="life-swipe-card" class="swipe-card life-quest-card p-5 rounded-[28px] text-white space-y-2.5 select-none touch-pan-y" style="--qc:${cat.color}">
        <div class="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
          <span class="px-2.5 py-0.5 rounded-full bg-white/20">${cat.emoji} ${cat.label}</span>
          <span class="font-mono bg-black/25 px-2 py-0.5 rounded-full">${q.min} Min • +${q.min} XP</span>
        </div>
        <div class="text-5xl text-center py-2">${q.emoji}</div>
        <h4 class="text-lg font-black text-center leading-tight">${escapeHtml(q.title)}</h4>
        <p class="text-xs text-white/90 text-center leading-relaxed">${escapeHtml(q.desc)}</p>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="lifeAction('boredReroll')" class="py-3 rounded-full surface-soft text-xs font-black">🎲 Neu würfeln</button>
        <button type="button" onclick="lifeAction('boredStart')" class="py-3 rounded-full accent-bg text-xs font-black">Los geht's ▶</button>
      </div>
    </div>`;

  // Swipe-Gesten binden
  const card = document.getElementById('life-swipe-card');
  if (card) {
    let startX = 0;
    let dx = 0;
    let dragging = false;
    card.addEventListener('pointerdown', (e) => {
      dragging = true;
      startX = e.clientX;
      dx = 0;
      card.classList.add('dragging');
      try { card.setPointerCapture(e.pointerId); } catch {}
    });
    card.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      dx = e.clientX - startX;
      card.style.transform = `translateX(${dx}px) rotate(${(dx / 24).toFixed(1)}deg)`;
    });
    const finish = () => {
      if (!dragging) return;
      dragging = false;
      card.classList.remove('dragging');
      if (dx < -70) {
        lifeAction('boredReroll');
      } else if (dx > 70) {
        lifeAction('boredStart');
      } else {
        card.style.transform = '';
      }
    };
    card.addEventListener('pointerup', finish);
    card.addEventListener('pointercancel', finish);
  }
}

// --- Block-Editor Bottom-Sheet ---
function openBlockEditor(blockId = '') {
  const today = getTodayKey();
  const blocks = getSortedPlan(today);
  const existing = blockId ? blocks.find((b) => b.id === blockId) : null;
  uiEditor = existing
    ? { id: existing.id, start: existing.start, dur: existing.dur, title: existing.title, emoji: existing.emoji, kind: existing.kind }
    : { id: null, start: fromMinOfDay(Math.ceil((new Date().getHours() * 60 + new Date().getMinutes()) / 15) * 15), dur: 45, title: '', emoji: '🎯', kind: 'focus' };
  renderBlockEditor();
  openModal('life-sheet-modal');
}

function renderBlockEditor() {
  const body = document.getElementById('life-sheet-body');
  if (!body) return;
  body.innerHTML = `
    <div class="space-y-3.5">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-black">${uiEditor.id ? 'Block bearbeiten' : 'Neuer Tagesblock'}</h3>
        <button type="button" onclick="closeModal('life-sheet-modal')" class="w-8 h-8 rounded-full surface-soft text-xs font-black">✕</button>
      </div>
      <input type="text" id="life-ed-title" value="${escapeAttr(uiEditor.title)}" placeholder="z. B. Deep Work, Lesen, Gym..." class="input-field w-full rounded-2xl px-3.5 py-2.5 text-sm font-bold border">
      <div class="grid grid-cols-6 gap-1.5">
        ${EDITOR_EMOJIS.map((em) =>
          `<button type="button" onclick="lifeAction('edSetEmoji','${em}')" class="py-1.5 rounded-xl text-base ${uiEditor.emoji === em ? 'accent-bg' : 'surface-soft'}">${em}</button>`
        ).join('')}
      </div>
      <div class="grid grid-cols-2 gap-2">
        <label class="text-[11px] font-bold text-muted">Startzeit
          <input type="time" id="life-ed-start" value="${escapeAttr(uiEditor.start)}" class="input-field w-full rounded-2xl px-3 py-2 text-sm font-mono font-bold border mt-1">
        </label>
        <div class="text-[11px] font-bold text-muted">Dauer
          <div class="flex flex-wrap gap-1 mt-1">
            ${[15, 30, 45, 60, 90, 120].map((d) =>
              `<button type="button" onclick="lifeAction('edSetDur',${d})" class="px-2 py-1 rounded-full text-[10px] font-extrabold ${uiEditor.dur === d ? 'accent-bg' : 'surface-soft text-muted'}">${d}m</button>`
            ).join('')}
          </div>
        </div>
      </div>
      <div class="grid grid-cols-3 gap-1.5">
        ${Object.entries(KIND_META).map(([k, km]) =>
          `<button type="button" onclick="lifeAction('edSetKind','${k}')" class="py-1.5 rounded-full text-[10.5px] font-extrabold ${uiEditor.kind === k ? 'accent-bg' : 'surface-soft text-muted'}">${km.emoji} ${km.label}</button>`
        ).join('')}
      </div>
      <div class="flex gap-2">
        ${uiEditor.id ? `<button type="button" onclick="lifeAction('edDelete')" class="px-4 py-3 rounded-full bg-rose-500/20 text-rose-400 text-xs font-black">Löschen</button>` : ''}
        <button type="button" onclick="lifeAction('edSave')" class="flex-1 py-3 rounded-full accent-bg text-xs font-black">Speichern</button>
      </div>
    </div>`;
}

// --- Quest-Timer-Overlay (Vollbild) ---
function startQuest(questId, daily = false) {
  const q = getQuestById(questId);
  const life = getLife();
  life.activeQuest = { id: q.id, startTs: Date.now(), durMin: q.min, daily: Boolean(daily) };
  questPaused = false;
  questPausedAt = 0;
  saveState();
  openQuestOverlay();
}

function openQuestOverlay() {
  const life = getLife();
  if (!life.activeQuest) return;
  closeModal('life-sheet-modal');
  renderQuestOverlay();
  openModal('life-quest-modal', () => {
    if (questTimerInterval) {
      clearInterval(questTimerInterval);
      questTimerInterval = null;
    }
  });
  if (questTimerInterval) clearInterval(questTimerInterval);
  questTimerInterval = setInterval(renderQuestTick, 500);
}

function getQuestElapsedSec() {
  const aq = getLife().activeQuest;
  if (!aq) return 0;
  const now = questPaused ? questPausedAt : Date.now();
  return Math.max(0, (now - aq.startTs) / 1000);
}

function renderQuestOverlay() {
  const body = document.getElementById('life-quest-body');
  const aq = getLife().activeQuest;
  if (!body || !aq) return;
  const q = getQuestById(aq.id);
  const cat = QUEST_CAT_MAP[q.cat] || QUEST_CATS[0];
  body.innerHTML = `
    <div class="w-full max-w-sm mx-auto flex flex-col items-center text-center space-y-5 text-white px-2">
      <div class="px-3 py-1 rounded-full bg-white/15 text-[11px] font-extrabold uppercase tracking-wider">${cat.emoji} ${cat.label} • Side Quest</div>
      <div class="relative flex items-center justify-center">
        <svg width="210" height="210" viewBox="0 0 210 210">
          <circle cx="105" cy="105" r="94" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="11"/>
          <circle id="life-qt-ring" cx="105" cy="105" r="94" fill="none" stroke="${cat.color}" stroke-width="11" stroke-linecap="round"
            stroke-dasharray="${(2 * Math.PI * 94).toFixed(1)}" stroke-dashoffset="${(2 * Math.PI * 94).toFixed(1)}"
            transform="rotate(-90 105 105)" class="life-ring-anim"/>
        </svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center">
          <div class="text-4xl mb-1">${q.emoji}</div>
          <div id="life-qt-clock" class="text-3xl font-mono font-black tracking-tight">${fmtClock(aq.durMin * 60)}</div>
          <div class="text-[10px] text-slate-300 font-semibold mt-0.5">${q.min} Min Ziel</div>
        </div>
      </div>
      <div class="space-y-1">
        <h3 class="text-xl font-black leading-tight">${escapeHtml(q.title)}</h3>
        <p class="text-xs text-slate-300 leading-relaxed">${escapeHtml(q.desc)}</p>
      </div>
      <p class="text-[11px] text-indigo-200/90 font-semibold">Leg das Handy ruhig weg – wir zählen weiter.</p>
      <div class="grid grid-cols-2 gap-2.5 w-full">
        <button type="button" id="life-qt-pause" onclick="lifeAction('questPauseToggle')" class="py-3 rounded-full bg-white/15 text-white text-xs font-black">${questPaused ? '▶ Weiter' : '⏸ Pause'}</button>
        <button type="button" onclick="lifeAction('questFinish')" class="py-3 rounded-full bg-emerald-500 text-white text-xs font-black">Fertig ✓</button>
      </div>
      <button type="button" onclick="lifeAction('questCancel')" class="text-[11px] text-slate-400 underline">Abbrechen</button>
    </div>`;
  renderQuestTick();
}

let beepedForQuest = null;
function renderQuestTick() {
  const aq = getLife().activeQuest;
  if (!aq) return;
  const totalSec = aq.durMin * 60;
  const elapsed = getQuestElapsedSec();
  const rem = Math.max(0, totalSec - elapsed);
  const clk = document.getElementById('life-qt-clock');
  if (clk) clk.textContent = fmtClock(rem);
  const ring = document.getElementById('life-qt-ring');
  if (ring) {
    const circ = 2 * Math.PI * 94;
    const pct = Math.min(1, elapsed / totalSec);
    ring.setAttribute('stroke-dashoffset', (circ * (1 - pct)).toFixed(1));
  }
  if (rem <= 0 && !questPaused && beepedForQuest !== aq.startTs) {
    beepedForQuest = aq.startTs;
    try { playBeep(880, 0.3); vibrate([120, 60, 120], state.settings?.haptics !== false); } catch {}
  }
}

function finishActiveQuest() {
  const life = getLife();
  const aq = life.activeQuest;
  if (!aq) return;
  const q = getQuestById(aq.id);
  const elapsedMin = Math.max(1, Math.min(aq.durMin, Math.ceil(getQuestElapsedSec() / 60)));
  life.questLog.push({
    id: q.id,
    date: getTodayKey(),
    min: elapsedMin,
    cat: q.cat,
    ts: Date.now(),
    daily: Boolean(aq.daily)
  });
  if (!state.quests) state.quests = { xp: 0, claimedDaily: {}, claimedWeekly: {} };
  state.quests.xp = (Number(state.quests.xp) || 0) + elapsedMin;
  life.activeQuest = null;
  questPaused = false;
  if (questTimerInterval) { clearInterval(questTimerInterval); questTimerInterval = null; }
  closeModal('life-quest-modal');
  checkBadges();
  saveState();
  launchConfetti();
  hooks.showToast(`+${elapsedMin} Min bewusst gelebt 🎉`);
}

// --- Life Wrapped Story Recap ---
function buildRecapData() {
  const life = getLife();
  const cmp = getWeekComparison();
  const weekKeys = new Set(getLastNDaysKeys(getTodayKey(), 7));
  const wQuests = life.questLog.filter((q) => weekKeys.has(q.date));
  const wQuestMin = wQuests.reduce((s, q) => s + (Number(q.min) || 0), 0);
  const catCounts = {};
  wQuests.forEach((q) => { catCounts[q.cat] = (catCounts[q.cat] || 0) + 1; });
  const topCatId = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const topCat = topCatId ? QUEST_CAT_MAP[topCatId] : null;
  const eqBaseH = Math.max(wQuestMin, cmp.thisAutoMin) / 60 || 1;
  const eq1 = { label: EQUIVALENTS[0].label, emoji: EQUIVALENTS[0].emoji, val: (eqBaseH / EQUIVALENTS[0].hoursPerUnit).toFixed(1).replace('.', ',') };
  const eq2 = { label: EQUIVALENTS[1].label, emoji: EQUIVALENTS[1].emoji, val: Math.max(1, Math.round(eqBaseH / EQUIVALENTS[1].hoursPerUnit)) };
  return { cmp, wQuestCount: wQuests.length, wQuestMin, topCat, eq1, eq2 };
}

function openRecapModal() {
  const body = document.getElementById('life-recap-body');
  if (!body) return;
  const r = buildRecapData();
  const mindMin = Math.max(0, r.cmp.thisTotalMin - r.cmp.thisAutoMin);
  body.innerHTML = `
    <div class="life-hero p-5 space-y-4 text-white max-w-sm w-full relative">
      <div class="flex items-center justify-between">
        <span class="text-[10px] font-extrabold uppercase tracking-[0.2em] text-indigo-200">APEX LIFE • Wochen-Recap</span>
        <button type="button" onclick="closeModal('life-recap-modal')" class="w-7 h-7 rounded-full bg-white/15 text-xs font-black">✕</button>
      </div>
      <div class="space-y-1">
        <div class="text-xs text-slate-300 font-semibold">Bildschirmzeit (7 Tage)</div>
        <div class="text-3xl font-mono font-black">${escapeHtml(fmtDur(r.cmp.thisTotalMin))}</div>
        <div class="text-[11px] text-slate-300">Autopilot: <b>${escapeHtml(fmtDur(r.cmp.thisAutoMin))}</b> • Bewusst: <b class="text-emerald-300">${escapeHtml(fmtDur(mindMin))}</b></div>
        ${r.cmp.pct !== null ? `<div class="text-xs font-extrabold ${r.cmp.pct <= 0 ? 'text-emerald-300' : 'text-amber-300'}">${r.cmp.pct > 0 ? '+' : ''}${r.cmp.pct} % ggü. Vorwoche</div>` : ''}
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div class="p-3 rounded-2xl bg-white/10">
          <div class="text-lg font-mono font-black">${r.wQuestCount}</div>
          <div class="text-[10px] text-slate-300">Side Quests (${r.wQuestMin}m)</div>
        </div>
        <div class="p-3 rounded-2xl bg-white/10">
          <div class="text-lg font-black">${r.topCat ? `${r.topCat.emoji} ${r.topCat.label}` : '—'}</div>
          <div class="text-[10px] text-slate-300">Top-Kategorie</div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2 text-[11px]">
        <div class="p-2.5 rounded-2xl bg-white/10">${r.eq1.emoji} ca. <b>${escapeHtml(String(r.eq1.val))}</b> ${escapeHtml(r.eq1.label)}</div>
        <div class="p-2.5 rounded-2xl bg-white/10">${r.eq2.emoji} ca. <b>${escapeHtml(String(r.eq2.val))}</b> ${escapeHtml(r.eq2.label)}</div>
      </div>
      <button type="button" onclick="lifeAction('shareRecap')" class="w-full py-3 rounded-full bg-white text-slate-950 text-xs font-black">📤 Story teilen / PNG speichern</button>
    </div>`;
  openModal('life-recap-modal');
}

async function shareRecapPng() {
  const r = buildRecapData();
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#0B0B1A');
  g.addColorStop(0.5, '#2E1065');
  g.addColorStop(1, '#0F172A');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(260, 320, 40, 260, 320, 620);
  glow.addColorStop(0, 'rgba(139,92,246,0.45)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#C7D2FE';
  ctx.font = '800 38px system-ui, sans-serif';
  ctx.fillText('⚡ APEX LIFE • WRAPPED', 92, 160);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 108px system-ui, sans-serif';
  ctx.fillText(fmtDur(r.cmp.thisTotalMin), 92, 420);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 44px system-ui, sans-serif';
  ctx.fillText('Bildschirmzeit in den letzten 7 Tagen', 92, 495);

  ctx.fillStyle = '#6EE7B7';
  ctx.font = '800 58px system-ui, sans-serif';
  ctx.fillText(`${r.wQuestCount} Side Quests • ${r.wQuestMin} min bewusst gelebt`, 92, 740);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 48px system-ui, sans-serif';
  ctx.fillText(`Top-Kategorie: ${r.topCat ? `${r.topCat.emoji} ${r.topCat.label}` : 'Noch offen'}`, 92, 850);
  ctx.fillText(`${r.eq1.emoji} ca. ${r.eq1.val} ${r.eq1.label}`, 92, 1020);
  ctx.fillText(`${r.eq2.emoji} ca. ${r.eq2.val} ${r.eq2.label}`, 92, 1110);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 34px system-ui, sans-serif';
  ctx.fillText('Bewusst leben statt Autopilot • APEX LIFE', 92, 1780);

  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) return;
  const file = new File([blob], 'apex-life-wrapped.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    try {
      await navigator.share({ title: 'APEX LIFE Wrapped', files: [file] });
      return;
    } catch {}
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'apex-life-wrapped.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  hooks.showToast('📥 Life Wrapped als PNG gespeichert!');
}

// --- Zentraler Action-Dispatcher ---
export function lifeAction(name, a, b) {
  const life = getLife();
  const today = getTodayKey();

  switch (name) {
    case 'setCheckinDay':
      uiCheckinDay = a === 'yesterday' ? 'yesterday' : 'today';
      syncDraftFromLog();
      renderLifeTab();
      break;
    case 'setDraftTotal':
      uiDraftTotal = Math.max(0, Math.min(960, Number(a) || 0));
      renderLifeTab();
      break;
    case 'setDraftTotalInput':
      uiDraftTotal = Math.max(0, Math.min(960, parseInt(a, 10) || 0));
      break;
    case 'stepDraftTotal':
      uiDraftTotal = Math.max(0, Math.min(960, (Number(uiDraftTotal) || 0) + (Number(a) || 0)));
      renderLifeTab();
      break;
    case 'setDraftMindful':
      uiDraftMindful = Number(a) || 0;
      renderLifeTab();
      break;
    case 'toggleDraftApp': {
      if (!Array.isArray(uiDraftApps)) uiDraftApps = [];
      const idx = uiDraftApps.indexOf(a);
      if (idx >= 0) uiDraftApps.splice(idx, 1);
      else uiDraftApps.push(a);
      renderLifeTab();
      break;
    }
    case 'setAppsOpen':
      uiAppsOpen = Boolean(a);
      break;
    case 'saveCheckin': {
      const key = getCheckinDateKey();
      const inp = document.getElementById('life-draft-input');
      if (inp) uiDraftTotal = Math.max(0, Math.min(960, parseInt(inp.value, 10) || 0));
      life.screenLogs[key] = {
        total: Math.max(0, Math.round(Number(uiDraftTotal) || 0)),
        mindful: Number(uiDraftMindful) || 0,
        apps: Array.isArray(uiDraftApps) ? [...uiDraftApps] : [],
        ts: Date.now()
      };
      checkBadges();
      saveState();
      hooks.showToast(`✓ Gespeichert (${autopilotMin(life.screenLogs[key])} min Autopilot)`);
      break;
    }
    case 'quickLog': {
      const min = Math.max(0, Number(a) || 0);
      life.screenLogs[today] = { total: min, mindful: 0, apps: [], ts: Date.now() };
      checkBadges();
      saveState();
      hooks.showToast(`✓ ${min} min für heute eingetragen`);
      break;
    }
    case 'setCalcRange':
      uiCalcRange = ['week', 'month', 'year', 'life'].includes(a) ? a : 'year';
      renderLifeTab();
      break;
    case 'toggleCalcMindful':
      uiCalcIncludeMindful = Boolean(a);
      renderLifeTab();
      break;
    case 'saveAge': {
      const val = parseInt(document.getElementById('life-age-input')?.value, 10);
      if (Number.isFinite(val) && val >= 10 && val <= 79) {
        life.age = val;
        saveState();
      } else {
        hooks.showToast('Bitte ein Alter zwischen 10 und 79 eingeben.');
      }
      break;
    }
    case 'startDaily': {
      const dq = pickDailyQuest(today);
      startQuest(dq.quest.id, true);
      break;
    }
    case 'rerollDaily': {
      const cur = Number(life.rerolls[today]) || 0;
      if (cur >= 2) {
        hooks.showToast('Für heute sind beide Würfel genutzt – morgen gibt es neue!');
        return;
      }
      life.rerolls[today] = cur + 1;
      saveState();
      break;
    }
    case 'startQuestById':
      startQuest(a, false);
      break;
    case 'resumeQuest':
      openQuestOverlay();
      break;
    case 'questLink':
      if (a === 'workout') hooks.startNextWorkout();
      else if (a === 'chef') hooks.openMacroChef();
      else if (a === 'mobility') hooks.openExerciseLibrary('mindbody');
      break;
    case 'questPauseToggle': {
      if (!life.activeQuest) return;
      if (!questPaused) {
        questPaused = true;
        questPausedAt = Date.now();
      } else {
        life.activeQuest.startTs += Date.now() - questPausedAt;
        questPaused = false;
        saveState();
      }
      const btn = document.getElementById('life-qt-pause');
      if (btn) btn.textContent = questPaused ? '▶ Weiter' : '⏸ Pause';
      break;
    }
    case 'questFinish':
      finishActiveQuest();
      break;
    case 'questCancel':
      life.activeQuest = null;
      questPaused = false;
      if (questTimerInterval) { clearInterval(questTimerInterval); questTimerInterval = null; }
      closeModal('life-quest-modal');
      saveState();
      break;
    case 'openBored':
      openBoredSheet();
      break;
    case 'boredSetMax':
      uiBoredFilter.maxMin = Number(a) || 30;
      pickBoredQuest();
      renderBoredSheet();
      break;
    case 'boredSetEnergy':
      uiBoredFilter.energy = a || 'any';
      pickBoredQuest();
      renderBoredSheet();
      break;
    case 'boredToggleCat': {
      const idx = uiBoredFilter.cats.indexOf(a);
      if (idx >= 0) uiBoredFilter.cats.splice(idx, 1);
      else uiBoredFilter.cats.push(a);
      pickBoredQuest();
      renderBoredSheet();
      break;
    }
    case 'boredReroll':
      pickBoredQuest(uiBoredFilter.currentId);
      renderBoredSheet();
      break;
    case 'boredStart':
      startQuest(uiBoredFilter.currentId, false);
      break;
    case 'applyTemplate': {
      const tpl = DAY_TEMPLATES[a];
      if (!tpl) return;
      const prev = JSON.parse(JSON.stringify(life.dayPlans[today] || []));
      life.dayPlans[today] = tpl.blocks.map((bl, i) => ({
        id: `b_${Date.now()}_${i}`,
        ...bl,
        done: false
      }));
      saveState();
      hooks.showToast(`${tpl.emoji} Vorlage „${tpl.label}“ geladen`, () => {
        life.dayPlans[today] = prev;
        saveState();
      });
      break;
    }
    case 'copyYesterdayPlan': {
      const yKey = shiftDateKey(today, -1);
      const yPlan = life.dayPlans[yKey];
      if (!Array.isArray(yPlan) || !yPlan.length) {
        hooks.showToast('Für gestern gibt es noch keinen Tagesplan.');
        return;
      }
      life.dayPlans[today] = yPlan.map((bl, i) => ({ ...bl, id: `b_${Date.now()}_${i}`, done: false }));
      saveState();
      hooks.showToast('↩ Plan von gestern übernommen');
      break;
    }
    case 'fillGap': {
      const startMin = Number(a) || 0;
      const gapDur = Math.min(60, Number(b) || 30);
      const q = pickQuestForDuration(gapDur, `gap:${today}:${startMin}`);
      if (!Array.isArray(life.dayPlans[today])) life.dayPlans[today] = [];
      life.dayPlans[today].push({
        id: `b_${Date.now()}`,
        start: fromMinOfDay(startMin),
        dur: q.min,
        title: q.title,
        emoji: q.emoji,
        kind: 'quest',
        questId: q.id,
        done: false
      });
      saveState();
      hooks.showToast(`✨ ${q.title} eingeplant!`);
      break;
    }
    case 'smartPlan': {
      const prev = JSON.parse(JSON.stringify(life.dayPlans[today] || []));
      if (!Array.isArray(life.dayPlans[today])) life.dayPlans[today] = [];
      const cur = life.dayPlans[today];
      let added = 0;

      // 1) Sport-Block nach 15:00 wenn noch kein Sport-Block/Workout heute
      const hasSportBlock = cur.some((bl) => bl.kind === 'sport');
      const didWorkoutToday = state.lastWorkoutDate === today || (state.workoutHistory || []).some((w) => String(w.date || '').startsWith(today));
      if (!hasSportBlock && !didWorkoutToday) {
        const gaps = computeTimelineEntries(today).filter((e) => e.type === 'gap' && e.endMin > 15 * 60 + 45 && e.dur >= 45);
        const slot = gaps[0];
        if (slot) {
          const st = Math.max(slot.startMin, 15 * 60);
          if (slot.endMin - st >= 45) {
            cur.push({ id: `sp_${Date.now()}`, start: fromMinOfDay(st), dur: Math.min(60, slot.endMin - st), title: 'Training', emoji: '🏋️', kind: 'sport', done: false });
            added += 1;
          }
        }
      }

      // 2) Wind-down 60 min vor Schlafenszeit
      const sleepMin = toMinOfDay(life.sleepTime || '23:00');
      const hasEvening = cur.some((bl) => bl.kind === 'evening');
      if (!hasEvening && sleepMin >= 60) {
        cur.push({ id: `ev_${Date.now()}`, start: fromMinOfDay(sleepMin - 60), dur: 60, title: 'Wind-down handyfrei', emoji: '🌙', kind: 'evening', done: false });
        added += 1;
      }

      // 3) Freie Fenster ≥ 20 min mit Quests füllen (15 min Puffer)
      const qGaps = computeTimelineEntries(today).filter((e) => e.type === 'gap' && e.dur >= 35);
      qGaps.forEach((g, idx) => {
        const avail = Math.min(60, g.dur - 15);
        if (avail < 15) return;
        const q = pickQuestForDuration(avail, `sp:${today}:${g.startMin}:${idx}`);
        cur.push({
          id: `bq_${Date.now()}_${idx}`,
          start: fromMinOfDay(g.startMin),
          dur: q.min,
          title: q.title,
          emoji: q.emoji,
          kind: 'quest',
          questId: q.id,
          done: false
        });
        added += 1;
      });

      saveState();
      hooks.showToast(
        added ? `✨ ${added} smarte Blöcke eingefügt!` : 'Dein Tag ist bereits gut strukturiert.',
        added ? () => { life.dayPlans[today] = prev; saveState(); } : null
      );
      break;
    }
    case 'toggleBlockDone': {
      const bl = (life.dayPlans[today] || []).find((x) => x.id === a);
      if (!bl) return;
      bl.done = !bl.done;
      saveState();
      break;
    }
    case 'startBlockSport':
      hooks.startNextWorkout();
      break;
    case 'openBlockEditor':
      openBlockEditor(a || '');
      break;
    case 'edSetEmoji':
      uiEditor.title = document.getElementById('life-ed-title')?.value ?? uiEditor.title;
      uiEditor.start = document.getElementById('life-ed-start')?.value ?? uiEditor.start;
      uiEditor.emoji = a;
      renderBlockEditor();
      break;
    case 'edSetDur':
      uiEditor.title = document.getElementById('life-ed-title')?.value ?? uiEditor.title;
      uiEditor.start = document.getElementById('life-ed-start')?.value ?? uiEditor.start;
      uiEditor.dur = Number(a) || 45;
      renderBlockEditor();
      break;
    case 'edSetKind':
      uiEditor.title = document.getElementById('life-ed-title')?.value ?? uiEditor.title;
      uiEditor.start = document.getElementById('life-ed-start')?.value ?? uiEditor.start;
      uiEditor.kind = KIND_META[a] ? a : 'focus';
      renderBlockEditor();
      break;
    case 'edSave': {
      const title = (document.getElementById('life-ed-title')?.value || '').trim() || KIND_META[uiEditor.kind].label;
      const start = document.getElementById('life-ed-start')?.value || uiEditor.start || '14:00';
      if (!Array.isArray(life.dayPlans[today])) life.dayPlans[today] = [];
      if (uiEditor.id) {
        const idx = life.dayPlans[today].findIndex((x) => x.id === uiEditor.id);
        if (idx >= 0) Object.assign(life.dayPlans[today][idx], { title, start, dur: uiEditor.dur, emoji: uiEditor.emoji, kind: uiEditor.kind });
      } else {
        life.dayPlans[today].push({ id: `b_${Date.now()}`, title, start, dur: uiEditor.dur, emoji: uiEditor.emoji, kind: uiEditor.kind, done: false });
      }
      closeModal('life-sheet-modal');
      saveState();
      break;
    }
    case 'edDelete':
      if (uiEditor.id && Array.isArray(life.dayPlans[today])) {
        life.dayPlans[today] = life.dayPlans[today].filter((x) => x.id !== uiEditor.id);
      }
      closeModal('life-sheet-modal');
      saveState();
      break;
    case 'openRecap':
      openRecapModal();
      break;
    case 'shareRecap':
      shareRecapPng();
      break;
    case 'openOnboarding':
      openOnboardingSheet();
      break;
    case 'onbNext':
      uiOnboard.step = Math.min(4, uiOnboard.step + 1);
      renderOnboardingSheet();
      break;
    case 'onbSetBase':
      uiOnboard.baselineMin = Number(a) || 90;
      renderOnboardingSheet();
      break;
    case 'onbSetLimit':
      uiOnboard.limitMin = Number(a) || 60;
      renderOnboardingSheet();
      break;
    case 'onbToggleCat': {
      const idx = uiOnboard.prefCats.indexOf(a);
      if (idx >= 0) uiOnboard.prefCats.splice(idx, 1);
      else uiOnboard.prefCats.push(a);
      renderOnboardingSheet();
      break;
    }
    case 'onbSetAge':
      uiOnboard.age = String(a || '');
      break;
    case 'onbFinish': {
      life.onboarded = true;
      life.baselineMin = Number(uiOnboard.baselineMin) || 90;
      life.limitMin = Number(uiOnboard.limitMin) || 60;
      life.prefCats = [...uiOnboard.prefCats];
      const ageNum = parseInt(uiOnboard.age, 10);
      if (Number.isFinite(ageNum) && ageNum >= 10 && ageNum <= 79) life.age = ageNum;
      uiDraftTotal = null;
      closeModal('life-sheet-modal');
      saveState();
      hooks.showToast('🌿 Alles bereit – hol dir deine Zeit zurück!');
      break;
    }
    default:
      break;
  }
}
