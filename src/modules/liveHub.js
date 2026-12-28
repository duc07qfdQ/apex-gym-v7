import { integrations, saveIntegrations, state } from '../state/store.js';
import { escapeAttr, escapeHtml } from '../utils/helpers.js';
import { tr } from '../utils/i18nBridge.js';

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

let toastFn = () => {};
let onCloudAppliedCb = () => {};

let pc = null;
let dc = null;
let demoTimer = null;

const liveRoom = {
  status: 'idle', // 'idle' | 'creating' | 'waiting_answer' | 'joining' | 'connected' | 'demo'
  role: null,
  partnerName: '',
  myVolume: 0,
  partnerVolume: 0,
  signalCodeOut: '',
  feed: []
};

export function configureLiveHub({ showToast, onCloudApplied } = {}) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof onCloudApplied === 'function') onCloudAppliedCb = onCloudApplied;
}

// ==========================================
// 1. UTF-8 SAFE SIGNAL & INVITE CODECS
// ==========================================
function utf8ToB64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64UrlToUtf8(b64u) {
  const pad = '='.repeat((4 - (b64u.length % 4)) % 4);
  const bin = atob(b64u.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeLiveSignal(obj) {
  return `APEXLIVE1:${utf8ToB64Url(JSON.stringify(obj))}`;
}

export function decodeLiveSignal(raw) {
  const s = String(raw || '').trim();
  const match = s.match(/APEXLIVE1:([A-Za-z0-9\-_]+)/);
  if (!match) return null;
  try {
    return JSON.parse(b64UrlToUtf8(match[1]));
  } catch {
    return null;
  }
}

// Strictly encodes ONLY public connection fields (NEVER personal API keys or OAuth tokens!)
export function encodeCloudInvite(cfg = {}) {
  const clean = {
    url: String(cfg.url || '').trim(),
    anonKey: String(cfg.anonKey || '').trim(),
    gym: String(cfg.gym || '').trim().slice(0, 60),
    proxyUrl: String(cfg.proxyUrl || '').trim()
  };
  if (!clean.url && !clean.proxyUrl) return '';
  return `APEXCLOUD1:${utf8ToB64Url(JSON.stringify(clean))}`;
}

export function decodeCloudInvite(raw) {
  let s = String(raw || '').trim();
  try { s = decodeURIComponent(s); } catch {}
  const match = s.match(/APEXCLOUD1:([A-Za-z0-9\-_]+)/);
  if (!match) return null;
  try {
    const obj = JSON.parse(b64UrlToUtf8(match[1]));
    if (!obj || typeof obj !== 'object') return null;
    // Whitelist strictly public fields
    return {
      url: String(obj.url || '').trim(),
      anonKey: String(obj.anonKey || '').trim(),
      gym: String(obj.gym || '').trim(),
      proxyUrl: String(obj.proxyUrl || '').trim()
    };
  } catch {
    return null;
  }
}

// ==========================================
// 2. WEBRTC P2P LIVE GYM ROOM
// ==========================================
function addFeedEntry(entry) {
  liveRoom.feed.unshift({ id: `${Date.now()}_${Math.random()}`, ts: Date.now(), ...entry });
  if (liveRoom.feed.length > 40) liveRoom.feed.pop();
  renderLiveHubPanel();
}

function getMyDisplayName() {
  const n = state.profile?.name;
  return n && n !== 'Du' ? n : 'Du';
}

function waitForIceComplete(conn, timeoutMs = 2400) {
  return new Promise((resolve) => {
    if (conn.iceGatheringState === 'complete') return resolve();
    const timer = setTimeout(resolve, timeoutMs);
    const handler = () => {
      if (conn.iceGatheringState === 'complete') {
        clearTimeout(timer);
        conn.removeEventListener('icegatheringstatechange', handler);
        resolve();
      }
    };
    conn.addEventListener('icegatheringstatechange', handler);
  });
}

function wireDataChannel(channel) {
  dc = channel;
  dc.onopen = () => {
    liveRoom.status = 'connected';
    addFeedEntry({ kind: 'system', text: '📡 P2P Live-Verbindung steht!' });
    sendRawLivePayload({ kind: 'hello', name: getMyDisplayName() });
    renderLiveHubPanel();
    toastFn('📡 Live Gym-Room verbunden!');
  };
  dc.onmessage = (ev) => {
    try {
      const msg = JSON.parse(ev.data);
      handleIncomingLiveMessage(msg);
    } catch {}
  };
  dc.onclose = () => {
    if (liveRoom.status === 'connected') {
      liveRoom.status = 'idle';
      addFeedEntry({ kind: 'system', text: 'Verbindung beendet.' });
      renderLiveHubPanel();
    }
  };
}

function sendRawLivePayload(obj) {
  if (dc && dc.readyState === 'open') {
    try { dc.send(JSON.stringify(obj)); } catch {}
  }
}

function handleIncomingLiveMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  if (msg.kind === 'hello') {
    liveRoom.partnerName = String(msg.name || 'Partner');
    addFeedEntry({ kind: 'system', text: `🔥 ${liveRoom.partnerName} ist im Live-Room!` });
  } else if (msg.kind === 'chat') {
    addFeedEntry({ kind: 'chat', from: msg.from || liveRoom.partnerName || 'Partner', text: String(msg.text || ''), self: false });
  } else if (msg.kind === 'set') {
    const vol = Number(msg.volume) || 0;
    liveRoom.partnerVolume += vol;
    addFeedEntry({
      kind: 'set',
      from: msg.from || liveRoom.partnerName || 'Partner',
      text: `${msg.exercise}: ${msg.weight} kg × ${msg.reps}${msg.isPR ? ' 🏆 PR!' : ''}`,
      isPR: Boolean(msg.isPR),
      self: false
    });
  }
  renderLiveHubPanel();
}

export async function createLiveGymRoom() {
  leaveLiveGymRoom({ silent: true });
  if (typeof RTCPeerConnection === 'undefined') {
    toastFn('WebRTC wird hier nicht unterstützt – nutze den Demo Live-Partner!');
    return;
  }
  liveRoom.status = 'creating';
  liveRoom.role = 'host';
  renderLiveHubPanel();
  try {
    pc = new RTCPeerConnection(ICE_CONFIG);
    wireDataChannel(pc.createDataChannel('apex-live'));
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitForIceComplete(pc);
    const code = encodeLiveSignal({ type: 'offer', name: getMyDisplayName(), sdp: pc.localDescription });
    liveRoom.signalCodeOut = code;
    liveRoom.status = 'waiting_answer';
    renderLiveHubPanel();
    try { await navigator.clipboard.writeText(code); toastFn('📡 Room-Code kopiert! Sende ihn deinem Partner.'); }
    catch { toastFn('Room-Code erstellt – kopiere ihn unten.'); }
  } catch (err) {
    liveRoom.status = 'idle';
    renderLiveHubPanel();
    toastFn(`Live-Room Fehler: ${err?.message || err}`);
  }
}

export async function joinLiveGymRoom() {
  const raw = document.getElementById('live-signal-in')?.value || '';
  const data = decodeLiveSignal(raw);
  if (!data || data.type !== 'offer' || !data.sdp) {
    toastFn('Bitte gültigen APEXLIVE1-Einladungscode (Offer) einfügen.');
    return;
  }
  leaveLiveGymRoom({ silent: true });
  liveRoom.status = 'joining';
  liveRoom.role = 'guest';
  liveRoom.partnerName = data.name || 'Partner';
  renderLiveHubPanel();
  try {
    pc = new RTCPeerConnection(ICE_CONFIG);
    pc.ondatachannel = (ev) => wireDataChannel(ev.channel);
    await pc.setRemoteDescription(data.sdp);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await waitForIceComplete(pc);
    const code = encodeLiveSignal({ type: 'answer', name: getMyDisplayName(), sdp: pc.localDescription });
    liveRoom.signalCodeOut = code;
    renderLiveHubPanel();
    try { await navigator.clipboard.writeText(code); toastFn('Antwort-Code kopiert! Schick ihn zurück an den Host.'); }
    catch { toastFn('Antwort-Code erstellt – schick ihn zurück an den Host.'); }
  } catch (err) {
    liveRoom.status = 'idle';
    renderLiveHubPanel();
    toastFn(`Beitritt fehlgeschlagen: ${err?.message || err}`);
  }
}

export async function applyLiveRoomAnswer() {
  const raw = document.getElementById('live-signal-in')?.value || '';
  const data = decodeLiveSignal(raw);
  if (!data || data.type !== 'answer' || !data.sdp || !pc) {
    toastFn('Bitte gültigen Antwort-Code (Answer) einfügen.');
    return;
  }
  try {
    liveRoom.partnerName = data.name || 'Partner';
    await pc.setRemoteDescription(data.sdp);
    toastFn('Verbinde P2P...');
  } catch (err) {
    toastFn(`Handshake-Fehler: ${err?.message || err}`);
  }
}

export function startLiveDemoPartner() {
  leaveLiveGymRoom({ silent: true });
  liveRoom.status = 'demo';
  liveRoom.role = 'demo';
  liveRoom.partnerName = 'Max (Live)';
  liveRoom.myVolume = 0;
  liveRoom.partnerVolume = 640;
  liveRoom.feed = [
    { id: 'd1', kind: 'system', text: '🤖 Live-Demo-Room gestartet mit Max!', ts: Date.now() },
    { id: 'd2', kind: 'set', from: 'Max (Live)', text: 'Bankdrücken: 80 kg × 8', isPR: false, self: false, ts: Date.now() - 5000 },
    { id: 'd3', kind: 'chat', from: 'Max (Live)', text: 'Yo! Bereit für ein paar schwere Sätze? 💪', self: false, ts: Date.now() - 2000 }
  ];
  const sampleEx = [
    ['Schrägbankdrücken', 32.5, 10],
    ['Rudern am Kabel', 70, 10],
    ['Kniebeugen', 100, 6],
    ['Seitheben', 14, 15],
    ['Trizepsdrücken', 35, 12]
  ];
  let idx = 0;
  demoTimer = setInterval(() => {
    if (liveRoom.status !== 'demo') return;
    const [ex, w, r] = sampleEx[idx % sampleEx.length];
    const isPR = idx % 3 === 2;
    const vol = w * r;
    liveRoom.partnerVolume += vol;
    addFeedEntry({
      kind: 'set',
      from: 'Max (Live)',
      text: `${ex}: ${w} kg × ${r}${isPR ? ' 🏆 PR!' : ''}`,
      isPR,
      self: false
    });
    idx++;
  }, 18000);
  renderLiveHubPanel();
  toastFn('🤖 Demo Live-Partner beigetreten!');
}

export function leaveLiveGymRoom({ silent = false } = {}) {
  if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
  try { dc?.close?.(); } catch {}
  try { pc?.close?.(); } catch {}
  dc = null;
  pc = null;
  liveRoom.status = 'idle';
  liveRoom.role = null;
  liveRoom.partnerName = '';
  liveRoom.signalCodeOut = '';
  liveRoom.myVolume = 0;
  liveRoom.partnerVolume = 0;
  if (!silent) {
    renderLiveHubPanel();
    toastFn('Live-Room verlassen.');
  }
}

export function sendLiveRoomChat() {
  const inp = document.getElementById('live-chat-input');
  const text = String(inp?.value || '').trim();
  if (!text) return;
  inp.value = '';
  addFeedEntry({ kind: 'chat', from: getMyDisplayName(), text, self: true });
  if (liveRoom.status === 'connected') {
    sendRawLivePayload({ kind: 'chat', from: getMyDisplayName(), text });
  } else if (liveRoom.status === 'demo') {
    setTimeout(() => {
      if (liveRoom.status !== 'demo') return;
      const replies = ['Stark, weiter so! 🔥', 'Sauberer Satz! Ich leg gleich nach 💪', 'Zeig her das PR-Volumen! 🏆'];
      addFeedEntry({ kind: 'chat', from: 'Max (Live)', text: replies[Math.floor(Math.random() * replies.length)], self: false });
    }, 900);
  }
}

export function broadcastLiveWorkoutEvent({ exercise, weight, reps, isPR = false } = {}) {
  if (liveRoom.status !== 'connected' && liveRoom.status !== 'demo') return;
  const vol = Math.max(0, (Number(weight) || 0) * (Number(reps) || 0));
  liveRoom.myVolume += vol;
  addFeedEntry({
    kind: 'set',
    from: getMyDisplayName(),
    text: `${exercise}: ${weight} kg × ${reps}${isPR ? ' 🏆 PR!' : ''}`,
    isPR: Boolean(isPR),
    self: true
  });
  if (liveRoom.status === 'connected') {
    sendRawLivePayload({ kind: 'set', from: getMyDisplayName(), exercise, weight, reps, volume: vol, isPR });
  } else if (liveRoom.status === 'demo' && isPR) {
    setTimeout(() => {
      if (liveRoom.status === 'demo') {
        addFeedEntry({ kind: 'chat', from: 'Max (Live)', text: `BOAH! Glückwunsch zum PR bei ${exercise}! 🏆🔥`, self: false });
      }
    }, 700);
  }
}

// ==========================================
// 3. 1-CLICK CLOUD INVITE & EDGE PROXY
// ==========================================
export function saveAiProxyUrl() {
  const url = String(document.getElementById('ai-proxy-url')?.value || '').trim().replace(/\/+$/, '');
  saveIntegrations({ ai: { proxyUrl: url } });
  toastFn(url ? '⚡ Edge-Proxy URL gespeichert!' : 'Edge-Proxy entfernt.');
}

export async function copyCloudInviteLink() {
  const code = encodeCloudInvite({
    url: integrations.cloud?.url,
    anonKey: integrations.cloud?.anonKey,
    gym: integrations.cloud?.gym,
    proxyUrl: integrations.ai?.proxyUrl
  });
  if (!code) {
    toastFn('Bitte zuerst Supabase URL oder Edge-Proxy URL speichern.');
    return;
  }
  const base = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'https://duc07qfdq.github.io/apex-gym-v7/';
  const link = `${base}?cloud=${encodeURIComponent(code)}`;
  try {
    await navigator.clipboard.writeText(link);
    toastFn('🔗 Team-Cloud-Einladung kopiert (ohne private Keys)!');
  } catch {
    toastFn('Einladungslink erzeugt.');
  }
}

function applyDecodedCloudInvite(obj) {
  if (!obj) return false;
  if (obj.url || obj.anonKey || obj.gym) {
    saveIntegrations({
      cloud: {
        ...(obj.url ? { url: obj.url } : {}),
        ...(obj.anonKey ? { anonKey: obj.anonKey } : {}),
        ...(obj.gym ? { gym: obj.gym } : {})
      }
    });
  }
  if (obj.proxyUrl) {
    saveIntegrations({ ai: { proxyUrl: obj.proxyUrl } });
  }
  onCloudAppliedCb(obj);
  return true;
}

export function importCloudInviteFromInput() {
  const raw = document.getElementById('cloud-invite-input')?.value || '';
  const obj = decodeCloudInvite(raw);
  if (!obj) {
    toastFn('Ungültiger Cloud-Einladungscode (APEXCLOUD1:...).');
    return false;
  }
  applyDecodedCloudInvite(obj);
  toastFn('☁️ Team-Cloud-Config übernommen!');
  return true;
}

export function importCloudInviteFromUrl() {
  if (typeof window === 'undefined' || !window.location?.search?.includes('cloud=')) return false;
  const params = new URLSearchParams(window.location.search);
  const obj = decodeCloudInvite(params.get('cloud') || '');
  if (!obj) return false;
  applyDecodedCloudInvite(obj);
  params.delete('cloud');
  const clean = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}${window.location.hash}`;
  window.history?.replaceState?.({}, '', clean);
  toastFn('☁️ Team-Cloud automatisch konfiguriert!');
  return true;
}

export function prefillLiveInviteFromUrl() {
  if (typeof window === 'undefined' || !window.location?.search?.includes('live=')) return false;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('live') || '';
  if (!code.includes('APEXLIVE1:')) return false;
  const inp = document.getElementById('live-signal-in');
  if (inp) inp.value = code;
  params.delete('live');
  const clean = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}${window.location.hash}`;
  window.history?.replaceState?.({}, '', clean);
  return true;
}

export async function copyEdgeWorkerCode() {
  const snippet = `// Deploy: npx wrangler deploy (secret GEMINI_API_KEY setzen)
// Quelle im Repo: deploy/cloudflare-worker-proxy.js`;
  try {
    const res = await fetch('./deploy/cloudflare-worker-proxy.js');
    const code = res.ok ? await res.text() : snippet;
    await navigator.clipboard.writeText(code);
    toastFn('⚡ Cloudflare Worker Code kopiert!');
  } catch {
    try { await navigator.clipboard.writeText(snippet); } catch {}
    toastFn('Siehe deploy/cloudflare-worker-proxy.js im Repo!');
  }
}

export async function copyLiveSignalOut() {
  if (!liveRoom.signalCodeOut) return;
  try {
    await navigator.clipboard.writeText(liveRoom.signalCodeOut);
    toastFn('📋 Signal-Code kopiert!');
  } catch {
    toastFn('Bitte Code manuell kopieren.');
  }
}

// ==========================================
// 4. UI RENDERER (#social-panel-live)
// ==========================================
export function renderLiveHubPanel() {
  const panel = document.getElementById('social-panel-live');
  if (!panel) return;
  const isActive = liveRoom.status === 'connected' || liveRoom.status === 'demo';
  const totalVol = Math.max(1, liveRoom.myVolume + liveRoom.partnerVolume);
  const myPct = isActive ? Math.round((liveRoom.myVolume / totalVol) * 100) : 50;

  const badgeMap = {
    idle: ['Offline', 'surface-soft text-muted'],
    creating: ['Erstelle...', 'bg-amber-500/20 text-amber-400'],
    waiting_answer: ['Warte auf Antwort', 'bg-amber-500/20 text-amber-400'],
    joining: ['Antwort bereit', 'bg-cyan-500/20 text-cyan-400'],
    connected: ['P2P Live', 'bg-emerald-500/20 text-emerald-400'],
    demo: ['Demo Live', 'bg-indigo-500/20 accent-text']
  };
  const [badgeTxt, badgeCls] = badgeMap[liveRoom.status] || badgeMap.idle;

  const feedHtml = liveRoom.feed.length
    ? liveRoom.feed.map((e) => {
        if (e.kind === 'system') return `<div class="text-[10px] text-center text-muted font-bold py-0.5">${escapeHtml(e.text)}</div>`;
        if (e.kind === 'set') {
          return `<div class="px-3 py-1.5 rounded-2xl ${e.self ? 'bg-indigo-500/20 border border-indigo-400/35' : 'surface-soft'} text-[11px] flex items-center justify-between gap-2">
            <span class="font-extrabold truncate">${e.isPR ? '🏆 ' : '🏋️ '}${escapeHtml(e.from)}: ${escapeHtml(e.text)}</span>
          </div>`;
        }
        return `<div class="flex ${e.self ? 'justify-end' : 'justify-start'}">
          <div class="max-w-[82%] px-3 py-1.5 rounded-2xl text-[11px] ${e.self ? 'accent-bg' : 'surface-soft'}">
            <span class="font-bold opacity-75 text-[9px] block">${escapeHtml(e.from)}</span>${escapeHtml(e.text)}
          </div>
        </div>`;
      }).join('')
    : `<div class="text-[11px] text-muted text-center py-6">Starte einen P2P-Room mit deinem Trainingspartner oder teste den Demo-Partner!</div>`;

  panel.innerHTML = `<div class="surface-card p-4 rounded-[28px] border space-y-3">
    <div class="flex items-center justify-between gap-2">
      <div>
        <div class="text-[10px] font-bold uppercase tracking-wider text-muted">WebRTC • Zero Server</div>
        <h3 class="text-sm font-black">${escapeHtml(tr('live.title', '📡 Live Gym-Room (P2P)'))}</h3>
      </div>
      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${badgeCls}">${escapeHtml(badgeTxt)}</span>
    </div>

    ${isActive ? `
      <div class="surface-soft p-3 rounded-2xl space-y-1.5">
        <div class="flex justify-between text-[10px] font-mono font-bold">
          <span>Du: ${liveRoom.myVolume.toLocaleString('de-DE')} kg</span>
          <span>${escapeHtml(liveRoom.partnerName || 'Partner')}: ${liveRoom.partnerVolume.toLocaleString('de-DE')} kg</span>
        </div>
        <div class="w-full h-2.5 rounded-full bg-rose-500/40 overflow-hidden flex">
          <div class="h-full accent-bg transition-all duration-300" style="width:${myPct}%"></div>
        </div>
      </div>
      <div class="h-44 overflow-y-auto space-y-1.5 pr-3">${feedHtml}</div>
      <div class="flex gap-1.5">
        <input type="text" id="live-chat-input" onkeydown="if(event.key==='Enter') sendLiveRoomChat()" placeholder="Live-Nachricht..." class="input-field flex-1 rounded-full px-3 py-1.5 text-xs border">
        <button type="button" onclick="sendLiveRoomChat()" class="px-3.5 py-1.5 rounded-full accent-bg text-xs font-extrabold">OK</button>
      </div>
      <button type="button" onclick="leaveLiveGymRoom()" class="w-full py-2 rounded-full surface-soft border text-[10px] font-bold text-rose-400">${escapeHtml(tr('live.leaveRoom', 'Verlassen'))}</button>
    ` : `
      <button type="button" onclick="startLiveDemoPartner()" class="w-full py-2.5 rounded-full accent-bg text-xs font-black">${escapeHtml(tr('live.demoPartner', '🤖 Demo Live-Partner'))}</button>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="createLiveGymRoom()" class="py-2 rounded-full surface-soft border text-[11px] font-extrabold">➕ ${escapeHtml(tr('live.createRoom', 'Room erstellen'))}</button>
        <button type="button" onclick="joinLiveGymRoom()" class="py-2 rounded-full surface-soft border text-[11px] font-extrabold">🔗 ${escapeHtml(tr('live.joinRoom', 'Beitreten'))}</button>
      </div>
      ${liveRoom.signalCodeOut ? `<div class="space-y-1">
        <div class="text-[10px] font-bold accent-text">${liveRoom.role === 'host' ? '1) Diesen Offer-Code an Partner senden:' : '2) Diesen Answer-Code zurück an Host senden:'}</div>
        <div class="flex gap-1.5">
          <input type="text" readonly value="${escapeAttr(liveRoom.signalCodeOut)}" class="input-field flex-1 rounded-full px-3 py-1.5 text-[10px] font-mono border">
          <button type="button" onclick="copyLiveSignalOut()" class="px-3 py-1.5 rounded-full accent-bg text-[10px] font-extrabold shrink-0">Copy</button>
        </div>
      </div>` : ''}
      <div class="flex gap-1.5">
        <input type="text" id="live-signal-in" placeholder="APEXLIVE1:... einfügen" class="input-field flex-1 rounded-full px-3 py-1.5 text-[10px] font-mono border">
        ${liveRoom.role === 'host'
          ? `<button type="button" onclick="applyLiveRoomAnswer()" class="px-3 py-1.5 rounded-full accent-bg text-[10px] font-extrabold shrink-0">Connect</button>`
          : `<button type="button" onclick="joinLiveGymRoom()" class="px-3 py-1.5 rounded-full surface-card border text-[10px] font-extrabold shrink-0">Join</button>`}
      </div>
    `}
  </div>`;
}
