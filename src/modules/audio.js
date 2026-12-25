import { escapeHtml } from '../utils/helpers.js';

let mp3Tracks = [];
const mp3Player = typeof Audio !== 'undefined' ? new Audio() : { pause() {}, play() { return Promise.resolve(); }, src: '' };

export function switchAudioMode(m) {
  ['spotify', 'apple', 'mp3'].forEach((k) => {
    document.getElementById(`audio-panel-${k}`)?.classList.toggle('hidden', k !== m);
    const btn = document.getElementById(`amode-${k}`);
    if (btn) {
      btn.className =
        k === m
          ? 'py-2 rounded-full text-[11px] font-extrabold bg-white text-zinc-950 shadow-sm'
          : 'py-2 rounded-full text-[11px] font-extrabold text-muted';
    }
  });
}

export function loadCustomSpotify() {
  const raw = document.getElementById('spotify-url-input')?.value.trim() || '';
  const match = raw.match(/playlist\/([a-zA-Z0-9]+)/);
  const pid = match ? match[1] : raw;
  const iframe = document.getElementById('spotify-iframe');
  if (pid && iframe) {
    iframe.src = `https://open.spotify.com/embed/playlist/${encodeURIComponent(pid)}?utm_source=generator`;
  }
}

export function loadCustomApple() {
  const raw = document.getElementById('apple-url-input')?.value.trim() || '';
  const iframe = document.getElementById('apple-iframe');
  if (raw.includes('music.apple.com') && iframe) {
    iframe.src = raw.replace('music.apple.com', 'embed.music.apple.com');
  }
}

export function handleMp3Upload(e) {
  const files = Array.from(e.target.files || []);
  files.forEach((f) => mp3Tracks.push({ name: f.name, url: URL.createObjectURL(f) }));
  const box = document.getElementById('mp3-list');
  if (!box) return;
  box.innerHTML = mp3Tracks
    .map(
      (t, idx) =>
        `<button type="button" onclick="playMp3Track(${idx})" class="w-full surface-soft p-2.5 rounded-2xl flex justify-between gap-2"><span class="truncate">${escapeHtml(t.name)}</span><span>▶</span></button>`
    )
    .join('');
}

export function playMp3Track(idx) {
  const t = mp3Tracks[idx];
  if (!t) return;
  try {
    mp3Player.pause();
    mp3Player.src = t.url;
    mp3Player.play().catch(() => {});
  } catch (err) {}
}
