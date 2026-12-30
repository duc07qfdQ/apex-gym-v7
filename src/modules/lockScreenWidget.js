/**
 * APEX GYM — Spotify-Style Lock-Screen Focus Mode Widget
 * Nutzt Media Session API + dynamisches 512×512 Live-Artwork + lautlosen Audio-Anker
 * (nur aktiv wenn keine APEX-eigene Musik läuft), um ein echtes Sperrbildschirm-Widget
 * mit Play/Pause/Skip/Satz-Abhaken auf Android Chrome & iOS Safari bereitzustellen.
 */
import { closeModal, openModal } from './modals.js';

let silentAudioEl = null;
let silentBlobUrl = null;
let lastArtworkUrl = '';
let lastArtworkAt = 0;
let lastArtworkSig = '';
let isWidgetActive = false;
let currentSnapshot = null;
let activeCallbacks = {};

function createSilentWavBlobUrl() {
  if (silentBlobUrl) return silentBlobUrl;
  // Gültige 2-Sekunden 8kHz Mono 16-Bit Silence PCM WAV (~32 KB im RAM)
  const sampleRate = 8000;
  const numSamples = sampleRate * 2;
  const dataBytes = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buf);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);
  try {
    const blob = new Blob([buf], { type: 'audio/wav' });
    silentBlobUrl = URL.createObjectURL(blob);
    return silentBlobUrl;
  } catch {
    return null;
  }
}

function ensureSilentAudioAnchor() {
  if (typeof document === 'undefined' || typeof Audio === 'undefined') return;
  try {
    if (!silentAudioEl) {
      const url = createSilentWavBlobUrl();
      if (!url) return;
      silentAudioEl = new Audio(url);
      silentAudioEl.loop = true;
      silentAudioEl.volume = 0.001;
      silentAudioEl.setAttribute('playsinline', '');
      silentAudioEl.setAttribute('aria-hidden', 'true');
    }
    if (silentAudioEl.paused) {
      silentAudioEl.play().catch(() => {});
    }
  } catch {}
}

function stopSilentAudioAnchor() {
  try {
    if (silentAudioEl && !silentAudioEl.paused) {
      silentAudioEl.pause();
    }
  } catch {}
}

function formatMMSS(sec = 0) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Erzeugt ein kontrastreiches 512×512 PNG-Data-URL Live-Cover im APEX Story-Card-Stil.
 */
export function generateLockScreenArtwork(snapshot = {}) {
  if (typeof document === 'undefined') {
    return '';
  }
  const exName = String(snapshot.exerciseName || 'Workout').slice(0, 26);
  const weightText = String(snapshot.weightLabel || '—');
  const setLabel = `SATZ ${snapshot.setIndex || 1} / ${snapshot.totalExSets || 1}`;
  const isResting = Boolean(snapshot.isResting);
  const restSec = Math.max(0, Number(snapshot.restElapsedSec) || 0);
  const restTarget = Math.max(15, Number(snapshot.restTargetSec) || 90);
  const restLeft = Math.max(0, restTarget - restSec);
  const progress = isResting
    ? Math.min(1, restSec / restTarget)
    : Math.min(1, (Number(snapshot.doneSets) || 0) / Math.max(1, Number(snapshot.totalSets) || 1));

  const sig = `${exName}|${weightText}|${setLabel}|${isResting ? 'R' : 'S'}|${isResting ? Math.floor(restLeft / 2) : snapshot.doneSets}|${snapshot.kcal}`;
  if (sig === lastArtworkSig && lastArtworkUrl) return lastArtworkUrl;
  if (isResting && Date.now() - lastArtworkAt < 1800 && lastArtworkUrl) return lastArtworkUrl;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Hintergrund Studio-Gradient
    const bg = ctx.createLinearGradient(0, 0, 512, 512);
    bg.addColorStop(0, '#0F0B24');
    bg.addColorStop(0.55, '#111827');
    bg.addColorStop(1, isResting ? '#0C2A3B' : '#1E1138');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Subtiler Radial-Glow
    const glow = ctx.createRadialGradient(256, 232, 30, 256, 232, 220);
    glow.addColorStop(0, isResting ? 'rgba(56,189,248,0.28)' : 'rgba(139,92,246,0.32)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);

    // Header Pill
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(126, 28, 260, 36, 18);
    ctx.fill();
    ctx.fillStyle = isResting ? '#7DD3FC' : '#C4B5FD';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('APEX LIFE • FOKUS-MODUS', 256, 52);

    // Zentraler Progress-Ring
    const cx = 256;
    const cy = 228;
    const r = 114;
    ctx.lineWidth = 18;
    ctx.strokeStyle = 'rgba(255,255,255,0.11)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const arcGrad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    if (isResting) {
      arcGrad.addColorStop(0, '#38BDF8');
      arcGrad.addColorStop(1, '#34D399');
    } else {
      arcGrad.addColorStop(0, '#8B5CF6');
      arcGrad.addColorStop(1, '#EC4899');
    }
    ctx.strokeStyle = arcGrad;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.03, progress));
    ctx.stroke();

    // Zentrum-Text
    ctx.fillStyle = '#FFFFFF';
    if (isResting) {
      ctx.font = '900 58px ui-monospace, monospace';
      ctx.fillText(formatMMSS(restLeft), cx, cy + 14);
      ctx.fillStyle = '#7DD3FC';
      ctx.font = '800 16px system-ui, sans-serif';
      ctx.fillText('PAUSE LÄUFT', cx, cy + 48);
    } else {
      ctx.font = '900 38px system-ui, sans-serif';
      ctx.fillText(setLabel, cx, cy + 4);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 22px ui-monospace, monospace';
      ctx.fillText(weightText, cx, cy + 42);
    }

    // Übungsname
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 29px system-ui, sans-serif';
    ctx.fillText(exName, 256, 398);

    // Footer Stats Pill
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    ctx.roundRect(72, 424, 368, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.font = '800 20px ui-monospace, monospace';
    ctx.fillText(`🔥 ${snapshot.kcal || 0} kcal   •   ${snapshot.doneSets || 0}/${snapshot.totalSets || 0} Sätze`, 256, 457);

    lastArtworkUrl = canvas.toDataURL('image/png');
    lastArtworkAt = Date.now();
    lastArtworkSig = sig;
    return lastArtworkUrl;
  } catch {
    return '';
  }
}

async function mirrorLockScreenNotification(snapshot) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    if (typeof navigator === 'undefined' || !navigator.serviceWorker?.ready) return;
    const reg = await navigator.serviceWorker.ready;
    const isResting = Boolean(snapshot.isResting);
    const left = Math.max(0, (Number(snapshot.restTargetSec) || 90) - (Number(snapshot.restElapsedSec) || 0));
    const title = isResting
      ? `⏱️ ${formatMMSS(left)} Pause • ${snapshot.exerciseName}`
      : `🏋️ ${snapshot.exerciseName} • Satz ${snapshot.setIndex}/${snapshot.totalExSets}`;
    const body = `${snapshot.weightLabel} • 🔥 ${snapshot.kcal} kcal • ${snapshot.doneSets}/${snapshot.totalSets} Sätze`;
    await reg.showNotification(title, {
      body,
      tag: 'apex-focus-live',
      silent: true,
      renotify: false,
      icon: './icon-192.png'
    });
  } catch {}
}

export function updateLockScreenWidget(snapshot = {}, callbacks = {}) {
  currentSnapshot = snapshot;
  activeCallbacks = callbacks || activeCallbacks;
  if (!snapshot.enabled) {
    deactivateLockScreenWidget();
    return;
  }
  isWidgetActive = true;

  // Silent Audio Anchor nur aktivieren, wenn APEX-eigene Musik nicht bereits läuft
  if (!snapshot.isApexAudioPlaying) {
    ensureSilentAudioAnchor();
  }

  const artUrl = generateLockScreenArtwork(snapshot);
  if (typeof navigator !== 'undefined' && navigator.mediaSession) {
    try {
      const isResting = Boolean(snapshot.isResting);
      const restLeft = Math.max(0, (Number(snapshot.restTargetSec) || 90) - (Number(snapshot.restElapsedSec) || 0));
      const title = isResting
        ? `⏱️ ${formatMMSS(restLeft)} Pause — ${snapshot.exerciseName}`
        : `${snapshot.exerciseName} (${snapshot.weightLabel})`;
      const artist = `Satz ${snapshot.setIndex}/${snapshot.totalExSets} • 🔥 ${snapshot.kcal} kcal • ⏭ Satz ✓`;
      if (typeof MediaMetadata !== 'undefined') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist,
          album: snapshot.workoutName || 'APEX LIFE Fokus-Modus',
          artwork: artUrl ? [{ src: artUrl, sizes: '512x512', type: 'image/png' }] : []
        });
      }
      navigator.mediaSession.playbackState = 'playing';
      if (typeof navigator.mediaSession.setPositionState === 'function') {
        const dur = isResting ? Math.max(15, Number(snapshot.restTargetSec) || 90) : Math.max(1, Number(snapshot.totalSets) || 1);
        const pos = isResting ? Math.min(dur, Math.max(0, Number(snapshot.restElapsedSec) || 0)) : Math.min(dur, Math.max(0, Number(snapshot.doneSets) || 0));
        navigator.mediaSession.setPositionState({ duration: dur, playbackRate: 1, position: pos });
      }
      navigator.mediaSession.setActionHandler?.('nexttrack', () => activeCallbacks.onCompleteSet?.());
      navigator.mediaSession.setActionHandler?.('previoustrack', () => activeCallbacks.onSkipSet?.());
      navigator.mediaSession.setActionHandler?.('seekforward', () => activeCallbacks.onAdjustRest?.(15));
      navigator.mediaSession.setActionHandler?.('seekbackward', () => activeCallbacks.onAdjustRest?.(-15));
      navigator.mediaSession.setActionHandler?.('play', () => activeCallbacks.onToggleRest?.());
      navigator.mediaSession.setActionHandler?.('pause', () => activeCallbacks.onToggleRest?.());
    } catch {}
  }

  // Bei gesetzter Notification-Erlaubnis auch stille Benachrichtigung spiegeln
  mirrorLockScreenNotification(snapshot);
  // Falls die In-App-Vorschau offen ist, live aktualisieren
  renderLockScreenPreviewCard();
}

export function deactivateLockScreenWidget() {
  isWidgetActive = false;
  stopSilentAudioAnchor();
  try {
    if (typeof navigator !== 'undefined' && navigator.mediaSession) {
      navigator.mediaSession.playbackState = 'none';
      navigator.mediaSession.setActionHandler?.('nexttrack', null);
      navigator.mediaSession.setActionHandler?.('previoustrack', null);
      navigator.mediaSession.setActionHandler?.('seekforward', null);
      navigator.mediaSession.setActionHandler?.('seekbackward', null);
    }
  } catch {}
  try {
    if (typeof navigator !== 'undefined' && navigator.serviceWorker?.ready) {
      navigator.serviceWorker.ready
        .then((reg) => reg.getNotifications({ tag: 'apex-focus-live' }))
        .then((list) => list.forEach((n) => n.close()))
        .catch(() => {});
    }
  } catch {}
}

export function isLockScreenWidgetActive() {
  return isWidgetActive;
}

function renderLockScreenPreviewCard() {
  const box = document.getElementById('lockscreen-preview-body');
  if (!box || !currentSnapshot) return;
  const s = currentSnapshot;
  const art = lastArtworkUrl || generateLockScreenArtwork(s);
  const isResting = Boolean(s.isResting);
  const restTarget = Math.max(15, Number(s.restTargetSec) || 90);
  const restElapsed = Math.max(0, Number(s.restElapsedSec) || 0);
  const pct = isResting
    ? Math.min(100, Math.round((restElapsed / restTarget) * 100))
    : Math.min(100, Math.round(((Number(s.doneSets) || 0) / Math.max(1, Number(s.totalSets) || 1)) * 100));
  const nowStr = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

  box.innerHTML = `
    <div class="rounded-[28px] p-4 bg-gradient-to-b from-slate-900 via-[#0E1326] to-slate-950 border border-white/15 text-white space-y-4 shadow-2xl">
      <div class="text-center space-y-0.5">
        <div class="text-[10px] font-bold text-white/55 tracking-widest uppercase">🔒 Sperrbildschirm-Vorschau</div>
        <div class="font-mono text-4xl font-black tracking-tight">${nowStr}</div>
      </div>
      <div class="rounded-[24px] p-3.5 bg-white/10 backdrop-blur-xl border border-white/15 space-y-3">
        <div class="flex items-center gap-3">
          ${art ? `<img src="${art}" alt="Live Lockscreen Artwork" class="w-14 h-14 rounded-2xl border border-white/15 shrink-0 object-cover">` : `<div class="w-14 h-14 rounded-2xl accent-bg flex items-center justify-center text-xl font-black shrink-0">AG</div>`}
          <div class="min-w-0 flex-1 text-left">
            <div class="text-[9px] font-extrabold uppercase tracking-wider text-cyan-300">APEX LIFE • ${isResting ? 'PAUSE LÄUFT' : 'FOKUS-MODUS'}</div>
            <div class="text-xs font-black truncate">${s.exerciseName || 'Workout'}</div>
            <div class="text-[10px] font-mono text-white/75 truncate">Satz ${s.setIndex || 1}/${s.totalExSets || 1} • ${s.weightLabel || '—'} • 🔥 ${s.kcal || 0} kcal</div>
          </div>
        </div>
        <div class="space-y-1">
          <div class="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div class="h-full rounded-full transition-all" style="width:${pct}%;background:linear-gradient(90deg,#8B5CF6,#38BDF8)"></div>
          </div>
          <div class="flex justify-between text-[9px] font-mono text-white/55">
            <span>${isResting ? formatMMSS(restElapsed) : `${s.doneSets || 0} erledigt`}</span>
            <span>${isResting ? formatMMSS(restTarget) : `${s.totalSets || 0} Sätze`}</span>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-2 text-[10px] font-black">
          <button type="button" onclick="skipFocusSet()" class="py-2 rounded-full bg-amber-500/20 border border-amber-400/35 text-amber-200">⏮️ Skip</button>
          <button type="button" onclick="resetFocusRest()" class="py-2 rounded-full bg-white/15 text-white">${isResting ? '⏹ Pause' : '⏱️ Reset'}</button>
          <button type="button" onclick="completeFocusSet()" class="py-2 rounded-full accent-bg text-white">⏭️ Satz ✓</button>
        </div>
      </div>
      <div class="text-[10px] text-white/60 text-center leading-snug">
        Auf Android Chrome & iOS Safari erscheint dieses Widget automatisch im Sperrbildschirm, sobald der Fokus-Modus aktiv ist.
      </div>
    </div>`;
}

export function openLockScreenPreviewModal(snapshot, callbacks) {
  if (snapshot) updateLockScreenWidget(snapshot, callbacks);
  renderLockScreenPreviewCard();
  openModal('lockscreen-preview-modal');
}

export function closeLockScreenPreviewModal() {
  closeModal('lockscreen-preview-modal');
}
