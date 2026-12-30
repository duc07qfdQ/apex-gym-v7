import { saveState, state } from '../state/store.js';
import { escapeAttr, escapeHtml, formatLocalDateKey, getTodayKey, parseDateKey } from '../utils/helpers.js';
import { buildProfileArtworkSvg } from './social.js';

export const CHALLENGE_MODES = {
  volume_7d: { id: 'volume_7d', label: 'Volumen (7T)', icon: '🏋️', unit: 'kg', desc: 'Wer bewegt in 7 Tagen das meiste Gewicht?' },
  workouts_7d: { id: 'workouts_7d', label: 'Workouts (7T)', icon: '🔥', unit: 'Sessions', desc: 'Wer zieht in 7 Tagen die meisten Workouts durch?' },
  streak: { id: 'streak', label: 'Streak-Duell', icon: '⚡', unit: 'Tage', desc: 'Wer hält die längste Trainings-Serie?' },
  arcade: { id: 'arcade', label: 'IRON RUSH', icon: '🎮', unit: 'Pkt', desc: 'Wer knackt den höheren Arcade-Rekord?' }
};

let toastFn = () => {};
let openDuelsTabFn = () => {};
let selectedMode = 'volume_7d';

export function configureChallenges({ showToast, openDuelsTab } = {}) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof openDuelsTab === 'function') openDuelsTabFn = openDuelsTab;
}

function utf8ToBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUtf8(b64url) {
  const norm = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '==='.slice((norm.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function addDaysKey(baseKey, deltaDays) {
  const dt = parseDateKey(baseKey);
  dt.setDate(dt.getDate() + deltaDays);
  return formatLocalDateKey(dt);
}

export function computeMyChallengeScore(ch) {
  if (!ch) return 0;
  const start = ch.startDate || getTodayKey();
  const end = ch.endDate || addDaysKey(start, 7);
  if (ch.mode === 'volume_7d') {
    return Math.round((state.workoutHistory || [])
      .filter((w) => w && w.date >= start && w.date <= end)
      .reduce((s, w) => s + (Number(w.volume) || 0), 0));
  }
  if (ch.mode === 'workouts_7d') {
    return (state.workoutHistory || [])
      .filter((w) => w && w.date >= start && w.date <= end).length;
  }
  if (ch.mode === 'streak') {
    return Number(state.streak) || 0;
  }
  if (ch.mode === 'arcade') {
    return Number(state.flappyHighScore) || 0;
  }
  return 0;
}

export function encodeChallengeCode(ch) {
  const myName = (state.profile?.name && String(state.profile.name).trim() && state.profile.name !== 'Du')
    ? String(state.profile.name).trim().slice(0, 28)
    : 'Dein Buddy';
  const payload = {
    id: String(ch.id || 'ch_' + Date.now()),
    m: CHALLENGE_MODES[ch.mode] ? ch.mode : 'volume_7d',
    s: ch.startDate || getTodayKey(),
    e: ch.endDate || addDaysKey(getTodayKey(), 7),
    p: myName,
    sc: computeMyChallengeScore(ch),
    tn: String(ch.taunt || '').slice(0, 60)
  };
  return 'APEXCH1:' + utf8ToBase64Url(JSON.stringify(payload));
}

export function decodeChallengeCode(raw) {
  let input = String(raw || '').trim();
  if (!input) throw new Error('Leerer Challenge-Code');
  if (input.includes('challenge=')) {
    try {
      const url = new URL(input);
      input = url.searchParams.get('challenge') || input;
    } catch {
      const m = input.match(/[?&]challenge=([^&#]+)/);
      if (m) input = decodeURIComponent(m[1]);
    }
  }
  if (!input.startsWith('APEXCH1:')) throw new Error('Ungültiges Format (muss mit APEXCH1: beginnen)');
  const parsed = JSON.parse(base64UrlToUtf8(input.slice(8)));
  if (!parsed || !parsed.id || !CHALLENGE_MODES[parsed.m]) {
    throw new Error('Challenge-Daten unvollständig');
  }
  return {
    id: String(parsed.id),
    mode: parsed.m,
    startDate: String(parsed.s || getTodayKey()),
    endDate: String(parsed.e || addDaysKey(getTodayKey(), 7)),
    opponentName: String(parsed.p || 'Gym-Buddy').slice(0, 28),
    opponentScore: Math.max(0, Number(parsed.sc) || 0),
    taunt: String(parsed.tn || '').slice(0, 60)
  };
}

export function importChallengeCode(raw) {
  const decoded = decodeChallengeCode(raw);
  if (!Array.isArray(state.challenges)) state.challenges = [];
  const today = getTodayKey();
  const idx = state.challenges.findIndex((c) => c && c.id === decoded.id);
  if (idx !== -1) {
    state.challenges[idx] = {
      ...state.challenges[idx],
      opponentName: decoded.opponentName,
      opponentScore: decoded.opponentScore,
      opponentUpdatedAt: today,
      taunt: decoded.taunt || state.challenges[idx].taunt
    };
    saveState();
    renderChallengesPanel();
    return { status: 'updated', challenge: state.challenges[idx] };
  }
  const ch = {
    id: decoded.id,
    mode: decoded.mode,
    startDate: decoded.startDate,
    endDate: decoded.endDate,
    opponentName: decoded.opponentName,
    opponentScore: decoded.opponentScore,
    opponentUpdatedAt: today,
    taunt: decoded.taunt,
    palette: ['#F97316', '#EF4444', '#FACC15'],
    isDemo: false
  };
  state.challenges.unshift(ch);
  saveState();
  renderChallengesPanel();
  return { status: 'created', challenge: ch };
}

export function importChallengeFromUrl() {
  if (typeof window === 'undefined' || !window.location?.search) return false;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('challenge');
  if (!raw) return false;
  try {
    const res = importChallengeCode(raw);
    openDuelsTabFn();
    toastFn(res.status === 'updated'
      ? `🔄 Duell-Stand mit ${res.challenge.opponentName} aktualisiert!`
      : `🥊 Herausforderung von ${res.challenge.opponentName} angenommen!`);
    params.delete('challenge');
    const clean = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}${window.location.hash}`;
    window.history?.replaceState?.({}, '', clean);
    return true;
  } catch {
    return false;
  }
}

export function selectChallengeMode(mode) {
  if (CHALLENGE_MODES[mode]) selectedMode = mode;
  renderChallengesPanel();
}

function buildShareUrl(code) {
  return typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}?challenge=${encodeURIComponent(code)}`
    : `?challenge=${encodeURIComponent(code)}`;
}

export async function createChallenge() {
  const oppInput = document.getElementById('ch-opponent-input');
  const tauntInput = document.getElementById('ch-taunt-input');
  const oppName = String(oppInput?.value || '').trim() || 'Gym-Buddy';
  const taunt = String(tauntInput?.value || '').trim();
  const start = getTodayKey();
  const ch = {
    id: 'ch_' + Date.now(),
    mode: selectedMode,
    startDate: start,
    endDate: addDaysKey(start, 7),
    opponentName: oppName.slice(0, 28),
    opponentScore: 0,
    opponentUpdatedAt: null,
    taunt,
    palette: ['#0EA5E9', '#6366F1', '#22D3EE'],
    isDemo: false
  };
  if (!Array.isArray(state.challenges)) state.challenges = [];
  state.challenges.unshift(ch);
  saveState();
  renderChallengesPanel();
  if (oppInput) oppInput.value = '';
  if (tauntInput) tauntInput.value = '';

  const code = encodeChallengeCode(ch);
  const url = buildShareUrl(code);
  try {
    await navigator.clipboard.writeText(url);
    toastFn(`🥊 Duell gestartet! Challenge-Link kopiert.`);
  } catch {
    toastFn(`🥊 Duell gestartet – tippe auf „Teilen“ zum Versenden!`);
  }
  return ch;
}

export function createDemoRivalChallenge() {
  if (!Array.isArray(state.challenges)) state.challenges = [];
  const start = addDaysKey(getTodayKey(), -2);
  const end = addDaysKey(getTodayKey(), 5);
  const myVol = computeMyChallengeScore({ mode: 'volume_7d', startDate: start, endDate: end });
  const rivalScore = Math.max(1850, Math.round((myVol > 0 ? myVol * 1.08 : 2400) / 50) * 50);
  const ch = {
    id: 'demo_rival_lukas',
    mode: 'volume_7d',
    startDate: start,
    endDate: end,
    opponentName: 'Lukas (McFIT)',
    opponentScore: rivalScore,
    opponentUpdatedAt: getTodayKey(),
    taunt: 'Holst du mich diese Woche noch ein? 💪',
    palette: ['#F97316', '#EF4444', '#F59E0B'],
    isDemo: true
  };
  state.challenges = [ch, ...state.challenges.filter((c) => c.id !== 'demo_rival_lukas')];
  saveState();
  renderChallengesPanel();
  toastFn('🥊 Demo-Duell gegen Lukas gestartet!');
  return ch;
}

export async function shareChallengeById(id) {
  const ch = (state.challenges || []).find((c) => c.id === id);
  if (!ch) return;
  const meta = CHALLENGE_MODES[ch.mode] || CHALLENGE_MODES.volume_7d;
  const myScore = computeMyChallengeScore(ch);
  const code = encodeChallengeCode(ch);
  const url = buildShareUrl(code);
  const msg = `🥊 1-vs-1 Challenge in APEX LIFE: ${meta.label}! Ich stehe aktuell bei ${myScore.toLocaleString('de-DE')} ${meta.unit}. Schlägst du mich?\n${url}`;
  try {
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title: `APEX LIFE Duell: ${meta.label}`, text: msg, url });
      return;
    }
  } catch {}
  try {
    await navigator.clipboard.writeText(msg);
    toastFn('📤 Duell-Link & Stand kopiert – ab in WhatsApp!');
  } catch {
    toastFn('Link konnte nicht kopiert werden.');
  }
}

export async function copyChallengeCodeById(id) {
  const ch = (state.challenges || []).find((c) => c.id === id);
  if (!ch) return;
  const code = encodeChallengeCode(ch);
  try {
    await navigator.clipboard.writeText(code);
    toastFn('📋 Sync-Code kopiert (APEXCH1:...)!');
  } catch {
    toastFn('Bitte Code manuell teilen.');
  }
}

export function importChallengeFromInput() {
  const inp = document.getElementById('ch-import-input');
  const raw = inp?.value || '';
  try {
    const res = importChallengeCode(raw);
    if (inp) inp.value = '';
    toastFn(res.status === 'updated'
      ? `🔄 Duell-Stand mit ${res.challenge.opponentName} aktualisiert!`
      : `🥊 Challenge von ${res.challenge.opponentName} hinzugefügt!`);
  } catch (err) {
    toastFn(`Import-Fehler: ${err.message || 'Ungültiger Code'}`);
  }
}

export function deleteChallengeById(id) {
  state.challenges = (state.challenges || []).filter((c) => c.id !== id);
  saveState();
  renderChallengesPanel();
  toastFn('Duell entfernt.');
}

function daysRemaining(endDate) {
  const todayMs = parseDateKey(getTodayKey()).getTime();
  const endMs = parseDateKey(endDate).getTime();
  const diff = Math.ceil((endMs - todayMs) / 86400000);
  return Math.max(0, diff);
}

export function renderChallengesPanel() {
  const box = document.getElementById('social-panel-duels');
  if (!box) return;
  const list = Array.isArray(state.challenges) ? state.challenges : [];
  const meName = (state.profile?.name && String(state.profile.name).trim()) ? String(state.profile.name).trim() : 'Du';

  const modePills = Object.values(CHALLENGE_MODES).map((m) => `
    <button type="button" onclick="selectChallengeMode('${escapeAttr(m.id)}')" class="p-2 rounded-2xl text-center text-[10px] font-extrabold border ${m.id === selectedMode ? 'accent-bg border-transparent' : 'surface-soft text-muted'}">
      <div class="text-sm">${m.icon}</div>
      <div class="truncate mt-0.5">${escapeHtml(m.label)}</div>
    </button>
  `).join('');

  const cardsHtml = list.length > 0
    ? list.map((ch) => {
      const meta = CHALLENGE_MODES[ch.mode] || CHALLENGE_MODES.volume_7d;
      const myScore = computeMyChallengeScore(ch);
      const oppScore = Number(ch.opponentScore) || 0;
      const total = myScore + oppScore;
      const myPct = total > 0 ? Math.max(12, Math.min(88, Math.round((myScore / total) * 100))) : 50;
      const leftDays = daysRemaining(ch.endDate);
      const statusText = myScore > oppScore
        ? `👑 Du führst (+${(myScore - oppScore).toLocaleString('de-DE')} ${meta.unit})`
        : myScore < oppScore
          ? `🔥 Rückstand: −${(oppScore - myScore).toLocaleString('de-DE')} ${meta.unit}`
          : '⚔️ Gleichstand!';
      const statusCls = myScore > oppScore ? 'text-emerald-500' : myScore < oppScore ? 'text-amber-500' : 'accent-text';

      return `<div class="surface-card p-3.5 rounded-[26px] border space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="px-2 py-0.5 rounded-full accent-bg text-[9px] font-black shrink-0">${meta.icon} ${escapeHtml(meta.label)}</span>
            <span class="text-[10px] font-mono text-muted truncate">${leftDays > 0 ? `Noch ${leftDays}T` : 'Beendet'}</span>
          </div>
          <button type="button" onclick="deleteChallengeById('${escapeAttr(ch.id)}')" aria-label="Duell löschen" class="text-[11px] text-muted hover:text-rose-400">✕</button>
        </div>

        <div class="grid grid-cols-3 items-center gap-2 text-center">
          <div class="flex flex-col items-center gap-1">
            <div class="w-12 h-12 rounded-full overflow-hidden ring-2 ring-indigo-500 shadow">${buildProfileArtworkSvg({ id: 'me', name: meName, palette: ['#4F46E5', '#6366F1', '#38BDF8'] }, true)}</div>
            <div class="text-[10px] font-extrabold truncate max-w-full">${escapeHtml(meName)}</div>
            <div class="text-xs font-mono font-black accent-text">${myScore.toLocaleString('de-DE')}</div>
          </div>
          <div class="space-y-0.5">
            <div class="text-lg font-black opacity-75">VS</div>
            <div class="text-[9px] font-bold text-muted">${escapeHtml(meta.unit)}</div>
          </div>
          <div class="flex flex-col items-center gap-1">
            <div class="w-12 h-12 rounded-full overflow-hidden ring-2 ring-amber-400 shadow">${buildProfileArtworkSvg({ id: ch.id, name: ch.opponentName, palette: ch.palette || ['#F97316', '#EF4444'] }, true)}</div>
            <div class="text-[10px] font-extrabold truncate max-w-full">${escapeHtml(ch.opponentName)}</div>
            <div class="text-xs font-mono font-black text-amber-500">${oppScore.toLocaleString('de-DE')}</div>
          </div>
        </div>

        <div class="space-y-1">
          <div class="w-full h-2.5 rounded-full overflow-hidden bg-amber-500/35 flex">
            <div class="h-full bg-indigo-500 transition-all duration-500" style="width:${myPct}%"></div>
          </div>
          <div class="text-[10px] font-extrabold text-center ${statusCls}">${escapeHtml(statusText)}</div>
          ${ch.taunt ? `<div class="text-[10px] text-center text-muted italic">„${escapeHtml(ch.taunt)}“</div>` : ''}
        </div>

        <div class="grid grid-cols-2 gap-1.5 text-[10px] font-extrabold">
          <button type="button" onclick="shareChallengeById('${escapeAttr(ch.id)}')" class="py-1.5 rounded-full accent-bg">📤 Stand teilen</button>
          <button type="button" onclick="copyChallengeCodeById('${escapeAttr(ch.id)}')" class="py-1.5 rounded-full surface-soft border">🔄 Sync-Code</button>
        </div>
      </div>`;
    }).join('')
    : `<div class="surface-soft p-4 rounded-2xl text-center space-y-2">
        <div class="text-2xl">🥊</div>
        <div class="text-xs font-extrabold">Noch keine aktiven Duelle</div>
        <div class="text-[10px] text-muted">Starte ein 7-Tage-Battle gegen deinen Gym-Buddy oder teste sofort gegen unseren Demo-Rivalen!</div>
        <button type="button" onclick="createDemoRivalChallenge()" class="px-4 py-1.5 rounded-full accent-bg text-[10px] font-extrabold">🤖 Gegen Gym-Rival testen</button>
      </div>`;

  box.innerHTML = `
    <div class="surface-card p-4 rounded-[28px] border space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="text-[10px] font-bold uppercase tracking-wider text-muted">1-vs-1 Battles</div>
          <h3 class="text-sm font-black">🥊 Freunde-Challenge starten</h3>
        </div>
        <span class="px-2 py-0.5 rounded-full surface-soft text-[9px] font-bold accent-text">Ohne Account</span>
      </div>
      <div class="grid grid-cols-4 gap-1.5">${modePills}</div>
      <div class="grid grid-cols-2 gap-1.5">
        <input type="text" id="ch-opponent-input" placeholder="Gegner-Name (z.B. Max)" aria-label="Gegner-Name" class="input-field rounded-full px-3 py-1.5 text-xs border">
        <input type="text" id="ch-taunt-input" placeholder="Kampfansage (optional)" aria-label="Kampfansage" class="input-field rounded-full px-3 py-1.5 text-xs border">
      </div>
      <button type="button" onclick="createChallenge()" class="w-full py-2.5 rounded-full accent-bg text-xs font-extrabold">⚔️ 7-Tage-Duell starten & Link kopieren</button>
    </div>

    <div class="space-y-2.5">${cardsHtml}</div>

    <div class="surface-card p-3.5 rounded-[24px] border space-y-2">
      <div class="text-[10px] font-bold uppercase text-muted">Challenge-Link oder Sync-Code einfügen</div>
      <div class="flex gap-1.5">
        <input type="text" id="ch-import-input" placeholder="APEXCH1:... oder ?challenge=..." aria-label="Challenge-Code" class="input-field flex-1 rounded-full px-3 py-1.5 text-[10px] font-mono border">
        <button type="button" onclick="importChallengeFromInput()" class="px-3.5 py-1.5 rounded-full surface-soft border text-[10px] font-extrabold accent-text shrink-0">Sync</button>
      </div>
    </div>
  `;
}
