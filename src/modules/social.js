import { BUDDY_PROFILES, DEMO_LEAGUE_PLAYERS } from '../data/catalog.js';
import { saveState, state } from '../state/store.js';
import { escapeAttr, escapeHtml, formatVolume, vibrate } from '../utils/helpers.js';
import { closeModal, openModal } from './modals.js';

let toastFn = () => {};
let cloudSocialProvider = null;
let onDuelsTabOpenCb = () => {};
let onLiveTabOpenCb = () => {};

let buddyMode = 'buddy';
let buddyIdx = 0;
let activeMatchId = null;
let lastPopupMatchId = null;
let cloudLeaderboard = null;
let cloudBuddies = { buddy: null, date: null };

export function configureSocial({ showToast, cloudProvider, onDuelsTabOpen, onLiveTabOpen }) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (cloudProvider) cloudSocialProvider = cloudProvider;
  if (typeof onDuelsTabOpen === 'function') onDuelsTabOpenCb = onDuelsTabOpen;
  if (typeof onLiveTabOpen === 'function') onLiveTabOpenCb = onLiveTabOpen;
}

export function setCloudSocialData({ leaderboard, buddies } = {}) {
  if (Array.isArray(leaderboard) && leaderboard.length) cloudLeaderboard = leaderboard;
  if (buddies && typeof buddies === 'object') cloudBuddies = buddies;
}

export async function refreshCloudSocial() {
  if (!cloudSocialProvider?.isConnected?.()) return;
  try {
    const data = await cloudSocialProvider.fetchSocialData();
    if (data) {
      setCloudSocialData(data);
      renderBuddyCard();
      renderLeague();
    }
  } catch (e) {}
}

function getActiveBuddyList() {
  const cloudList = cloudBuddies?.[buddyMode];
  if (Array.isArray(cloudList) && cloudList.length > 0) return cloudList;
  return BUDDY_PROFILES[buddyMode];
}

function getCurrentBuddy() {
  const list = getActiveBuddyList();
  return list[buddyIdx % list.length];
}

function formatBuddyDisplayName(b) {
  if (!b) return 'Athlet';
  const raw = String(b.name || 'Athlet');
  if (raw.includes(',') || !b.age) return raw;
  return `${raw}, ${b.age}`;
}

export function buildProfileArtworkSvg(profile = {}, compact = false) {
  const pal = Array.isArray(profile.palette) && profile.palette.length >= 2
    ? profile.palette
    : ['#4F46E5', '#7C3AED', '#06B6D4'];
  const c1 = pal[0];
  const c2 = pal[1];
  const c3 = pal[2] || c1;
  const uid = String(profile.id || profile.name || 'av').replace(/[^a-zA-Z0-9]/g, '').slice(0, 10) + (compact ? 's' : 'l');
  const style = profile.avatarStyle || 'barbell';
  const iconMap = {
    barbell: `<rect x="46" y="76" width="108" height="8" rx="4" fill="#F8FAFC" opacity="0.9"/><rect x="34" y="60" width="14" height="40" rx="4" fill="${c3}" stroke="#FFF" stroke-opacity="0.35"/><rect x="22" y="66" width="11" height="28" rx="3" fill="#E2E8F0"/><rect x="152" y="60" width="14" height="40" rx="4" fill="${c3}" stroke="#FFF" stroke-opacity="0.35"/><rect x="167" y="66" width="11" height="28" rx="3" fill="#E2E8F0"/>`,
    pullup: `<rect x="32" y="28" width="136" height="8" rx="4" fill="#F8FAFC" opacity="0.85"/><path d="M62 36 L72 78 M138 36 L128 78" stroke="#E2E8F0" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="64" r="15" fill="#F8FAFC" opacity="0.92"/><path d="M72 86 C86 76,114 76,128 86 L122 132 L78 132 Z" fill="${c3}" opacity="0.88"/>`,
    squat: `<circle cx="100" cy="54" r="15" fill="#F8FAFC" opacity="0.92"/><rect x="40" y="69" width="120" height="7" rx="3.5" fill="#E2E8F0"/><rect x="28" y="55" width="13" height="35" rx="3.5" fill="${c3}"/><rect x="159" y="55" width="13" height="35" rx="3.5" fill="${c3}"/><path d="M76 80 L124 80 L132 132 L106 132 L100 102 L94 132 L68 132 Z" fill="#FFF" fill-opacity="0.22"/>`,
    glutes: `<circle cx="100" cy="50" r="15" fill="#F8FAFC" opacity="0.92"/><path d="M64 114 Q100 72 136 114" fill="none" stroke="${c3}" stroke-width="10" stroke-linecap="round"/><rect x="42" y="96" width="116" height="8" rx="4" fill="#E2E8F0"/><circle cx="44" cy="100" r="14" fill="${c1}" stroke="#FFF" stroke-opacity="0.5"/><circle cx="156" cy="100" r="14" fill="${c1}" stroke="#FFF" stroke-opacity="0.5"/>`,
    core: `<circle cx="100" cy="48" r="14" fill="#F8FAFC" opacity="0.9"/><rect x="74" y="68" width="52" height="58" rx="18" fill="#FFF" fill-opacity="0.2" stroke="#FFF" stroke-opacity="0.4"/><rect x="81" y="76" width="16" height="12" rx="4" fill="#F8FAFC" opacity="0.75"/><rect x="103" y="76" width="16" height="12" rx="4" fill="#F8FAFC" opacity="0.75"/><rect x="81" y="92" width="16" height="12" rx="4" fill="#F8FAFC" opacity="0.65"/><rect x="103" y="92" width="16" height="12" rx="4" fill="#F8FAFC" opacity="0.65"/><rect x="81" y="108" width="16" height="12" rx="4" fill="#F8FAFC" opacity="0.5"/><rect x="103" y="108" width="16" height="12" rx="4" fill="#F8FAFC" opacity="0.5"/>`,
    runner: `<circle cx="116" cy="46" r="13" fill="#F8FAFC" opacity="0.92"/><path d="M110 62 L88 92 L116 106 L104 134 M88 92 L62 110 M100 72 L134 78" fill="none" stroke="#F8FAFC" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 78 L66 78 M18 96 L52 96" stroke="${c3}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>`,
    pilates: `<circle cx="100" cy="46" r="14" fill="#F8FAFC" opacity="0.92"/><ellipse cx="100" cy="118" rx="54" ry="12" fill="${c3}" opacity="0.38"/><path d="M62 104 Q100 54 138 104" fill="none" stroke="#F8FAFC" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="84" r="22" fill="none" stroke="#FFF" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="5 5"/>`,
    hybrid: `<circle cx="100" cy="56" r="24" fill="none" stroke="#F8FAFC" stroke-width="5" opacity="0.85"/><path d="M100 40 L100 56 L112 64" fill="none" stroke="${c3}" stroke-width="4.5" stroke-linecap="round"/><path d="M52 118 L78 96 L96 112 L124 84 L148 102" fill="none" stroke="#F8FAFC" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
  };
  const initials = String(profile.name || '?').trim().slice(0, 1).toUpperCase();
  const overlayIcon = iconMap[style] || iconMap.barbell;
  return `<svg viewBox="0 0 200 148" class="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg_${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${escapeAttr(c1)}"/>
        <stop offset="55%" stop-color="${escapeAttr(c2)}"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <radialGradient id="gl_${uid}" cx="0.5" cy="0.32" r="0.6">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="200" height="148" fill="url(#bg_${uid})"/>
    <circle cx="158" cy="24" r="56" fill="${escapeAttr(c3)}" opacity="0.24"/>
    <circle cx="34" cy="126" r="48" fill="#0F172A" opacity="0.28"/>
    <rect width="200" height="148" fill="url(#gl_${uid})"/>
    ${compact
      ? `<circle cx="100" cy="74" r="42" fill="#FFFFFF" fill-opacity="0.16" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="3"/><text x="100" y="90" text-anchor="middle" font-size="50" font-weight="900" font-family="Plus Jakarta Sans,system-ui,sans-serif" fill="#FFFFFF">${escapeHtml(initials)}</text>`
      : `${overlayIcon}<g opacity="0.16"><text x="18" y="136" font-size="38" font-weight="900" font-family="Plus Jakarta Sans,system-ui,sans-serif" fill="#FFFFFF">${escapeHtml(initials)}</text></g>`}
  </svg>`;
}

export function switchBuddyMode(m) {
  buddyMode = m;
  buddyIdx = 0;
  document.getElementById('bmode-buddy').className =
    m === 'buddy' ? 'py-2 rounded-full text-xs font-extrabold accent-bg' : 'py-2 rounded-full text-xs font-extrabold text-muted';
  document.getElementById('bmode-date').className =
    m === 'date' ? 'py-2 rounded-full text-xs font-extrabold accent-bg' : 'py-2 rounded-full text-xs font-extrabold text-muted';
  renderBuddyCard();
}

export function switchSocialTab(t) {
  ['swipe', 'matches', 'league', 'duels', 'live'].forEach((k) => {
    document.getElementById(`social-panel-${k}`)?.classList.toggle('hidden', k !== t);
    const btn = document.getElementById(`social-btn-${k}`);
    if (btn) {
      btn.className =
        k === t
          ? 'py-1.5 rounded-full text-[10px] font-extrabold accent-bg transition'
          : 'py-1.5 rounded-full text-[10px] font-extrabold text-muted transition';
    }
  });
  if (t === 'league') renderLeague();
  if (t === 'duels') onDuelsTabOpenCb();
  if (t === 'live') onLiveTabOpenCb();
}

export function renderBuddyCard() {
  const card = document.getElementById('buddy-card');
  if (!card) return;
  const b = getCurrentBuddy();
  const isLive = Array.isArray(cloudBuddies?.[buddyMode]) && cloudBuddies[buddyMode].length > 0;
  const displayName = formatBuddyDisplayName(b);
  const tagsHtml = (b.tags || [])
    .slice(0, 3)
    .map((tg) => `<span class="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold backdrop-blur-sm">${escapeHtml(tg)}</span>`)
    .join('');

  card.style.transform = '';
  card.style.opacity = '1';
  card.innerHTML = `
    <div id="swipe-badge-like" class="pointer-events-none z-20 absolute top-5 right-5 px-3 py-1 rounded-full border-2 border-emerald-400 bg-slate-950/60 text-emerald-300 font-black text-xs tracking-wider opacity-0 transition-opacity">MATCH ✓</div>
    <div id="swipe-badge-skip" class="pointer-events-none z-20 absolute top-5 left-5 px-3 py-1 rounded-full border-2 border-rose-400 bg-slate-950/60 text-rose-300 font-black text-xs tracking-wider opacity-0 transition-opacity">SKIP ✕</div>

    <div class="relative h-52 w-full rounded-[24px] overflow-hidden shrink-0 shadow-lg border border-white/15">
      ${buildProfileArtworkSvg(b, false)}
      <div class="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent"></div>
      <div class="absolute top-3 left-3 flex items-center gap-1.5">
        <span class="px-2.5 py-1 rounded-full bg-slate-950/60 backdrop-blur-md text-[10px] font-extrabold border border-white/15">${buddyMode === 'date' ? '❤️ Gym-Date' : '🤝 Gym-Buddy'}${isLive ? ' • Live' : ''}</span>
        ${b.online ? `<span class="px-2 py-1 rounded-full bg-emerald-500/85 text-white text-[9px] font-black flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>Online</span>` : ''}
      </div>
      ${b.matchPct ? `<div class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/70 backdrop-blur-md text-[10px] font-black text-amber-300 border border-amber-400/35">${b.matchPct}% Match</div>` : ''}
      <div class="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
        <div class="min-w-0">
          <div class="text-2xl font-black leading-tight flex items-center gap-1.5">
            <span class="truncate">${escapeHtml(displayName)}</span>
            ${b.verified ? `<span title="Verifiziert" class="inline-flex items-center justify-center w-4 h-4 rounded-full bg-sky-500 text-white text-[10px] shrink-0">✓</span>` : ''}
          </div>
          <div class="text-[11px] font-bold text-white/85 truncate">📍 ${escapeHtml(b.gym || 'Gym')}${b.distance ? ` · ${escapeHtml(b.distance)}` : ''}</div>
        </div>
        <button type="button" data-buddy-info="1" onclick="event.stopPropagation();openBuddyDetailModal()" class="px-2.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-[10px] font-black shrink-0 border border-white/25">ℹ️ Profil</button>
      </div>
    </div>

    <div class="flex flex-col gap-2 pt-1 flex-1 justify-between">
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-white/95 truncate">🎯 ${escapeHtml(b.goal || '')}</span>
          ${b.prHighlight ? `<span class="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[9px] font-black shrink-0">🏆 ${escapeHtml(b.prHighlight)}</span>` : ''}
        </div>
        <p class="text-xs text-white/80 leading-relaxed line-clamp-2">${escapeHtml(b.bio || '')}</p>
      </div>
      <div class="flex flex-wrap gap-1.5 pt-1">${tagsHtml}</div>
    </div>`;
}

export function openBuddyDetailModal() {
  const b = getCurrentBuddy();
  if (!b) return;
  const artBox = document.getElementById('bd-artwork');
  if (artBox) artBox.innerHTML = buildProfileArtworkSvg(b, false);
  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('bd-name', `${formatBuddyDisplayName(b)}${b.verified ? ' ✓' : ''}`);
  setT('bd-gym', `📍 ${b.gym || 'Gym'}${b.distance ? ` · ${b.distance}` : ''}`);
  setT('bd-goal', b.goal || 'Fitness');
  setT('bd-schedule', b.schedule || 'Flexibel');
  setT('bd-pr', b.prHighlight || 'Wird noch getrackt');
  setT('bd-match', `${b.matchPct || 85}% Fit`);
  setT('bd-bio', b.bio || '');
  const tagsBox = document.getElementById('bd-tags');
  if (tagsBox) {
    tagsBox.innerHTML = (b.tags || [])
      .map((tg) => `<span class="px-2.5 py-1 rounded-full surface-soft text-[10px] font-bold">${escapeHtml(tg)}</span>`)
      .join('');
  }
  openModal('buddy-detail-modal');
}

export function triggerBuddySwipeFromDetail(liked) {
  closeModal('buddy-detail-modal');
  triggerBuddySwipe(liked);
}

export function initBuddySwipeGestures() {
  const card = document.getElementById('buddy-card');
  if (!card || card.dataset.swipeBound) return;
  card.dataset.swipeBound = '1';
  let dragging = false;
  let startX = 0;
  let currentDx = 0;

  const begin = (x) => {
    dragging = true;
    startX = x;
    currentDx = 0;
    card.classList.add('dragging');
  };
  const move = (x) => {
    if (!dragging) return;
    currentDx = x - startX;
    const rot = Math.max(-14, Math.min(14, currentDx * 0.06));
    card.style.transform = `translateX(${currentDx}px) rotate(${rot}deg)`;
    const likeB = document.getElementById('swipe-badge-like');
    const skipB = document.getElementById('swipe-badge-skip');
    if (likeB) likeB.style.opacity = currentDx > 20 ? Math.min(1, (currentDx - 20) / 70) : 0;
    if (skipB) skipB.style.opacity = currentDx < -20 ? Math.min(1, (-currentDx - 20) / 70) : 0;
  };
  const end = () => {
    if (!dragging) return;
    dragging = false;
    card.classList.remove('dragging');
    const moved = Math.abs(currentDx);
    if (currentDx > 75) {
      card.style.transform = 'translateX(320px) rotate(14deg)';
      card.style.opacity = '0';
      setTimeout(() => triggerBuddySwipe(true), 180);
    } else if (currentDx < -75) {
      card.style.transform = 'translateX(-320px) rotate(-14deg)';
      card.style.opacity = '0';
      setTimeout(() => triggerBuddySwipe(false), 180);
    } else {
      card.style.transform = '';
      const likeB = document.getElementById('swipe-badge-like');
      const skipB = document.getElementById('swipe-badge-skip');
      if (likeB) likeB.style.opacity = 0;
      if (skipB) skipB.style.opacity = 0;
      if (moved <= 8) {
        openBuddyDetailModal();
      }
    }
  };

  card.addEventListener('pointerdown', (e) => {
    if (e.target?.closest?.('[data-buddy-info]')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    card.setPointerCapture?.(e.pointerId);
    begin(e.clientX);
  });
  card.addEventListener('pointermove', (e) => move(e.clientX));
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
}

export function openMatchPopup(match, profile = null) {
  if (!match) return;
  lastPopupMatchId = match.id;
  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('mp-subtitle', `Du & ${match.name} passt zu ${profile?.matchPct || 92}% zusammen!`);
  const meBox = document.getElementById('mp-avatar-me');
  const themBox = document.getElementById('mp-avatar-them');
  if (meBox) meBox.innerHTML = buildProfileArtworkSvg({ id: 'me', name: 'Du', palette: ['#4F46E5', '#EC4899', '#38BDF8'] }, true);
  if (themBox) themBox.innerHTML = buildProfileArtworkSvg(profile || { id: match.id, name: match.name, palette: ['#10B981', '#0EA5E9', '#6366F1'] }, true);
  openModal('match-popup-modal');
}

export function openChatFromMatchPopup() {
  closeModal('match-popup-modal');
  switchSocialTab('matches');
  const idx = (state.matches || []).findIndex((m) => m.id === lastPopupMatchId);
  if (idx !== -1) openMatchChatByIdx(idx);
}

export function triggerBuddySwipe(liked) {
  const b = getCurrentBuddy();
  if (!Array.isArray(state.matches)) state.matches = [];
  const displayName = formatBuddyDisplayName(b);
  if (liked && !state.matches.some((m) => m.name === displayName)) {
    const matchObj = {
      id: 'm' + Date.now(),
      name: displayName,
      type: buddyMode,
      palette: b.palette || ['#4F46E5', '#EC4899'],
      gym: b.gym || '',
      messages: [
        {
          from: 'them',
          text: buddyMode === 'date'
            ? `Hey! ${b.matchPct || 92}% Match – Lust auf ein gemeinsames Gym-Date?`
            : `Hey! Wann starten wir unsere nächste Session im ${b.gym || 'Gym'}?`
        }
      ]
    };
    state.matches.unshift(matchObj);
    vibrate([30, 25, 50], state.settings?.haptics !== false);
    saveState();
    toastFn(`🎉 Match mit ${displayName}!`);
    openMatchPopup(matchObj, b);
  }
  buddyIdx++;
  renderBuddyCard();
  renderMatches();
}

export function renderMatches() {
  const list = state.matches || [];
  const cnt = document.getElementById('matches-count');
  if (cnt) cnt.textContent = list.length;
  const el = document.getElementById('matches-list');
  if (!el) return;
  el.innerHTML = list.length
    ? list
        .map(
          (m, idx) =>
            `<button type="button" onclick="openMatchChatByIdx(${idx})" class="w-full surface-soft p-2.5 rounded-2xl flex justify-between items-center gap-2.5 text-xs">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-9 h-9 rounded-full overflow-hidden shrink-0 border border-white/20">${buildProfileArtworkSvg({ id: m.id, name: m.name, palette: m.palette || ['#4F46E5', '#7C3AED'] }, true)}</div>
                <div class="text-left min-w-0">
                  <div class="font-extrabold truncate">${m.type === 'date' ? '❤️' : '🤝'} ${escapeHtml(m.name)}</div>
                  <div class="text-[10px] text-muted truncate">${escapeHtml(m.messages?.[m.messages.length - 1]?.text || 'Neues Match')}</div>
                </div>
              </div>
              <span class="px-2.5 py-1 rounded-full accent-bg text-[10px] font-bold shrink-0">Chat</span>
            </button>`
        )
        .join('')
    : `<div class="text-xs text-muted text-center py-2">Noch keine Matches – swipe rechts bei einem Athleten!</div>`;
}

export function openMatchChatByIdx(idx) {
  const m = (state.matches || [])[idx];
  if (!m) return;
  activeMatchId = m.id;
  document.getElementById('match-chat-title').textContent = m.name;
  document.getElementById('match-chat-box').classList.remove('hidden');
  renderMatchMsgs();
}

export function closeMatchChat() {
  document.getElementById('match-chat-box')?.classList.add('hidden');
}

export function renderMatchMsgs() {
  const m = (state.matches || []).find((x) => x.id === activeMatchId);
  if (!m) return;
  const box = document.getElementById('match-chat-messages');
  box.innerHTML = m.messages
    .map(
      (msg) =>
        `<div class="flex ${msg.from === 'me' ? 'justify-end' : 'justify-start'}"><div class="px-3 py-1.5 rounded-2xl ${msg.from === 'me' ? 'accent-bg' : 'surface-soft'}">${escapeHtml(msg.text)}</div></div>`
    )
    .join('');
  box.scrollTop = box.scrollHeight;
}

export function sendMatchChat() {
  const inp = document.getElementById('match-chat-input');
  const txt = inp.value.trim();
  const m = (state.matches || []).find((x) => x.id === activeMatchId);
  if (!txt || !m) return;
  inp.value = '';
  m.messages.push({ from: 'me', text: txt });
  saveState();
  renderMatchMsgs();
}

export function getRankedLeaguePlayers() {
  const hasCloud = Array.isArray(cloudLeaderboard) && cloudLeaderboard.length > 0;
  if (hasCloud) {
    return [...cloudLeaderboard]
      .map((p, i) => ({
        id: p.id || `cl_${i}`,
        name: p.name || 'Athlet',
        gym: p.gym || 'Cloud',
        v: Number(p.v ?? p.volume) || 0,
        workouts: Number(p.workouts) || 0,
        streak: Number(p.streak) || 0,
        isMe: Boolean(p.isMe),
        palette: ['#6366F1', '#8B5CF6', '#06B6D4']
      }))
      .sort((a, b) => b.v - a.v);
  }
  const meName = (state.profile?.name && String(state.profile.name).trim()) ? String(state.profile.name).trim() : 'Du';
  const me = {
    id: 'me_user',
    name: meName,
    gym: 'Dein Gym',
    v: Number(state.totalVolume) || 0,
    workouts: Number(state.totalWorkouts) || 0,
    streak: Number(state.streak) || 0,
    isMe: true,
    verified: true,
    palette: ['#4F46E5', '#EC4899', '#38BDF8']
  };
  const demos = DEMO_LEAGUE_PLAYERS.map((p) => ({
    ...p,
    v: Number(p.volume) || 0,
    isMe: false
  }));
  return [...demos, me].sort((a, b) => b.v - a.v);
}

export function renderLeague() {
  const sourceLabel = document.getElementById('league-source-badge');
  const hasCloud = Array.isArray(cloudLeaderboard) && cloudLeaderboard.length > 0;
  if (sourceLabel) {
    sourceLabel.textContent = hasCloud ? 'Live (Cloud)' : 'Saison-Liga';
  }
  const unit = state.settings?.weightUnit === 'lb' ? 'lb' : 'kg';
  const list = getRankedLeaguePlayers();
  const podiumEl = document.getElementById('league-podium');
  const gapEl = document.getElementById('league-gap-banner');
  const listEl = document.getElementById('league-list');

  // Kahoot-style 3-stufiges Podium (2. links/Silber, 1. Mitte/Gold/Krone, 3. rechts/Bronze)
  if (podiumEl && list.length >= 1) {
    const p1 = list[0];
    const p2 = list[1];
    const p3 = list[2];
    const renderStep = (p, rank) => {
      if (!p) return `<div class="flex-1"></div>`;
      const cfg = rank === 1
        ? {
            h: 'h-32',
            bg: 'bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600 podium-gold-glow',
            ring: 'ring-amber-300',
            stepCls: 'podium-step-1',
            badge: '<span class="podium-crown text-lg leading-none mb-0.5">👑</span>',
            avSize: 'w-14 h-14'
          }
        : rank === 2
          ? {
              h: 'h-24',
              bg: 'bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600',
              ring: 'ring-slate-200',
              stepCls: 'podium-step-2',
              badge: '<span class="text-sm leading-none mb-0.5">🥈</span>',
              avSize: 'w-12 h-12'
            }
          : {
              h: 'h-20',
              bg: 'bg-gradient-to-b from-amber-500 via-orange-700 to-amber-900',
              ring: 'ring-amber-600',
              stepCls: 'podium-step-3',
              badge: '<span class="text-sm leading-none mb-0.5">🥉</span>',
              avSize: 'w-11 h-11'
            };
      return `
        <div class="flex-1 flex flex-col items-center justify-end ${cfg.stepCls} min-w-0">
          ${cfg.badge}
          <div class="${cfg.avSize} rounded-full overflow-hidden ring-2 ${cfg.ring} shadow-lg mb-1.5 relative shrink-0">
            ${buildProfileArtworkSvg(p, true)}
          </div>
          <div class="text-[11px] font-black truncate max-w-full px-0.5 ${p.isMe ? 'accent-text' : ''}">${escapeHtml(p.name)}${p.isMe ? ' ⭐' : ''}</div>
          <div class="text-[9px] font-mono text-muted mb-1">${formatVolume(p.v, unit)}</div>
          <div class="w-full ${cfg.h} rounded-t-2xl ${cfg.bg} text-white flex flex-col items-center justify-between py-2 px-1 shadow-lg border-t border-white/40">
            <span class="text-2xl font-black drop-shadow">${rank}</span>
            <span class="text-[9px] font-bold bg-black/25 px-2 py-0.5 rounded-full truncate max-w-full">${escapeHtml(p.gym || 'Gym')}</span>
          </div>
        </div>
      `;
    };
    podiumEl.innerHTML = `<div class="flex items-end justify-center gap-2 pt-3 px-1">${renderStep(p2, 2)}${renderStep(p1, 1)}${renderStep(p3, 3)}</div>`;
  }

  // Motivations-Banner ("Noch X kg bis Platz Y!")
  if (gapEl) {
    const myIdx = list.findIndex((p) => p.isMe);
    if (myIdx === 0) {
      gapEl.textContent = '👑 Du führst die Liga an! Halte deine Serie!';
      gapEl.className = 'p-2.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-500 text-xs font-extrabold text-center';
    } else if (myIdx > 0) {
      const above = list[myIdx - 1];
      const diff = Math.max(1, above.v - list[myIdx].v + 1);
      gapEl.textContent = `🚀 Noch ${formatVolume(diff, unit)} bis Platz ${myIdx} (${above.name})!`;
      gapEl.className = 'p-2.5 rounded-2xl surface-soft border border-indigo-400/25 text-xs font-extrabold text-center accent-text';
    } else {
      gapEl.textContent = '';
    }
  }

  // Ranked Cards ab Platz 4 (falls vorhanden, sonst Hinweis)
  if (!listEl) return;
  const rest = list.slice(3);
  listEl.innerHTML = rest.length
    ? rest
        .map(
          (p, i) => `
            <div class="surface-soft p-2.5 rounded-2xl flex items-center justify-between gap-2.5 ${p.isMe ? 'ring-2 ring-indigo-500 bg-indigo-500/10' : ''}">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-6 text-center font-mono text-xs font-black text-muted shrink-0">#${i + 4}</span>
                <div class="w-9 h-9 rounded-full overflow-hidden shrink-0 border border-white/15">${buildProfileArtworkSvg(p, true)}</div>
                <div class="min-w-0">
                  <div class="text-xs font-extrabold truncate">${escapeHtml(p.name)}${p.isMe ? (p.name === 'Du' ? ' <span class="accent-text">⭐</span>' : ' <span class="accent-text">(Du)</span>') : ''}</div>
                  <div class="text-[10px] text-muted truncate">${escapeHtml(p.gym || 'Gym')}${p.streak ? ` · 🔥${p.streak}d` : ''}</div>
                </div>
              </div>
              <div class="text-right shrink-0">
                <div class="text-xs font-mono font-black">${formatVolume(p.v, unit)}</div>
                ${p.workouts ? `<div class="text-[9px] text-muted">${p.workouts} Workouts</div>` : ''}
              </div>
            </div>
          `
        )
        .join('')
    : '';
}
