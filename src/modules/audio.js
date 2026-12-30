import { integrations, saveIntegrations, state } from '../state/store.js';
import { escapeAttr, escapeHtml } from '../utils/helpers.js';

export const SPOTIFY_GYM_PRESETS = [
  { id: 'beast', label: '🔥 Beast Mode', pid: '37i9dQZF1DX76Wlfdnj7AP' },
  { id: 'phonk', label: '⚡ Phonk PR', pid: '37i9dQZF1DWWY64wDtewQt' },
  { id: 'hardstyle', label: '💥 Hardstyle', pid: '37i9dQZF1DX9pE4xU2x5hB' },
  { id: 'hiphop', label: '🎤 Hip-Hop Pump', pid: '37i9dQZF1DX0XUsuxWHRQd' }
];

export const APPLE_GYM_PRESETS = [
  { id: 'pure', label: '🔥 Pure Workout', url: 'https://embed.music.apple.com/de/playlist/pure-workout/pl.72c56e83559946be97c66770a0f98290' },
  { id: 'hiit', label: '⚡ HIIT Cardio', url: 'https://embed.music.apple.com/de/playlist/hiit/pl.u-zPyLlZPFZ4a6x2' },
  { id: 'gym_rap', label: '🎤 Gym Hip-Hop', url: 'https://embed.music.apple.com/de/playlist/rap-life/pl.abe8ba42278f4ef490e3a9fc5ec8e8d5' },
  { id: 'rock', label: '🎸 Hard Rock', url: 'https://embed.music.apple.com/de/playlist/pure-rock/pl.f4d106fed2bd41148aaacabb233eb5eb' }
];

export const FOCUS_BEATS = [
  {
    id: 'pr_pulse',
    title: '140 BPM PR-Pulse',
    artist: 'APEX Offline Engine',
    bpm: 140,
    badge: '🔥',
    accent: '#F43F5E',
    desc: 'Treibender Kick- & Sub-Bass-Beat für schwere Arbeitssätze'
  },
  {
    id: 'beta_focus',
    title: '14 Hz Beta Fokus',
    artist: 'APEX Binaural Studio',
    bpm: 96,
    badge: '🧠',
    accent: '#6366F1',
    desc: 'Binauraler Fokus-Puls für volle Mind-Muscle-Connection'
  },
  {
    id: 'lofi_recovery',
    title: 'Lo-Fi Recovery Flow',
    artist: 'APEX Chill Engine',
    bpm: 78,
    badge: '🌙',
    accent: '#10B981',
    desc: 'Warme Akkorde für Cooldown, Stretching & lockeres Cardio'
  }
];

const SPOTIFY_SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'streaming',
  'user-read-email',
  'user-read-private'
].join(' ');

let toastFn = () => {};
let openFocusModeFn = () => {};
let switchTabFn = () => {};
let hasActiveWorkoutFn = () => false;

let focusModeOpen = false;
let currentAudioMode = 'spotify';
let mp3Tracks = [];
let activeBeatId = 'pr_pulse';

// WebAudio Offline Synth Engine
let audioCtx = null;
let masterGain = null;
let synthTimer = null;
let synthStep = 0;
let synthStartedAt = 0;
let binauralNodes = null;
let duckRestoreTimer = null;
let preDuckVolume = null;

// Spotify API & Web Playback SDK
let spotifyPollTimer = null;
let spotifySdkPlayer = null;
let spotifyDeviceId = null;

// Apple MusicKit JS v3
let appleMusicInstance = null;

const mp3Player = typeof Audio !== 'undefined'
  ? new Audio()
  : {
      pause() {},
      play() { return Promise.resolve(); },
      src: '',
      volume: 0.8,
      currentTime: 0,
      duration: 0,
      addEventListener() {}
    };

if (typeof Audio !== 'undefined' && typeof mp3Player.addEventListener === 'function') {
  mp3Player.addEventListener('timeupdate', () => {
    if (playbackState.source !== 'mp3') return;
    playbackState.positionSec = Math.floor(mp3Player.currentTime || 0);
    playbackState.durationSec = Math.floor(mp3Player.duration || 0);
    updateProgressOnlyDOM();
  });
  mp3Player.addEventListener('ended', () => {
    if (playbackState.source === 'mp3' && mp3Tracks.length > 0) {
      playMp3Track((playbackState.trackIdx + 1) % mp3Tracks.length);
    }
  });
}

const playbackState = {
  active: false,
  source: 'synth', // 'synth' | 'mp3' | 'spotify' | 'apple' | 'embed'
  playing: false,
  title: FOCUS_BEATS[0].title,
  artist: FOCUS_BEATS[0].artist,
  artworkUrl: '',
  badge: FOCUS_BEATS[0].badge,
  accent: FOCUS_BEATS[0].accent,
  positionSec: 0,
  durationSec: 0,
  volume: 0.8,
  trackIdx: 0,
  widgetPinned: false,
  popupOpen: false,
  ducked: false,
  embedService: 'spotify'
};

export function configureAudio({ showToast, openFocusMode, switchTab, hasActiveWorkout } = {}) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof openFocusMode === 'function') openFocusModeFn = openFocusMode;
  if (typeof switchTab === 'function') switchTabFn = switchTab;
  if (typeof hasActiveWorkout === 'function') hasActiveWorkoutFn = hasActiveWorkout;
  const savedVol = Number(integrations.music?.preferredVolume);
  if (Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1) {
    playbackState.volume = savedVol;
  }
}

export function getPlaybackState() {
  return { ...playbackState };
}

export function setFocusModeOpen(isOpen = true) {
  focusModeOpen = Boolean(isOpen);
  if (focusModeOpen) {
    playbackState.popupOpen = false;
    document.getElementById('music-widget-popup')?.classList.add('hidden');
  }
  renderMusicWidgets();
}

function formatSec(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function updateMediaSession() {
  if (typeof navigator === 'undefined' || !navigator.mediaSession) return;
  try {
    if (typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: playbackState.title || 'APEX LIFE Audio',
        artist: playbackState.artist || 'APEX Music Studio',
        album: 'APEX LIFE Focus Mode',
        artwork: playbackState.artworkUrl
          ? [{ src: playbackState.artworkUrl, sizes: '300x300', type: 'image/jpeg' }]
          : []
      });
    }
    navigator.mediaSession.playbackState = playbackState.playing ? 'playing' : 'paused';
    navigator.mediaSession.setActionHandler?.('play', () => { if (!playbackState.playing) musicTogglePlay(); });
    navigator.mediaSession.setActionHandler?.('pause', () => { if (playbackState.playing) musicTogglePlay(); });
    navigator.mediaSession.setActionHandler?.('previoustrack', () => musicPrevTrack());
    navigator.mediaSession.setActionHandler?.('nexttrack', () => musicNextTrack());
  } catch {}
}

// ==========================================
// 1. BUILT-IN 100% OFFLINE WEBAUDIO FOCUS BEATS
// ==========================================
function ensureAudioCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = playbackState.volume * 0.42;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getEffectiveSynthGain(vol = playbackState.volume) {
  return Math.max(0.001, Math.min(0.65, Number(vol) * 0.42));
}

function stopBinauralNodes() {
  if (!binauralNodes) return;
  try {
    binauralNodes.oscL?.stop();
    binauralNodes.oscR?.stop();
    binauralNodes.oscL?.disconnect();
    binauralNodes.oscR?.disconnect();
    binauralNodes.gain?.disconnect();
  } catch {}
  binauralNodes = null;
}

function triggerKick(ctx, dest, t, pitchStart = 148, pitchEnd = 44, dur = 0.24) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(pitchStart, t);
  osc.frequency.exponentialRampToValueAtTime(pitchEnd, t + 0.14);
  g.gain.setValueAtTime(0.9, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g);
  g.connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function triggerHat(ctx, dest, t, vol = 0.12) {
  const len = Math.floor(ctx.sampleRate * 0.04);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 6500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
  src.connect(filter);
  filter.connect(g);
  g.connect(dest);
  src.start(t);
}

function triggerTone(ctx, dest, t, freq, dur, type = 'triangle', vol = 0.16, filterHz = 900) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterHz, t);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(filter);
  filter.connect(g);
  g.connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.04);
}

export function stopFocusBeat() {
  if (synthTimer) {
    clearInterval(synthTimer);
    synthTimer = null;
  }
  stopBinauralNodes();
}

export function playFocusBeat(beatId = activeBeatId) {
  const beatIdx = FOCUS_BEATS.findIndex((b) => b.id === beatId);
  const beat = beatIdx >= 0 ? FOCUS_BEATS[beatIdx] : FOCUS_BEATS[0];
  activeBeatId = beat.id;

  // Pause other local sources
  try { mp3Player.pause(); } catch {}
  stopFocusBeat();

  playbackState.active = true;
  playbackState.source = 'synth';
  playbackState.playing = true;
  playbackState.title = beat.title;
  playbackState.artist = `${beat.artist} • ${beat.bpm} BPM`;
  playbackState.artworkUrl = '';
  playbackState.badge = beat.badge;
  playbackState.accent = beat.accent;
  playbackState.trackIdx = beatIdx >= 0 ? beatIdx : 0;
  playbackState.positionSec = 0;
  playbackState.durationSec = 0;
  playbackState.widgetPinned = true;
  synthStartedAt = Date.now();
  synthStep = 0;

  const ctx = ensureAudioCtx();
  if (ctx && masterGain) {
    masterGain.gain.setTargetAtTime(getEffectiveSynthGain(), ctx.currentTime, 0.08);
    const stepMs = Math.round((60 / beat.bpm) * 1000 / 2); // eighth-note grid

    if (beat.id === 'beta_focus') {
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      const g = ctx.createGain();
      g.gain.value = 0.22;
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.value = 180;
      oscR.frequency.value = 194; // 14 Hz Beta binaural beat
      if (typeof ctx.createStereoPanner === 'function') {
        const panL = ctx.createStereoPanner();
        const panR = ctx.createStereoPanner();
        panL.pan.value = -0.8;
        panR.pan.value = 0.8;
        oscL.connect(panL); panL.connect(g);
        oscR.connect(panR); panR.connect(g);
      } else {
        oscL.connect(g);
        oscR.connect(g);
      }
      g.connect(masterGain);
      oscL.start();
      oscR.start();
      binauralNodes = { oscL, oscR, gain: g };
    }

    const runStep = () => {
      if (!playbackState.playing || playbackState.source !== 'synth') return;
      const now = ctx.currentTime + 0.02;
      const step = synthStep % 8;

      if (beat.id === 'pr_pulse') {
        const bassSeq = [55, 55, 65.41, 55, 49, 49, 65.41, 73.42];
        if (step % 2 === 0) triggerKick(ctx, masterGain, now, 155, 42, 0.22);
        if (step % 2 === 1) triggerHat(ctx, masterGain, now, 0.14);
        triggerTone(ctx, masterGain, now, bassSeq[step], 0.19, 'sawtooth', 0.18, 420);
      } else if (beat.id === 'beta_focus') {
        if (step % 4 === 0) triggerKick(ctx, masterGain, now, 98, 52, 0.3);
        if (step % 2 === 0) triggerTone(ctx, masterGain, now, step === 0 ? 220 : 277.18, 0.36, 'triangle', 0.09, 640);
      } else {
        const chords = [
          [220, 261.63, 329.63],
          [196, 246.94, 293.66],
          [174.61, 220, 261.63],
          [164.81, 196, 246.94]
        ];
        if (step === 0 || step === 4) {
          const ch = chords[Math.floor(synthStep / 4) % chords.length];
          ch.forEach((f) => triggerTone(ctx, masterGain, now, f, 1.45, 'sine', 0.08, 720));
        }
        if (step === 0) triggerKick(ctx, masterGain, now, 92, 46, 0.28);
      }

      playbackState.positionSec = Math.floor((Date.now() - synthStartedAt) / 1000);
      synthStep++;
      updateProgressOnlyDOM();
    };

    runStep();
    synthTimer = setInterval(runStep, stepMs);
  }

  updateMediaSession();
  renderMusicWidgets();
  renderFocusBeatsList();
  toastFn(`${beat.badge} ${beat.title} läuft`);
}

// ==========================================
// 2. AUDIO STUDIO TABS & CURATED EMBEDS
// ==========================================
export function switchAudioMode(m = 'spotify') {
  const valid = ['spotify', 'apple', 'mp3', 'connect'];
  const next = valid.includes(m) ? m : 'spotify';
  currentAudioMode = next;
  valid.forEach((k) => {
    document.getElementById(`audio-panel-${k}`)?.classList.toggle('hidden', k !== next);
    const btn = document.getElementById(`amode-${k}`);
    if (btn) {
      btn.className = k === next
        ? 'py-2 rounded-full text-[10px] font-extrabold accent-bg transition'
        : 'py-2 rounded-full text-[10px] font-extrabold text-muted transition';
    }
  });
  renderMusicStudioUI();
}

export function selectSpotifyPreset(presetId) {
  const p = SPOTIFY_GYM_PRESETS.find((x) => x.id === presetId);
  if (!p) return;
  const iframe = document.getElementById('spotify-iframe');
  if (iframe) {
    iframe.src = `https://open.spotify.com/embed/playlist/${encodeURIComponent(p.pid)}?utm_source=generator&theme=0`;
  }
  toastFn(`🎧 Spotify: ${p.label}`);
}

export function loadCustomSpotify() {
  const raw = document.getElementById('spotify-url-input')?.value.trim() || '';
  const match = raw.match(/(playlist|album|track)\/([a-zA-Z0-9]+)/);
  const type = match ? match[1] : 'playlist';
  const pid = match ? match[2] : raw;
  const iframe = document.getElementById('spotify-iframe');
  if (pid && iframe) {
    iframe.src = `https://open.spotify.com/embed/${type}/${encodeURIComponent(pid)}?utm_source=generator&theme=0`;
    toastFn('💚 Spotify-Link geladen!');
  }
}

export function selectApplePreset(presetId) {
  const p = APPLE_GYM_PRESETS.find((x) => x.id === presetId);
  if (!p) return;
  const iframe = document.getElementById('apple-iframe');
  if (iframe) iframe.src = p.url;
  toastFn(`🍎 Apple Music: ${p.label}`);
}

export function loadCustomApple() {
  const raw = document.getElementById('apple-url-input')?.value.trim() || '';
  const iframe = document.getElementById('apple-iframe');
  if (raw.includes('music.apple.com') && iframe) {
    iframe.src = raw.replace('music.apple.com', 'embed.music.apple.com');
    toastFn('🍎 Apple Music-Link geladen!');
  }
}

export function pinEmbedToWidget(service = 'spotify') {
  const isApple = service === 'apple';
  playbackState.active = true;
  playbackState.widgetPinned = true;
  playbackState.embedService = isApple ? 'apple' : 'spotify';
  playbackState.source = 'embed';
  playbackState.playing = false;
  playbackState.title = isApple ? 'Apple Music Deck' : 'Spotify Gym Deck';
  playbackState.artist = 'Eingebettet • Tippen zum Öffnen';
  playbackState.artworkUrl = '';
  playbackState.badge = isApple ? '🍎' : '💚';
  playbackState.accent = isApple ? '#FA243C' : '#1DB954';
  playbackState.positionSec = 0;
  playbackState.durationSec = 0;
  renderMusicWidgets();
  toastFn(`📌 ${playbackState.title} ans Fokus-Widget geheftet!`);
}

// ==========================================
// 3. LOCAL MP3 MULTI-TRACK DECK
// ==========================================
export function handleMp3Upload(e) {
  const files = Array.from(e?.target?.files || []);
  files.forEach((f) => mp3Tracks.push({ name: f.name.replace(/\.[^/.]+$/, ''), url: URL.createObjectURL(f) }));
  renderMp3List();
  if (files.length > 0 && !playbackState.playing) {
    playMp3Track(mp3Tracks.length - files.length);
  }
}

function renderMp3List() {
  const box = document.getElementById('mp3-list');
  if (!box) return;
  if (!mp3Tracks.length) {
    box.innerHTML = `<div class="text-[11px] text-muted text-center py-2">Noch keine eigenen MP3s geladen. Nutze oben einen Offline Beat oder füge Dateien hinzu.</div>`;
    return;
  }
  box.innerHTML = mp3Tracks
    .map((t, idx) => {
      const isCur = playbackState.source === 'mp3' && playbackState.trackIdx === idx;
      return `<button type="button" onclick="playMp3Track(${idx})" class="w-full p-2.5 rounded-2xl flex items-center justify-between gap-2 border transition ${isCur ? 'accent-bg border-transparent' : 'surface-soft'}">
        <span class="truncate text-xs font-bold">${isCur ? '🎵 ' : ''}${escapeHtml(t.name)}</span>
        <span class="text-xs font-black shrink-0">${isCur && playbackState.playing ? '⏸' : '▶'}</span>
      </button>`;
    })
    .join('');
}

export function playMp3Track(idx) {
  const t = mp3Tracks[idx];
  if (!t) return;
  stopFocusBeat();
  try {
    mp3Player.pause();
    mp3Player.src = t.url;
    mp3Player.volume = playbackState.volume;
    mp3Player.play().catch(() => {});
  } catch {}
  playbackState.active = true;
  playbackState.widgetPinned = true;
  playbackState.source = 'mp3';
  playbackState.playing = true;
  playbackState.trackIdx = idx;
  playbackState.title = t.name;
  playbackState.artist = 'Lokale MP3 • Offline';
  playbackState.artworkUrl = '';
  playbackState.badge = '🎧';
  playbackState.accent = '#8B5CF6';
  updateMediaSession();
  renderMp3List();
  renderMusicWidgets();
}

// ==========================================
// 4. SPOTIFY OAUTH 2.0 PKCE + WEB API + SDK
// ==========================================
export function getSpotifyRedirectUri() {
  if (typeof window === 'undefined' || !window.location) return 'https://duc07qfdq.github.io/apex-gym-v7/';
  return `${window.location.origin}${window.location.pathname}`;
}

function base64UrlEncode(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function generatePkcePair() {
  const bytes = new Uint8Array(48);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const verifier = base64UrlEncode(bytes);
  const enc = new TextEncoder().encode(verifier);
  let challenge = verifier;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    const hashBuf = await crypto.subtle.digest('SHA-256', enc);
    challenge = base64UrlEncode(new Uint8Array(hashBuf));
  }
  return { verifier, challenge };
}

export function buildSpotifyAuthUrl(clientId, redirectUri, challenge, stateToken) {
  const params = new URLSearchParams({
    client_id: String(clientId || '').trim(),
    response_type: 'code',
    redirect_uri: String(redirectUri || ''),
    code_challenge_method: 'S256',
    code_challenge: String(challenge || ''),
    scope: SPOTIFY_SCOPES,
    state: String(stateToken || '')
  });
  return `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export function saveSpotifyClientId() {
  const val = String(document.getElementById('spotify-client-id')?.value || '').trim();
  saveIntegrations({ music: { spotifyClientId: val } });
  renderMusicStudioUI();
  toastFn(val ? '💚 Spotify Client-ID lokal gespeichert!' : 'Spotify Client-ID entfernt.');
}

export async function copySpotifyRedirectUri() {
  const uri = getSpotifyRedirectUri();
  try {
    await navigator.clipboard.writeText(uri);
    toastFn('📋 Redirect-URI kopiert!');
  } catch {
    toastFn(`Redirect-URI: ${uri}`);
  }
}

export async function connectSpotifyPKCE() {
  const inputVal = String(document.getElementById('spotify-client-id')?.value || '').trim();
  if (inputVal) saveIntegrations({ music: { spotifyClientId: inputVal } });
  const clientId = integrations.music?.spotifyClientId || '';
  if (!clientId) {
    switchAudioMode('connect');
    toastFn('Bitte zuerst deine Spotify Client-ID eintragen.');
    return;
  }
  const { verifier, challenge } = await generatePkcePair();
  const stateToken = `apex_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    sessionStorage.setItem('apex_sp_verifier', verifier);
    sessionStorage.setItem('apex_sp_state', stateToken);
  } catch {}
  const authUrl = buildSpotifyAuthUrl(clientId, getSpotifyRedirectUri(), challenge, stateToken);
  if (typeof window !== 'undefined') window.location.href = authUrl;
}

export async function handleSpotifyOAuthCallback() {
  if (typeof window === 'undefined' || !window.location?.search) return false;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const retState = params.get('state');
  let verifier = '';
  let savedState = '';
  try {
    verifier = sessionStorage.getItem('apex_sp_verifier') || '';
    savedState = sessionStorage.getItem('apex_sp_state') || '';
  } catch {}
  if (!code || !verifier) return false;
  if (savedState && retState && savedState !== retState) {
    toastFn('Spotify-Login abgebrochen (State-Fehler).');
    return false;
  }
  const clientId = integrations.music?.spotifyClientId || '';
  if (!clientId) return false;

  try {
    const body = new URLSearchParams({
      client_id: clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: getSpotifyRedirectUri(),
      code_verifier: verifier
    });
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    saveIntegrations({
      music: {
        spotifyAccessToken: data.access_token || '',
        spotifyRefreshToken: data.refresh_token || integrations.music?.spotifyRefreshToken || '',
        spotifyExpiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000
      }
    });
    try {
      sessionStorage.removeItem('apex_sp_verifier');
      sessionStorage.removeItem('apex_sp_state');
    } catch {}
    params.delete('code');
    params.delete('state');
    const cleanUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}${window.location.hash}`;
    window.history?.replaceState?.({}, '', cleanUrl);

    try {
      const me = await spotifyApiFetch('/me');
      if (me?.display_name) saveIntegrations({ music: { spotifyUserName: me.display_name } });
    } catch {}

    startSpotifyPolling();
    renderMusicStudioUI();
    toastFn('💚 Spotify erfolgreich verbunden!');
    return true;
  } catch (err) {
    toastFn(`Spotify-Token-Fehler: ${err.message || err}`);
    return false;
  }
}

async function refreshSpotifyTokenIfNeeded() {
  const m = integrations.music || {};
  if (!m.spotifyAccessToken) return false;
  if (Date.now() < (Number(m.spotifyExpiresAt) || 0) - 60000) return true;
  if (!m.spotifyRefreshToken || !m.spotifyClientId) return false;
  try {
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: m.spotifyRefreshToken,
      client_id: m.spotifyClientId
    });
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
    if (!res.ok) return false;
    const data = await res.json();
    saveIntegrations({
      music: {
        spotifyAccessToken: data.access_token || m.spotifyAccessToken,
        spotifyRefreshToken: data.refresh_token || m.spotifyRefreshToken,
        spotifyExpiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000
      }
    });
    return true;
  } catch {
    return false;
  }
}

async function spotifyApiFetch(endpoint, opts = {}) {
  await refreshSpotifyTokenIfNeeded();
  const token = integrations.music?.spotifyAccessToken;
  if (!token) throw new Error('Nicht mit Spotify verbunden');
  const res = await fetch(`https://api.spotify.com/v1${endpoint}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(opts.headers || {})
    }
  });
  if (res.status === 204) return null;
  if (!res.ok) throw new Error(`Spotify HTTP ${res.status}`);
  return res.json().catch(() => null);
}

export async function pollSpotifyPlayer() {
  if (!integrations.music?.spotifyAccessToken) return;
  try {
    const data = await spotifyApiFetch('/me/player');
    if (!data || !data.item) return;
    stopFocusBeat();
    playbackState.active = true;
    playbackState.widgetPinned = true;
    playbackState.source = 'spotify';
    playbackState.playing = Boolean(data.is_playing);
    playbackState.title = data.item.name || 'Spotify Track';
    playbackState.artist = (data.item.artists || []).map((a) => a.name).join(', ') || 'Spotify';
    playbackState.artworkUrl = data.item.album?.images?.[0]?.url || '';
    playbackState.badge = '💚';
    playbackState.accent = '#1DB954';
    playbackState.positionSec = Math.floor((data.progress_ms || 0) / 1000);
    playbackState.durationSec = Math.floor((data.item.duration_ms || 0) / 1000);
    updateMediaSession();
    renderMusicWidgets();
  } catch {}
}

function startSpotifyPolling() {
  if (spotifyPollTimer) clearInterval(spotifyPollTimer);
  pollSpotifyPlayer();
  spotifyPollTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    pollSpotifyPlayer();
  }, 4000);
}

export function resumeConnectedMusicIfAny() {
  if (integrations.music?.spotifyAccessToken) {
    startSpotifyPolling();
  }
  renderMusicStudioUI();
}

export function initSpotifyWebPlaybackSDK() {
  const token = integrations.music?.spotifyAccessToken;
  if (!token) {
    toastFn('Bitte zuerst mit Spotify verbinden (PKCE Login).');
    return;
  }
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const setupPlayer = () => {
    if (!window.Spotify?.Player) return;
    if (spotifySdkPlayer) {
      toastFn('🎧 In-App Spotify Player läuft bereits!');
      return;
    }
    spotifySdkPlayer = new window.Spotify.Player({
      name: 'APEX LIFE Focus Player',
      getOAuthToken: (cb) => {
        refreshSpotifyTokenIfNeeded().then(() => cb(integrations.music?.spotifyAccessToken || ''));
      },
      volume: playbackState.volume
    });
    spotifySdkPlayer.addListener('ready', async ({ device_id }) => {
      spotifyDeviceId = device_id;
      try {
        await spotifyApiFetch('/me/player', {
          method: 'PUT',
          body: JSON.stringify({ device_ids: [device_id], play: false })
        });
      } catch {}
      toastFn('🎧 APEX LIFE Focus Player bereit in Spotify!');
    });
    spotifySdkPlayer.addListener('player_state_changed', (st) => {
      if (!st?.track_window?.current_track) return;
      const tr = st.track_window.current_track;
      stopFocusBeat();
      playbackState.active = true;
      playbackState.widgetPinned = true;
      playbackState.source = 'spotify';
      playbackState.playing = !st.paused;
      playbackState.title = tr.name || 'Spotify Track';
      playbackState.artist = (tr.artists || []).map((a) => a.name).join(', ');
      playbackState.artworkUrl = tr.album?.images?.[0]?.url || '';
      playbackState.badge = '💚';
      playbackState.accent = '#1DB954';
      playbackState.positionSec = Math.floor((st.position || 0) / 1000);
      playbackState.durationSec = Math.floor((st.duration || 0) / 1000);
      updateMediaSession();
      renderMusicWidgets();
    });
    spotifySdkPlayer.addListener('account_error', () => {
      toastFn('Hinweis: In-App Wiedergabe benötigt Spotify Premium. Fernsteuerung über Web API klappt weiterhin!');
    });
    spotifySdkPlayer.connect();
  };

  if (window.Spotify?.Player) {
    setupPlayer();
  } else {
    window.onSpotifyWebPlaybackSDKReady = setupPlayer;
    const s = document.createElement('script');
    s.src = 'https://sdk.scdn.co/spotify-player.js';
    s.async = true;
    document.head.appendChild(s);
    toastFn('🎧 Lade Spotify Web Playback SDK…');
  }
}

export function disconnectSpotify() {
  if (spotifyPollTimer) {
    clearInterval(spotifyPollTimer);
    spotifyPollTimer = null;
  }
  try { spotifySdkPlayer?.disconnect?.(); } catch {}
  spotifySdkPlayer = null;
  spotifyDeviceId = null;
  saveIntegrations({
    music: {
      spotifyAccessToken: '',
      spotifyRefreshToken: '',
      spotifyExpiresAt: 0,
      spotifyUserName: ''
    }
  });
  if (playbackState.source === 'spotify') {
    playbackState.playing = false;
    playbackState.active = false;
    playbackState.widgetPinned = false;
  }
  renderMusicStudioUI();
  renderMusicWidgets();
  toastFn('Spotify getrennt.');
}

// ==========================================
// 5. APPLE MUSICKIT JS v3 INTEGRATION
// ==========================================
export function saveAppleDevToken() {
  const val = String(document.getElementById('apple-dev-token')?.value || '').trim();
  saveIntegrations({ music: { appleDevToken: val } });
  renderMusicStudioUI();
  toastFn(val ? '🍎 Apple Music Developer-Token gespeichert!' : 'Apple Token entfernt.');
}

function loadMusicKitScript() {
  return new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && window.MusicKit) return resolve(window.MusicKit);
    if (typeof document === 'undefined') return reject(new Error('Kein Browser'));
    const s = document.createElement('script');
    s.src = 'https://js-cdn.music.apple.com/musickit/v3/musickit.js';
    s.async = true;
    s.onload = () => resolve(window.MusicKit);
    s.onerror = () => reject(new Error('MusicKit SDK konnte nicht geladen werden'));
    document.head.appendChild(s);
  });
}

function syncAppleNowPlaying() {
  const item = appleMusicInstance?.nowPlayingItem;
  if (!item) return;
  stopFocusBeat();
  playbackState.active = true;
  playbackState.widgetPinned = true;
  playbackState.source = 'apple';
  playbackState.playing = Boolean(appleMusicInstance?.isPlaying);
  playbackState.title = item.title || 'Apple Music';
  playbackState.artist = item.artistName || 'Apple Music';
  playbackState.artworkUrl = item.artworkURL ? item.artworkURL.replace('{w}', '240').replace('{h}', '240') : '';
  playbackState.badge = '🍎';
  playbackState.accent = '#FA243C';
  playbackState.positionSec = Math.floor(appleMusicInstance?.currentPlaybackTime || 0);
  playbackState.durationSec = Math.floor(appleMusicInstance?.currentPlaybackDuration || 0);
  updateMediaSession();
  renderMusicWidgets();
}

export async function connectAppleMusicKit() {
  const inputVal = String(document.getElementById('apple-dev-token')?.value || '').trim();
  if (inputVal) saveIntegrations({ music: { appleDevToken: inputVal } });
  const devToken = integrations.music?.appleDevToken || '';
  if (!devToken) {
    switchAudioMode('connect');
    toastFn('Bitte zuerst einen Apple MusicKit Developer-Token eintragen.');
    return;
  }
  try {
    const MK = await loadMusicKitScript();
    appleMusicInstance = await MK.configure({
      developerToken: devToken,
      app: { name: 'APEX LIFE', build: '18.0' }
    });
    const userToken = await appleMusicInstance.authorize();
    saveIntegrations({ music: { appleUserToken: userToken || 'authorized' } });
    appleMusicInstance.addEventListener?.('nowPlayingItemDidChange', syncAppleNowPlaying);
    appleMusicInstance.addEventListener?.('playbackStateDidChange', syncAppleNowPlaying);
    syncAppleNowPlaying();
    renderMusicStudioUI();
    toastFn('🍎 Apple Music erfolgreich verbunden!');
  } catch (err) {
    toastFn(`Apple MusicKit Fehler: ${err.message || err}`);
  }
}

export async function disconnectAppleMusic() {
  try { await appleMusicInstance?.unauthorize?.(); } catch {}
  appleMusicInstance = null;
  saveIntegrations({ music: { appleUserToken: '' } });
  if (playbackState.source === 'apple') {
    playbackState.playing = false;
    playbackState.active = false;
    playbackState.widgetPinned = false;
  }
  renderMusicStudioUI();
  renderMusicWidgets();
  toastFn('Apple Music getrennt.');
}

// ==========================================
// 6. UNIFIED TRANSPORT, VOLUME & AUTO-DUCK
// ==========================================
export async function musicTogglePlay() {
  if (playbackState.source === 'embed') {
    openMusicStudioFromWidget();
    return;
  }
  if (playbackState.source === 'spotify' && integrations.music?.spotifyAccessToken) {
    try {
      if (spotifySdkPlayer?.togglePlay) {
        await spotifySdkPlayer.togglePlay();
      } else {
        await spotifyApiFetch(playbackState.playing ? '/me/player/pause' : '/me/player/play', { method: 'PUT' });
      }
      playbackState.playing = !playbackState.playing;
      renderMusicWidgets();
      setTimeout(pollSpotifyPlayer, 500);
    } catch {
      toastFn('Öffne Spotify auf einem Gerät oder starte den In-App Player.');
    }
    return;
  }
  if (playbackState.source === 'apple' && appleMusicInstance) {
    try {
      if (playbackState.playing) await appleMusicInstance.pause();
      else await appleMusicInstance.play();
      syncAppleNowPlaying();
    } catch {}
    return;
  }
  if (playbackState.source === 'mp3' && mp3Tracks[playbackState.trackIdx]) {
    if (playbackState.playing) {
      mp3Player.pause();
      playbackState.playing = false;
    } else {
      mp3Player.play().catch(() => {});
      playbackState.playing = true;
    }
    updateMediaSession();
    renderMp3List();
    renderMusicWidgets();
    return;
  }
  // Default: Offline Focus Beat!
  if (playbackState.playing && playbackState.source === 'synth') {
    stopFocusBeat();
    playbackState.playing = false;
    updateMediaSession();
    renderMusicWidgets();
    renderFocusBeatsList();
  } else {
    playFocusBeat(activeBeatId);
  }
}

export async function musicNextTrack() {
  if (playbackState.source === 'spotify' && integrations.music?.spotifyAccessToken) {
    try {
      await spotifyApiFetch('/me/player/next', { method: 'POST' });
      setTimeout(pollSpotifyPlayer, 500);
    } catch {}
    return;
  }
  if (playbackState.source === 'apple' && appleMusicInstance) {
    try { await appleMusicInstance.skipToNextItem(); syncAppleNowPlaying(); } catch {}
    return;
  }
  if (playbackState.source === 'mp3' && mp3Tracks.length > 0) {
    playMp3Track((playbackState.trackIdx + 1) % mp3Tracks.length);
    return;
  }
  const nextIdx = (FOCUS_BEATS.findIndex((b) => b.id === activeBeatId) + 1) % FOCUS_BEATS.length;
  playFocusBeat(FOCUS_BEATS[nextIdx].id);
}

export async function musicPrevTrack() {
  if (playbackState.source === 'spotify' && integrations.music?.spotifyAccessToken) {
    try {
      await spotifyApiFetch('/me/player/previous', { method: 'POST' });
      setTimeout(pollSpotifyPlayer, 500);
    } catch {}
    return;
  }
  if (playbackState.source === 'apple' && appleMusicInstance) {
    try { await appleMusicInstance.skipToPreviousItem(); syncAppleNowPlaying(); } catch {}
    return;
  }
  if (playbackState.source === 'mp3' && mp3Tracks.length > 0) {
    playMp3Track((playbackState.trackIdx - 1 + mp3Tracks.length) % mp3Tracks.length);
    return;
  }
  const prevIdx = (FOCUS_BEATS.findIndex((b) => b.id === activeBeatId) - 1 + FOCUS_BEATS.length) % FOCUS_BEATS.length;
  playFocusBeat(FOCUS_BEATS[prevIdx].id);
}

export function musicSetVolume(val0to100) {
  const v = Math.max(0, Math.min(1, Number(val0to100) / 100));
  playbackState.volume = Number.isFinite(v) ? v : 0.8;
  saveIntegrations({ music: { preferredVolume: playbackState.volume } });
  applyVolumeToActiveSource(playbackState.volume);
  const lbl = document.getElementById('mwp-vol-val');
  if (lbl) lbl.textContent = `${Math.round(playbackState.volume * 100)}%`;
  const slider = document.getElementById('mwp-volume');
  if (slider) slider.value = String(Math.round(playbackState.volume * 100));
}

function applyVolumeToActiveSource(vol) {
  const safeVol = Math.max(0, Math.min(1, Number(vol) || 0));
  if (audioCtx && masterGain) {
    masterGain.gain.setTargetAtTime(getEffectiveSynthGain(safeVol), audioCtx.currentTime, 0.08);
  }
  try { mp3Player.volume = safeVol; } catch {}
  try { spotifySdkPlayer?.setVolume?.(safeVol); } catch {}
  if (appleMusicInstance && typeof appleMusicInstance.volume === 'number') {
    try { appleMusicInstance.volume = safeVol; } catch {}
  }
}

export function duckMusicForRestCue(durationMs = 2400) {
  if (state.settings?.focusModules?.audioDuckOnRest === false) return;
  if (!playbackState.playing) return;
  if (preDuckVolume === null) preDuckVolume = playbackState.volume;
  playbackState.ducked = true;
  applyVolumeToActiveSource(preDuckVolume * 0.22);
  if (duckRestoreTimer) clearTimeout(duckRestoreTimer);
  duckRestoreTimer = setTimeout(() => {
    const restore = preDuckVolume !== null ? preDuckVolume : playbackState.volume;
    preDuckVolume = null;
    playbackState.ducked = false;
    applyVolumeToActiveSource(restore);
  }, durationMs);
}

// ==========================================
// 7. WIDGET POP-UPS & STUDIO RENDERERS
// ==========================================
export function toggleMusicWidgetPopup(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !playbackState.popupOpen;
  playbackState.popupOpen = next;
  if (next) {
    playbackState.active = true;
    playbackState.widgetPinned = true;
  }
  const popup = document.getElementById('music-widget-popup');
  if (popup) popup.classList.toggle('hidden', !next);
  renderMusicWidgets();
}

export function dismissMusicWidget() {
  stopFocusBeat();
  try { mp3Player.pause(); } catch {}
  playbackState.playing = false;
  playbackState.active = false;
  playbackState.widgetPinned = false;
  playbackState.popupOpen = false;
  document.getElementById('music-widget-popup')?.classList.add('hidden');
  renderMusicWidgets();
  renderFocusBeatsList();
}

export function openMusicStudioFromWidget() {
  toggleMusicWidgetPopup(false);
  if (playbackState.source === 'embed') {
    switchAudioMode(playbackState.embedService || 'spotify');
  } else if (playbackState.source === 'spotify') {
    switchAudioMode('spotify');
  } else if (playbackState.source === 'apple') {
    switchAudioMode('apple');
  } else {
    switchAudioMode('mp3');
  }
  switchTabFn('audio');
}

export function openFocusFromMusicWidget() {
  toggleMusicWidgetPopup(false);
  if (hasActiveWorkoutFn()) {
    openFocusModeFn();
  } else {
    switchTabFn('training');
    toastFn('Starte ein Workout, um den Musik-Fokus-Modus zu nutzen!');
  }
}

function updateProgressOnlyDOM() {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  const pct = playbackState.durationSec > 0
    ? Math.min(100, Math.round((playbackState.positionSec / playbackState.durationSec) * 100))
    : playbackState.playing ? ((playbackState.positionSec * 4) % 100) : 0;
  const bar = document.getElementById('mwp-progress-bar');
  if (bar) bar.style.width = `${pct}%`;
  const cur = document.getElementById('mwp-time-cur');
  if (cur) cur.textContent = formatSec(playbackState.positionSec);
  const dur = document.getElementById('mwp-time-dur');
  if (dur) dur.textContent = playbackState.durationSec > 0 ? formatSec(playbackState.durationSec) : 'LIVE';
}

function renderArtworkHtml(sizeCls = 'w-9 h-9 rounded-full') {
  if (playbackState.artworkUrl) {
    return `<img src="${escapeAttr(playbackState.artworkUrl)}" alt="" class="${sizeCls} object-cover border border-white/20 shrink-0">`;
  }
  return `<div class="${sizeCls} flex items-center justify-center text-base shrink-0 border border-white/15" style="background:${escapeAttr(playbackState.accent || '#6366F1')}33">${escapeHtml(playbackState.badge || '🎵')}</div>`;
}

export function renderMusicWidgets() {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;

  // 1) Floating Rounded Pill above bottom nav
  const pill = document.getElementById('floating-music-widget');
  if (pill) {
    const showPill = (playbackState.active || playbackState.widgetPinned) && !focusModeOpen;
    pill.classList.toggle('hidden', !showPill);
    pill.classList.toggle('music-playing', Boolean(playbackState.playing));
  }
  const fmwArt = document.getElementById('fmw-art');
  if (fmwArt) fmwArt.innerHTML = renderArtworkHtml('w-8 h-8 rounded-full');
  const fmwEq = document.getElementById('fmw-eq');
  if (fmwEq) fmwEq.classList.toggle('eq-paused', !playbackState.playing);
  const fmwTitle = document.getElementById('fmw-title');
  if (fmwTitle) fmwTitle.textContent = playbackState.title || 'APEX Audio';
  const fmwArtist = document.getElementById('fmw-artist');
  if (fmwArtist) fmwArtist.textContent = playbackState.artist || 'Tippen für Widget';
  const fmwPlay = document.getElementById('fmw-play-btn');
  if (fmwPlay) fmwPlay.textContent = playbackState.playing ? '⏸' : '▶';

  // 2) Expanded Rounded Pop-up Deck
  const srcLabels = {
    synth: '⚡ OFFLINE BEAT',
    mp3: '🎧 LOKALE MP3',
    spotify: '💚 SPOTIFY LIVE',
    apple: '🍎 APPLE MUSIC',
    embed: playbackState.embedService === 'apple' ? '🍎 APPLE DECK' : '💚 SPOTIFY DECK'
  };
  const mwpSrc = document.getElementById('mwp-source-badge');
  if (mwpSrc) mwpSrc.textContent = srcLabels[playbackState.source] || '🎵 AUDIO';
  const mwpArt = document.getElementById('mwp-art');
  if (mwpArt) mwpArt.innerHTML = renderArtworkHtml('w-12 h-12 rounded-2xl');
  const mwpTitle = document.getElementById('mwp-title');
  if (mwpTitle) mwpTitle.textContent = playbackState.title || 'APEX Audio Studio';
  const mwpArtist = document.getElementById('mwp-artist');
  if (mwpArtist) mwpArtist.textContent = playbackState.artist || 'Wähle einen Beat oder verbinde Spotify / Apple';
  const mwpPlay = document.getElementById('mwp-play-btn');
  if (mwpPlay) mwpPlay.textContent = playbackState.playing ? '⏸' : '▶';
  const mwpVol = document.getElementById('mwp-volume');
  if (mwpVol) mwpVol.value = String(Math.round(playbackState.volume * 100));
  const mwpVolVal = document.getElementById('mwp-vol-val');
  if (mwpVolVal) mwpVolVal.textContent = `${Math.round(playbackState.volume * 100)}%`;
  updateProgressOnlyDOM();

  // 3) Docked Rounded Widget inside Focus Mode (nur wenn im Fokus-Menü aktiviert!)
  const fmBox = document.getElementById('fm-music-widget');
  if (fmBox) {
    const musicModOn = state.settings?.focusModules?.musicWidget === true;
    if (!musicModOn) {
      fmBox.classList.add('hidden');
      fmBox.innerHTML = '';
    } else if (!playbackState.active && !playbackState.widgetPinned) {
      fmBox.classList.remove('hidden');
      fmBox.innerHTML = `<div class="music-widget-glass rounded-[24px] p-2.5 flex items-center justify-between gap-2">
        <button type="button" onclick="playFocusBeat('pr_pulse')" class="flex items-center gap-2 min-w-0 text-left flex-1">
          <span class="w-8 h-8 rounded-full accent-bg flex items-center justify-center text-sm shrink-0">🎵</span>
          <div class="min-w-0">
            <div class="text-[11px] font-black truncate">Musik-Fokus starten</div>
            <div class="text-[9px] text-white/65 truncate">140 BPM Beat • Spotify • Apple</div>
          </div>
        </button>
        <div class="flex gap-1 shrink-0">
          <button type="button" onclick="playFocusBeat('pr_pulse')" class="px-2.5 py-1.5 rounded-full accent-bg text-[10px] font-black">▶ Beat</button>
          <button type="button" onclick="toggleMusicWidgetPopup(true)" class="w-7 h-7 rounded-full bg-white/10 text-[11px] font-bold" title="Player öffnen">🎛️</button>
        </div>
      </div>`;
    } else {
      fmBox.innerHTML = `<div class="music-widget-glass ${playbackState.playing ? 'music-playing' : ''} rounded-[24px] p-2.5 flex items-center justify-between gap-2">
        <button type="button" onclick="toggleMusicWidgetPopup(true)" class="flex items-center gap-2 min-w-0 flex-1 text-left">
          ${renderArtworkHtml('w-9 h-9 rounded-full')}
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <span class="eq-bars ${playbackState.playing ? '' : 'eq-paused'} shrink-0"><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span></span>
              <span class="text-[11px] font-black truncate">${escapeHtml(playbackState.title)}</span>
            </div>
            <div class="text-[9px] text-white/65 truncate">${escapeHtml(playbackState.artist)}</div>
          </div>
        </button>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" onclick="musicPrevTrack()" aria-label="Vorheriger Track" class="w-7 h-7 rounded-full bg-white/10 text-[11px]">⏮</button>
          <button type="button" onclick="musicTogglePlay()" aria-label="Play oder Pause" class="w-8 h-8 rounded-full accent-bg text-xs font-black">${playbackState.playing ? '⏸' : '▶'}</button>
          <button type="button" onclick="musicNextTrack()" aria-label="Nächster Track" class="w-7 h-7 rounded-full bg-white/10 text-[11px]">⏭</button>
        </div>
      </div>`;
    }
  }
}

export function renderFocusBeatsList() {
  const box = document.getElementById('music-beats-list');
  if (!box) return;
  box.innerHTML = FOCUS_BEATS.map((b) => {
    const isPlayingThis = playbackState.source === 'synth' && activeBeatId === b.id && playbackState.playing;
    return `<button type="button" onclick="playFocusBeat('${escapeAttr(b.id)}')" class="w-full p-3 rounded-[22px] border text-left flex items-center justify-between gap-2.5 transition ${isPlayingThis ? 'accent-bg border-transparent shadow-lg' : 'surface-soft'}">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-10 h-10 rounded-2xl flex items-center justify-center text-lg shrink-0 border border-white/15" style="background:${escapeAttr(b.accent)}30">${b.badge}</span>
        <div class="min-w-0">
          <div class="text-xs font-black truncate">${escapeHtml(b.title)}</div>
          <div class="text-[10px] ${isPlayingThis ? 'opacity-90' : 'text-muted'} truncate">${escapeHtml(b.desc)}</div>
        </div>
      </div>
      <span class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${isPlayingThis ? 'bg-white/25' : 'surface-card border'}">${isPlayingThis ? '⏸' : '▶'}</span>
    </button>`;
  }).join('');
}

export function renderMusicStudioUI() {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  const spConnected = Boolean(integrations.music?.spotifyAccessToken);
  const apConnected = Boolean(integrations.music?.appleUserToken);

  const spBadge = document.getElementById('music-spotify-badge');
  if (spBadge) {
    spBadge.textContent = spConnected ? `💚 ${integrations.music?.spotifyUserName || 'Spotify Live'}` : 'Spotify Embed';
    spBadge.className = spConnected
      ? 'px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[9px] font-extrabold'
      : 'px-2 py-0.5 rounded-full surface-soft text-muted text-[9px] font-bold';
  }
  const apBadge = document.getElementById('music-apple-badge');
  if (apBadge) {
    apBadge.textContent = apConnected ? '🍎 Apple Live' : 'Apple Embed';
    apBadge.className = apConnected
      ? 'px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[9px] font-extrabold'
      : 'px-2 py-0.5 rounded-full surface-soft text-muted text-[9px] font-bold';
  }

  const spClientIn = document.getElementById('spotify-client-id');
  if (spClientIn && !spClientIn.value && integrations.music?.spotifyClientId) {
    spClientIn.value = integrations.music.spotifyClientId;
  }
  const spRedirect = document.getElementById('spotify-redirect-uri');
  if (spRedirect) spRedirect.value = getSpotifyRedirectUri();

  const apTokIn = document.getElementById('apple-dev-token');
  if (apTokIn && !apTokIn.value && integrations.music?.appleDevToken) {
    apTokIn.value = integrations.music.appleDevToken;
  }

  renderFocusBeatsList();
  renderMp3List();
  renderMusicWidgets();
}

export function isApexAudioPlaying() {
  return Boolean(playbackState?.playing);
}
