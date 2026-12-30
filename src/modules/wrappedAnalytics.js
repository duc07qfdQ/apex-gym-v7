import { getLastNDaysKeys, getTodayKey, calcEpley1RM, computeBodyFatValue, escapeAttr, escapeHtml, formatVolume, formatWeight, normalizeExName } from '../utils/helpers.js';
import { persistStateOnly, state } from '../state/store.js';
import { tr } from '../utils/i18nBridge.js';
import { openModal } from './modals.js';
import { STUDIO_THEMES } from './themeStudio.js';

let toastFn = () => {};
let wrappedPeriod = '30d';
let lastWrappedDataUrl = '';
let activeChartMetric = 'e1rm';
let activeChartExercise = '';

export function configureWrapped({ showToast } = {}) {
  if (typeof showToast === 'function') toastFn = showToast;
}

// ==========================================
// 1. APEX WRAPPED ANALYTICS & STORY PNG
// ==========================================
function getMassComparison(volumeKg) {
  const v = Number(volumeKg) || 0;
  if (v < 2000) return { label: `${Math.max(0.1, v / 1200).toFixed(1)} Kleinwagen`, emoji: '🚗' };
  if (v < 18000) return { label: `${(v / 5500).toFixed(1)} Elefanten`, emoji: '🐘' };
  if (v < 90000) return { label: `${(v / 14000).toFixed(1)} Linienbusse`, emoji: '🚌' };
  return { label: `${(v / 22000).toFixed(1)} Falcon-9 Boosts`, emoji: '🚀' };
}

function getAthleteArchetype(stats) {
  if (stats.workouts === 0) return { title: 'Rising Challenger', emoji: '⚡', desc: 'Starte dein erstes Workout für deine Wrapped-Auswertung!' };
  if (stats.prCount >= Math.max(3, stats.workouts * 0.8)) return { title: 'PR-Jäger', emoji: '🏆', desc: 'Du brichst regelmäßig persönliche Rekorde.' };
  if (stats.totalVolumeKg >= 25000) return { title: 'Iron Titan', emoji: '🦍', desc: 'Massive Gesamt-Tonnage & rohe Kraft.' };
  if (stats.workouts >= 12) return { title: 'Konsistenz-Maschine', emoji: '🔥', desc: 'Unaufhaltsame Trainings-Disziplin.' };
  if (stats.totalSets >= 60) return { title: 'Hypertrophie-Architekt', emoji: '🧬', desc: 'Hohes Arbeitsvolumen für maximalen Aufbau.' };
  return { title: 'Apex Allrounder', emoji: '💎', desc: 'Ausgewogene Kraft, Technik & Konstanz.' };
}

export function computeWrappedStats(period = '30d') {
  const days = period === '7d' ? 7 : period === '30d' ? 30 : 9999;
  const today = getTodayKey();
  const validKeys = days < 9999 ? new Set(getLastNDaysKeys(today, days)) : null;

  const history = (state.workoutHistory || []).filter((w) => !validKeys || validKeys.has(w.date));
  let totalVolumeKg = 0;
  let totalSets = 0;
  let totalKcal = 0;
  let totalMinutes = 0;
  let prCount = 0;
  const exCounts = {};
  const muscleCounts = {};

  history.forEach((w) => {
    totalVolumeKg += Number(w.volume) || 0;
    totalKcal += Number(w.kcal) || 0;
    totalMinutes += Number(w.durationMin) || 0;
    prCount += Number(w.prCount) || 0;
    (w.exercises || []).forEach((ex) => {
      const name = String(ex.name || '').trim();
      if (name) exCounts[name] = (exCounts[name] || 0) + 1;
      const g = ex.group || 'Kraft';
      const setLen = (ex.sets || []).length;
      totalSets += setLen;
      muscleCounts[g] = (muscleCounts[g] || 0) + setLen;
    });
  });

  const topExercise = Object.entries(exCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
  const topMuscle = Object.entries(muscleCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

  const stepEntries = Object.entries(state.dailyLogs || {})
    .filter(([k]) => !validKeys || validKeys.has(k))
    .map(([, v]) => Number(v?.steps) || 0)
    .filter((n) => n > 0);
  const avgSteps = stepEntries.length ? Math.round(stepEntries.reduce((a, b) => a + b, 0) / stepEntries.length) : 0;

  const stats = {
    period,
    periodLabel: period === '7d' ? tr('wrapped.7d', '7 Tage') : period === '30d' ? tr('wrapped.30d', '30 Tage') : tr('wrapped.all', 'Gesamt'),
    workouts: history.length,
    totalVolumeKg: Math.round(totalVolumeKg),
    totalSets,
    totalKcal: Math.round(totalKcal),
    totalMinutes: Math.round(totalMinutes),
    prCount,
    topExercise,
    topMuscle,
    avgSteps,
    massComparison: getMassComparison(totalVolumeKg)
  };
  stats.archetype = getAthleteArchetype(stats);
  return stats;
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function renderWrappedCanvasPng(period = wrappedPeriod) {
  const stats = computeWrappedStats(period);
  if (typeof document === 'undefined') return { dataUrl: '', stats };
  const presetId = state.settings?.theme?.preset;
  const th = STUDIO_THEMES[presetId] || STUDIO_THEMES.obsidian;
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: '', stats };

  // Background studio gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, th.bg1);
  bg.addColorStop(0.5, th.bg2);
  bg.addColorStop(1, th.bg3);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle Studio Grid
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= W; gx += 72) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
  for (let gy = 0; gy <= H; gy += 72) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

  // Radial Spotlights
  const g1 = ctx.createRadialGradient(260, 320, 40, 260, 320, 520);
  g1.addColorStop(0, `${th.glow}55`); g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1; ctx.fillRect(0, 0, W, 980);
  const g2 = ctx.createRadialGradient(840, 1280, 40, 840, 1280, 520);
  g2.addColorStop(0, `${th.glow2}44`); g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2; ctx.fillRect(0, 760, W, 1160);

  // Header Badge
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.strokeStyle = `rgba(${th.borderRgb},0.35)`;
  ctx.lineWidth = 2;
  roundRect(ctx, 72, 92, 340, 68, 34); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('⚡ APEX WRAPPED', 106, 136);

  ctx.textAlign = 'right';
  ctx.fillStyle = th.accent2;
  ctx.font = '800 28px ui-monospace, monospace';
  ctx.fillText(stats.periodLabel.toUpperCase(), W - 76, 136);

  // Title & Athlete
  const athlete = state.profile?.name && state.profile.name !== 'Du' ? state.profile.name : 'Apex Athlet';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 74px system-ui, sans-serif';
  ctx.fillText(String(athlete).slice(0, 16), 72, 270);

  ctx.fillStyle = 'rgba(226,232,240,0.75)';
  ctx.font = '700 32px system-ui, sans-serif';
  ctx.fillText(`Dein ${stats.periodLabel}-Performance-Recap`, 72, 326);

  // Hero Tonnage Card
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.strokeStyle = th.accent;
  ctx.lineWidth = 3;
  roundRect(ctx, 64, 410, W - 128, 380, 48); ctx.fill(); ctx.stroke();

  ctx.fillStyle = 'rgba(226,232,240,0.72)';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillText('GESAMT-TONNAGE BEWEGT', 120, 490);

  ctx.fillStyle = th.accent;
  ctx.font = '900 108px ui-monospace, monospace';
  ctx.fillText(formatVolume(stats.totalVolumeKg, state.settings?.weightUnit || 'kg'), 120, 622);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px system-ui, sans-serif';
  ctx.fillText(`${stats.massComparison.emoji} ≈ ${stats.massComparison.label}`, 120, 718);

  // 2x2 KPI Grid
  const drawTile = (x, y, label, val, sub) => {
    ctx.fillStyle = 'rgba(15,23,42,0.68)';
    ctx.strokeStyle = `rgba(${th.borderRgb},0.28)`;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, 456, 224, 38); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(226,232,240,0.68)';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(label, x + 40, y + 66);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 68px ui-monospace, monospace';
    ctx.fillText(val, x + 40, y + 148);
    ctx.fillStyle = th.accent2;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(sub, x + 40, y + 190);
  };
  drawTile(64, 840, 'WORKOUTS', String(stats.workouts), `${stats.totalMinutes} Min im Gym`);
  drawTile(560, 840, 'REKORDE (PRs)', String(stats.prCount), `${stats.totalSets} Sätze absolviert`);
  drawTile(64, 1104, 'VERBRANNT', `${stats.totalKcal}`, 'Training kcal');
  drawTile(560, 1104, 'Ø SCHRITTE / TAG', stats.avgSteps ? stats.avgSteps.toLocaleString('de-DE') : '—', 'Alltags-Aktivität');

  // Top Exercise & Muscle
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.strokeStyle = `rgba(${th.borderRgb},0.28)`;
  roundRect(ctx, 64, 1372, W - 128, 176, 36); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(226,232,240,0.68)';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('LIEBLINGS-ÜBUNG', 112, 1430);
  ctx.fillText('TOP MUSKELGRUPPE', 620, 1430);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText(String(stats.topExercise).slice(0, 22), 112, 1492);
  ctx.fillStyle = th.accent;
  ctx.fillText(String(stats.topMuscle).slice(0, 18), 620, 1492);

  // Archetype Hero Banner
  ctx.fillStyle = th.accent;
  roundRect(ctx, 64, 1598, W - 128, 180, 44); ctx.fill();
  const isGold = presetId === 'gold';
  ctx.fillStyle = isGold ? '#09090B' : '#FFFFFF';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('DEIN ATHLETEN-TYP', 116, 1658);
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText(`${stats.archetype.emoji} ${stats.archetype.title}`, 116, 1728);

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(226,232,240,0.55)';
  ctx.font = '700 24px ui-monospace, monospace';
  ctx.fillText('duc07qfdq.github.io/apex-gym-v7 • APEX LIFE', W / 2, 1858);

  const dataUrl = canvas.toDataURL('image/png');
  return { dataUrl, stats };
}

export function openWrappedModal(period = '30d') {
  wrappedPeriod = period;
  openModal('wrapped-modal');
  renderWrappedModal();
}

export function setWrappedPeriod(period = '30d') {
  wrappedPeriod = ['7d', '30d', 'all'].includes(period) ? period : '30d';
  renderWrappedModal();
}

export function renderWrappedModal() {
  ['7d', '30d', 'all'].forEach((p) => {
    const btn = document.getElementById(`wr-per-${p}`);
    if (btn) {
      btn.className = p === wrappedPeriod
        ? 'py-1.5 rounded-full accent-bg text-[10px] font-black transition'
        : 'py-1.5 rounded-full surface-soft text-[10px] font-bold text-muted transition';
    }
  });
  const { dataUrl, stats } = renderWrappedCanvasPng(wrappedPeriod);
  lastWrappedDataUrl = dataUrl;
  const img = document.getElementById('wrapped-preview-img');
  if (img && dataUrl) {
    img.src = dataUrl;
    img.classList.remove('hidden');
  }
  const sum = document.getElementById('wrapped-summary-line');
  if (sum) {
    sum.textContent = `${stats.archetype.emoji} ${stats.archetype.title} • ${stats.workouts} Workouts • ${stats.massComparison.emoji} ${stats.massComparison.label}`;
  }
}

export async function shareWrappedStoryCard() {
  if (!lastWrappedDataUrl) {
    const res = renderWrappedCanvasPng(wrappedPeriod);
    lastWrappedDataUrl = res.dataUrl;
  }
  if (!lastWrappedDataUrl) return;
  try {
    const blob = await (await fetch(lastWrappedDataUrl)).blob();
    const file = new File([blob], `apex-wrapped-${wrappedPeriod}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ title: 'APEX LIFE Wrapped', files: [file] });
      toastFn('📤 Wrapped Story geteilt!');
      return;
    }
  } catch {}
  const a = document.createElement('a');
  a.href = lastWrappedDataUrl;
  a.download = `apex-wrapped-${wrappedPeriod}.png`;
  a.click();
  toastFn('📥 Wrapped Story-Card (PNG) heruntergeladen!');
}

// ==========================================
// 2. MULTI-METRIC PR & PROGRESS CHART
// ==========================================
export function setExProgressMetric(metric = 'e1rm') {
  activeChartMetric = ['e1rm', 'weight', 'volume', 'rpe'].includes(metric) ? metric : 'e1rm';
  ['e1rm', 'weight', 'volume', 'rpe'].forEach((k) => {
    const btn = document.getElementById(`ex-met-${k}`);
    if (btn) {
      btn.className = k === activeChartMetric
        ? 'px-2.5 py-1 rounded-full accent-bg text-[10px] font-black transition'
        : 'px-2.5 py-1 rounded-full surface-soft text-[10px] font-bold text-muted transition';
    }
  });
  renderProExerciseChart(activeChartExercise);
}

export function renderProExerciseChart(exName = '') {
  const chartBox = document.getElementById('ex-progress-chart');
  if (!chartBox) return;
  const sel = document.getElementById('ex-progress-select');
  const target = exName || sel?.value || activeChartExercise;
  if (!target) return;
  activeChartExercise = target;

  const key = normalizeExName(target);
  const points = [];
  const hist = [...(state.workoutHistory || [])].reverse();
  hist.forEach((wo) => {
    const ex = (wo.exercises || []).find((e) => normalizeExName(e.name) === key);
    if (!ex || !ex.sets?.length) return;
    let maxW = 0;
    let max1RM = 0;
    let vol = 0;
    let rpeSum = 0;
    let rpeCnt = 0;
    ex.sets.forEach((s) => {
      const w = Number(s.w) || 0;
      const r = Number(s.r) || 0;
      if (w > maxW) maxW = w;
      const e1 = calcEpley1RM(w, r);
      if (e1 > max1RM) max1RM = e1;
      vol += w * r;
      if (Number(s.rpe) >= 6) { rpeSum += Number(s.rpe); rpeCnt++; }
    });
    const val = activeChartMetric === 'weight'
      ? maxW
      : activeChartMetric === 'volume'
        ? Math.round(vol)
        : activeChartMetric === 'rpe'
          ? (rpeCnt ? Number((rpeSum / rpeCnt).toFixed(1)) : 0)
          : Math.round(max1RM);
    if (val > 0) points.push({ date: wo.date, val });
  });

  if (!points.length) {
    chartBox.innerHTML = `<div class="text-[11px] text-muted text-center py-6">Keine ${escapeHtml(activeChartMetric.toUpperCase())}-Daten für diese Übung.</div>`;
    return;
  }

  const vals = points.map((p) => p.val);
  const minV = Math.max(0, Math.min(...vals) * 0.92);
  const maxV = Math.max(minV + 1, Math.max(...vals) * 1.06);
  const span = maxV - minV;
  const best = Math.max(...vals);
  const first = vals[0];
  const last = vals[vals.length - 1];
  const trendPct = first > 0 ? Math.round(((last - first) / first) * 100) : 0;

  const coords = points.map((p, i) => ({
    x: 22 + (i / Math.max(1, points.length - 1)) * 256,
    y: 78 - ((p.val - minV) / span) * 56,
    ...p
  }));
  const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const bestY = 78 - ((best - minV) / span) * 56;
  const suffix = activeChartMetric === 'rpe' ? '' : activeChartMetric === 'volume' ? 'kg' : 'kg';
  const stroke = activeChartMetric === 'volume' ? '#10B981' : activeChartMetric === 'rpe' ? '#F59E0B' : '#38BDF8';

  chartBox.innerHTML = `<div class="w-full space-y-1">
    <div class="flex items-center justify-between px-1 text-[10px] font-mono font-bold">
      <span class="text-muted">PB: ${best}${suffix}</span>
      <span class="${trendPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${trendPct >= 0 ? '+' : ''}${trendPct}% Trend</span>
    </div>
    <svg viewBox="0 0 300 94" class="w-full h-24">
      <line x1="16" y1="${bestY.toFixed(1)}" x2="284" y2="${bestY.toFixed(1)}" stroke="#FACC15" stroke-opacity="0.4" stroke-dasharray="4 3"/>
      <line x1="16" y1="80" x2="284" y2="80" stroke="currentColor" stroke-opacity="0.14"/>
      ${coords.length > 1 ? `<polygon fill="${stroke}26" points="22,80 ${poly} ${coords[coords.length - 1].x.toFixed(1)},80" /><polyline fill="none" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />` : ''}
      ${coords.map((c) => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.4" fill="${stroke}" /><text x="${c.x.toFixed(1)}" y="${(c.y - 7).toFixed(1)}" text-anchor="middle" font-size="8" font-family="JetBrains Mono" fill="currentColor" opacity="0.85">${c.val}</text>`).join('')}
    </svg>
  </div>`;
}

// ==========================================
// 3. TARGET WEIGHT LINEAR REGRESSION FORECAST
// ==========================================
export function computeWeightForecast() {
  const entries = (state.weightEntries && state.weightEntries.length >= 2)
    ? state.weightEntries.slice(-28)
    : (state.weightLogs || []).map((w, i, arr) => ({
        date: getLastNDaysKeys(getTodayKey(), arr.length)[i],
        w: Number(w)
      }));

  const currentW = entries.length ? Number(entries[entries.length - 1].w) : 78;
  const targetW = state.profile?.targetWeight !== null && state.profile?.targetWeight !== undefined
    ? Number(state.profile.targetWeight)
    : null;

  if (!Number.isFinite(targetW)) {
    return { status: 'need_target', currentW, targetW: null, weeklyRateKg: 0, weeksRemaining: null, etaDateLabel: '' };
  }
  if (Math.abs(targetW - currentW) < 0.25) {
    return { status: 'reached', currentW, targetW, weeklyRateKg: 0, weeksRemaining: 0, etaDateLabel: 'Heute!' };
  }
  if (entries.length < 2) {
    return { status: 'need_data', currentW, targetW, weeklyRateKg: 0, weeksRemaining: null, etaDateLabel: '' };
  }

  // Least-squares slope (kg per day)
  const t0 = Date.parse(entries[0].date) || Date.now();
  const xs = entries.map((e, i) => {
    const t = Date.parse(e.date);
    return Number.isFinite(t) ? (t - t0) / 86400000 : i;
  });
  const ys = entries.map((e) => Number(e.w));
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  const slopePerDay = den > 0 ? num / den : 0;
  const weeklyRateKg = Number((slopePerDay * 7).toFixed(2));
  const diff = targetW - currentW;

  if (Math.abs(slopePerDay) < 0.005 || Math.sign(diff) !== Math.sign(slopePerDay)) {
    return { status: 'opposite_dir', currentW, targetW, weeklyRateKg, weeksRemaining: null, etaDateLabel: '' };
  }

  const daysLeft = Math.min(730, Math.max(1, Math.round(diff / slopePerDay)));
  const etaDate = new Date(Date.now() + daysLeft * 86400000);
  const etaDateLabel = etaDate.toLocaleDateString('de-DE', { day: '2-digit', month: 'short', year: 'numeric' });
  return {
    status: 'on_track',
    currentW,
    targetW,
    weeklyRateKg,
    daysLeft,
    weeksRemaining: Number((daysLeft / 7).toFixed(1)),
    etaDateLabel
  };
}

export function setTargetWeight(val) {
  const num = Number(val);
  if (!state.profile) state.profile = {};
  state.profile.targetWeight = Number.isFinite(num) && num >= 30 && num <= 250 ? Number(num.toFixed(1)) : null;
  persistStateOnly();
  renderBodyAnalyticsCards();
}

// ==========================================
// 4. 6-AXIS BODY MEASUREMENT RADAR SVG
// ==========================================
export function buildBodyRadarData(bs = state.bodyStats || {}) {
  const norm = (v, min, max) => Math.max(12, Math.min(100, Math.round(((Number(v) - min) / (max - min)) * 100)));
  const kfa = computeBodyFatValue(bs);
  return [
    { label: 'Brust', score: norm(bs.chest || 98, 75, 130) },
    { label: 'Bizeps', score: norm(bs.bicep || 35, 24, 50) },
    { label: 'Hals', score: norm(bs.neck || 38, 30, 48) },
    { label: 'Taille-V', score: norm(120 - (Number(bs.waist) || 84), 15, 58) },
    { label: 'Hüfte', score: norm(bs.hip || 95, 78, 122) },
    { label: 'Definition', score: norm(35 - kfa, 5, 28) }
  ];
}

function radarPolygonPoints(scores, cx = 110, cy = 96, maxR = 64) {
  return scores.map((s, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / scores.length;
    const r = (s / 100) * maxR;
    return `${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`;
  }).join(' ');
}

export function renderBodyAnalyticsCards() {
  const fcBox = document.getElementById('body-forecast-card');
  if (fcBox) {
    const fc = computeWeightForecast();
    const msgMap = {
      need_target: 'Trage dein Zielgewicht ein für deine Live-ETA-Prognose.',
      need_data: 'Logge mind. 2 Gewichtseinträge für die Trendberechnung.',
      reached: '🎉 Zielgewicht erreicht! Starke Arbeit.',
      opposite_dir: `Aktueller Trend: ${fc.weeklyRateKg >= 0 ? '+' : ''}${fc.weeklyRateKg} kg/Woche (noch gegenläufig zum Ziel).`,
      on_track: `Trend: ${fc.weeklyRateKg >= 0 ? '+' : ''}${fc.weeklyRateKg} kg/Wo. • ~${fc.weeksRemaining} Wochen bis Ziel!`
    };
    fcBox.innerHTML = `<div class="flex items-center justify-between gap-2">
      <div>
        <div class="text-[10px] font-bold uppercase tracking-wider text-muted">Linearer Trend • ETA</div>
        <h3 class="text-sm font-black">${escapeHtml(tr('train.forecastTitle', '🎯 Zielgewicht-Prognose'))}</h3>
      </div>
      <span class="px-2.5 py-0.5 rounded-full accent-bg text-[10px] font-mono font-black">${fc.etaDateLabel || '—'}</span>
    </div>
    <div class="flex items-center gap-2">
      <input type="number" step="0.5" value="${fc.targetW ?? ''}" placeholder="Zielgewicht (kg)" aria-label="Zielgewicht in kg" onchange="setTargetWeight(this.value)" class="input-field flex-1 rounded-full px-3.5 py-1.5 text-xs font-mono font-bold border">
      <span class="text-[10px] font-mono text-muted shrink-0">Aktuell: ${fc.currentW.toFixed(1)} kg</span>
    </div>
    <div class="text-[11px] font-semibold accent-text">${escapeHtml(msgMap[fc.status] || '')}</div>`;
  }

  const radBox = document.getElementById('body-radar-box');
  if (radBox) {
    const curAxes = buildBodyRadarData(state.bodyStats || {});
    const curPoly = radarPolygonPoints(curAxes.map((a) => a.score));
    const gridPolys = [25, 50, 75, 100].map((pct) => `<polygon points="${radarPolygonPoints(curAxes.map(() => pct))}" fill="none" stroke="currentColor" stroke-opacity="0.12" stroke-width="1"/>`).join('');
    const spokes = curAxes.map((a, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / curAxes.length;
      const x2 = 110 + Math.cos(ang) * 64;
      const y2 = 96 + Math.sin(ang) * 64;
      const lx = 110 + Math.cos(ang) * 84;
      const ly = 96 + Math.sin(ang) * 78;
      return `<line x1="110" y1="96" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="currentColor" stroke-opacity="0.14"/>
        <text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor" opacity="0.82">${escapeHtml(a.label)}</text>`;
    }).join('');
    const prevEntry = state.bodyHistory?.length >= 2 ? state.bodyHistory[0] : null;
    const prevPoly = prevEntry ? radarPolygonPoints(buildBodyRadarData(prevEntry).map((a) => a.score)) : '';

    radBox.innerHTML = `<svg viewBox="0 0 220 192" class="w-full max-w-[230px] h-44 mx-auto">
      ${gridPolys}
      ${spokes}
      ${prevPoly ? `<polygon points="${prevPoly}" fill="rgba(148,163,184,0.16)" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="3 2"/>` : ''}
      <polygon points="${curPoly}" fill="rgba(99,102,241,0.34)" stroke="#6366F1" stroke-width="2.4"/>
    </svg>`;
  }
}
