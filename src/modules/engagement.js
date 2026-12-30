import { PRESET_PLANS } from '../data/catalog.js';
import {
  ensureDayLog,
  getDayTotals,
  persistStateOnly,
  saveState,
  state
} from '../state/store.js';
import {
  escapeAttr,
  escapeHtml,
  formatDateLabel,
  formatLocalDateKey,
  getTodayKey,
  vibrate
} from '../utils/helpers.js';
import { closeModal, openModal } from './modals.js';
import { getLastSummaryRecord, syncBodyStatsInputs } from './training.js';

let toastFn = () => {};
let onProfileUpdated = () => {};
let onBodyTypeChanged = () => {};

let onboardingStep = 1;

export function configureEngagement({ showToast, onUpdate, onBodyTypeChanged: onBodyCb }) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof onUpdate === 'function') onProfileUpdated = onUpdate;
  if (typeof onBodyCb === 'function') onBodyTypeChanged = onBodyCb;
}

// =========================================================
// 1. 60-SEKUNDEN ONBOARDING WIZARD
// =========================================================
export function renderOnboardingBanner() {
  const card = document.getElementById('onboarding-cta-card');
  if (!card) return;
  const done = Boolean(state.profile?.onboarded);
  card.classList.toggle('hidden', done);
}

export function openOnboardingModal() {
  onboardingStep = 1;
  const setV = (id, v) => {
    const el = document.getElementById(id);
    if (el && v !== undefined) el.value = v;
  };
  const p = state.profile || {};
  const bs = state.bodyStats || {};
  const curW = state.weightLogs?.length ? state.weightLogs[state.weightLogs.length - 1] : 78;
  setV('ob-name', p.name && p.name !== 'Du' ? p.name : '');
  setV('ob-gender', bs.gender || state.settings?.bodyType || 'm');
  setV('ob-goal', p.goal || state.nutritionGoals?.goalMode || 'maintain');
  setV('ob-weight', curW);
  setV('ob-height', bs.height || 180);
  setV('ob-days', p.trainingDays || state.settings?.weeklyGoalWorkouts || 4);
  setV('ob-level', p.level || 'intermediate');
  onboardingStepTo(1);
  updateOnboardingPreview();
  openModal('onboarding-modal');
}

export function onboardingStepTo(step) {
  onboardingStep = Math.max(1, Math.min(3, Number(step) || 1));
  [1, 2, 3].forEach((n) => {
    document.getElementById(`ob-step-${n}`)?.classList.toggle('hidden', n !== onboardingStep);
    const dot = document.getElementById(`ob-dot-${n}`);
    if (dot) {
      dot.className = n <= onboardingStep
        ? 'h-1.5 flex-1 rounded-full accent-bg transition-all'
        : 'h-1.5 flex-1 rounded-full surface-soft transition-all';
    }
  });
  updateOnboardingPreview();
}

function computeOnboardingTargets() {
  const gender = document.getElementById('ob-gender')?.value === 'f' ? 'f' : 'm';
  const weight = Math.max(35, Math.min(220, Number(document.getElementById('ob-weight')?.value) || 78));
  const height = Math.max(130, Math.min(230, Number(document.getElementById('ob-height')?.value) || 180));
  const goal = document.getElementById('ob-goal')?.value || 'maintain';
  const days = Math.max(2, Math.min(7, Number(document.getElementById('ob-days')?.value) || 4));
  const level = document.getElementById('ob-level')?.value || 'intermediate';

  // Mifflin-St Jeor Schätzung (Ø 26 Jahre)
  const age = 26;
  const bmr = gender === 'f'
    ? 10 * weight + 6.25 * height - 5 * age - 161
    : 10 * weight + 6.25 * height - 5 * age + 5;
  const act = days >= 6 ? 1.72 : days >= 4 ? 1.55 : days === 3 ? 1.45 : 1.35;
  const adj = goal === 'cut' ? -400 : goal === 'bulk' ? 300 : 0;
  const kcal = Math.max(1300, Math.round((bmr * act + adj) / 10) * 10);
  const p = Math.round(weight * (goal === 'cut' ? 2.1 : 1.9));
  const fat = Math.round(weight * 0.9);
  const c = Math.max(60, Math.round((kcal - p * 4 - fat * 9) / 4));
  const water = Math.max(2000, Math.round((weight * 35) / 100) * 100);
  const splitName = days <= 3 ? 'Ganzkörper (3×/Woche)' : days === 4 ? 'Oberkörper / Unterkörper' : 'Push / Pull / Legs';
  return { gender, weight, height, goal, days, level, kcal, p, c, fat, water, splitName };
}

export function updateOnboardingPreview() {
  const box = document.getElementById('ob-preview-box');
  if (!box) return;
  const t = computeOnboardingTargets();
  box.innerHTML = `
    <div class="grid grid-cols-2 gap-2 text-center font-mono">
      <div class="surface-card p-2.5 rounded-2xl border"><div class="text-[9px] font-sans text-muted">Tagesziel</div><div class="text-sm font-black accent-text">${t.kcal} kcal</div></div>
      <div class="surface-card p-2.5 rounded-2xl border"><div class="text-[9px] font-sans text-muted">Protein</div><div class="text-sm font-black text-emerald-500">${t.p} g</div></div>
      <div class="surface-card p-2.5 rounded-2xl border"><div class="text-[9px] font-sans text-muted">Carbs / Fett</div><div class="text-xs font-black">${t.c}g / ${t.fat}g</div></div>
      <div class="surface-card p-2.5 rounded-2xl border"><div class="text-[9px] font-sans text-muted">Wasser</div><div class="text-xs font-black text-sky-500">${(t.water / 1000).toFixed(1)} L</div></div>
    </div>
    <div class="text-[11px] text-center font-bold text-muted pt-1">Empfohlener Split: <span class="accent-text">${escapeHtml(t.splitName)}</span> • 3D-Modell: ${t.gender === 'f' ? '♀' : '♂'}</div>
  `;
}

export function completeOnboarding() {
  const t = computeOnboardingTargets();
  const rawName = (document.getElementById('ob-name')?.value || '').trim();
  const name = rawName || 'Du';

  state.profile = {
    name: name.slice(0, 28),
    onboarded: true,
    goal: t.goal,
    level: t.level,
    trainingDays: t.days
  };
  state.bodyStats = {
    ...(state.bodyStats || {}),
    gender: t.gender,
    height: t.height
  };
  if (!Array.isArray(state.weightLogs)) state.weightLogs = [];
  state.weightLogs.push(Number(t.weight.toFixed(1)));

  state.nutritionGoals = {
    ...(state.nutritionGoals || {}),
    kcal: t.kcal,
    p: t.p,
    c: t.c,
    fat: t.fat,
    water: t.water,
    goalMode: t.goal,
    activity: t.days >= 6 ? 1.75 : t.days >= 4 ? 1.55 : 1.35
  };
  state.settings = {
    ...(state.settings || {}),
    weeklyGoalWorkouts: t.days,
    bodyType: t.gender
  };

  // Passenden Starter-Plan anlegen, falls gewünscht
  const addPlan = document.getElementById('ob-add-plan')?.checked !== false;
  if (addPlan && Array.isArray(PRESET_PLANS) && PRESET_PLANS.length) {
    const pickIdx = t.days <= 3 ? Math.min(2, PRESET_PLANS.length - 1) : 0;
    const preset = PRESET_PLANS[pickIdx] || PRESET_PLANS[0];
    if (preset && !state.templates.some((tpl) => tpl.name === preset.name)) {
      state.templates.unshift({
        id: 'ob_' + Date.now(),
        name: preset.name,
        exercises: JSON.parse(JSON.stringify(preset.exercises))
      });
    }
  }

  closeModal('onboarding-modal');
  syncBodyStatsInputs();
  onBodyTypeChanged(t.gender);
  saveState();
  renderOnboardingBanner();
  onProfileUpdated();
  vibrate([30, 30, 60], state.settings?.haptics !== false);
  toastFn(`🎉 Willkommen ${name}! Plan & Ziele (${t.kcal} kcal) sind bereit.`);
}

export function skipOnboarding() {
  if (!state.profile) state.profile = {};
  state.profile.onboarded = true;
  closeModal('onboarding-modal');
  persistStateOnly();
  renderOnboardingBanner();
}

// =========================================================
// 2. QUESTS, XP & LEVEL-SYSTEM
// =========================================================
function getIsoWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getLevelInfo(xp = 0) {
  const totalXp = Math.max(0, Number(xp) || 0);
  const perLevel = 250;
  const level = Math.floor(totalXp / perLevel) + 1;
  const intoLevel = totalXp % perLevel;
  const pct = Math.min(100, Math.round((intoLevel / perLevel) * 100));
  const titles = ['Rookie', 'Iron Starter', 'Gym Regular', 'Hypertrophy Pro', 'Apex Athlete', 'Titan Legend'];
  const title = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 2))];
  return { level, totalXp, intoLevel, perLevel, pct, title };
}

export function evaluateQuests() {
  const todayKey = getTodayKey();
  const weekKey = getIsoWeekKey();
  const goals = state.nutritionGoals || { kcal: 2400, p: 160, water: 2500 };
  const log = ensureDayLog(todayKey);
  const tot = getDayTotals(todayKey);
  const dailyClaimed = state.quests?.claimedDaily?.[todayKey] || {};
  const weeklyClaimed = state.quests?.claimedWeekly?.[weekKey] || {};

  // Wochen-Workouts & PRs in den letzten 7 Tagen
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 6);
  const cutoffKey = formatLocalDateKey(cutoff);
  const recentWorkouts = (state.workoutHistory || []).filter((w) => w && w.date >= cutoffKey);
  const todayWorkout = (state.workoutHistory || []).some((w) => w && w.date === todayKey);
  const weekGoal = Math.max(1, Number(state.settings?.weeklyGoalWorkouts) || 4);
  const weekPRs = recentWorkouts.reduce((s, w) => s + (Number(w.prCount) || 0), 0);
  const weekVol = recentWorkouts.reduce((s, w) => s + (Number(w.volume) || 0), 0);

  const daily = [
    {
      id: 'q_water',
      scope: 'daily',
      icon: '💧',
      title: `Wasserziel (${(goals.water / 1000).toFixed(1)} L)`,
      progress: Math.min(goals.water, log.waterMl || 0),
      target: goals.water,
      done: (log.waterMl || 0) >= goals.water,
      claimed: Boolean(dailyClaimed.q_water),
      xp: 40,
      shakes: 2
    },
    {
      id: 'q_protein',
      scope: 'daily',
      icon: '🥩',
      title: `Protein-Ziel (${goals.p} g)`,
      progress: Math.min(goals.p, Math.round(tot.p)),
      target: goals.p,
      done: tot.p >= goals.p,
      claimed: Boolean(dailyClaimed.q_protein),
      xp: 60,
      shakes: 3
    },
    {
      id: 'q_active',
      scope: 'daily',
      icon: '🔥',
      title: 'Heute trainieren oder 2 Mahlzeiten loggen',
      progress: todayWorkout ? 2 : Math.min(2, (log.diary || []).length),
      target: 2,
      done: todayWorkout || (log.diary || []).length >= 2,
      claimed: Boolean(dailyClaimed.q_active),
      xp: 50,
      shakes: 2
    }
  ];

  const weekly = [
    {
      id: 'q_week_goal',
      scope: 'weekly',
      icon: '🏋️',
      title: `${weekGoal} Workouts diese Woche`,
      progress: Math.min(weekGoal, recentWorkouts.length),
      target: weekGoal,
      done: recentWorkouts.length >= weekGoal,
      claimed: Boolean(weeklyClaimed.q_week_goal),
      xp: 150,
      shakes: 8
    },
    {
      id: 'q_pr_vol',
      scope: 'weekly',
      icon: '🏆',
      title: '1 neuer PR oder 5.000 kg Wochenvolumen',
      progress: weekPRs > 0 ? 1 : Math.min(5000, Math.round(weekVol)),
      target: weekPRs > 0 ? 1 : 5000,
      done: weekPRs > 0 || weekVol >= 5000,
      claimed: Boolean(weeklyClaimed.q_pr_vol),
      xp: 120,
      shakes: 6
    }
  ];

  return { todayKey, weekKey, daily, weekly };
}

export function claimQuestReward(questId, scope = 'daily') {
  const qData = evaluateQuests();
  const pool = scope === 'weekly' ? qData.weekly : qData.daily;
  const quest = pool.find((q) => q.id === questId);
  if (!quest || !quest.done || quest.claimed) return { ok: false };

  if (!state.quests) state.quests = { xp: 0, claimedDaily: {}, claimedWeekly: {} };
  if (scope === 'weekly') {
    if (!state.quests.claimedWeekly[qData.weekKey]) state.quests.claimedWeekly[qData.weekKey] = {};
    state.quests.claimedWeekly[qData.weekKey][questId] = true;
  } else {
    if (!state.quests.claimedDaily[qData.todayKey]) state.quests.claimedDaily[qData.todayKey] = {};
    state.quests.claimedDaily[qData.todayKey][questId] = true;
  }
  state.quests.xp = (Number(state.quests.xp) || 0) + quest.xp;
  state.shakes = (Number(state.shakes) || 0) + quest.shakes;
  vibrate([30, 25, 60], state.settings?.haptics !== false);
  saveState();
  toastFn(`🎁 +${quest.xp} XP & +${quest.shakes} 🥤 Shakes erhalten!`);
  return { ok: true, xp: quest.xp, shakes: quest.shakes };
}

export function renderQuestsCard() {
  const box = document.getElementById('quests-card');
  if (!box) return;
  const lvl = getLevelInfo(state.quests?.xp || 0);
  const { daily, weekly } = evaluateQuests();

  const renderRow = (q) => {
    const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
    const action = q.claimed
      ? `<span class="px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-500 text-[9px] font-extrabold shrink-0">✓ Abgeholt</span>`
      : q.done
        ? `<button type="button" onclick="claimQuestReward('${escapeAttr(q.id)}','${q.scope}')" class="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black shrink-0 animate-pulse">🎁 +${q.shakes}🥤</button>`
        : `<span class="text-[9px] font-mono font-bold text-muted shrink-0">+${q.xp}XP · +${q.shakes}🥤</span>`;
    return `<div class="surface-soft p-2.5 rounded-2xl space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[11px] font-bold truncate">${q.icon} ${escapeHtml(q.title)}</span>
        ${action}
      </div>
      <div class="h-1.5 rounded-full bg-black/10 overflow-hidden"><div class="h-full ${q.done ? 'bg-emerald-500' : 'accent-bg'} transition-all" style="width:${pct}%"></div></div>
    </div>`;
  };

  box.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <div>
        <div class="text-[10px] font-bold uppercase tracking-wider text-muted">Level ${lvl.level} • ${escapeHtml(lvl.title)}</div>
        <h3 class="text-sm font-black">🎯 Quests & Belohnungen</h3>
      </div>
      <span class="px-2.5 py-1 rounded-full accent-bg text-[10px] font-mono font-black">${lvl.intoLevel}/${lvl.perLevel} XP</span>
    </div>
    <div class="w-full h-2 rounded-full surface-soft overflow-hidden"><div class="h-full accent-bg transition-all" style="width:${lvl.pct}%"></div></div>
    <div class="space-y-1.5">
      <div class="text-[9px] font-extrabold uppercase tracking-wider text-muted px-0.5">Tages-Quests</div>
      ${daily.map(renderRow).join('')}
      <div class="text-[9px] font-extrabold uppercase tracking-wider text-muted px-0.5 pt-1">Wochen-Quests</div>
      ${weekly.map(renderRow).join('')}
    </div>
  `;
}

// =========================================================
// 3. WORKOUT SHARE-CARD (PNG 1080×1350)
// =========================================================
function roundRectCanvas(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function generateWorkoutShareCard() {
  const rec = getLastSummaryRecord();
  if (!rec) return toastFn('Kein Workout zum Teilen gefunden.');

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Hintergrund-Verlauf
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, '#0B081B');
  bg.addColorStop(0.5, '#1E1B4B');
  bg.addColorStop(1, '#3B0764');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Dekorative Neon-Orbs
  const orb1 = ctx.createRadialGradient(880, 220, 10, 880, 220, 420);
  orb1.addColorStop(0, 'rgba(236,72,153,0.38)');
  orb1.addColorStop(1, 'rgba(236,72,153,0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, 1080, 1350);

  const orb2 = ctx.createRadialGradient(200, 1120, 10, 200, 1120, 420);
  orb2.addColorStop(0, 'rgba(56,189,248,0.32)');
  orb2.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, 1080, 1350);

  // Marken-Badge
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRectCanvas(ctx, 84, 84, 290, 68, 34);
  ctx.fill();
  ctx.fillStyle = '#E0E7FF';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('⚡ APEX LIFE', 118, 130);

  // Titel & Datum
  ctx.fillStyle = '#A5B4FC';
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(`WORKOUT ABGESCHLOSSEN • ${formatDateLabel(rec.date)}`.toUpperCase(), 84, 240);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 72px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(rec.name || 'Workout').slice(0, 22), 84, 330);

  const athlete = state.profile?.name && state.profile.name !== 'Du' ? state.profile.name : 'Apex Athlet';
  ctx.fillStyle = 'rgba(226,232,240,0.82)';
  ctx.font = '700 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${athlete} • 🔥 ${state.streak || 1} Tage Streak`, 84, 392);

  // 4 KPI-Karten
  const stats = [
    { label: 'DAUER', val: `${rec.durationMin || 1} Min`, color: '#38BDF8' },
    { label: 'VOLUMEN', val: `${(rec.volume || 0).toLocaleString('de-DE')} kg`, color: '#A5B4FC' },
    { label: 'VERBRANNT', val: `~${rec.kcal || 0} kcal`, color: '#FB7185' },
    { label: 'NEUE PRS', val: `${rec.prCount || 0} 🏆`, color: '#FACC15' }
  ];
  stats.forEach((st, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 84 + col * 468;
    const y = 468 + row * 228;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRectCanvas(ctx, x, y, 444, 200, 36);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.label, x + 36, y + 66);
    ctx.fillStyle = st.color;
    ctx.font = '900 58px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.val, x + 36, y + 148);
  });

  // Trainierte Muskelgruppen
  const groups = [...new Set((rec.exercises || []).map((e) => e.group).filter(Boolean))].slice(0, 6);
  ctx.fillStyle = '#A5B4FC';
  ctx.font = '800 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('TRAINIERTE MUSKELGRUPPEN', 84, 995);

  let cx = 84;
  let cy = 1048;
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  groups.forEach((g) => {
    const tw = ctx.measureText(g).width + 54;
    if (cx + tw > 996) {
      cx = 84;
      cy += 78;
    }
    ctx.fillStyle = 'rgba(139,92,246,0.34)';
    roundRectCanvas(ctx, cx, cy - 42, tw, 60, 30);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(g, cx + 27, cy);
    cx += tw + 18;
  });

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('Tracked with APEX LIFE — Offline-First Life-Quality PWA', 84, 1268);

  // Live-Vorschau im Summary-Modal
  const preview = document.getElementById('ws-share-preview');
  const dataUrl = canvas.toDataURL('image/png');
  if (preview) {
    preview.src = dataUrl;
    preview.classList.remove('hidden');
  }

  // Native Share oder Download
  canvas.toBlob(async (blob) => {
    if (!blob) return;
    const filename = `apex_gym_workout_${rec.date || getTodayKey()}.png`;
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: `APEX LIFE: ${rec.name}`, files: [file] });
        toastFn('🖼️ Share-Card geteilt!');
        return;
      }
    } catch {}
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    toastFn('🖼️ Share-Card als PNG gespeichert!');
  }, 'image/png');
}

// =========================================================
// 4. CSV- & PDF-EXPORTE
// =========================================================
function csvCell(val) {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export function buildWorkoutsCsvString() {
  const rows = [['Datum', 'Workout', 'Dauer_Min', 'Volumen_kg', 'Kcal', 'PRs', 'Übung', 'Muskelgruppe', 'Satz', 'Gewicht_kg', 'Wdh_oder_Sek', 'Typ', 'RPE']];
  for (const w of state.workoutHistory || []) {
    for (const ex of w.exercises || []) {
      (ex.sets || []).forEach((s, idx) => {
        rows.push([w.date, w.name, w.durationMin || 0, w.volume || 0, w.kcal || 0, w.prCount || 0, ex.name, ex.group || '', idx + 1, s.w ?? 0, s.r ?? 0, s.type || 'N', s.rpe ?? '']);
      });
    }
  }
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(';')).join('\n');
}

export function buildNutritionCsvString() {
  const rows = [['Datum', 'Mahlzeit', 'Lebensmittel', 'kcal', 'Protein_g', 'Carbs_g', 'Fett_g', 'Ballaststoffe_g']];
  const dates = Object.keys(state.dailyLogs || {}).sort();
  for (const dateKey of dates) {
    const log = state.dailyLogs[dateKey];
    for (const item of log?.diary || []) {
      rows.push([dateKey, item.meal || 'Snack', item.name || '', item.kcal ?? 0, item.p ?? 0, item.c ?? 0, item.fat ?? 0, item.f ?? 0]);
    }
  }
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(';')).join('\n');
}

function downloadTextFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

export function exportWorkoutsCsv() {
  downloadTextFile(buildWorkoutsCsvString(), `apex_gym_workouts_${getTodayKey()}.csv`, 'text/csv;charset=utf-8');
  toastFn('📊 Workouts als CSV exportiert!');
}

export function exportNutritionCsv() {
  downloadTextFile(buildNutritionCsvString(), `apex_gym_nutrition_${getTodayKey()}.csv`, 'text/csv;charset=utf-8');
  toastFn('🥗 Ernährung als CSV exportiert!');
}

export function openPrintableReport() {
  const name = escapeHtml(state.profile?.name || 'Athlet');
  const workoutsRows = (state.workoutHistory || [])
    .slice(0, 20)
    .map((w) => `<tr><td>${escapeHtml(w.date)}</td><td>${escapeHtml(w.name)}</td><td>${w.durationMin || 1} Min</td><td>${(w.volume || 0).toLocaleString('de-DE')} kg</td><td>${w.kcal || 0} kcal</td><td>${w.prCount || 0}</td></tr>`)
    .join('');
  const prRows = Object.values(state.exercisePRs || {})
    .sort((a, b) => (Number(b.best1RM) || 0) - (Number(a.best1RM) || 0))
    .slice(0, 15)
    .map((p) => `<tr><td>${escapeHtml(p.name)}</td><td>${p.bestWeight} kg</td><td>${Math.round(p.best1RM)} kg</td><td>${escapeHtml(p.date || '')}</td></tr>`)
    .join('');
  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>APEX LIFE Report</title>
    <style>body{font-family:system-ui,sans-serif;padding:32px;color:#0f172a;max-width:820px;margin:auto}h1{margin:0 0 4px}h2{margin-top:28px;font-size:16px;border-bottom:2px solid #e2e8f0;padding-bottom:6px}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}th,td{padding:8px;border-bottom:1px solid #e2e8f0;text-align:left}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:16px}.card{background:#f1f5f9;padding:12px;border-radius:12px}.btn{margin-top:16px;padding:10px 18px;background:#4f46e5;color:#fff;border:0;border-radius:999px;font-weight:700;cursor:pointer}@media print{.btn{display:none}}</style>
    </head><body>
    <h1>APEX LIFE — Trainingsreport</h1><div>Athlet: <b>${name}</b> • Stand: ${escapeHtml(getTodayKey())}</div>
    <button class="btn" onclick="window.print()">Als PDF drucken / speichern</button>
    <div class="stats">
      <div class="card"><div>Workouts</div><b>${state.totalWorkouts || 0}</b></div>
      <div class="card"><div>Gesamtvolumen</div><b>${(state.totalVolume || 0).toLocaleString('de-DE')} kg</b></div>
      <div class="card"><div>Streak</div><b>${state.streak || 1} Tage</b></div>
      <div class="card"><div>Kalorienziel</div><b>${state.nutritionGoals?.kcal || 2400} kcal</b></div>
    </div>
    <h2>Letzte Workouts</h2>
    <table><thead><tr><th>Datum</th><th>Plan</th><th>Dauer</th><th>Volumen</th><th>Kcal</th><th>PRs</th></tr></thead><tbody>${workoutsRows || '<tr><td colspan="6">Keine Workouts</td></tr>'}</tbody></table>
    <h2>Persönliche Rekorde (PRs)</h2>
    <table><thead><tr><th>Übung</th><th>Bestes Gewicht</th><th>e1RM</th><th>Datum</th></tr></thead><tbody>${prRows || '<tr><td colspan="4">Noch keine PRs</td></tr>'}</tbody></table>
    </body></html>`;
  const win = window.open('', '_blank');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  } else {
    toastFn('Popup blockiert – bitte Popups für PDF-Druck erlauben.');
  }
}

// =========================================================
// 5. BROWSER-BENACHRICHTIGUNGEN / REMINDER
// =========================================================
export function syncReminderInputs() {
  const r = state.reminders || {};
  const en = document.getElementById('rem-enabled');
  if (en) en.checked = Boolean(r.enabled);
  const wi = document.getElementById('rem-water-min');
  if (wi) wi.value = String(r.waterIntervalMin || 120);
  const ct = document.getElementById('rem-creatine-time');
  if (ct) ct.value = r.creatineTime || '09:00';
  const st = document.getElementById('rem-streak-time');
  if (st) st.value = r.streakAlertTime || '19:00';
}

export async function requestNotificationPermission() {
  if (typeof Notification === 'undefined') {
    toastFn('Dieser Browser unterstützt keine Push-Hinweise (In-App aktiv).');
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  try {
    const perm = await Notification.requestPermission();
    toastFn(perm === 'granted' ? '🔔 Benachrichtigungen aktiviert!' : 'Hinweise erscheinen als In-App-Toast.');
    return perm;
  } catch {
    return 'denied';
  }
}

function fireReminder(title, body) {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, { body, icon: './icon.svg' });
      return;
    }
  } catch {}
  toastFn(`🔔 ${title}: ${body}`);
}

export async function saveReminderSettings() {
  const enabled = Boolean(document.getElementById('rem-enabled')?.checked);
  if (enabled) await requestNotificationPermission();
  state.reminders = {
    ...(state.reminders || {}),
    enabled,
    waterIntervalMin: Math.max(30, Math.min(360, Number(document.getElementById('rem-water-min')?.value) || 120)),
    creatineTime: document.getElementById('rem-creatine-time')?.value || '09:00',
    streakAlertTime: document.getElementById('rem-streak-time')?.value || '19:00',
    lastFired: state.reminders?.lastFired || {}
  };
  persistStateOnly();
  toastFn(enabled ? '🔔 Erinnerungen gespeichert & aktiv!' : 'Erinnerungen deaktiviert.');
}

export function sendTestReminder() {
  fireReminder('APEX LIFE Reminder', 'Zeit für ein Glas Wasser & deine Supplements 💧');
}

export function checkReminders() {
  const r = state.reminders;
  if (!r || !r.enabled) return;
  if (!r.lastFired) r.lastFired = {};

  const now = new Date();
  const todayKey = getTodayKey();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const todayLog = ensureDayLog(todayKey);

  // Fasten-Ende
  if (state.fastingStart && Date.now() >= state.fastingStart) {
    const fKey = `fast_${state.fastingStart}`;
    if (!r.lastFired[fKey]) {
      r.lastFired[fKey] = true;
      fireReminder('Fastenzeit geschafft!', 'Dein Fasten-Timer ist abgelaufen 🎉');
      persistStateOnly({ bumpUpdatedAt: false });
    }
  }

  // Kreatin-Erinnerung
  const cKey = `creat_${todayKey}`;
  if (hhmm >= (r.creatineTime || '09:00') && !todayLog.supplements?.creatin && !r.lastFired[cKey]) {
    r.lastFired[cKey] = true;
    fireReminder('Kreatin 5g', 'Vergiss dein tägliches Kreatin nicht 💊');
    persistStateOnly({ bumpUpdatedAt: false });
  }

  // Streak-Schutz
  const sKey = `streak_${todayKey}`;
  const trainedToday = (state.workoutHistory || []).some((w) => w && w.date === todayKey);
  if (hhmm >= (r.streakAlertTime || '19:00') && !trainedToday && !r.lastFired[sKey]) {
    r.lastFired[sKey] = true;
    fireReminder('Streak-Schutz 🔥', 'Halte deinen Streak – kurzes Workout oder Mobility!');
    persistStateOnly({ bumpUpdatedAt: false });
  }

  // Wasser-Intervall (nur 08:00–22:00)
  if (now.getHours() >= 8 && now.getHours() <= 22) {
    const waterGoal = Number(state.nutritionGoals?.water) || 2500;
    const lastWaterTs = Number(r.lastFired.waterTs) || 0;
    const intervalMs = Math.max(30, Number(r.waterIntervalMin) || 120) * 60000;
    if ((todayLog.waterMl || 0) < waterGoal && Date.now() - lastWaterTs >= intervalMs) {
      r.lastFired.waterTs = Date.now();
      fireReminder('Trink-Pause 💧', `Noch ${Math.max(0, waterGoal - (todayLog.waterMl || 0))} ml bis zum Tagesziel.`);
      persistStateOnly({ bumpUpdatedAt: false });
    }
  }
}
