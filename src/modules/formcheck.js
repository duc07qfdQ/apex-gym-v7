import { state } from '../state/store.js';
import { computeBodyFatValue, escapeAttr, escapeHtml, formatDateLabel, getTodayKey } from '../utils/helpers.js';

const DB_NAME = 'apex_gym_photos_v1';
const STORE_NAME = 'progress_photos';

let toastFn = () => {};
let photoCache = [];
let beforeId = null;
let afterId = null;
let sliderPct = 50;

export function configureFormCheck({ showToast } = {}) {
  if (typeof showToast === 'function') toastFn = showToast;
}

function openPhotoDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB nicht verfügbar'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('DB-Fehler'));
  });
}

async function dbGetAll() {
  try {
    const db = await openPhotoDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return photoCache.slice();
  }
}

async function dbPut(entry) {
  try {
    const db = await openPhotoDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback in-memory
  }
}

async function dbDelete(id) {
  try {
    const db = await openPhotoDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback in-memory
  }
}

function compressImageFile(file, maxSide = 760) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function initFormCheck() {
  const all = await dbGetAll();
  photoCache = (all || []).sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
  syncSelectedIds();
  renderFormCheck();
}

function syncSelectedIds() {
  if (photoCache.length === 0) {
    beforeId = null;
    afterId = null;
    return;
  }
  if (!afterId || !photoCache.some((p) => p.id === afterId)) {
    afterId = photoCache[0].id;
  }
  if (!beforeId || !photoCache.some((p) => p.id === beforeId)) {
    beforeId = photoCache[photoCache.length - 1].id;
  }
}

export async function handleFormCheckUpload(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await compressImageFile(file, 760);
    const wLogs = state.weightLogs || [];
    const weight = wLogs.length ? Number(wLogs[wLogs.length - 1]) : 78;
    const kfa = Number(computeBodyFatValue(state.bodyStats).toFixed(1));
    const entry = {
      id: 'fc_' + Date.now(),
      ts: Date.now(),
      date: getTodayKey(),
      weight,
      kfa,
      dataUrl
    };
    await dbPut(entry);
    photoCache.unshift(entry);
    afterId = entry.id;
    if (photoCache.length >= 2 && !beforeId) beforeId = photoCache[photoCache.length - 1].id;
    else if (photoCache.length === 1) beforeId = entry.id;
    renderFormCheck();
    toastFn(`📸 Form-Check lokal gespeichert (${weight} kg • ${kfa}% KFA)!`);
  } catch {
    toastFn('Foto konnte nicht verarbeitet werden.');
  } finally {
    if (event?.target) event.target.value = '';
  }
}

export function setFormCheckCompare(side, id) {
  if (side === 'before') beforeId = id;
  else afterId = id;
  renderFormCheck();
}

export function updateFormCheckSlider(val) {
  sliderPct = Math.max(0, Math.min(100, Number(val) || 50));
  const overlay = document.getElementById('fc-after-overlay');
  const line = document.getElementById('fc-slider-line');
  if (overlay) overlay.style.clipPath = `inset(0 ${100 - sliderPct}% 0 0)`;
  if (line) line.style.left = `${sliderPct}%`;
}

export async function deleteFormCheckPhoto(id) {
  await dbDelete(id);
  photoCache = photoCache.filter((p) => p.id !== id);
  syncSelectedIds();
  renderFormCheck();
  toastFn('Form-Check Foto entfernt.');
}

export function renderFormCheck() {
  const box = document.getElementById('form-check-box');
  if (!box) return;
  if (!photoCache.length) {
    box.innerHTML = `<div class="surface-soft p-4 rounded-2xl text-center space-y-1.5">
      <div class="text-2xl">📸</div>
      <div class="text-xs font-extrabold">100 % Privat auf deinem Gerät</div>
      <div class="text-[10px] text-muted">Fotos werden nur lokal in deinem Browser (IndexedDB) gespeichert – kein Cloud-Upload. Lade 2 Fotos hoch für den Vorher/Nachher-Slider!</div>
    </div>`;
    return;
  }

  const before = photoCache.find((p) => p.id === beforeId) || photoCache[photoCache.length - 1];
  const after = photoCache.find((p) => p.id === afterId) || photoCache[0];
  const hasPair = photoCache.length >= 2 && before.id !== after.id;

  const viewerHtml = hasPair
    ? `<div class="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[3/4] max-h-72 mx-auto select-none border">
        <img src="${after.dataUrl}" alt="Nachher" class="w-full h-full object-cover">
        <div id="fc-after-overlay" class="absolute inset-0 overflow-hidden" style="clip-path:inset(0 ${100 - sliderPct}% 0 0)">
          <img src="${before.dataUrl}" alt="Vorher" class="w-full h-full object-cover">
        </div>
        <div id="fc-slider-line" class="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.8)] pointer-events-none" style="left:${sliderPct}%"></div>
        <div class="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-[9px] font-mono font-bold">Vorher: ${escapeHtml(formatDateLabel(before.date))} • ${before.weight}kg</div>
        <div class="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-indigo-600/85 text-white text-[9px] font-mono font-bold">Nachher: ${escapeHtml(formatDateLabel(after.date))} • ${after.weight}kg</div>
      </div>
      <input type="range" min="0" max="100" value="${sliderPct}" oninput="updateFormCheckSlider(this.value)" aria-label="Vorher-Nachher-Regler" class="w-full accent-indigo-500">`
    : `<div class="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[3/4] max-h-64 mx-auto border">
        <img src="${after.dataUrl}" alt="Form-Check" class="w-full h-full object-cover">
        <div class="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-black/70 text-white text-[10px] font-mono font-bold">${escapeHtml(formatDateLabel(after.date))} • ${after.weight} kg • ${after.kfa}% KFA</div>
      </div>
      <div class="text-[10px] text-center text-muted">Lade ein zweites Foto hoch, um den Vorher/Nachher-Slider freizuschalten!</div>`;

  const thumbsHtml = `<div class="flex gap-2 overflow-x-auto no-scrollbar pt-1">
    ${photoCache.map((p) => {
      const isB = p.id === before.id;
      const isA = p.id === after.id;
      return `<div class="shrink-0 w-20 space-y-1 text-center">
        <div class="relative rounded-xl overflow-hidden h-20 border ${isA ? 'ring-2 ring-indigo-500' : isB ? 'ring-2 ring-amber-400' : ''}">
          <img src="${p.dataUrl}" alt="${escapeAttr(p.date)}" class="w-full h-full object-cover">
          <button type="button" onclick="deleteFormCheckPhoto('${escapeAttr(p.id)}')" aria-label="Foto löschen" class="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white text-[9px]">✕</button>
        </div>
        <div class="text-[9px] font-mono text-muted truncate">${escapeHtml(p.date.slice(5))} · ${p.weight}kg</div>
        <div class="grid grid-cols-2 gap-0.5 text-[8px] font-black">
          <button type="button" onclick="setFormCheckCompare('before','${escapeAttr(p.id)}')" class="py-0.5 rounded ${isB ? 'bg-amber-400 text-slate-950' : 'surface-soft'}">V</button>
          <button type="button" onclick="setFormCheckCompare('after','${escapeAttr(p.id)}')" class="py-0.5 rounded ${isA ? 'accent-bg' : 'surface-soft'}">N</button>
        </div>
      </div>`;
    }).join('')}
  </div>`;

  box.innerHTML = viewerHtml + thumbsHtml;
}
