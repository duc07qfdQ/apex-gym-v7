import { ARCADE_ARENAS, ARCADE_SKINS } from '../data/catalog.js';
import { saveState, state } from '../state/store.js';
import { escapeAttr, escapeHtml, vibrate } from '../utils/helpers.js';
import { closeModal, openModal } from './modals.js';

// Logisches HiDPI-Spielfeld (scharf auf allen Retina-/Mobile-Displays)
const W = 360;
const H = 440;
const FLOOR_Y = 398;
const HERO_X = 92;

// Ausbalancierte Arcade-Physik (Delta-Time 60/120Hz):
// Normaler, angenehmer Start → steigt Stück für Stück bis Overdrive
export const ARCADE_PHYSICS = {
  GRAVITY: 1120,
  BOOST_VY: -375,
  MAX_FALL_VY: 540,
  BASE_SPEED: 158,
  SPEED_PER_POINT: 3.2,
  MAX_SPEED: 258,
  OVERDRIVE_SPEED: 282,
  OVERDRIVE_SCORE: 15,
  INITIAL_SPAWN_TIMER: 1.68,
  MIN_SPAWN_TIMER: 1.18,
  INITIAL_GAP_H: 142,
  MIN_GAP_H: 108
};

const {
  GRAVITY,
  BOOST_VY,
  MAX_FALL_VY,
  BASE_SPEED,
  SPEED_PER_POINT,
  MAX_SPEED,
  OVERDRIVE_SPEED,
  OVERDRIVE_SCORE
} = ARCADE_PHYSICS;
const TOWER_W = 54;

let rafId = null;
let lastTs = 0;
let muted = false;
let shopOpen = false;
let audioCtx = null;
let keyBound = false;

let game = createInitialState();

function ensureArcadeShop() {
  if (!state.arcadeShop || typeof state.arcadeShop !== 'object') {
    state.arcadeShop = {
      ownedSkins: ['neon'],
      equippedSkin: 'neon',
      ownedArenas: ['studio'],
      equippedArena: 'studio'
    };
  }
  if (!Array.isArray(state.arcadeShop.ownedSkins) || !state.arcadeShop.ownedSkins.length) {
    state.arcadeShop.ownedSkins = ['neon'];
  }
  if (!Array.isArray(state.arcadeShop.ownedArenas) || !state.arcadeShop.ownedArenas.length) {
    state.arcadeShop.ownedArenas = ['studio'];
  }
  return state.arcadeShop;
}

export function getEquippedSkin() {
  const shop = ensureArcadeShop();
  return ARCADE_SKINS.find((s) => s.id === shop.equippedSkin) || ARCADE_SKINS[0];
}

export function getEquippedArena() {
  const shop = ensureArcadeShop();
  return ARCADE_ARENAS.find((a) => a.id === shop.equippedArena) || ARCADE_ARENAS[0];
}

function hexToRgb(hex) {
  const h = String(hex || '#0F172A').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function createInitialState() {
  return {
    mode: 'ready', // 'ready' | 'playing' | 'paused' | 'gameover'
    score: 0,
    runShakes: 0,
    y: H * 0.44,
    vy: 0,
    rot: 0,
    bobT: 0,
    speed: BASE_SPEED,
    overdriveBlend: 0,
    scrollFar: 0,
    scrollMid: 0,
    scrollFloor: 0,
    spawnTimer: ARCADE_PHYSICS.INITIAL_SPAWN_TIMER,
    shieldActive: false,
    invulnTimer: 0,
    shakeTimer: 0,
    shakeAmp: 0,
    hitFlash: 0,
    pulleyAngle: 0,
    towers: [],
    pickups: [],
    particles: [],
    popups: [],
    trail: [],
    speedLines: [],
    motes: Array.from({ length: 24 }, (_, i) => ({
      x: (i * 53) % W,
      y: (i * 71) % (FLOOR_Y - 20),
      r: 0.8 + (i % 3) * 0.7,
      sp: 12 + (i % 5) * 6,
      alpha: 0.16 + (i % 4) * 0.08
    }))
  };
}

export function getMedalForScore(score) {
  if (score >= 50) return { label: 'Platin', icon: '💎', color: '#38BDF8' };
  if (score >= 30) return { label: 'Gold', icon: '🥇', color: '#FACC15' };
  if (score >= 15) return { label: 'Silber', icon: '🥈', color: '#CBD5E1' };
  if (score >= 5) return { label: 'Bronze', icon: '🥉', color: '#D97706' };
  return { label: 'Rookie', icon: '🏋️', color: '#A78BFA' };
}

function getAudioCtx() {
  if (muted) return null;
  try {
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch {
    return null;
  }
}

function playSfx(kind) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const tone = (freq, endFreq, dur, type = 'triangle', vol = 0.07, delay = 0) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + delay);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + delay + dur);
    }
    g.gain.setValueAtTime(vol, now + delay);
    g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + dur + 0.02);
  };

  if (kind === 'boost') {
    tone(220, 440, 0.09, 'triangle', 0.055);
  } else if (kind === 'score') {
    tone(587.33, 880, 0.11, 'sine', 0.06);
  } else if (kind === 'shake') {
    tone(660, 990, 0.09, 'triangle', 0.065);
    tone(990, 1320, 0.13, 'sine', 0.055, 0.06);
  } else if (kind === 'shield') {
    tone(523.25, 783.99, 0.14, 'sine', 0.07);
    tone(783.99, 1046.5, 0.18, 'triangle', 0.06, 0.08);
  } else if (kind === 'shieldBreak') {
    tone(420, 160, 0.22, 'sawtooth', 0.08);
    tone(980, 320, 0.16, 'triangle', 0.06);
  } else if (kind === 'overdrive') {
    tone(440, 440, 0.18, 'triangle', 0.065, 0);
    tone(554.37, 554.37, 0.2, 'triangle', 0.065, 0.07);
    tone(659.25, 880, 0.28, 'sawtooth', 0.05, 0.14);
  } else if (kind === 'crash') {
    tone(140, 42, 0.34, 'sawtooth', 0.11);
    tone(210, 65, 0.24, 'square', 0.05, 0.02);
  }
}

function addParticles(x, y, count, color, speedMin, speedMax, life = 0.45, size = 3) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speedMin + Math.random() * (speedMax - speedMin);
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life,
      maxLife: life,
      color,
      size: size * (0.65 + Math.random() * 0.7)
    });
  }
}

function addPopup(x, y, text, color = '#FFFFFF') {
  game.popups.push({ x, y, text, color, life: 0.75, maxLife: 0.75 });
}

function lerpColor(a, b, t) {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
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

function bindKeyboard() {
  if (keyBound || typeof window === 'undefined') return;
  keyBound = true;
  window.addEventListener('keydown', (e) => {
    const modal = document.getElementById('arcade-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      boostArcadeHero();
    } else if (e.key === 'p' || e.key === 'P') {
      toggleArcadePause();
    }
  });
}

function updateHud() {
  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('arcade-score', game.score);
  setT('arcade-shakes-ui', state.shakes || 0);
  setT('arcade-best-ui', state.flappyHighScore || 0);
  setT('arcade-mute-btn', muted ? '🔇' : '🔊');
  setT('arcade-pause-btn', game.mode === 'paused' ? '▶️' : '⏸️');
  const speedMult = Math.max(1.0, Math.min(1.8, game.speed / BASE_SPEED));
  setT('arcade-speed-ui', `${speedMult.toFixed(1)}×`);
  const shopBtn = document.getElementById('arcade-shop-btn');
  if (shopBtn) {
    shopBtn.textContent = shopOpen ? '✕' : '🛍️';
  }
}

export function toggleArcadeShop(forceState) {
  const panel = document.getElementById('arcade-shop-panel');
  const next = typeof forceState === 'boolean' ? forceState : !shopOpen;
  shopOpen = next;
  if (shopOpen && game.mode === 'playing') {
    toggleArcadePause();
  }
  if (panel) panel.classList.toggle('hidden', !shopOpen);
  if (shopOpen) renderArcadeShop();
  updateHud();
}

export function renderArcadeShop() {
  const box = document.getElementById('arcade-shop-content');
  if (!box) return;
  const shop = ensureArcadeShop();
  const shakes = state.shakes || 0;

  const skinCards = ARCADE_SKINS.map((s) => {
    const owned = shop.ownedSkins.includes(s.id);
    const equipped = shop.equippedSkin === s.id;
    const canBuy = shakes >= s.cost;
    const btnCls = equipped
      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
      : owned
        ? 'bg-indigo-500/30 text-indigo-100 border border-indigo-400/50'
        : canBuy
          ? 'bg-amber-500 text-slate-950 font-black'
          : 'bg-white/10 text-slate-400';
    const label = equipped ? '✓ Aktiv' : owned ? 'Anlegen' : `${s.cost} 🥤`;
    return `
      <div class="flex items-center gap-2.5 p-2 rounded-2xl bg-white/5 border ${equipped ? 'border-emerald-400/60' : 'border-white/10'}">
        <div class="w-10 h-10 rounded-xl shrink-0 border border-white/20 shadow-inner" style="background:${escapeAttr(s.preview)}"></div>
        <div class="min-w-0 flex-1">
          <div class="text-xs font-black text-white truncate">${escapeHtml(s.name)}</div>
          <div class="text-[10px] text-slate-300 truncate">${escapeHtml(s.desc)}</div>
        </div>
        <button onclick="buyOrEquipSkin('${escapeAttr(s.id)}')" class="px-2.5 py-1.5 rounded-xl text-[10px] font-bold shrink-0 ${btnCls}">${label}</button>
      </div>
    `;
  }).join('');

  const arenaCards = ARCADE_ARENAS.map((a) => {
    const owned = shop.ownedArenas.includes(a.id);
    const equipped = shop.equippedArena === a.id;
    const canBuy = shakes >= a.cost;
    const btnCls = equipped
      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
      : owned
        ? 'bg-cyan-500/30 text-cyan-100 border border-cyan-400/50'
        : canBuy
          ? 'bg-amber-500 text-slate-950 font-black'
          : 'bg-white/10 text-slate-400';
    const label = equipped ? '✓ Aktiv' : owned ? 'Aktivieren' : `${a.cost} 🥤`;
    return `
      <div class="flex items-center gap-2.5 p-2 rounded-2xl bg-white/5 border ${equipped ? 'border-emerald-400/60' : 'border-white/10'}">
        <div class="w-10 h-10 rounded-xl shrink-0 border border-white/20 shadow-inner" style="background:${escapeAttr(a.preview)}"></div>
        <div class="min-w-0 flex-1">
          <div class="text-xs font-black text-white truncate">${escapeHtml(a.name)}</div>
          <div class="text-[10px] text-slate-300 truncate">${escapeHtml(a.desc)}</div>
        </div>
        <button onclick="buyOrEquipArena('${escapeAttr(a.id)}')" class="px-2.5 py-1.5 rounded-xl text-[10px] font-bold shrink-0 ${btnCls}">${label}</button>
      </div>
    `;
  }).join('');

  box.innerHTML = `
    <div class="flex items-center justify-between mb-2">
      <div class="text-xs font-black text-white">🏋️ Hantel-Skins</div>
      <span class="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[10px] font-black">${shakes} 🥤 verfügbar</span>
    </div>
    <div class="space-y-1.5 mb-3">${skinCards}</div>
    <div class="text-xs font-black text-white mb-2">🏟️ Arena-Themes</div>
    <div class="space-y-1.5">${arenaCards}</div>
  `;
}

export function buyOrEquipSkin(skinId) {
  const skin = ARCADE_SKINS.find((s) => s.id === skinId);
  if (!skin) return { ok: false, reason: 'not_found' };
  const shop = ensureArcadeShop();
  if (!shop.ownedSkins.includes(skin.id)) {
    if ((state.shakes || 0) < skin.cost) {
      playSfx('crash');
      return { ok: false, reason: 'insufficient_shakes' };
    }
    state.shakes = (state.shakes || 0) - skin.cost;
    shop.ownedSkins.push(skin.id);
    playSfx('shake');
  } else {
    playSfx('score');
  }
  shop.equippedSkin = skin.id;
  saveState();
  renderArcadeShop();
  updateHud();
  renderFrame();
  return { ok: true, equipped: skin.id };
}

export function buyOrEquipArena(arenaId) {
  const arena = ARCADE_ARENAS.find((a) => a.id === arenaId);
  if (!arena) return { ok: false, reason: 'not_found' };
  const shop = ensureArcadeShop();
  if (!shop.ownedArenas.includes(arena.id)) {
    if ((state.shakes || 0) < arena.cost) {
      playSfx('crash');
      return { ok: false, reason: 'insufficient_shakes' };
    }
    state.shakes = (state.shakes || 0) - arena.cost;
    shop.ownedArenas.push(arena.id);
    playSfx('shield');
  } else {
    playSfx('score');
  }
  shop.equippedArena = arena.id;
  saveState();
  renderArcadeShop();
  updateHud();
  renderFrame();
  return { ok: true, equipped: arena.id };
}

function showOverlay(html) {
  const ov = document.getElementById('arcade-overlay');
  if (!ov) return;
  ov.innerHTML = html;
  ov.classList.remove('hidden');
}

function hideOverlay() {
  document.getElementById('arcade-overlay')?.classList.add('hidden');
}

function getCanvasCtx() {
  const c = document.getElementById('arcade-canvas');
  if (!c) return null;
  const rect = c.getBoundingClientRect();
  const cw = rect.width || c.clientWidth || W;
  const ch = rect.height || c.clientHeight || H;
  const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
  const targetW = Math.round(cw * dpr);
  const targetH = Math.round(ch * dpr);
  if (c.width !== targetW || c.height !== targetH) {
    c.width = targetW;
    c.height = targetH;
  }
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(targetW / W, 0, 0, targetH / H, 0, 0);
  return ctx;
}

export function openArcadeGame() {
  bindKeyboard();
  shopOpen = false;
  document.getElementById('arcade-shop-panel')?.classList.add('hidden');
  openModal('arcade-modal', () => {
    cancelAnimationFrame(rafId);
    rafId = null;
    shopOpen = false;
  });
  resetArcadeGame();
  // Erste Render-Runde sofort nach Layout-Flush
  requestAnimationFrame(() => renderFrame());
}

export function closeArcadeGame() {
  cancelAnimationFrame(rafId);
  rafId = null;
  closeModal('arcade-modal', { skipCallback: true });
}

export function toggleArcadeMute() {
  muted = !muted;
  updateHud();
}

export function toggleArcadePause() {
  if (game.mode === 'playing') {
    game.mode = 'paused';
    cancelAnimationFrame(rafId);
    rafId = null;
    updateHud();
    showOverlay(`
      <div class="px-5 py-4 rounded-3xl bg-slate-950/85 border border-white/15 backdrop-blur-md shadow-2xl space-y-1.5">
        <div class="text-2xl">⏸️</div>
        <div class="text-base font-black tracking-wide text-white">PAUSIERT</div>
        <div class="text-[11px] text-slate-300">Tippen oder ▶️ für Weiter</div>
      </div>
    `);
  } else if (game.mode === 'paused') {
    game.mode = 'playing';
    hideOverlay();
    updateHud();
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }
}

export function resetArcadeGame() {
  cancelAnimationFrame(rafId);
  rafId = null;
  game = createInitialState();
  updateHud();
  showOverlay(`
    <div class="px-5 py-4 rounded-3xl bg-slate-950/75 border border-indigo-400/30 backdrop-blur-md shadow-2xl space-y-1.5 max-w-[260px]">
      <div class="text-[10px] font-extrabold uppercase tracking-[0.2em] text-cyan-300">High-Speed Gym Arcade</div>
      <div class="text-xl font-black tracking-tight text-white">IRON RUSH</div>
      <div class="text-[11px] text-slate-200">Tippen / <kbd class="px-1.5 py-0.5 rounded bg-white/15 font-mono text-[10px]">Space</kbd> zum Boosten</div>
      <div class="text-[10px] text-amber-300 font-bold pt-0.5">🛡️ Schild-Orbs • Ab 15 Pkt: OVERDRIVE (2× Shakes!)</div>
    </div>
  `);
  // Lebendige Idle-Animation im Ready-Screen
  lastTs = performance.now();
  rafId = requestAnimationFrame(loop);
}

export function boostArcadeHero() {
  if (game.mode === 'paused') {
    toggleArcadePause();
    return;
  }
  if (game.mode === 'gameover') {
    resetArcadeGame();
    return;
  }
  if (game.mode === 'ready') {
    game.mode = 'playing';
    hideOverlay();
  }
  game.vy = BOOST_VY;
  playSfx('boost');
  const od = game.score >= OVERDRIVE_SCORE;
  addParticles(
    HERO_X - 10,
    game.y + 8,
    7,
    od ? '#FDE047' : '#38BDF8',
    45,
    145,
    0.28,
    2.6
  );
  // Magnesia-/Energie-Ring beim Boost
  game.trail.push({ x: HERO_X, y: game.y, life: 0.28, maxLife: 0.28, ring: true });
}

function spawnTower() {
  const od = game.score >= OVERDRIVE_SCORE;
  const difficulty = Math.min(1, game.score / 36);
  const gapH = ARCADE_PHYSICS.INITIAL_GAP_H - difficulty * (ARCADE_PHYSICS.INITIAL_GAP_H - ARCADE_PHYSICS.MIN_GAP_H);
  const minCenter = 88 + gapH * 0.35;
  const maxCenter = FLOOR_Y - 78 - gapH * 0.35;
  const gapY = minCenter + Math.random() * Math.max(40, maxCenter - minCenter);

  game.towers.push({
    x: W + 40,
    gapY,
    gapH,
    passed: false,
    seed: Math.random()
  });

  // Protein-Shaker oder seltener goldener Schild-Orb
  const roll = Math.random();
  if (roll > 0.3) {
    const isShield = !game.shieldActive && roll > 0.9;
    game.pickups.push({
      x: W + 40 + TOWER_W * 0.5,
      y: gapY + (Math.random() - 0.5) * Math.max(10, gapH * 0.26),
      type: isShield ? 'shield' : 'shake',
      bob: Math.random() * Math.PI * 2,
      got: false
    });
  }
  const baseSpawn = ARCADE_PHYSICS.INITIAL_SPAWN_TIMER - difficulty * (ARCADE_PHYSICS.INITIAL_SPAWN_TIMER - ARCADE_PHYSICS.MIN_SPAWN_TIMER);
  game.spawnTimer = od ? Math.max(1.06, baseSpawn - 0.1) : baseSpawn;
}

function triggerCrash() {
  game.mode = 'gameover';
  game.shakeTimer = 0.35;
  game.shakeAmp = 10;
  game.hitFlash = 0.32;
  playSfx('crash');
  vibrate([70, 35, 90], state.settings?.haptics !== false);
  addParticles(HERO_X, game.y, 26, '#F43F5E', 70, 290, 0.58, 4);
  addParticles(HERO_X, game.y, 16, '#FACC15', 50, 220, 0.48, 3);
  updateHud();

  const medal = getMedalForScore(game.score);
  showOverlay(`
    <div class="px-5 py-4 rounded-[28px] bg-slate-950/90 border border-white/20 backdrop-blur-md shadow-2xl space-y-2.5 min-w-[230px]">
      <div class="text-4xl leading-none">${medal.icon}</div>
      <div>
        <div class="text-[10px] font-extrabold uppercase tracking-[0.2em]" style="color:${medal.color}">${medal.label} Rang</div>
        <div class="text-xl font-black text-white mt-0.5">RUN BEENDET</div>
      </div>
      <div class="grid grid-cols-3 gap-1.5 text-center bg-white/5 rounded-2xl p-2 font-mono">
        <div><div class="text-[9px] text-slate-400">Score</div><div class="text-sm font-black text-white">${game.score}</div></div>
        <div><div class="text-[9px] text-slate-400">Best</div><div class="text-sm font-black text-amber-300">${state.flappyHighScore || 0}</div></div>
        <div><div class="text-[9px] text-slate-400">Shakes</div><div class="text-sm font-black text-cyan-300">+${game.runShakes}</div></div>
      </div>
      <div class="text-[11px] font-bold text-indigo-200">Tippen für sofortigen Neustart</div>
    </div>
  `);
}

function update(dt) {
  const isOD = game.score >= OVERDRIVE_SCORE;
  const targetBlend = isOD ? 1 : 0;
  game.overdriveBlend += (targetBlend - game.overdriveBlend) * Math.min(1, dt * 4);

  const targetSpeed = isOD
    ? OVERDRIVE_SPEED
    : Math.min(MAX_SPEED, BASE_SPEED + game.score * SPEED_PER_POINT);
  game.speed += (targetSpeed - game.speed) * Math.min(1, dt * 3);

  const scrollMult = game.mode === 'ready' ? 0.38 : game.mode === 'gameover' ? 0.06 : 1;
  game.scrollFar = (game.scrollFar + game.speed * 0.16 * scrollMult * dt) % 180;
  game.scrollMid = (game.scrollMid + game.speed * 0.42 * scrollMult * dt) % 240;
  game.scrollFloor = (game.scrollFloor + game.speed * scrollMult * dt) % 48;
  game.pulleyAngle += dt * (isOD ? 10 : 5.5) * scrollMult;

  if (game.shakeTimer > 0) game.shakeTimer = Math.max(0, game.shakeTimer - dt);
  if (game.hitFlash > 0) game.hitFlash = Math.max(0, game.hitFlash - dt * 1.4);
  if (game.invulnTimer > 0) game.invulnTimer = Math.max(0, game.invulnTimer - dt);

  // Staub-/Lichtpartikel im Studio
  for (const m of game.motes) {
    m.x -= (m.sp + game.speed * 0.05) * scrollMult * dt;
    if (m.x < -8) {
      m.x = W + 8;
      m.y = Math.random() * (FLOOR_Y - 24);
    }
  }

  // Ready-Idle
  if (game.mode === 'ready') {
    game.bobT += dt * 3.8;
    game.y = H * 0.44 + Math.sin(game.bobT) * 10;
    game.rot = Math.cos(game.bobT) * 0.08;
    return;
  }

  // Partikel & Popups weiter animieren (auch auf Game Over)
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const pop of game.popups) {
    pop.y -= 48 * dt;
    pop.life -= dt;
  }
  game.popups = game.popups.filter((pop) => pop.life > 0);
  for (const tr of game.trail) tr.life -= dt;
  game.trail = game.trail.filter((tr) => tr.life > 0);

  if (game.mode !== 'playing') return;

  // Hero-Physik
  game.vy = Math.min(MAX_FALL_VY, game.vy + GRAVITY * dt);
  game.y += game.vy * dt;
  const targetRot = Math.max(-0.46, Math.min(0.62, game.vy * 0.00125));
  game.rot += (targetRot - game.rot) * Math.min(1, dt * 14);

  // Trail
  game.trail.push({ x: HERO_X - 10, y: game.y, life: 0.22, maxLife: 0.22, ring: false });

  // Speedlines im PR-Overdrive
  if (isOD && Math.random() < dt * 28) {
    game.speedLines.push({
      x: W + 20,
      y: 20 + Math.random() * (FLOOR_Y - 40),
      len: 42 + Math.random() * 58,
      sp: 520 + Math.random() * 240
    });
  }
  for (const sl of game.speedLines) sl.x -= sl.sp * dt;
  game.speedLines = game.speedLines.filter((sl) => sl.x + sl.len > -10);

  // Türme spawnen & bewegen
  game.spawnTimer -= dt;
  if (game.spawnTimer <= 0) spawnTower();

  for (const t of game.towers) {
    t.x -= game.speed * dt;
    if (!t.passed && t.x + TOWER_W * 0.65 < HERO_X) {
      t.passed = true;
      const wasOD = game.score >= OVERDRIVE_SCORE;
      game.score++;
      playSfx('score');
      addPopup(HERO_X + 18, game.y - 26, '+1', game.score >= OVERDRIVE_SCORE ? '#FDE047' : '#FFFFFF');
      if (!wasOD && game.score >= OVERDRIVE_SCORE) {
        playSfx('overdrive');
        vibrate([35, 30, 60], state.settings?.haptics !== false);
        game.shakeTimer = 0.22;
        game.shakeAmp = 5;
        addPopup(W / 2, H * 0.28, '🔥 OVERDRIVE! 2× SHAKES', '#FDE047');
        addParticles(HERO_X, game.y, 18, '#F97316', 80, 250, 0.5, 3.6);
      }
      if (game.score > (state.flappyHighScore || 0)) {
        state.flappyHighScore = game.score;
        saveState();
      }
      updateHud();
    }
  }
  game.towers = game.towers.filter((t) => t.x > -TOWER_W - 24);

  // Pickups bewegen & einsammeln
  for (const pk of game.pickups) {
    pk.x -= game.speed * dt;
    pk.bob += dt * 5.2;
    const py = pk.y + Math.sin(pk.bob) * 5;
    if (!pk.got && Math.hypot(HERO_X - pk.x, game.y - py) < 28) {
      pk.got = true;
      if (pk.type === 'shield') {
        game.shieldActive = true;
        playSfx('shield');
        vibrate([25, 25, 40], state.settings?.haptics !== false);
        addParticles(pk.x, py, 16, '#FACC15', 50, 180, 0.45, 3);
        addPopup(pk.x, py - 14, '🛡️ SHIELD!', '#FDE047');
      } else {
        const gain = isOD ? 2 : 1;
        state.shakes = (state.shakes || 0) + gain;
        game.runShakes += gain;
        playSfx('shake');
        vibrate([18], state.settings?.haptics !== false);
        addParticles(pk.x, py, 12, '#38BDF8', 40, 160, 0.36, 2.8);
        addPopup(pk.x, py - 14, `+${gain} 🥤`, '#38BDF8');
        saveState();
        updateHud();
      }
    }
  }
  game.pickups = game.pickups.filter((pk) => pk.x > -34 && !pk.got);

  // Kollisionsprüfung (Boden/Decke & Kabeltürme)
  if (game.y < 20) {
    game.y = 20;
    game.vy = Math.max(0, game.vy);
  }
  if (game.y > FLOOR_Y - 16) {
    triggerCrash();
    return;
  }

  if (game.invulnTimer <= 0) {
    const heroR = 12;
    for (const t of game.towers) {
      const hitX = HERO_X + heroR > t.x + 3 && HERO_X - heroR < t.x + TOWER_W - 3;
      if (!hitX) continue;
      const topBottom = t.gapY - t.gapH * 0.5;
      const botTop = t.gapY + t.gapH * 0.5;
      if (game.y - heroR < topBottom || game.y + heroR > botTop) {
        if (game.shieldActive) {
          game.shieldActive = false;
          game.invulnTimer = 0.85;
          game.shakeTimer = 0.22;
          game.shakeAmp = 7;
          game.hitFlash = 0.2;
          playSfx('shieldBreak');
          vibrate([50, 30, 50], state.settings?.haptics !== false);
          addParticles(HERO_X + 6, game.y, 20, '#FACC15', 70, 240, 0.5, 3.6);
          addPopup(HERO_X, game.y - 24, 'SHIELD SAVED!', '#FDE047');
        } else {
          triggerCrash();
        }
        return;
      }
    }
  }
}

// =========================================================
// 2.5D STUDIO RENDERING
// =========================================================
function drawBackground(ctx) {
  const b = game.overdriveBlend;
  const arena = getEquippedArena();
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, lerpColor(hexToRgb(arena.skyTop), [48, 8, 22], b));
  sky.addColorStop(0.55, lerpColor(hexToRgb(arena.skyMid), [72, 16, 30], b));
  sky.addColorStop(1, lerpColor(hexToRgb(arena.skyBot), [34, 10, 24], b));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Cyber-Grid Spezialhintergrund
  if (arena.id === 'cybergrid') {
    ctx.save();
    ctx.strokeStyle = b > 0.4 ? 'rgba(251,146,60,0.16)' : 'rgba(34,211,238,0.18)';
    ctx.lineWidth = 1;
    for (let x = -(game.scrollMid % 32); x < W + 32; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 16);
      ctx.lineTo(x, FLOOR_Y);
      ctx.stroke();
    }
    for (let y = 40; y < FLOOR_Y; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Schräge volumetrische Arena-Spotlights (Far Parallax)
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const bx = i * 180 - game.scrollFar - 30;
    const beam = ctx.createLinearGradient(bx, 0, bx + 90, FLOOR_Y);
    const beamRgb = b > 0.4 ? '251,146,60' : arena.id === 'goldhall' ? '250,204,21' : arena.id === 'cybergrid' ? '34,211,238' : '129,140,248';
    beam.addColorStop(0, `rgba(${beamRgb},${arena.id === 'goldhall' ? 0.24 : 0.16})`);
    beam.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 36, 0);
    ctx.lineTo(bx + 150, FLOOR_Y);
    ctx.lineTo(bx + 42, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Decken-LED-Träger
  ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
  ctx.fillRect(0, 0, W, 16);
  ctx.fillStyle = b > 0.4 ? 'rgba(251,191,36,0.55)' : arena.accent;
  for (let x = -game.scrollFar; x < W + 90; x += 90) {
    ctx.fillRect(x, 12, 46, 3);
  }

  // Mittlere Gym-Architektur (Fensterbögen, Stahlstützen, Power-Racks)
  for (let i = -1; i < 4; i++) {
    const x = i * 240 - game.scrollMid;
    // Dunkles Studio-Fenster
    const winGrad = ctx.createLinearGradient(x + 24, 52, x + 24, 240);
    winGrad.addColorStop(0, b > 0.4 ? 'rgba(249,115,22,0.14)' : 'rgba(56,189,248,0.12)');
    winGrad.addColorStop(1, 'rgba(15,23,42,0.06)');
    ctx.fillStyle = winGrad;
    roundRect(ctx, x + 26, 62, 118, 178, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Vertikale Stahlstütze
    ctx.fillStyle = 'rgba(9, 13, 28, 0.65)';
    ctx.fillRect(x, 16, 18, FLOOR_Y - 16);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.fillRect(x + 16, 16, 2, FLOOR_Y - 16);

    // Power-Rack Silhouette im Hintergrund
    ctx.fillStyle = 'rgba(10, 12, 24, 0.42)';
    const rx = x + 164;
    ctx.fillRect(rx, FLOOR_Y - 118, 6, 118);
    ctx.fillRect(rx + 46, FLOOR_Y - 118, 6, 118);
    ctx.fillRect(rx - 4, FLOOR_Y - 118, 60, 6);
    ctx.fillRect(rx + 6, FLOOR_Y - 62, 40, 3);
    // Angedeutete Langhantel
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.fillRect(rx - 14, FLOOR_Y - 70, 80, 3);
    ctx.fillRect(rx - 12, FLOOR_Y - 82, 7, 26);
    ctx.fillRect(rx + 57, FLOOR_Y - 82, 7, 26);
  }

  // Schwebende Arena-Lichtpartikel
  for (const m of game.motes) {
    ctx.fillStyle = b > 0.4 ? `rgba(253,224,71,${m.alpha})` : `rgba(199,210,254,${m.alpha})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Speedlines im Overdrive
  if (game.speedLines.length) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.26)';
    ctx.lineWidth = 1.6;
    for (const sl of game.speedLines) {
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.lineTo(sl.x + sl.len, sl.y);
      ctx.stroke();
    }
  }
}

function drawPulley(ctx, cx, cy, r, accent) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(game.pulleyAngle);
  // Außenrad
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Speichen
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * -r * 0.72, Math.sin(a) * -r * 0.72);
    ctx.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
    ctx.stroke();
  }
  // Nabe
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCableTowerSegment(ctx, x, y, h, isTop) {
  if (h <= 0) return;
  const od = game.score >= OVERDRIVE_SCORE;
  const arena = getEquippedArena();
  const accent = od ? '#FB923C' : arena.towerEdge || '#A78BFA';
  const accentGlow = od ? 'rgba(249,115,22,0.75)' : arena.accent || 'rgba(139,92,246,0.7)';

  // Metallisches Hauptgehäuse (gebürsteter Stahl)
  const metal = ctx.createLinearGradient(x, 0, x + TOWER_W, 0);
  metal.addColorStop(0, '#111827');
  metal.addColorStop(0.22, '#334155');
  metal.addColorStop(0.45, '#475569');
  metal.addColorStop(0.75, '#1E293B');
  metal.addColorStop(1, '#090D16');
  ctx.fillStyle = metal;
  ctx.fillRect(x, y, TOWER_W, h);

  // Innerer Schacht (dunkel für Gewichtsblock-Tiefe)
  ctx.fillStyle = '#070A12';
  ctx.fillRect(x + 10, y, TOWER_W - 20, h);

  // Verchromte Führungsstangen
  const rodGrad = ctx.createLinearGradient(0, 0, 3, 0);
  rodGrad.addColorStop(0, '#64748B');
  rodGrad.addColorStop(0.5, '#F8FAFC');
  rodGrad.addColorStop(1, '#475569');
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(x + 15, y, 2.5, h);
  ctx.fillRect(x + TOWER_W - 17.5, y, 2.5, h);

  // Gespanntes Stahlseil in der Mitte
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + TOWER_W / 2, y);
  ctx.lineTo(x + TOWER_W / 2, y + h);
  ctx.stroke();

  // Gewichtsblock-Stapel mit gelbem/rotem Steckstift
  const plateH = 12;
  const plateGap = 3;
  const startY = isTop ? y + 6 : y + 18;
  const maxY = isTop ? y + h - 22 : y + h - 8;
  let idx = 0;
  for (let py = startY; py + plateH <= maxY; py += plateH + plateGap) {
    const pGrad = ctx.createLinearGradient(x + 12, py, x + TOWER_W - 12, py + plateH);
    pGrad.addColorStop(0, '#334155');
    pGrad.addColorStop(0.5, '#475569');
    pGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = pGrad;
    roundRect(ctx, x + 12, py, TOWER_W - 24, plateH, 2.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 13, py + 1, TOWER_W - 26, 1.5);
    // Steckstift auf einer Gewichtsplatte
    if (idx === 2) {
      ctx.fillStyle = od ? '#FACC15' : '#38BDF8';
      roundRect(ctx, x + TOWER_W / 2 - 6, py + 4, 12, 4, 2);
      ctx.fill();
    }
    idx++;
  }

  // Vertikale LED-Akzentstreifen links & rechts
  ctx.save();
  ctx.fillStyle = accent;
  ctx.shadowColor = accentGlow;
  ctx.shadowBlur = 8;
  ctx.fillRect(x + 3.5, y + 6, 2.2, Math.max(0, h - 18));
  ctx.fillRect(x + TOWER_W - 5.7, y + 6, 2.2, Math.max(0, h - 18));
  ctx.restore();

  // Abgeschlossener Bumper-Kopf + rotierende Umlenkrolle an der Lücke
  const capY = isTop ? y + h - 16 : y;
  const capGrad = ctx.createLinearGradient(x - 4, capY, x - 4, capY + 16);
  capGrad.addColorStop(0, '#475569');
  capGrad.addColorStop(0.4, '#1E293B');
  capGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = capGrad;
  roundRect(ctx, x - 5, capY, TOWER_W + 10, 16, 6);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Glanzkante
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, x - 2, capY + 2, TOWER_W + 4, 2.5, 1.5);
  ctx.fill();

  drawPulley(ctx, x + TOWER_W / 2, capY + 8, 7.5, accent);
}

function drawFloor(ctx) {
  const b = game.overdriveBlend;
  // Glänzender Gym-Boden
  const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
  floorGrad.addColorStop(0, '#1E293B');
  floorGrad.addColorStop(0.25, '#0F172A');
  floorGrad.addColorStop(1, '#020617');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);

  // Perspektivische Gummikachel-Fugen
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1.5;
  for (let x = -game.scrollFloor; x < W + 48; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x - 24, H);
    ctx.stroke();
  }

  // Leuchtende Neon-Kante oben am Boden
  ctx.save();
  ctx.fillStyle = b > 0.4 ? '#F59E0B' : '#38BDF8';
  ctx.shadowColor = b > 0.4 ? '#F97316' : '#38BDF8';
  ctx.shadowBlur = 12;
  ctx.fillRect(0, FLOOR_Y - 1.5, W, 3);
  ctx.restore();
}

function drawPickup(ctx, pk) {
  const py = pk.y + Math.sin(pk.bob) * 5;
  ctx.save();
  ctx.translate(pk.x, py);

  if (pk.type === 'shield') {
    // Goldener Schutzschild-Orb
    const pulse = 1 + Math.sin(pk.bob * 2.2) * 0.1;
    ctx.scale(pulse, pulse);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    glow.addColorStop(0.45, 'rgba(250, 204, 21, 0.35)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(10, -7);
    ctx.lineTo(8, 4);
    ctx.quadraticCurveTo(0, 13, 0, 13);
    ctx.quadraticCurveTo(0, 13, -8, 4);
    ctx.lineTo(-10, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Glossy 3D Protein-Shaker
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
  glow.addColorStop(0, 'rgba(56,189,248,0.55)');
  glow.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(Math.sin(pk.bob) * 0.12);
  // Becher
  const cup = ctx.createLinearGradient(-8, -8, 8, 12);
  cup.addColorStop(0, '#E0F2FE');
  cup.addColorStop(0.45, '#38BDF8');
  cup.addColorStop(1, '#1D4ED8');
  ctx.fillStyle = cup;
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(8, -6);
  ctx.lineTo(6, 12);
  ctx.lineTo(-6, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Deckel + Trinkverschluss
  ctx.fillStyle = '#0F172A';
  roundRect(ctx, -9.5, -11, 19, 6, 2);
  ctx.fill();
  roundRect(ctx, 1, -15, 6, 4.5, 1.5);
  ctx.fill();

  // Glanzstreifen
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(-4.5, -4, 2.2, 13);
  ctx.restore();
}

function drawHeroDumbbell(ctx) {
  const od = game.score >= OVERDRIVE_SCORE;
  const skin = getEquippedSkin();
  const [trR, trG, trB] = hexToRgb(skin.trail);

  // Energietrail & Boost-Ringe
  for (const tr of game.trail) {
    const a = Math.max(0, tr.life / tr.maxLife);
    if (tr.ring) {
      ctx.strokeStyle = od ? `rgba(253,224,71,${a * 0.65})` : `rgba(${trR},${trG},${trB},${a * 0.65})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(tr.x - (1 - a) * 14, tr.y + 8, 12 + (1 - a) * 10, 4 + (1 - a) * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = od ? `rgba(251,146,60,${a * 0.28})` : `rgba(${trR},${trG},${trB},${a * 0.3})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 4 + a * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.save();
  ctx.translate(HERO_X, game.y);
  ctx.rotate(game.rot);

  // Flackern während Shield-Unverwundbarkeit
  if (game.invulnTimer > 0 && Math.floor(game.invulnTimer * 18) % 2 === 0) {
    ctx.globalAlpha = 0.6;
  }

  // Aktiver Gold-Schild Halo
  if (game.shieldActive) {
    ctx.save();
    ctx.strokeStyle = '#FACC15';
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
    ctx.fill();
    ctx.restore();
  }

  // Neon-Schatten unter der Hantel
  ctx.shadowColor = od ? 'rgba(249,115,22,0.85)' : skin.glow;
  ctx.shadowBlur = 16;

  // Rändelgriff (gebürsteter Chrom / Skin-Bar)
  const bar = ctx.createLinearGradient(0, -4, 0, 4);
  bar.addColorStop(0, '#FFFFFF');
  bar.addColorStop(0.45, skin.bar);
  bar.addColorStop(1, '#334155');
  ctx.fillStyle = bar;
  roundRect(ctx, -16, -3.5, 32, 7, 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Feine Rändelungs-Striche
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1;
  for (let kx = -7; kx <= 7; kx += 2.8) {
    ctx.beginPath();
    ctx.moveTo(kx, -3);
    ctx.lineTo(kx, 3);
    ctx.stroke();
  }

  // 3D abgeschrägte Gewichtsscheiben (links & rechts, doppellagig)
  const drawPlate = (px, pw, ph, outer) => {
    const g = ctx.createLinearGradient(px, -ph / 2, px, ph / 2);
    if (od) {
      g.addColorStop(0, '#FEF08A');
      g.addColorStop(0.3, '#F97316');
      g.addColorStop(0.75, '#BE123C');
      g.addColorStop(1, '#4C0519');
    } else {
      g.addColorStop(0, outer ? skin.rim : skin.plateLight);
      g.addColorStop(0.35, outer ? skin.glow : skin.plateMid);
      g.addColorStop(0.78, skin.plateDark);
      g.addColorStop(1, '#0F172A');
    }
    ctx.fillStyle = g;
    roundRect(ctx, px, -ph / 2, pw, ph, 3.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // Spekulare Glanzkante oben
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    roundRect(ctx, px + 1.2, -ph / 2 + 1.8, Math.max(1, pw - 2.4), 2.5, 1);
    ctx.fill();
  };

  // Innere Hauptscheiben
  drawPlate(-19, 8.5, 28, false);
  drawPlate(10.5, 8.5, 28, false);
  // Äußere Akzentscheiben
  drawPlate(-24, 5.8, 20, true);
  drawPlate(18.2, 5.8, 20, true);
  // Verchromte Verschluss-Kappen
  ctx.fillStyle = '#E2E8F0';
  roundRect(ctx, -26.5, -4, 2.8, 8, 1);
  ctx.fill();
  roundRect(ctx, 23.7, -4, 2.8, 8, 1);
  ctx.fill();

  ctx.restore();
}

function renderFrame() {
  const ctx = getCanvasCtx();
  if (!ctx) return;

  ctx.save();
  if (game.shakeTimer > 0) {
    const mag = game.shakeAmp * (game.shakeTimer / 0.35);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }

  drawBackground(ctx);

  // Kabeltürme
  for (const t of game.towers) {
    const topH = Math.max(0, t.gapY - t.gapH * 0.5);
    const botY = t.gapY + t.gapH * 0.5;
    drawCableTowerSegment(ctx, t.x, 0, topH, true);
    drawCableTowerSegment(ctx, t.x, botY, FLOOR_Y - botY, false);
  }

  // Pickups
  for (const pk of game.pickups) drawPickup(ctx, pk);

  // Boden
  drawFloor(ctx);

  // Hero 3D-Hantel
  drawHeroDumbbell(ctx);

  // Partikel
  for (const p of game.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Schwebende Score-/Pickup-Popups
  ctx.textAlign = 'center';
  for (const pop of game.popups) {
    const a = Math.max(0, pop.life / pop.maxLife);
    ctx.globalAlpha = a;
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  // Kurzer Aufprall-Flash
  if (game.hitFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${game.hitFlash})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Dezent Overdrive-Rahmen
  if (game.score >= OVERDRIVE_SCORE && game.mode === 'playing') {
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
    ctx.lineWidth = 5;
    ctx.strokeRect(2.5, 2.5, W - 5, H - 5);
  }

  ctx.restore();
}

function loop(now) {
  const dt = Math.min(0.035, Math.max(0.001, (now - lastTs) / 1000));
  lastTs = now;
  update(dt);
  renderFrame();
  if (game.mode !== 'paused') {
    rafId = requestAnimationFrame(loop);
  }
}
