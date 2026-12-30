import { DEMO_LEAGUE_PLAYERS } from '../data/catalog.js';
import { saveState, state } from '../state/store.js';
import { escapeAttr, escapeHtml, formatVolume, vibrate } from '../utils/helpers.js';
import { closeModal, openModal } from './modals.js';
import {
  INTEREST_CATALOG,
  MBTI_ARCHETYPES,
  PERSONALITY_QUIZ_QUESTIONS,
  SOCIAL_PROFILES_DB,
  computeSmartMatch,
  getUserMatchingContext,
  rankProfilesForMode,
  scorePersonalityQuiz
} from './socialMatching.js';

let toastFn = () => {};
let cloudSocialProvider = null;
let onDuelsTabOpenCb = () => {};
let onLiveTabOpenCb = () => {};

let buddyMode = 'buddy';
let buddyIdx = 0;
let sortBy = 'smart';
let filterTag = '';
let activeMatchId = null;
let lastPopupMatchId = null;
let currentDetailProfile = null;
let cloudLeaderboard = null;
let cloudBuddies = { buddy: null, date: null };

// Quiz & Profile Editor state
let quizStepIdx = 0;
let quizAnswers = {};
let quizInterests = new Set();
let editInterests = new Set();
let editAvatarDataUrl = '';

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
      renderSocialAll();
    }
  } catch (e) {}
}

function getRankedData() {
  const ranked = rankProfilesForMode(buddyMode, sortBy, filterTag, state);
  const cloudList = cloudBuddies?.[buddyMode];
  if (Array.isArray(cloudList) && cloudList.length > 0) {
    const ctx = getUserMatchingContext(state);
    const enrichedCloud = cloudList.map((p) => {
      const m = computeSmartMatch(p, ctx, buddyMode);
      return { ...p, matchPct: m.score, smartMatch: m };
    });
    return { primaryDeck: enrichedCloud, alternativeSuggestions: ranked.alternativeSuggestions, userCtx: ctx };
  }
  return ranked;
}

function getCurrentBuddy() {
  const { primaryDeck } = getRankedData();
  if (!primaryDeck.length) return null;
  return primaryDeck[buddyIdx % primaryDeck.length];
}

function findProfileById(id) {
  const all = [...(SOCIAL_PROFILES_DB.buddy || []), ...(SOCIAL_PROFILES_DB.date || [])];
  const hit = all.find((p) => p.id === id);
  if (!hit) return null;
  const ctx = getUserMatchingContext(state);
  const mode = (SOCIAL_PROFILES_DB.date || []).some((p) => p.id === id) ? 'date' : 'buddy';
  return { ...hit, smartMatch: computeSmartMatch(hit, ctx, mode), matchPct: computeSmartMatch(hit, ctx, mode).score };
}

function formatBuddyDisplayName(b) {
  if (!b) return 'Athlet';
  const raw = String(b.name || 'Athlet');
  if (raw.includes(',') || !b.age) return raw;
  return `${raw}, ${b.age}`;
}

export function buildProfileArtworkSvg(profile = {}, compact = false) {
  if (profile.avatarDataUrl && String(profile.avatarDataUrl).startsWith('data:image/')) {
    return `<img src="${escapeAttr(profile.avatarDataUrl)}" alt="${escapeAttr(profile.name || 'Profil')}" class="w-full h-full object-cover">`;
  }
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
    core: `<circle cx="100" cy="48" r="14" fill="#F8FAFC" opacity="0.9"/><rect x="74" y="68" width="52" height="58" rx="18" fill="#FFF" fill-opacity="0.2" stroke="#FFF" stroke-opacity="0.4"/><rect x="81" y="76" width="16" height="12" rx="4" fill="#F8FAFC" opacity="0.75"/><rect x="103" y="76" width="16" height="12" rx="4" fill="#F8FAFC" opacity="0.75"/><rect x="81" y="92" width="16" height="12" rx="4" fill="#F8FAFC" opacity="0.65"/><rect x="103" y="92" width="16" height="12" rx="4" fill="#F8FAFC" opacity="0.65"/>`,
    runner: `<circle cx="116" cy="46" r="13" fill="#F8FAFC" opacity="0.92"/><path d="M110 62 L88 92 L116 106 L104 134 M88 92 L62 110 M100 72 L134 78" fill="none" stroke="#F8FAFC" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
    pilates: `<circle cx="100" cy="46" r="14" fill="#F8FAFC" opacity="0.92"/><ellipse cx="100" cy="118" rx="54" ry="12" fill="${c3}" opacity="0.38"/><path d="M62 104 Q100 54 138 104" fill="none" stroke="#F8FAFC" stroke-width="6" stroke-linecap="round"/>`,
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
    </defs>
    <rect width="200" height="148" fill="url(#bg_${uid})"/>
    <circle cx="158" cy="24" r="56" fill="${escapeAttr(c3)}" opacity="0.24"/>
    ${compact
      ? `<circle cx="100" cy="74" r="42" fill="#FFFFFF" fill-opacity="0.16" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="3"/><text x="100" y="90" text-anchor="middle" font-size="50" font-weight="900" font-family="Plus Jakarta Sans,system-ui,sans-serif" fill="#FFFFFF">${escapeHtml(initials)}</text>`
      : `${overlayIcon}<g opacity="0.14"><text x="18" y="136" font-size="38" font-weight="900" font-family="Plus Jakarta Sans,system-ui,sans-serif" fill="#FFFFFF">${escapeHtml(initials)}</text></g>`}
  </svg>`;
}

export function switchBuddyMode(m) {
  buddyMode = m === 'date' ? 'date' : 'buddy';
  buddyIdx = 0;
  const bb = document.getElementById('bmode-buddy');
  const bd = document.getElementById('bmode-date');
  if (bb) bb.className = buddyMode === 'buddy' ? 'py-2 rounded-full text-xs font-extrabold accent-bg' : 'py-2 rounded-full text-xs font-extrabold text-muted';
  if (bd) bd.className = buddyMode === 'date' ? 'py-2 rounded-full text-xs font-extrabold accent-bg' : 'py-2 rounded-full text-xs font-extrabold text-muted';
  renderSocialSortBar();
  renderBuddyCard();
  renderAlternativeMatchesWidget();
}

export function setSocialSort(nextSort = 'smart') {
  sortBy = ['smart', 'exercises', 'mbti', 'interests', 'distance'].includes(nextSort) ? nextSort : 'smart';
  buddyIdx = 0;
  renderSocialSortBar();
  renderBuddyCard();
  renderAlternativeMatchesWidget();
}

export function setSocialFilterTag(tag = '') {
  filterTag = filterTag === tag ? '' : tag;
  buddyIdx = 0;
  renderSocialSortBar();
  renderBuddyCard();
  renderAlternativeMatchesWidget();
}

export function switchSocialTab(t) {
  ['swipe', 'matches', 'league', 'duels', 'live'].forEach((k) => {
    document.getElementById(`social-panel-${k}`)?.classList.toggle('hidden', k !== t);
    const btn = document.getElementById(`social-btn-${k}`);
    if (btn) {
      btn.className = k === t
        ? 'py-1.5 rounded-full text-[10px] font-extrabold accent-bg transition'
        : 'py-1.5 rounded-full text-[10px] font-extrabold text-muted transition';
    }
  });
  if (t === 'league') renderLeague();
  if (t === 'duels') onDuelsTabOpenCb();
  if (t === 'live') onLiveTabOpenCb();
}

export function renderSocialSortBar() {
  const bar = document.getElementById('social-sort-bar');
  if (!bar) return;
  const opts = [
    { id: 'smart', label: '✨ Smart' },
    { id: 'exercises', label: '🏋️ Übungen' },
    { id: 'mbti', label: '🧠 MBTI' },
    { id: 'interests', label: '🎯 Hobbys' },
    { id: 'distance', label: '📍 Nähe' }
  ];
  bar.innerHTML = opts.map((o) => {
    const active = sortBy === o.id;
    return `<button type="button" onclick="setSocialSort('${o.id}')" class="px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 transition ${active ? 'accent-bg' : 'surface-soft border text-muted'}">${o.label}</button>`;
  }).join('');
}

// ==========================================
// 1. CLEAN, SHORT, INTUITIVE TINDER SWIPE CARD
// ==========================================
export function renderBuddyCard() {
  const card = document.getElementById('buddy-card');
  if (!card) return;
  const b = getCurrentBuddy();
  if (!b) return;
  const displayName = formatBuddyDisplayName(b);
  const sm = b.smartMatch || { reasonChips: [] };
  const chipsHtml = (sm.reasonChips || []).slice(0, 2)
    .map((c) => `<span class="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-[10px] font-extrabold border border-white/15">${escapeHtml(c)}</span>`)
    .join('');

  card.style.transform = '';
  card.style.opacity = '1';
  card.innerHTML = `
    <div id="swipe-badge-like" class="pointer-events-none z-20 absolute top-5 right-5 px-3 py-1 rounded-full border-2 border-emerald-400 bg-slate-950/65 text-emerald-300 font-black text-xs tracking-wider opacity-0 transition-opacity">MATCH ✓</div>
    <div id="swipe-badge-skip" class="pointer-events-none z-20 absolute top-5 left-5 px-3 py-1 rounded-full border-2 border-rose-400 bg-slate-950/65 text-rose-300 font-black text-xs tracking-wider opacity-0 transition-opacity">SKIP ✕</div>

    <div class="relative h-64 w-full rounded-[24px] overflow-hidden shrink-0 shadow-lg border border-white/15">
      ${buildProfileArtworkSvg(b, false)}
      <div class="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-transparent"></div>
      <div class="absolute top-3 left-3 flex items-center gap-1.5">
        <span class="px-2.5 py-1 rounded-full bg-slate-950/65 backdrop-blur-md text-[10px] font-extrabold border border-white/15">${buddyMode === 'date' ? '❤️ Date' : '🤝 Buddy'}</span>
        ${b.mbti ? `<span class="px-2 py-1 rounded-full bg-indigo-500/80 text-white text-[9px] font-mono font-black">${escapeHtml(b.mbti)}</span>` : ''}
        ${b.online ? `<span class="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-950" title="Online"></span>` : ''}
      </div>
      <div class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-md text-[10px] font-black text-amber-300 border border-amber-400/35">${b.matchPct}%</div>
      <div class="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
        <div class="min-w-0">
          <div class="text-2xl font-black leading-tight flex items-center gap-1.5">
            <span class="truncate">${escapeHtml(displayName)}</span>
            ${b.verified ? `<span class="inline-flex items-center justify-center w-4 h-4 rounded-full bg-sky-500 text-white text-[10px] shrink-0">✓</span>` : ''}
          </div>
          <div class="text-[11px] font-bold text-white/85 truncate">📍 ${escapeHtml(b.gym)} · ${escapeHtml(b.distance)}</div>
        </div>
        <button type="button" data-buddy-info="1" onclick="event.stopPropagation();openBuddyDetailModal('${escapeAttr(b.id)}')" class="px-2.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-[10px] font-black shrink-0 border border-white/25">📸 Profil</button>
      </div>
    </div>

    <div class="pt-2 space-y-1.5">
      <div class="flex flex-wrap gap-1.5">${chipsHtml}</div>
      <p class="text-xs text-white/85 truncate">${escapeHtml(b.bio || '')}</p>
    </div>`;
}

// ==========================================
// 2. ROUNDED "ALTERNATIVE MATCHES / BUDDIES" WIDGET (IG/TikTok style)
// ==========================================
export function renderAlternativeMatchesWidget() {
  const box = document.getElementById('social-alt-matches');
  if (!box) return;
  const { alternativeSuggestions } = getRankedData();
  const title = buddyMode === 'date' ? '✨ Alternative Matches' : '✨ Alternative Buddies';
  const cardsHtml = alternativeSuggestions.map((p) => {
    const matched = (state.matches || []).some((m) => m.profileId === p.id || m.name === formatBuddyDisplayName(p));
    return `<div class="w-[128px] shrink-0 surface-soft rounded-[22px] p-2.5 border border-white/10 flex flex-col items-center text-center gap-1.5">
      <button type="button" onclick="openBuddyDetailModal('${escapeAttr(p.id)}')" class="relative">
        <div class="w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-indigo-500 via-pink-500 to-amber-400">
          <div class="w-full h-full rounded-full overflow-hidden border-2 border-slate-950">${buildProfileArtworkSvg(p, true)}</div>
        </div>
        <span class="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-slate-950 border border-amber-400/50 text-amber-300 text-[8px] font-mono font-black">${p.matchPct}%</span>
      </button>
      <div class="w-full min-w-0 pt-0.5">
        <div class="text-[11px] font-black truncate">${escapeHtml(p.name)}, ${p.age}</div>
        <div class="text-[9px] text-muted truncate">${escapeHtml(p.smartMatch?.shortReason || p.goal)}</div>
      </div>
      <button type="button" onclick="matchAlternativeProfile('${escapeAttr(p.id)}')" class="w-full py-1 rounded-full text-[9px] font-black ${matched ? 'surface-card text-emerald-400 border' : 'accent-bg'}">${matched ? '✓ Match' : '+ Match'}</button>
    </div>`;
  }).join('');

  box.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <span class="text-xs font-black">${title}</span>
      <span class="text-[9px] font-bold text-muted uppercase tracking-wider">Hohe Übereinstimmung</span>
    </div>
    <div class="flex gap-2 overflow-x-auto no-scrollbar pb-1">${cardsHtml}</div>
  `;
}

export function matchAlternativeProfile(profileId) {
  const p = findProfileById(profileId);
  if (!p) return;
  addMatchForProfile(p);
  renderAlternativeMatchesWidget();
}

// ==========================================
// 3. INSTAGRAM-STYLE FULL PROFILE MODAL
// ==========================================
export function openMySocialProfile() {
  const sp = state.socialProfile || {};
  const ctx = getUserMatchingContext(state);
  openBuddyDetailModal({
    id: 'me_profile',
    isMe: true,
    name: sp.displayName || state.profile?.name || 'Du',
    handle: sp.handle || '@apex_athlete',
    gym: sp.gym || 'Mein Gym',
    distance: 'Dein Profil',
    goal: state.profile?.goal === 'cut' ? 'Definition' : state.profile?.goal === 'bulk' ? 'Muskelaufbau' : 'Fitness & Kraft',
    schedule: sp.split || 'Push/Pull/Legs',
    prHighlight: Object.values(state.exercisePRs || {})[0] ? `${Object.values(state.exercisePRs)[0].bestWeight} kg ${Object.values(state.exercisePRs)[0].name}` : 'Starte dein erstes Workout!',
    mbti: sp.mbti || 'Quiz offen',
    bio: sp.bio || '',
    avatarDataUrl: sp.avatarDataUrl || '',
    palette: sp.palette || ['#6366F1', '#38BDF8', '#EC4899'],
    interests: sp.interests || [],
    exercises: ctx.exercises.slice(0, 4),
    workoutsCount: state.totalWorkouts || 0,
    streakDays: state.streak || 1,
    verified: true,
    matchPct: 100,
    posts: sp.posts || []
  });
}

export function openMatchedProfileByIdx(idx) {
  const m = (state.matches || [])[idx];
  if (!m) return;
  const found = m.profileId ? findProfileById(m.profileId) : null;
  if (found) {
    openBuddyDetailModal({ ...found, _alreadyMatchedIdx: idx });
  } else {
    openBuddyDetailModal({
      id: m.id,
      name: m.name,
      handle: `@${String(m.name || 'athlete').toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      gym: m.gym || 'Gym',
      palette: m.palette || ['#6366F1', '#EC4899'],
      bio: 'Dein Match in APEX LIFE — schreibt euch direkt im Chat!',
      interests: ['Musik', 'Kaffee'],
      exercises: [],
      posts: [],
      matchPct: 92,
      _alreadyMatchedIdx: idx
    });
  }
}

export function openBuddyDetailModal(target) {
  let p = null;
  if (typeof target === 'string') p = findProfileById(target);
  else if (target && typeof target === 'object') p = target;
  if (!p) p = getCurrentBuddy();
  if (!p) return;

  currentDetailProfile = p;
  const artBox = document.getElementById('bd-artwork');
  if (artBox) artBox.innerHTML = buildProfileArtworkSvg(p, true);

  const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setT('bd-name', `${formatBuddyDisplayName(p)}${p.verified ? ' ✓' : ''}`);
  setT('bd-handle', p.handle || `@${String(p.name || 'athlete').toLowerCase().replace(/[^a-z0-9]/g, '')}`);
  setT('bd-gym', `📍 ${p.gym || 'Gym'}${p.distance ? ` · ${p.distance}` : ''}`);
  setT('bd-goal', p.goal || 'Fitness');
  setT('bd-schedule', p.schedule || p.split || 'Flexibel');
  setT('bd-pr', p.prHighlight || '—');
  setT('bd-match', p.isMe ? 'Dein IG-Profil' : `${p.matchPct || 88}% Fit`);
  setT('bd-bio', p.bio || '');

  const mbtiBadge = document.getElementById('bd-mbti-badge');
  if (mbtiBadge) {
    const arch = p.mbti && MBTI_ARCHETYPES[p.mbti] ? ` • ${MBTI_ARCHETYPES[p.mbti].title}` : '';
    mbtiBadge.textContent = p.mbti ? `🧠 ${p.mbti}${arch}` : '🧠 Persönlichkeit';
  }

  const igStats = document.getElementById('bd-ig-stats');
  if (igStats) {
    igStats.innerHTML = `
      <div><div class="text-sm font-mono font-black">${p.workoutsCount || 42}</div><div class="text-[9px] text-muted uppercase">Workouts</div></div>
      <div><div class="text-sm font-mono font-black accent-text">${p.matchPct || 90}%</div><div class="text-[9px] text-muted uppercase">Match</div></div>
      <div><div class="text-sm font-mono font-black">🔥 ${p.streakDays || 7}</div><div class="text-[9px] text-muted uppercase">Streak</div></div>
    `;
  }

  // Interests (highlight shared!)
  const userInts = new Set((state.socialProfile?.interests || []).map((x) => x.toLowerCase()));
  const intBox = document.getElementById('bd-interests');
  if (intBox) {
    intBox.innerHTML = (p.interests || []).map((tag) => {
      const shared = !p.isMe && userInts.has(tag.toLowerCase());
      const emoji = INTEREST_CATALOG.find((x) => x.id === tag)?.emoji || '✨';
      return `<span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${shared ? 'accent-bg' : 'surface-soft text-muted'}">${emoji} ${escapeHtml(tag)}</span>`;
    }).join('');
  }

  // Exercise & Weight-Class Push Comparison
  const cmpBox = document.getElementById('bd-exercise-compare');
  if (cmpBox) {
    const comps = p.smartMatch?.exerciseComparisons || [];
    if (p.isMe) {
      cmpBox.innerHTML = (p.exercises || []).map((e) => `<div class="flex justify-between text-[10px] surface-soft px-2.5 py-1.5 rounded-xl"><span class="font-bold">${escapeHtml(e.name)}</span><span class="font-mono accent-text">${e.weightKg} kg</span></div>`).join('');
    } else if (comps.length > 0) {
      cmpBox.innerHTML = comps.map((c) => `<div class="surface-soft px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[10px]">
        <div class="min-w-0">
          <div class="font-extrabold truncate">${escapeHtml(c.name)}</div>
          <div class="text-[9px] text-muted font-mono">Du: ${c.myKg} kg · ${escapeHtml(p.name)}: ${c.partnerKg} kg</div>
        </div>
        <span class="text-[9px] font-black accent-text shrink-0">${escapeHtml(c.pushLabel)}</span>
      </div>`).join('');
    } else if ((p.exercises || []).length > 0) {
      cmpBox.innerHTML = (p.exercises || []).map((e) => `<div class="flex justify-between text-[10px] surface-soft px-2.5 py-1.5 rounded-xl"><span class="font-bold">${escapeHtml(e.name)}</span><span class="font-mono text-muted">${e.weightKg} kg × ${e.reps}</span></div>`).join('');
    } else {
      cmpBox.innerHTML = `<div class="text-[10px] text-muted text-center">Übungen werden nach dem ersten Sync angezeigt.</div>`;
    }
  }

  // Legacy tags ID
  const tagsBox = document.getElementById('bd-tags');
  if (tagsBox) {
    tagsBox.innerHTML = (p.smartMatch?.reasonChips || [p.split || 'Fitness'])
      .map((tg) => `<span class="px-2.5 py-1 rounded-full surface-soft text-[10px] font-bold">${escapeHtml(tg)}</span>`)
      .join('');
  }

  // Instagram 3x2 Highlight Grid
  const grid = document.getElementById('bd-ig-grid');
  const cap = document.getElementById('bd-post-caption');
  if (cap) cap.textContent = p.posts?.[0]?.caption ? `„${p.posts[0].caption}“` : 'Tippe auf ein Highlight für die Caption.';
  if (grid) {
    const posts = p.posts && p.posts.length ? p.posts : [{ icon: '🏋️', title: 'Training', caption: 'Konstant im Gym.' }];
    grid.innerHTML = posts.slice(0, 6).map((post, idx) => {
      const c1 = p.palette?.[0] || '#6366F1';
      const c2 = p.palette?.[1] || '#EC4899';
      return `<button type="button" onclick="showIgPostCaption(${idx})" class="aspect-square rounded-2xl border border-white/15 flex flex-col items-center justify-center p-1.5 text-white active:scale-95 transition" style="background:linear-gradient(135deg,${escapeAttr(c1)}55,${escapeAttr(c2)}33)">
        <span class="text-xl">${escapeHtml(post.icon || '📸')}</span>
        <span class="text-[9px] font-black mt-0.5 truncate max-w-full">${escapeHtml(post.title || '')}</span>
      </button>`;
    }).join('');
  }

  // Footer Action Bar
  const actions = document.getElementById('bd-action-bar');
  if (actions) {
    if (p.isMe) {
      actions.innerHTML = `<button type="button" onclick="closeModal('buddy-detail-modal');openEditSocialProfileModal()" class="col-span-2 py-2.5 rounded-full accent-bg text-xs font-black">✏️ Instagram-Profil bearbeiten</button>`;
    } else if (typeof p._alreadyMatchedIdx === 'number') {
      actions.innerHTML = `<button type="button" onclick="closeModal('buddy-detail-modal');switchSocialTab('matches');openMatchChatByIdx(${p._alreadyMatchedIdx})" class="col-span-2 py-2.5 rounded-full accent-bg text-xs font-black">💬 Direkt im Chat schreiben</button>`;
    } else {
      actions.innerHTML = `
        <button type="button" onclick="triggerBuddySwipeFromDetail(false)" class="py-2.5 rounded-full surface-soft border border-red-500/40 text-red-400 text-xs font-black">✕ Skip</button>
        <button type="button" onclick="triggerBuddySwipeFromDetail(true)" class="py-2.5 rounded-full accent-bg text-xs font-black">✓ Match</button>
      `;
    }
  }

  openModal('buddy-detail-modal');
}

export function showIgPostCaption(idx) {
  const post = currentDetailProfile?.posts?.[idx];
  const cap = document.getElementById('bd-post-caption');
  if (cap && post) {
    cap.textContent = `${post.icon || '📸'} ${post.title || ''}: „${post.caption || ''}“`;
  }
}

export function triggerBuddySwipeFromDetail(liked) {
  const p = currentDetailProfile;
  closeModal('buddy-detail-modal');
  if (liked && p && !p.isMe) {
    addMatchForProfile(p);
    renderAlternativeMatchesWidget();
  } else {
    buddyIdx++;
    renderBuddyCard();
    renderAlternativeMatchesWidget();
  }
}

// ==========================================
// 4. 3-MINUTE MBTI + GYM PERSONALITY QUIZ
// ==========================================
export function openPersonalityQuizModal() {
  quizStepIdx = 0;
  quizAnswers = {};
  quizInterests = new Set(state.socialProfile?.interests || []);
  openModal('personality-quiz-modal');
  renderPersonalityQuiz();
}

export function answerQuizQuestion(qId, choice) {
  quizAnswers[qId] = choice;
  quizStepIdx++;
  renderPersonalityQuiz();
}

export function toggleQuizInterest(tag) {
  if (quizInterests.has(tag)) quizInterests.delete(tag);
  else quizInterests.add(tag);
  renderPersonalityQuiz();
}

export function finishPersonalityQuiz() {
  const res = scorePersonalityQuiz(quizAnswers);
  if (!state.socialProfile) state.socialProfile = {};
  state.socialProfile.mbti = res.mbti;
  state.socialProfile.mbtiArchetype = res.archetype;
  state.socialProfile.gymVibe = res.gymVibe;
  state.socialProfile.interests = [...quizInterests];
  state.socialProfile.quizCompleted = true;
  saveState();
  closeModal('personality-quiz-modal');
  buddyIdx = 0;
  renderSocialAll();
  toastFn(`🧠 Dein Typ: ${res.mbti} (${res.archetype})! Matches neu sortiert.`);
}

function renderPersonalityQuiz() {
  const body = document.getElementById('pq-body');
  const prog = document.getElementById('pq-progress');
  const lbl = document.getElementById('pq-step-label');
  if (!body) return;

  const totalSteps = PERSONALITY_QUIZ_QUESTIONS.length + 1;
  if (prog) prog.style.width = `${Math.min(100, Math.round(((quizStepIdx + 1) / totalSteps) * 100))}%`;

  if (quizStepIdx < PERSONALITY_QUIZ_QUESTIONS.length) {
    const q = PERSONALITY_QUIZ_QUESTIONS[quizStepIdx];
    if (lbl) lbl.textContent = `Frage ${quizStepIdx + 1} / ${PERSONALITY_QUIZ_QUESTIONS.length}`;
    body.innerHTML = `
      <div class="space-y-3">
        <h4 class="text-sm font-black leading-snug">${escapeHtml(q.prompt)}</h4>
        <button type="button" onclick="answerQuizQuestion('${escapeAttr(q.id)}','a')" class="w-full p-3.5 rounded-2xl surface-soft border text-left text-xs font-bold hover:border-indigo-400 active:scale-[0.98] transition">${escapeHtml(q.a.label)}</button>
        <button type="button" onclick="answerQuizQuestion('${escapeAttr(q.id)}','b')" class="w-full p-3.5 rounded-2xl surface-soft border text-left text-xs font-bold hover:border-indigo-400 active:scale-[0.98] transition">${escapeHtml(q.b.label)}</button>
      </div>`;
  } else {
    const res = scorePersonalityQuiz(quizAnswers);
    if (lbl) lbl.textContent = 'Letzter Schritt: Deine Hobbys';
    const intHtml = INTEREST_CATALOG.map((i) => {
      const act = quizInterests.has(i.id);
      return `<button type="button" onclick="toggleQuizInterest('${escapeAttr(i.id)}')" class="px-2.5 py-1 rounded-full text-[10px] font-bold transition ${act ? 'accent-bg' : 'surface-soft border text-muted'}">${i.emoji} ${escapeHtml(i.id)}</button>`;
    }).join('');
    body.innerHTML = `
      <div class="space-y-3">
        <div class="p-3.5 rounded-2xl accent-bg text-center space-y-0.5">
          <div class="text-[10px] font-bold uppercase tracking-wider opacity-85">Dein MBTI-Gym-Ergebnis</div>
          <div class="text-2xl font-mono font-black">${escapeHtml(res.mbti)}</div>
          <div class="text-xs font-extrabold">${escapeHtml(res.archetype)}</div>
          <div class="text-[10px] opacity-90">${escapeHtml(res.desc)}</div>
        </div>
        <div class="space-y-1.5">
          <div class="text-[10px] font-bold uppercase text-muted">Wähle gemeinsame Interessen (für Gym-Dates):</div>
          <div class="flex flex-wrap gap-1.5">${intHtml}</div>
        </div>
        <button type="button" onclick="finishPersonalityQuiz()" class="w-full py-2.5 rounded-full accent-bg text-xs font-black">✓ Ergebnis speichern & neu matchen</button>
      </div>`;
  }
}

// ==========================================
// 5. CUSTOMIZABLE INSTAGRAM PROFILE EDITOR
// ==========================================
export function openEditSocialProfileModal() {
  const sp = state.socialProfile || {};
  editInterests = new Set(sp.interests || []);
  editAvatarDataUrl = sp.avatarDataUrl || '';
  const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  setV('esp-handle', sp.handle || '@apex_athlete');
  setV('esp-name', sp.displayName || state.profile?.name || '');
  setV('esp-gym', sp.gym || '');
  setV('esp-split', sp.split || 'Push/Pull/Legs');
  setV('esp-bio', sp.bio || '');
  renderEditProfileInterests();
  renderEditAvatarPreview();
  openModal('edit-social-profile-modal');
}

function renderEditAvatarPreview() {
  const box = document.getElementById('esp-avatar-preview');
  if (!box) return;
  box.innerHTML = buildProfileArtworkSvg({
    id: 'me_edit',
    name: document.getElementById('esp-name')?.value || state.profile?.name || 'Du',
    avatarDataUrl: editAvatarDataUrl,
    palette: state.socialProfile?.palette || ['#6366F1', '#38BDF8', '#EC4899']
  }, true);
}

export function handleSocialAvatarUpload(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      editAvatarDataUrl = canvas.toDataURL('image/jpeg', 0.8);
      renderEditAvatarPreview();
    };
    img.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
  event.target.value = '';
}

export function toggleEditInterest(tag) {
  if (editInterests.has(tag)) editInterests.delete(tag);
  else editInterests.add(tag);
  renderEditProfileInterests();
}

function renderEditProfileInterests() {
  const box = document.getElementById('esp-interests-box');
  if (!box) return;
  box.innerHTML = INTEREST_CATALOG.map((i) => {
    const act = editInterests.has(i.id);
    return `<button type="button" onclick="toggleEditInterest('${escapeAttr(i.id)}')" class="px-2.5 py-1 rounded-full text-[10px] font-bold transition ${act ? 'accent-bg' : 'surface-soft border text-muted'}">${i.emoji} ${escapeHtml(i.id)}</button>`;
  }).join('');
}

export function saveSocialProfileEdits() {
  if (!state.socialProfile) state.socialProfile = {};
  const g = (id) => String(document.getElementById(id)?.value || '').trim();
  state.socialProfile.handle = g('esp-handle') || '@apex_athlete';
  state.socialProfile.displayName = g('esp-name') || state.profile?.name || 'Du';
  state.socialProfile.gym = g('esp-gym') || 'Mein Gym';
  state.socialProfile.split = g('esp-split') || 'Push/Pull/Legs';
  state.socialProfile.bio = g('esp-bio');
  state.socialProfile.interests = [...editInterests];
  state.socialProfile.avatarDataUrl = editAvatarDataUrl;
  saveState();
  closeModal('edit-social-profile-modal');
  renderSocialAll();
  toastFn('📸 Dein Instagram-Profil wurde gespeichert!');
}

// ==========================================
// 6. SWIPE GESTURES, MATCHES & LEAGUE
// ==========================================
export function initBuddySwipeGestures() {
  const card = document.getElementById('buddy-card');
  if (!card || card.dataset.swipeBound) return;
  card.dataset.swipeBound = '1';
  let dragging = false;
  let startX = 0;
  let currentDx = 0;

  const begin = (x) => { dragging = true; startX = x; currentDx = 0; card.classList.add('dragging'); };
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
      if (moved <= 8) openBuddyDetailModal();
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

function addMatchForProfile(b) {
  if (!Array.isArray(state.matches)) state.matches = [];
  const displayName = formatBuddyDisplayName(b);
  if (!state.matches.some((m) => m.name === displayName)) {
    const matchObj = {
      id: 'm' + Date.now(),
      profileId: b.id,
      name: displayName,
      type: buddyMode,
      palette: b.palette || ['#4F46E5', '#EC4899'],
      gym: b.gym || '',
      messages: [
        {
          from: 'them',
          text: buddyMode === 'date'
            ? `Hey! ${b.matchPct || 92}% Match (${b.mbti || 'Vibe'}) – Lust auf ein Gym-Date & Kaffee danach?`
            : `Hey! Wir haben gemeinsame Übungen im Plan — wann starten wir im ${b.gym || 'Gym'}?`
        }
      ]
    };
    state.matches.unshift(matchObj);
    vibrate([30, 25, 50], state.settings?.haptics !== false);
    saveState();
    toastFn(`🎉 Match mit ${displayName}!`);
    openMatchPopup(matchObj, b);
    renderMatches();
  }
}

export function openMatchPopup(match, profile = null) {
  if (!match) return;
  lastPopupMatchId = match.id;
  const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setT('mp-subtitle', `Du & ${match.name} passt zu ${profile?.matchPct || 92}% zusammen!`);
  const meBox = document.getElementById('mp-avatar-me');
  const themBox = document.getElementById('mp-avatar-them');
  if (meBox) meBox.innerHTML = buildProfileArtworkSvg({ id: 'me', name: 'Du', avatarDataUrl: state.socialProfile?.avatarDataUrl, palette: ['#4F46E5', '#EC4899', '#38BDF8'] }, true);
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
  if (liked && b) addMatchForProfile(b);
  buddyIdx++;
  renderBuddyCard();
  renderAlternativeMatchesWidget();
  renderMatches();
}

export function renderMatches() {
  const list = state.matches || [];
  const cnt = document.getElementById('matches-count');
  if (cnt) cnt.textContent = list.length;
  const el = document.getElementById('matches-list');
  if (!el) return;
  el.innerHTML = list.length
    ? list.map((m, idx) => `<div class="w-full surface-soft p-2.5 rounded-2xl flex justify-between items-center gap-2 text-xs">
        <button type="button" onclick="openMatchedProfileByIdx(${idx})" class="flex items-center gap-2.5 min-w-0 flex-1 text-left">
          <div class="w-10 h-10 rounded-full p-[2px] bg-gradient-to-tr from-indigo-500 to-pink-500 shrink-0">
            <div class="w-full h-full rounded-full overflow-hidden border border-slate-950">${buildProfileArtworkSvg({ id: m.id, name: m.name, palette: m.palette || ['#4F46E5', '#7C3AED'] }, true)}</div>
          </div>
          <div class="min-w-0">
            <div class="font-extrabold truncate">${m.type === 'date' ? '❤️' : '🤝'} ${escapeHtml(m.name)}</div>
            <div class="text-[10px] text-muted truncate">${escapeHtml(m.messages?.[m.messages.length - 1]?.text || 'Neues Match')}</div>
          </div>
        </button>
        <div class="flex gap-1 shrink-0">
          <button type="button" onclick="openMatchedProfileByIdx(${idx})" class="px-2 py-1 rounded-full surface-card border text-[10px] font-bold">👤</button>
          <button type="button" onclick="openMatchChatByIdx(${idx})" class="px-2.5 py-1 rounded-full accent-bg text-[10px] font-bold">Chat</button>
        </div>
      </div>`).join('')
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
  box.innerHTML = m.messages.map((msg) => `<div class="flex ${msg.from === 'me' ? 'justify-end' : 'justify-start'}"><div class="px-3 py-1.5 rounded-2xl ${msg.from === 'me' ? 'accent-bg' : 'surface-soft'}">${escapeHtml(msg.text)}</div></div>`).join('');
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
    return [...cloudLeaderboard].map((p, i) => ({
      id: p.id || `cl_${i}`, name: p.name || 'Athlet', gym: p.gym || 'Cloud',
      v: Number(p.v ?? p.volume) || 0, workouts: Number(p.workouts) || 0, streak: Number(p.streak) || 0,
      isMe: Boolean(p.isMe), palette: ['#6366F1', '#8B5CF6', '#06B6D4']
    })).sort((a, b) => b.v - a.v);
  }
  const meName = (state.profile?.name && String(state.profile.name).trim()) ? String(state.profile.name).trim() : 'Du';
  const me = {
    id: 'me_user', name: meName, gym: 'Dein Gym', v: Number(state.totalVolume) || 0,
    workouts: Number(state.totalWorkouts) || 0, streak: Number(state.streak) || 0,
    isMe: true, verified: true, palette: ['#4F46E5', '#EC4899', '#38BDF8'], avatarDataUrl: state.socialProfile?.avatarDataUrl || ''
  };
  return [...DEMO_LEAGUE_PLAYERS.map((p) => ({ ...p, v: Number(p.volume) || 0, isMe: false })), me].sort((a, b) => b.v - a.v);
}

export function renderLeague() {
  const sourceLabel = document.getElementById('league-source-badge');
  const hasCloud = Array.isArray(cloudLeaderboard) && cloudLeaderboard.length > 0;
  if (sourceLabel) sourceLabel.textContent = hasCloud ? 'Live (Cloud)' : 'Saison-Liga';
  const unit = state.settings?.weightUnit === 'lb' ? 'lb' : 'kg';
  const list = getRankedLeaguePlayers();
  const podiumEl = document.getElementById('league-podium');
  const gapEl = document.getElementById('league-gap-banner');
  const listEl = document.getElementById('league-list');

  if (podiumEl && list.length >= 1) {
    const [p1, p2, p3] = list;
    const renderStep = (p, rank) => {
      if (!p) return `<div class="flex-1"></div>`;
      const cfg = rank === 1
        ? { h: 'h-32', bg: 'bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600 podium-gold-glow', ring: 'ring-amber-300', stepCls: 'podium-step-1', badge: '<span class="podium-crown text-lg leading-none mb-0.5">👑</span>', avSize: 'w-14 h-14' }
        : rank === 2
          ? { h: 'h-24', bg: 'bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600', ring: 'ring-slate-200', stepCls: 'podium-step-2', badge: '<span class="text-sm leading-none mb-0.5">🥈</span>', avSize: 'w-12 h-12' }
          : { h: 'h-20', bg: 'bg-gradient-to-b from-amber-500 via-orange-700 to-amber-900', ring: 'ring-amber-600', stepCls: 'podium-step-3', badge: '<span class="text-sm leading-none mb-0.5">🥉</span>', avSize: 'w-11 h-11' };
      return `<div class="flex-1 flex flex-col items-center justify-end ${cfg.stepCls} min-w-0">
        ${cfg.badge}
        <div class="${cfg.avSize} rounded-full overflow-hidden ring-2 ${cfg.ring} shadow-lg mb-1.5 relative shrink-0">${buildProfileArtworkSvg(p, true)}</div>
        <div class="text-[11px] font-black truncate max-w-full px-0.5 ${p.isMe ? 'accent-text' : ''}">${escapeHtml(p.name)}${p.isMe ? ' ⭐' : ''}</div>
        <div class="text-[9px] font-mono text-muted mb-1">${formatVolume(p.v, unit)}</div>
        <div class="w-full ${cfg.h} rounded-t-2xl ${cfg.bg} text-white flex flex-col items-center justify-between py-2 px-1 shadow-lg border-t border-white/40">
          <span class="text-2xl font-black drop-shadow">${rank}</span>
          <span class="text-[9px] font-bold bg-black/25 px-2 py-0.5 rounded-full truncate max-w-full">${escapeHtml(p.gym || 'Gym')}</span>
        </div>
      </div>`;
    };
    podiumEl.innerHTML = `<div class="flex items-end justify-center gap-2 pt-3 px-1">${renderStep(p2, 2)}${renderStep(p1, 1)}${renderStep(p3, 3)}</div>`;
  }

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
    } else gapEl.textContent = '';
  }

  if (!listEl) return;
  const rest = list.slice(3);
  listEl.innerHTML = rest.length
    ? rest.map((p, i) => `<div class="surface-soft p-2.5 rounded-2xl flex items-center justify-between gap-2.5 ${p.isMe ? 'ring-2 ring-indigo-500 bg-indigo-500/10' : ''}">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="w-6 text-center font-mono text-xs font-black text-muted shrink-0">#${i + 4}</span>
          <div class="w-9 h-9 rounded-full overflow-hidden shrink-0 border border-white/15">${buildProfileArtworkSvg(p, true)}</div>
          <div class="min-w-0">
            <div class="text-xs font-extrabold truncate">${escapeHtml(p.name)}${p.isMe ? ' <span class="accent-text">⭐</span>' : ''}</div>
            <div class="text-[10px] text-muted truncate">${escapeHtml(p.gym || 'Gym')}${p.streak ? ` · 🔥${p.streak}d` : ''}</div>
          </div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-xs font-mono font-black">${formatVolume(p.v, unit)}</div>
          ${p.workouts ? `<div class="text-[9px] text-muted">${p.workouts} Workouts</div>` : ''}
        </div>
      </div>`).join('')
    : '';
}

export function renderSocialAll() {
  renderSocialSortBar();
  renderBuddyCard();
  renderAlternativeMatchesWidget();
  renderMatches();
  renderLeague();
}
