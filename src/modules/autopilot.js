import { JOINT_SAFE_SWAPS } from '../data/catalog.js';
import { getEffectiveMuscleMap, saveState, state } from '../state/store.js';
import { escapeAttr, escapeHtml, normalizeExName } from '../utils/helpers.js';
import { closeModal, openModal } from './modals.js';
import { computeOvertrainingRadar, getLastPerformance } from './training.js';

export const AUTOPILOT_EXERCISES = [
  // PUSH — Brust, Vordere Schulter, Trizeps
  { name: 'Bankdrücken (Langhantel)', group: 'Brust', split: 'push', equip: ['gym'], tier: 'compound', reps: 8, restSec: 120, bwRatio: 0.72 },
  { name: 'Schrägbankdrücken (Kurzhantel)', group: 'Brust', split: 'push', equip: ['gym', 'dumbbells'], tier: 'compound', reps: 10, restSec: 105, bwRatio: 0.56 },
  { name: 'Bankdrücken (Kurzhantel)', group: 'Brust', split: 'push', equip: ['gym', 'dumbbells'], tier: 'compound', reps: 10, restSec: 105, bwRatio: 0.62 },
  { name: 'Kurzhantel-Floor-Press (neutral)', group: 'Brust', split: 'push', equip: ['gym', 'dumbbells'], tier: 'compound', reps: 10, restSec: 90, bwRatio: 0.54 },
  { name: 'Brustpresse (Maschine)', group: 'Brust', split: 'push', equip: ['gym'], tier: 'accessory', reps: 12, restSec: 90, bwRatio: 0.65 },
  { name: 'Butterfly / Pec Deck', group: 'Brust', split: 'push', equip: ['gym'], tier: 'accessory', reps: 12, restSec: 75, bwRatio: 0.45 },
  { name: 'Kabelzug-Flyes (Cable Crossover)', group: 'Brust', split: 'push', equip: ['gym'], tier: 'accessory', reps: 14, restSec: 60, bwRatio: 0.25 },
  { name: 'Liegestütze', group: 'Brust', split: 'push', equip: ['bodyweight', 'dumbbells', 'gym'], tier: 'compound', reps: 14, restSec: 75, bwRatio: 0 },
  { name: 'Schulterdrücken (Kurzhantel)', group: 'Vordere Schulter', split: 'push', equip: ['gym', 'dumbbells'], tier: 'compound', reps: 10, restSec: 90, bwRatio: 0.36 },
  { name: 'Seitheben (Kurzhantel)', group: 'Vordere Schulter', split: 'push', equip: ['gym', 'dumbbells'], tier: 'accessory', reps: 14, restSec: 60, bwRatio: 0.16 },
  { name: 'Pike Push-ups', group: 'Vordere Schulter', split: 'push', equip: ['bodyweight'], tier: 'compound', reps: 10, restSec: 75, bwRatio: 0 },
  { name: 'Trizepsdrücken am Kabel (Seil)', group: 'Trizeps', split: 'push', equip: ['gym'], tier: 'accessory', reps: 12, restSec: 60, bwRatio: 0.28 },
  { name: 'Trizeps-Kickbacks (Kurzhantel)', group: 'Trizeps', split: 'push', equip: ['dumbbells', 'gym'], tier: 'accessory', reps: 12, restSec: 60, bwRatio: 0.14 },
  { name: 'Diamond Push-ups', group: 'Trizeps', split: 'push', equip: ['bodyweight'], tier: 'accessory', reps: 12, restSec: 60, bwRatio: 0 },
  { name: 'Dips (Bank / Stuhl)', group: 'Trizeps', split: 'push', equip: ['bodyweight', 'gym'], tier: 'accessory', reps: 12, restSec: 75, bwRatio: 0 },

  // PULL — Lat / Rücken, Hintere Schulter, Bizeps, Trapez
  { name: 'Klimmzüge', group: 'Lat / Rücken', split: 'pull', equip: ['gym', 'bodyweight'], tier: 'compound', reps: 8, restSec: 120, bwRatio: 0 },
  { name: 'Latziehen (weit)', group: 'Lat / Rücken', split: 'pull', equip: ['gym'], tier: 'compound', reps: 10, restSec: 90, bwRatio: 0.62 },
  { name: 'Rudern am Kabel (sitzend)', group: 'Lat / Rücken', split: 'pull', equip: ['gym'], tier: 'compound', reps: 10, restSec: 90, bwRatio: 0.60 },
  { name: 'Kurzhantel-Rudern (einarmig)', group: 'Lat / Rücken', split: 'pull', equip: ['gym', 'dumbbells'], tier: 'compound', reps: 10, restSec: 90, bwRatio: 0.34 },
  { name: 'Brustgestütztes Rudern (Maschine)', group: 'Lat / Rücken', split: 'pull', equip: ['gym'], tier: 'compound', reps: 12, restSec: 90, bwRatio: 0.56 },
  { name: 'Inverted Rows / Tür-Rudern', group: 'Lat / Rücken', split: 'pull', equip: ['bodyweight'], tier: 'compound', reps: 12, restSec: 75, bwRatio: 0 },
  { name: 'Face Pulls', group: 'Hintere Schulter', split: 'pull', equip: ['gym'], tier: 'accessory', reps: 15, restSec: 60, bwRatio: 0.22 },
  { name: 'Reverse Flyes (Kurzhantel)', group: 'Hintere Schulter', split: 'pull', equip: ['dumbbells', 'gym'], tier: 'accessory', reps: 14, restSec: 60, bwRatio: 0.14 },
  { name: 'Superman Pulls', group: 'Hintere Schulter', split: 'pull', equip: ['bodyweight'], tier: 'accessory', reps: 15, restSec: 60, bwRatio: 0 },
  { name: 'Shrugs (Kurzhantel)', group: 'Trapez', split: 'pull', equip: ['dumbbells', 'gym'], tier: 'accessory', reps: 14, restSec: 60, bwRatio: 0.32 },
  { name: 'Bizeps Curls (Kurzhantel)', group: 'Bizeps', split: 'pull', equip: ['dumbbells', 'gym'], tier: 'accessory', reps: 12, restSec: 60, bwRatio: 0.24 },
  { name: 'Hammer Curls', group: 'Bizeps', split: 'pull', equip: ['dumbbells', 'gym'], tier: 'accessory', reps: 12, restSec: 60, bwRatio: 0.26 },
  { name: 'Kabel-Curls', group: 'Bizeps', split: 'pull', equip: ['gym'], tier: 'accessory', reps: 12, restSec: 60, bwRatio: 0.25 },
  { name: 'Isometrischer Bizeps-Hold', group: 'Bizeps', split: 'pull', equip: ['bodyweight'], tier: 'accessory', reps: 30, restSec: 60, bwRatio: 0, mode: 'time' },

  // LEGS — Quadrizeps, Hamstrings, Glutes / Po, Waden
  { name: 'Kniebeugen (Squats)', group: 'Quadrizeps', split: 'legs', equip: ['gym'], tier: 'compound', reps: 8, restSec: 135, bwRatio: 0.90 },
  { name: 'Beinpresse', group: 'Quadrizeps', split: 'legs', equip: ['gym'], tier: 'compound', reps: 10, restSec: 120, bwRatio: 1.50 },
  { name: 'Goblet Squats (Kurzhantel)', group: 'Quadrizeps', split: 'legs', equip: ['dumbbells', 'gym'], tier: 'compound', reps: 12, restSec: 90, bwRatio: 0.30 },
  { name: 'Bulgarian Split Squats', group: 'Quadrizeps', split: 'legs', equip: ['dumbbells', 'bodyweight', 'gym'], tier: 'compound', reps: 10, restSec: 90, bwRatio: 0.22 },
  { name: 'Kniebeugen (Bodyweight)', group: 'Quadrizeps', split: 'legs', equip: ['bodyweight'], tier: 'compound', reps: 18, restSec: 60, bwRatio: 0 },
  { name: 'Rumänisches Kreuzheben (RDL)', group: 'Hamstrings', split: 'legs', equip: ['gym', 'dumbbells'], tier: 'compound', reps: 10, restSec: 105, bwRatio: 0.72 },
  { name: 'Beinbeuger (liegend / sitzend)', group: 'Hamstrings', split: 'legs', equip: ['gym'], tier: 'accessory', reps: 12, restSec: 75, bwRatio: 0.45 },
  { name: 'Nordic Hamstring Slides', group: 'Hamstrings', split: 'legs', equip: ['bodyweight'], tier: 'accessory', reps: 10, restSec: 75, bwRatio: 0 },
  { name: 'Hip Thrusts', group: 'Glutes / Po', split: 'legs', equip: ['gym', 'dumbbells'], tier: 'compound', reps: 10, restSec: 105, bwRatio: 0.95 },
  { name: 'Glute Bridge', group: 'Glutes / Po', split: 'legs', equip: ['bodyweight', 'dumbbells'], tier: 'accessory', reps: 15, restSec: 60, bwRatio: 0 },
  { name: 'Wadenheben (stehend)', group: 'Waden', split: 'legs', equip: ['gym', 'dumbbells', 'bodyweight'], tier: 'accessory', reps: 15, restSec: 60, bwRatio: 0.35 },

  // CORE
  { name: 'Plank (Unterarmstütz)', group: 'Core / Bauch', split: 'core', equip: ['gym', 'dumbbells', 'bodyweight'], tier: 'accessory', reps: 45, restSec: 60, bwRatio: 0, mode: 'time' },
  { name: 'Kabel-Crunches', group: 'Core / Bauch', split: 'core', equip: ['gym'], tier: 'accessory', reps: 15, restSec: 60, bwRatio: 0.30 },
  { name: 'Dead Bug', group: 'Core / Bauch', split: 'core', equip: ['bodyweight', 'dumbbells', 'gym'], tier: 'accessory', reps: 12, restSec: 60, bwRatio: 0 },
  { name: 'Russian Twists', group: 'Obliques', split: 'core', equip: ['dumbbells', 'bodyweight', 'gym'], tier: 'accessory', reps: 20, restSec: 60, bwRatio: 0.10 }
];

const SPLIT_GROUPS = {
  push: ['Brust', 'Vordere Schulter', 'Trizeps'],
  pull: ['Lat / Rücken', 'Hintere Schulter', 'Bizeps', 'Trapez'],
  legs: ['Quadrizeps', 'Hamstrings', 'Glutes / Po', 'Waden'],
  fullbody: ['Brust', 'Lat / Rücken', 'Quadrizeps', 'Hamstrings', 'Vordere Schulter', 'Core / Bauch']
};

const SPLIT_LABELS = {
  push: 'Push (Brust/Schulter/Trizeps)',
  pull: 'Pull (Rücken/Bizeps)',
  legs: 'Leg Day (Beine/Po)',
  fullbody: 'Ganzkörper-Mix'
};

let toastFn = () => {};
let startWorkoutFn = () => {};
let switchTabFn = () => {};
let currentOptions = { durationMin: 35, equipment: 'gym', focus: 'auto', avoidJoint: 'none' };
let lastGenerated = null;

export function configureAutopilot({ showToast, startWorkout, switchTab } = {}) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof startWorkout === 'function') startWorkoutFn = startWorkout;
  if (typeof switchTab === 'function') switchTabFn = switchTab;
}

function round25(w) {
  return Math.max(0, Math.round(w / 2.5) * 2.5);
}

function splitFreshness(splitKey, effMap, lastDominantSplit) {
  const groups = SPLIT_GROUPS[splitKey] || [];
  if (!groups.length) return 50;
  const avgEff = groups.reduce((s, g) => s + (Number(effMap[g]) || 0), 0) / groups.length;
  let score = Math.max(0, Math.min(100, Math.round(100 - avgEff * 14)));
  if (lastDominantSplit && splitKey === lastDominantSplit) score = Math.max(0, score - 18);
  return score;
}

function getDominantSplitOfWorkout(wo) {
  if (!wo || !Array.isArray(wo.exercises)) return null;
  const counts = { push: 0, pull: 0, legs: 0 };
  for (const ex of wo.exercises) {
    const g = ex?.group || '';
    if (SPLIT_GROUPS.push.includes(g)) counts.push++;
    else if (SPLIT_GROUPS.pull.includes(g)) counts.pull++;
    else if (SPLIT_GROUPS.legs.includes(g)) counts.legs++;
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] > 0 ? best[0] : null;
}

function calcRecommendedWeight(ex, { bw, gender, level, intensityMode, weightMult, equipment }) {
  if (ex.mode === 'time' || equipment === 'bodyweight' || ex.bwRatio === 0) return 0;

  // 1) Letzte echte Performance
  const last = getLastPerformance(ex.name);
  if (last && Array.isArray(last.sets) && last.sets.length > 0) {
    const work = last.sets.filter((s) => s && s.type !== 'W' && (Number(s.w) || 0) > 0);
    if (work.length > 0) {
      let baseW = Math.max(...work.map((s) => Number(s.w) || 0));
      const rpes = work.map((s) => Number(s.rpe)).filter((v) => Number.isFinite(v) && v > 0);
      const avgRpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null;
      if (intensityMode === 'progression' && (avgRpe === null || avgRpe <= 8.5)) {
        baseW += 2.5;
      }
      return round25(baseW * weightMult);
    }
  }

  // 2) e1RM aus PRs
  const pr = state.exercisePRs?.[normalizeExName(ex.name)];
  if (pr && (Number(pr.best1RM) || 0) > 0) {
    const est = Number(pr.best1RM) / (1 + (ex.reps || 10) / 30);
    return round25(est * weightMult);
  }

  // 3) Kalibrierte Körpergewichts-Schätzung
  const gMult = gender === 'f' ? 0.68 : 1.0;
  const lMult = level === 'advanced' ? 1.18 : level === 'beginner' ? 0.72 : 0.95;
  return round25(bw * ex.bwRatio * gMult * lMult * weightMult);
}

export function generateAutopilotSession(options = {}) {
  const durationMin = [20, 35, 50, 65].includes(Number(options.durationMin)) ? Number(options.durationMin) : 35;
  const equipment = ['gym', 'dumbbells', 'bodyweight'].includes(options.equipment) ? options.equipment : 'gym';
  const focus = ['auto', 'push', 'pull', 'legs', 'fullbody'].includes(options.focus) ? options.focus : 'auto';
  const avoidJoint = options.avoidJoint && options.avoidJoint !== 'none' && JOINT_SAFE_SWAPS[options.avoidJoint]
    ? options.avoidJoint
    : 'none';

  const effMap = getEffectiveMuscleMap();
  const radar = computeOvertrainingRadar();
  const lastWo = state.workoutHistory?.[0] || null;
  const lastSplit = getDominantSplitOfWorkout(lastWo);

  const bw = (Array.isArray(state.weightLogs) && state.weightLogs.length
    ? Number(state.weightLogs[state.weightLogs.length - 1])
    : 78) || 78;
  const gender = state.settings?.bodyType === 'f' ? 'f' : 'm';
  const level = state.profile?.level || 'intermediate';

  // Split bestimmen
  const splitScores = {
    push: splitFreshness('push', effMap, lastSplit),
    pull: splitFreshness('pull', effMap, lastSplit),
    legs: splitFreshness('legs', effMap, lastSplit)
  };
  let chosenSplit = focus;
  if (focus === 'auto') {
    const sorted = Object.entries(splitScores).sort((a, b) => b[1] - a[1]);
    if (durationMin <= 20 && sorted[0][1] - sorted[2][1] < 10) {
      chosenSplit = 'fullbody';
    } else {
      chosenSplit = sorted[0][0];
    }
  }
  const freshnessPct = chosenSplit === 'fullbody'
    ? Math.round((splitScores.push + splitScores.pull + splitScores.legs) / 3)
    : (splitScores[chosenSplit] ?? 80);

  // Intensität anhand Readiness / Übertrainings-Radar
  let intensityMode = 'solid';
  let intensityLabel = '⚡ Solides Aufbau-Volumen';
  let weightMult = 1.0;
  let targetRpe = 8;
  let setReduction = 0;
  if (radar.needsDeload || radar.metrics.rdScore < 50) {
    intensityMode = 'recovery';
    intensityLabel = '🌿 Erholung & Technik';
    weightMult = 0.85;
    targetRpe = 7;
    setReduction = 1;
  } else if (radar.metrics.rdScore >= 75) {
    intensityMode = 'progression';
    intensityLabel = '🔥 Hypertrophie & Progression';
    weightMult = 1.0;
    targetRpe = 8;
  }

  // Zeitbudget → Übungsanzahl & Sätze
  const budget = durationMin <= 20
    ? { exCount: 3, baseSets: 3, supersetEnd: true }
    : durationMin <= 35
      ? { exCount: 4, baseSets: 3, supersetEnd: false }
      : durationMin <= 50
        ? { exCount: 5, baseSets: 3, supersetEnd: false }
        : { exCount: 6, baseSets: 4, supersetEnd: false };

  // Eligible Pool (Equipment + Joint Guard)
  const jointCfg = avoidJoint !== 'none' ? JOINT_SAFE_SWAPS[avoidJoint] : null;
  let eligible = AUTOPILOT_EXERCISES.filter((ex) => ex.equip.includes(equipment));
  if (jointCfg) {
    const filtered = eligible.filter((ex) => !jointCfg.match.test(ex.name));
    if (filtered.length >= budget.exCount) eligible = filtered;
  }

  // Kandidaten für Split wählen
  const allowedSplits = chosenSplit === 'fullbody' ? ['push', 'pull', 'legs', 'core'] : [chosenSplit, 'core'];
  const inSplit = eligible.filter((ex) => allowedSplits.includes(ex.split));
  const usedNames = new Set();
  const usedGroups = new Set();
  const picked = [];

  const scoreCandidate = (ex) => {
    const fatigue = Number(effMap[ex.group]) || 0;
    let s = 100 - fatigue * 12;
    if (ex.tier === 'compound') s += 16;
    if (chosenSplit !== 'fullbody' && ex.split === chosenSplit) s += 20;
    if (!usedGroups.has(ex.group)) s += 28;
    if (getLastPerformance(ex.name)) s += 6;
    return s;
  };

  while (picked.length < budget.exCount) {
    const pool = (picked.length < budget.exCount - 1 ? inSplit : eligible).filter((ex) => !usedNames.has(ex.name));
    if (!pool.length) break;
    pool.sort((a, b) => scoreCandidate(b) - scoreCandidate(a));
    const chosen = pool[0];
    usedNames.add(chosen.name);
    usedGroups.add(chosen.group);
    picked.push(chosen);
  }

  // Sätze & personalisierte Startgewichte generieren
  const exercises = picked.map((ex, idx) => {
    const mode = ex.mode || (equipment === 'bodyweight' && ex.bwRatio === 0 ? 'bodyweight' : 'weight');
    const rawSets = idx === 0 && durationMin >= 50 ? budget.baseSets + 1 : budget.baseSets;
    const setCount = Math.max(2, Math.min(5, rawSets - setReduction));
    const startW = calcRecommendedWeight(ex, { bw, gender, level, intensityMode, weightMult, equipment });
    const sets = Array.from({ length: setCount }, () => ({
      w: startW,
      r: ex.reps || 10,
      type: 'N',
      rpe: targetRpe,
      done: false
    }));
    return {
      name: ex.name,
      group: ex.group,
      mode,
      restSec: durationMin <= 20 ? Math.min(75, ex.restSec) : ex.restSec,
      supersetWithNext: Boolean(budget.supersetEnd && idx === picked.length - 2),
      sets
    };
  });

  const totalSets = exercises.reduce((s, e) => s + e.sets.length, 0);
  const estimatedMin = Math.max(15, Math.round(totalSets * (durationMin <= 20 ? 1.8 : 2.5)));
  const estimatedKcal = Math.round(totalSets * (intensityMode === 'recovery' ? 12 : 16));

  const reasons = [];
  if (focus === 'auto') {
    reasons.push(`🧬 ${SPLIT_LABELS[chosenSplit]} gewählt (${freshnessPct}% frisch laut 72h-Heatmap).`);
  }
  if (intensityMode === 'recovery') {
    reasons.push(`🌿 Readiness ${radar.metrics.rdScore}% / Risiko ${radar.riskScore} → −15 % Gewicht & RPE 7.`);
  } else if (intensityMode === 'progression') {
    reasons.push(`🔥 Top-Readiness (${radar.metrics.rdScore}%) → automatische +2,5 kg Progression wo bereit.`);
  } else {
    reasons.push(`⚡ Solide Tagesform (${radar.metrics.rdScore}%) → kontrolliertes Aufbau-Volumen.`);
  }
  if (jointCfg) reasons.push(`🩹 Gelenk-Schutz aktiv: ${jointCfg.label}-kritische Übungen ausgeschlossen.`);
  if (budget.supersetEnd) reasons.push('⏱️ Express-Modus: Letztes Übungspaar als Supersatz gekoppelt.');

  const eqLabel = equipment === 'gym' ? 'Gym' : equipment === 'dumbbells' ? 'KH' : 'BW';
  const name = `🤖 ${chosenSplit === 'fullbody' ? 'Ganzkörper' : chosenSplit.charAt(0).toUpperCase() + chosenSplit.slice(1)} (${durationMin}m • ${eqLabel})`;

  return {
    name,
    split: chosenSplit,
    splitLabel: SPLIT_LABELS[chosenSplit],
    equipment,
    durationMin,
    avoidJoint,
    intensityMode,
    intensityLabel,
    estimatedMin,
    estimatedKcal,
    totalSets,
    freshnessPct,
    reasons,
    exercises,
    alternativesPool: eligible
  };
}

function syncOptionButtons() {
  [20, 35, 50, 65].forEach((d) => {
    const el = document.getElementById(`ap-dur-${d}`);
    if (el) el.className = currentOptions.durationMin === d ? 'py-1.5 rounded-full accent-bg text-[10px] font-extrabold' : 'py-1.5 rounded-full surface-soft text-[10px] font-bold text-muted';
  });
  ['gym', 'dumbbells', 'bodyweight'].forEach((eq) => {
    const el = document.getElementById(`ap-eq-${eq}`);
    if (el) el.className = currentOptions.equipment === eq ? 'py-1.5 rounded-full accent-bg text-[10px] font-extrabold' : 'py-1.5 rounded-full surface-soft text-[10px] font-bold text-muted';
  });
  ['auto', 'push', 'pull', 'legs', 'fullbody'].forEach((f) => {
    const el = document.getElementById(`ap-foc-${f}`);
    if (el) el.className = currentOptions.focus === f ? 'py-1.5 rounded-full accent-bg text-[10px] font-extrabold' : 'py-1.5 rounded-full surface-soft text-[10px] font-bold text-muted';
  });
  ['none', 'shoulder', 'knee', 'lowerBack'].forEach((j) => {
    const el = document.getElementById(`ap-jnt-${j}`);
    if (el) el.className = currentOptions.avoidJoint === j ? 'py-1.5 rounded-full accent-bg text-[10px] font-extrabold' : 'py-1.5 rounded-full surface-soft text-[10px] font-bold text-muted';
  });
}

function renderAutopilotPreview() {
  syncOptionButtons();
  const box = document.getElementById('ap-preview-box');
  if (!box || !lastGenerated) return;
  const g = lastGenerated;

  const exHtml = g.exercises.map((ex, idx) => {
    const wTxt = ex.mode === 'time' ? `${ex.sets[0]?.r || 45}s` : (ex.sets[0]?.w > 0 ? `${ex.sets[0].w} kg × ${ex.sets[0].r}` : `BW × ${ex.sets[0].r}`);
    return `<div class="surface-card p-2.5 rounded-2xl border flex items-center justify-between gap-2 text-xs">
      <div class="min-w-0">
        <div class="font-extrabold truncate">${escapeHtml(ex.name)}${ex.supersetWithNext ? ` <span class="text-violet-400 text-[9px]">🔗SS</span>` : ''}</div>
        <div class="text-[10px] text-muted font-mono">${escapeHtml(ex.group)} • ${ex.sets.length}× ${escapeHtml(wTxt)} • ${ex.restSec}s Pause</div>
      </div>
      <button type="button" onclick="rerollAutopilotExercise(${idx})" title="Übung tauschen" aria-label="Übung neu würfeln" class="w-7 h-7 rounded-full surface-soft text-xs font-bold shrink-0">🔄</button>
    </div>`;
  }).join('');

  box.innerHTML = `<div class="surface-soft p-3 rounded-2xl space-y-2">
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-[10px] font-bold uppercase accent-text">${escapeHtml(g.intensityLabel)}</div>
        <div class="text-sm font-black truncate">${escapeHtml(g.name)}</div>
      </div>
      <span class="px-2 py-0.5 rounded-full surface-card text-[10px] font-mono font-bold shrink-0">~${g.estimatedMin}m • ${g.totalSets} Sätze</span>
    </div>
    <ul class="space-y-1 text-[10px] text-muted">
      ${g.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
    </ul>
    <div class="space-y-1.5 pt-1">${exHtml}</div>
    <div class="text-[10px] font-mono text-muted text-center">Geschätzt: 🔥 ~${g.estimatedKcal} kcal • Frische: ${g.freshnessPct}%</div>
  </div>`;
}

export function openAutopilotModal() {
  lastGenerated = generateAutopilotSession(currentOptions);
  renderAutopilotPreview();
  openModal('autopilot-modal');
}

export function setAutopilotOption(key, value) {
  currentOptions = { ...currentOptions, [key]: key === 'durationMin' ? Number(value) : value };
  lastGenerated = generateAutopilotSession(currentOptions);
  renderAutopilotPreview();
}

export function rerollAutopilotExercise(exIdx) {
  if (!lastGenerated || !lastGenerated.exercises?.[exIdx]) return;
  const cur = lastGenerated.exercises[exIdx];
  const existing = new Set(lastGenerated.exercises.map((e) => e.name));
  const pool = (lastGenerated.alternativesPool || AUTOPILOT_EXERCISES).filter((a) => !existing.has(a.name));
  const sameGroup = pool.filter((a) => a.group === cur.group);
  const alt = sameGroup[0] || pool[0];
  if (!alt) return toastFn('Keine weitere passende Alternative gefunden.');

  const bw = (state.weightLogs?.length ? Number(state.weightLogs[state.weightLogs.length - 1]) : 78) || 78;
  const startW = calcRecommendedWeight(alt, {
    bw,
    gender: state.settings?.bodyType === 'f' ? 'f' : 'm',
    level: state.profile?.level || 'intermediate',
    intensityMode: lastGenerated.intensityMode,
    weightMult: lastGenerated.intensityMode === 'recovery' ? 0.85 : 1.0,
    equipment: lastGenerated.equipment
  });
  const setCount = cur.sets.length;
  lastGenerated.exercises[exIdx] = {
    name: alt.name,
    group: alt.group,
    mode: alt.mode || (lastGenerated.equipment === 'bodyweight' && alt.bwRatio === 0 ? 'bodyweight' : 'weight'),
    restSec: alt.restSec,
    supersetWithNext: cur.supersetWithNext,
    sets: Array.from({ length: setCount }, () => ({
      w: startW,
      r: alt.reps || 10,
      type: 'N',
      rpe: lastGenerated.intensityMode === 'recovery' ? 7 : 8,
      done: false
    }))
  };
  renderAutopilotPreview();
  toastFn(`🔄 Getauscht: ${alt.name}`);
}

export function saveAutopilotPlan(startNow = false) {
  if (!lastGenerated) lastGenerated = generateAutopilotSession(currentOptions);
  if (!Array.isArray(state.templates)) state.templates = [];
  const plan = {
    id: 'ap_' + Date.now(),
    name: lastGenerated.name,
    exercises: JSON.parse(JSON.stringify(lastGenerated.exercises))
  };
  state.templates.unshift(plan);
  closeModal('autopilot-modal');
  saveState();
  toastFn(`🤖 „${plan.name}“ gespeichert!`);
  if (startNow) {
    startWorkoutFn(plan.id);
  } else {
    switchTabFn('training');
  }
  return plan;
}
