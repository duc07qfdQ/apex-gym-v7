import { STRENGTH_TIERS } from '../data/catalog.js';
import { getMuscleStatus, state } from '../state/store.js';
import { formatDateLabel, getTodayKey } from '../utils/helpers.js';
import { openModal } from './modals.js';

export const STORY_THEMES = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    bgStops: ['#060812', '#12122E', '#05070E'],
    accent: '#6366F1',
    accent2: '#38BDF8',
    glow: 'rgba(99,102,241,0.34)',
    glow2: 'rgba(56,189,248,0.22)',
    cardBg: 'rgba(15,23,42,0.72)',
    cardBorder: 'rgba(148,163,184,0.22)'
  },
  gold: {
    id: 'gold',
    label: 'Gold',
    bgStops: ['#090806', '#211808', '#070604'],
    accent: '#FACC15',
    accent2: '#F59E0B',
    glow: 'rgba(250,204,21,0.28)',
    glow2: 'rgba(245,158,11,0.20)',
    cardBg: 'rgba(28,22,10,0.74)',
    cardBorder: 'rgba(250,204,21,0.30)'
  },
  crimson: {
    id: 'crimson',
    label: 'Thermal',
    bgStops: ['#0B0609', '#250C17', '#070406'],
    accent: '#F43F5E',
    accent2: '#FB923C',
    glow: 'rgba(244,63,94,0.30)',
    glow2: 'rgba(251,146,60,0.22)',
    cardBg: 'rgba(30,14,20,0.74)',
    cardBorder: 'rgba(244,63,94,0.30)'
  }
};

let toastFn = () => {};
let getHeatmapModFn = async () => null;
let storyTheme = 'obsidian';
let storyMode = 'strength';
let lastDataUrl = '';
let lastCaption = '';
let cachedSnapshot = null;

export function configureStoryCard({ showToast, getHeatmapMod } = {}) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof getHeatmapMod === 'function') getHeatmapModFn = getHeatmapMod;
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

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawSilhouetteFallback(ctx, cx, cy, label, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(148,163,184,0.16)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  // Head
  ctx.beginPath();
  ctx.arc(cx, cy - 230, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Torso
  roundRect(ctx, cx - 88, cy - 175, 176, 225, 44);
  ctx.fill();
  ctx.stroke();
  // Arms
  roundRect(ctx, cx - 140, cy - 160, 42, 200, 20);
  ctx.fill();
  roundRect(ctx, cx + 98, cy - 160, 42, 200, 20);
  ctx.fill();
  // Legs
  roundRect(ctx, cx - 74, cy + 62, 62, 240, 26);
  ctx.fill();
  roundRect(ctx, cx + 12, cy + 62, 62, 240, 26);
  ctx.fill();
  ctx.fillStyle = 'rgba(226,232,240,0.6)';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + 340);
  ctx.restore();
}

function buildCaption(snapshot, mode) {
  const athlete = state.profile?.name && state.profile.name !== 'Du' ? state.profile.name : 'Ich';
  if (mode === 'fatigue') {
    const effTotal = Object.values(snapshot?.effMap || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    return `🔥 72h-Anatomie-Check in APEX LIFE: ${effTotal.toFixed(1)} effektive Sätze aktiv • Streak: ${state.streak || 1} Tage! #APEXLIFE #Fitness #Gym`;
  }
  const smap = snapshot?.strengthMap;
  const tier = smap?.overallTier?.label || 'Silber';
  const score = smap?.overallScore || 0;
  const topM = smap?.strongest?.muscle ? ` | Stärkster Muskel: ${smap.strongest.muscle}` : '';
  return `🏆 ${athlete} — 3D Kraft-Rang: ${tier} (${score}/100)${topM} • Tracked with APEX LIFE (177-Muskel 3D-Anatomie) ⚡ #APEXLIFE #Strength #Fitness`;
}

export async function renderStoryCardCanvas(snapshot, { theme = storyTheme, mode = storyMode } = {}) {
  const th = STORY_THEMES[theme] || STORY_THEMES.obsidian;
  const W = 1080;
  const H = 1920;
  const caption = buildCaption(snapshot, mode);

  if (typeof document === 'undefined') {
    return { dataUrl: '', caption, width: W, height: H };
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: '', caption, width: W, height: H };

  // 1) Studio Gradient Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, th.bgStops[0]);
  bg.addColorStop(0.5, th.bgStops[1]);
  bg.addColorStop(1, th.bgStops[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle Grid Texture
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= W; gx += 72) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
  }
  for (let gy = 0; gy <= H; gy += 72) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
  }
  ctx.restore();

  // Dual Studio Spotlight Halos behind the 2 3D figures
  const g1 = ctx.createRadialGradient(290, 620, 40, 290, 620, 420);
  g1.addColorStop(0, th.glow);
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 180, 650, 920);

  const g2 = ctx.createRadialGradient(790, 620, 40, 790, 620, 420);
  g2.addColorStop(0, th.glow2);
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(430, 180, 650, 920);

  // 2) Top Header
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.strokeStyle = th.cardBorder;
  ctx.lineWidth = 2;
  roundRect(ctx, 64, 68, 280, 64, 32);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('⚡ APEX LIFE', 96, 110);

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, W - 404, 72, 340, 56, 28);
  ctx.fill();
  ctx.fillStyle = th.accent2;
  ctx.font = '800 20px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('3D ANATOMY • 177 MUSCLES', W - 234, 108);

  const athlete = state.profile?.name && state.profile.name !== 'Du' ? state.profile.name : 'Apex Athlet';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 58px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(athlete).slice(0, 18), 64, 210);

  ctx.fillStyle = 'rgba(226,232,240,0.78)';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${formatDateLabel(getTodayKey())} • 🔥 ${state.streak || 1} Tage Streak • ${state.totalWorkouts || 0} Workouts`, 64, 254);

  // 3) Dual 3D Anatomy Centerpiece
  const [frontImg, backImg] = await Promise.all([
    loadImage(snapshot?.frontDataUrl),
    loadImage(snapshot?.backDataUrl)
  ]);

  // Subtle glass framing stage behind anatomy
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  roundRect(ctx, 48, 290, 480, 770, 40);
  ctx.fill(); ctx.stroke();
  roundRect(ctx, 552, 290, 480, 770, 40);
  ctx.fill(); ctx.stroke();

  if (frontImg) {
    ctx.drawImage(frontImg, 48, 295, 480, 728);
  } else {
    drawSilhouetteFallback(ctx, 288, 635, 'FRONT 3D', th.accent);
  }

  if (backImg) {
    ctx.drawImage(backImg, 552, 295, 480, 728);
  } else {
    drawSilhouetteFallback(ctx, 792, 635, 'BACK 3D', th.accent2);
  }

  // Front / Back Badges
  const drawAngleBadge = (cx, text) => {
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    ctx.strokeStyle = th.cardBorder;
    ctx.lineWidth = 1.5;
    roundRect(ctx, cx - 96, 1004, 192, 40, 20);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '800 18px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, 1031);
  };
  drawAngleBadge(288, 'FRONT VIEW');
  drawAngleBadge(792, 'BACK VIEW');

  // 4) Pro Telemetry Panel
  if (mode === 'strength') {
    const smap = snapshot?.strengthMap || { overallScore: 0, overallTier: STRENGTH_TIERS[0], trainedCount: 0, strongest: null, weakest: null, byMuscle: {} };
    const score = Number(smap.overallScore) || 0;
    const tier = smap.overallTier || STRENGTH_TIERS[0];

    // Main Rank Banner
    ctx.fillStyle = th.cardBg;
    ctx.strokeStyle = th.cardBorder;
    ctx.lineWidth = 2.5;
    roundRect(ctx, 52, 1094, W - 104, 210, 38);
    ctx.fill(); ctx.stroke();

    // Circular Arc Gauge
    const gx = 166;
    const gy = 1199;
    const gr = 68;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 14;
    ctx.stroke();

    const startA = -Math.PI / 2;
    const endA = startA + (Math.max(4, score) / 100) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, startA, endA);
    ctx.strokeStyle = tier.hex || th.accent;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 44px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(score), gx, gy + 8);
    ctx.fillStyle = 'rgba(226,232,240,0.65)';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('/ 100', gx, gy + 34);

    // Tier Headline
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(226,232,240,0.72)';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(snapshot?.isDemoData ? '3D KRAFT-RANG (VORSCHAU)' : '3D KRAFT-RANG & SYMMETRIE', 274, 1152);

    ctx.fillStyle = tier.hex || '#FFFFFF';
    ctx.font = '900 60px system-ui, -apple-system, sans-serif';
    ctx.fillText(`🏆 ${tier.label}`, 274, 1218);

    ctx.fillStyle = 'rgba(226,232,240,0.8)';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(`${smap.trainedCount || 0}/15 Muskelgruppen gerankt • ${snapshot?.modelSource === 'glb' ? 'BodyParts3D GLB' : '3D Anatomie'}`, 274, 1262);

    // Symmetry Pair Cards
    const drawSymCard = (x, title, entry, accentHex) => {
      ctx.fillStyle = th.cardBg;
      ctx.strokeStyle = th.cardBorder;
      ctx.lineWidth = 2;
      roundRect(ctx, x, 1330, 474, 148, 30);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(226,232,240,0.68)';
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(title, x + 32, 1378);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 34px system-ui, sans-serif';
      ctx.fillText(entry?.muscle || '—', x + 32, 1426);
      ctx.fillStyle = entry?.tier?.hex || accentHex;
      ctx.font = '800 22px ui-monospace, monospace';
      ctx.fillText(entry ? `${entry.tier.label} • ${entry.score}/100` : 'Noch kein PR', x + 32, 1458);
    };
    drawSymCard(52, '💪 STÄRKSTER MUSKEL', smap.strongest, '#10B981');
    drawSymCard(554, '🎯 FOKUS-MUSKEL', smap.weakest, '#F59E0B');

    // Top 3 PR Chips
    const prs = Object.values(state.exercisePRs || {})
      .filter((p) => p && (Number(p.best1RM) || Number(p.bestWeight)))
      .sort((a, b) => (Number(b.best1RM) || 0) - (Number(a.best1RM) || 0))
      .slice(0, 3);

    const topChips = prs.length > 0
      ? prs.map((p) => ({ label: String(p.name || '').split(' (')[0].slice(0, 16), val: `${Math.round(p.best1RM || p.bestWeight)} kg` }))
      : Object.values(smap.byMuscle || {})
        .filter((e) => e.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((e) => ({ label: e.muscle.slice(0, 15), val: `${e.tier.label} (${e.score})` }));

    ctx.fillStyle = 'rgba(226,232,240,0.65)';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(prs.length > 0 ? 'TOP 3 PERSÖNLICHE REKORDE (e1RM)' : 'TOP 3 MUSKELGRUPPEN', 64, 1528);

    const chipW = 308;
    for (let i = 0; i < 3; i++) {
      const item = topChips[i] || { label: '—', val: '—' };
      const cx = 52 + i * (chipW + 26);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.strokeStyle = th.cardBorder;
      ctx.lineWidth = 1.5;
      roundRect(ctx, cx, 1550, chipW, 112, 24);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText(item.label, cx + 22, 1594);
      ctx.fillStyle = th.accent2;
      ctx.font = '900 30px ui-monospace, monospace';
      ctx.fillText(item.val, cx + 22, 1638);
    }

    // 6-Tier Color Legend
    const legY = 1716;
    const legW = (W - 104) / STRENGTH_TIERS.length;
    STRENGTH_TIERS.forEach((t, idx) => {
      const lx = 52 + idx * legW;
      ctx.fillStyle = t.hex;
      ctx.beginPath();
      ctx.arc(lx + 16, legY + 12, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(226,232,240,0.8)';
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillText(t.label === 'Apex-Elite' ? 'Elite' : t.label, lx + 32, legY + 18);
    });
  } else {
    // 72h Fatigue / Thermal Mode
    const effEntries = Object.entries(snapshot?.effMap || {})
      .sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0));
    const totalEff = effEntries.reduce((s, [, v]) => s + (Number(v) || 0), 0);
    const rd = state.readiness || { sleep: 8, energy: 8, fresh: 8 };
    const rdScore = Math.round((((Number(rd.sleep) || 8) + (Number(rd.energy) || 8) + (Number(rd.fresh) || 8)) / 30) * 100);

    ctx.fillStyle = th.cardBg;
    ctx.strokeStyle = th.cardBorder;
    ctx.lineWidth = 2.5;
    roundRect(ctx, 52, 1094, W - 104, 172, 36);
    ctx.fill(); ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(226,232,240,0.72)';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('72H MUSKEL-THERMAL-SCAN', 86, 1148);
    ctx.fillStyle = '#FB923C';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.fillText(`🔥 ${totalEff.toFixed(1)} eff. Sätze`, 86, 1216);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#38BDF8';
    ctx.font = '900 42px ui-monospace, monospace';
    ctx.fillText(`${rdScore}%`, W - 86, 1200);
    ctx.fillStyle = 'rgba(226,232,240,0.7)';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('Readiness', W - 86, 1234);

    // Top 4 active muscle recovery bars
    const top4 = effEntries.slice(0, 4);
    ctx.textAlign = 'left';
    top4.forEach(([m, eff], idx) => {
      const st = getMuscleStatus(m);
      const y = 1304 + idx * 96;
      ctx.fillStyle = th.cardBg;
      roundRect(ctx, 52, y, W - 104, 78, 22);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 24px system-ui, sans-serif';
      ctx.fillText(m, 82, y + 36);
      ctx.textAlign = 'right';
      ctx.fillStyle = st.recoveryPct >= 70 ? '#10B981' : st.recoveryPct >= 40 ? '#F59E0B' : '#EF4444';
      ctx.font = '800 22px ui-monospace, monospace';
      ctx.fillText(`${Number(eff).toFixed(1)} Sätze • ${st.recoveryPct}% erholt`, W - 82, y + 36);
      ctx.textAlign = 'left';
      // Bar
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      roundRect(ctx, 82, y + 50, W - 164, 14, 7);
      ctx.fill();
      ctx.fillStyle = st.recoveryPct >= 70 ? '#10B981' : st.recoveryPct >= 40 ? '#F59E0B' : '#EF4444';
      roundRect(ctx, 82, y + 50, Math.max(20, ((W - 164) * st.recoveryPct) / 100), 14, 7);
      ctx.fill();
    });

    // Thermal Legend
    const lg = ctx.createLinearGradient(52, 0, W - 52, 0);
    lg.addColorStop(0, '#CBD5E1');
    lg.addColorStop(0.35, '#F59E0B');
    lg.addColorStop(0.7, '#F97316');
    lg.addColorStop(1, '#EF4444');
    ctx.fillStyle = lg;
    roundRect(ctx, 52, 1714, W - 104, 16, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(226,232,240,0.8)';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Frisch', 52, 1756);
    ctx.textAlign = 'right';
    ctx.fillText('Max gereizt (72h Abbau)', W - 52, 1756);
  }

  // 5) Footer Attribution
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(226,232,240,0.5)';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText('BodyParts3D © DBCLS (CC BY-SA 2.1 JP) • duc07qfdq.github.io/apex-gym-v7', W / 2, 1842);

  const dataUrl = canvas.toDataURL('image/png');
  return { dataUrl, caption, width: W, height: H };
}

function syncStoryButtons() {
  ['obsidian', 'gold', 'crimson'].forEach((t) => {
    const el = document.getElementById(`st-theme-${t}`);
    if (el) el.className = t === storyTheme ? 'py-1.5 rounded-full accent-bg text-[10px] font-extrabold' : 'py-1.5 rounded-full surface-soft text-[10px] font-bold text-muted';
  });
  ['strength', 'fatigue'].forEach((m) => {
    const el = document.getElementById(`st-mode-${m}`);
    if (el) el.className = m === storyMode ? 'py-1.5 rounded-full accent-bg text-[10px] font-extrabold' : 'py-1.5 rounded-full surface-soft text-[10px] font-bold text-muted';
  });
}

async function refreshStoryPreview(recapture = false) {
  const statusEl = document.getElementById('story3d-status');
  const imgEl = document.getElementById('story3d-preview');
  syncStoryButtons();
  if (statusEl) statusEl.textContent = '📸 Rendere 3D-Story-Card (1080×1920)…';

  try {
    if (recapture || !cachedSnapshot || cachedSnapshot.mode !== storyMode) {
      const hm = await getHeatmapModFn();
      cachedSnapshot = hm?.captureHeatmap3DSnapshots
        ? hm.captureHeatmap3DSnapshots({ mode: storyMode })
        : null;
    }
    const rendered = await renderStoryCardCanvas(cachedSnapshot, { theme: storyTheme, mode: storyMode });
    lastDataUrl = rendered.dataUrl;
    lastCaption = rendered.caption;
    if (imgEl && lastDataUrl) {
      imgEl.src = lastDataUrl;
      imgEl.classList.remove('hidden');
    }
    if (statusEl) statusEl.textContent = '✓ Bereit für Instagram / TikTok / WhatsApp (1080×1920 PNG)';
  } catch (err) {
    console.error('StoryCard Error:', err);
    if (statusEl) statusEl.textContent = 'Fehler beim Rendern der 3D Story-Card.';
  }
}

export async function openAnatomyStoryModal() {
  openModal('anatomy-story-modal');
  await refreshStoryPreview(true);
}

export async function setStoryCardTheme(theme) {
  if (STORY_THEMES[theme]) storyTheme = theme;
  await refreshStoryPreview(false);
}

export async function setStoryCardMode(mode) {
  storyMode = mode === 'fatigue' ? 'fatigue' : 'strength';
  await refreshStoryPreview(true);
}

export async function shareAnatomyStoryCard() {
  if (!lastDataUrl) {
    await refreshStoryPreview(true);
  }
  if (!lastDataUrl) return toastFn('Story-Card noch nicht bereit.');

  const filename = `apex_gym_3d_story_${getTodayKey()}.png`;
  try {
    const res = await fetch(lastDataUrl);
    const blob = await res.blob();
    const file = new File([blob], filename, { type: 'image/png' });
    if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        title: 'APEX LIFE — Meine 3D-Anatomie',
        text: lastCaption,
        files: [file]
      });
      toastFn('🚀 3D Story-Card geteilt!');
      return;
    }
  } catch {}

  const a = document.createElement('a');
  a.href = lastDataUrl;
  a.download = filename;
  a.click();
  toastFn('📸 3D Story-Card (1080×1920) als PNG gespeichert!');
}

export async function copyStoryCardCaption() {
  if (!lastCaption) return;
  try {
    await navigator.clipboard.writeText(lastCaption);
    toastFn('📋 Story-Caption kopiert!');
  } catch {
    toastFn('Kopieren hier nicht verfügbar.');
  }
}
