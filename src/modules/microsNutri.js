import { ensureDayLog, integrations, saveState, state } from '../state/store.js';
import { escapeAttr, escapeHtml, getTodayKey } from '../utils/helpers.js';
import { closeModal, openModal } from './modals.js';

export const MICRO_TARGETS = {
  caffeineMaxMg: 300,
  caffeineCutoffHour: 15,
  magnesiumMg: 380,
  sodiumMg: 2300,
  potassiumMg: 3500,
  vitDIu: 2000,
  omega3Mg: 1500
};

export const MICRO_PRESETS = {
  espresso: { label: '☕ Espresso', caffeineMg: 80, sodiumMg: 0, potassiumMg: 40, magnesiumMg: 0, vitDIu: 0, omega3Mg: 0 },
  preworkout: { label: '⚡ Pre-Workout', caffeineMg: 200, sodiumMg: 300, potassiumMg: 100, magnesiumMg: 50, vitDIu: 0, omega3Mg: 0 },
  electrolytes: { label: '💧 Elektrolyte', caffeineMg: 0, sodiumMg: 600, potassiumMg: 400, magnesiumMg: 120, vitDIu: 0, omega3Mg: 0 },
  magnesium: { label: '🌙 Magnesium', caffeineMg: 0, sodiumMg: 0, potassiumMg: 0, magnesiumMg: 300, vitDIu: 0, omega3Mg: 0 },
  vitd_omega: { label: '☀️ D3 + Omega-3', caffeineMg: 0, sodiumMg: 0, potassiumMg: 0, magnesiumMg: 0, vitDIu: 2000, omega3Mg: 1000 }
};

export const FRIDGE_QUICK_ITEMS = [
  'Hähnchen', 'Eier', 'Skyr', 'Reis', 'Haferflocken', 'Lachs', 'Thunfisch', 'Brokkoli',
  'Spinat', 'Avocado', 'Banane', 'Kartoffeln', 'Pasta', 'Tofu', 'Quark', 'Paprika'
];

let toastFn = () => {};
let openMacroChefWithIngredientsFn = () => {};
let detectedFridgeItems = new Set();

export function configureMicros({ showToast, openMacroChefWithIngredients } = {}) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof openMacroChefWithIngredients === 'function') openMacroChefWithIngredientsFn = openMacroChefWithIngredients;
}

// Friendly advisory tips ONLY — NEVER imperative commands!
export function buildMicroNutritionTips(micros = {}, nowHour = new Date().getHours()) {
  const tips = [];
  const caf = Number(micros.caffeineMg) || 0;
  const na = Number(micros.sodiumMg) || 0;
  const k = Number(micros.potassiumMg) || 0;
  const mg = Number(micros.magnesiumMg) || 0;
  const vitD = Number(micros.vitDIu) || 0;
  const om3 = Number(micros.omega3Mg) || 0;

  if (nowHour >= MICRO_TARGETS.caffeineCutoffHour && caf > 0) {
    tips.push({
      icon: '☕',
      tone: 'amber',
      text: 'Tipp: Nimm am besten nach 15:00 Uhr kein Koffein mehr zu dir, damit dein Schlaf heute Nacht richtig erholsam bleibt.'
    });
  } else if (caf >= MICRO_TARGETS.caffeineMaxMg) {
    tips.push({
      icon: '💤',
      tone: 'amber',
      text: `Tipp: Du liegst heute bei ca. ${caf} mg Koffein — am besten für den Rest des Tages auf Wasser oder koffeinfreie Drinks setzen.`
    });
  } else if (nowHour < MICRO_TARGETS.caffeineCutoffHour && caf === 0) {
    tips.push({
      icon: '☕',
      tone: 'indigo',
      text: 'Tipp: Falls du vor dem Training Koffein nutzt, plane es am besten bis ca. 15:00 Uhr ein.'
    });
  }

  if (na < 1000 || k < 1200) {
    tips.push({
      icon: '💧',
      tone: 'cyan',
      text: 'Empfehlung: Ein Glas Wasser mit etwas Natrium und Kalium kann deinen Pump und deine Regeneration spürbar unterstützen.'
    });
  }

  if (mg < 200) {
    tips.push({
      icon: '🌙',
      tone: 'violet',
      text: 'Tipp: Rund 300–400 mg Magnesium (z. B. am Abend) unterstützen oft entspannte Muskeln und guten Schlaf.'
    });
  }

  if (vitD < 1000 || om3 < 500) {
    tips.push({
      icon: '☀️',
      tone: 'emerald',
      text: 'Empfehlung: Vitamin D und Omega-3 passen super zu einer leicht fetthaltigen Mahlzeit.'
    });
  }

  return tips;
}

export function addMicroPreset(presetId) {
  const p = MICRO_PRESETS[presetId];
  if (!p) return;
  const log = ensureDayLog(getTodayKey());
  if (!log.micros) log.micros = { caffeineMg: 0, caffeineLastHour: null, magnesiumMg: 0, sodiumMg: 0, potassiumMg: 0, vitDIu: 0, omega3Mg: 0 };
  log.micros.caffeineMg = (Number(log.micros.caffeineMg) || 0) + p.caffeineMg;
  if (p.caffeineMg > 0) log.micros.caffeineLastHour = new Date().getHours();
  log.micros.sodiumMg = (Number(log.micros.sodiumMg) || 0) + p.sodiumMg;
  log.micros.potassiumMg = (Number(log.micros.potassiumMg) || 0) + p.potassiumMg;
  log.micros.magnesiumMg = (Number(log.micros.magnesiumMg) || 0) + p.magnesiumMg;
  log.micros.vitDIu = (Number(log.micros.vitDIu) || 0) + p.vitDIu;
  log.micros.omega3Mg = (Number(log.micros.omega3Mg) || 0) + p.omega3Mg;
  saveState();
  renderMicrosCard();
  if (p.caffeineMg > 0 && new Date().getHours() >= 15) {
    toastFn('Tipp: Nach 15:00 Uhr am besten koffeinfrei bleiben, für noch besseren Schlaf.');
  } else {
    toastFn(`+ ${p.label} eingetragen!`);
  }
}

export function resetTodayMicros() {
  const log = ensureDayLog(getTodayKey());
  log.micros = { caffeineMg: 0, caffeineLastHour: null, magnesiumMg: 0, sodiumMg: 0, potassiumMg: 0, vitDIu: 0, omega3Mg: 0 };
  saveState();
  renderMicrosCard();
  toastFn('Mikros für heute zurückgesetzt.');
}

function renderBar(label, val, max, unit, colorCls) {
  const pct = Math.min(100, Math.round(((Number(val) || 0) / Math.max(1, max)) * 100));
  return `<div class="space-y-0.5">
    <div class="flex justify-between text-[10px] font-bold"><span>${escapeHtml(label)}</span><span class="font-mono text-muted">${Math.round(val || 0)}/${max}${unit}</span></div>
    <div class="h-1.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full ${colorCls} transition-all" style="width:${pct}%"></div></div>
  </div>`;
}

export function renderMicrosCard() {
  const box = document.getElementById('food-micros-card');
  if (!box) return;
  const log = ensureDayLog(getTodayKey());
  const m = log.micros || {};
  const tips = buildMicroNutritionTips(m, new Date().getHours()).slice(0, 2);

  const presetsHtml = Object.entries(MICRO_PRESETS)
    .map(([id, p]) => `<button type="button" onclick="addMicroPreset('${escapeAttr(id)}')" class="px-2.5 py-1 rounded-full surface-soft border text-[10px] font-extrabold shrink-0 active:scale-95 transition">${escapeHtml(p.label)}</button>`)
    .join('');

  const tipsHtml = tips
    .map((tp) => `<div class="p-2.5 rounded-2xl surface-soft border border-white/10 text-[10px] leading-relaxed font-semibold">${tp.icon} ${escapeHtml(tp.text)}</div>`)
    .join('');

  box.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <div>
        <div class="text-[10px] font-bold uppercase tracking-wider text-muted">Empfehlungen & Timing</div>
        <h3 class="text-sm font-black">💊 Mikros, Elektrolyte & Koffein</h3>
      </div>
      <button type="button" onclick="resetTodayMicros()" class="text-[10px] font-bold text-muted">Reset</button>
    </div>
    <div class="grid grid-cols-2 gap-2">
      ${renderBar('Koffein', m.caffeineMg, MICRO_TARGETS.caffeineMaxMg, 'mg', 'bg-amber-400')}
      ${renderBar('Magnesium', m.magnesiumMg, MICRO_TARGETS.magnesiumMg, 'mg', 'bg-violet-400')}
      ${renderBar('Natrium', m.sodiumMg, MICRO_TARGETS.sodiumMg, 'mg', 'bg-sky-400')}
      ${renderBar('Kalium', m.potassiumMg, MICRO_TARGETS.potassiumMg, 'mg', 'bg-cyan-400')}
      ${renderBar('Vitamin D', m.vitDIu, MICRO_TARGETS.vitDIu, 'IE', 'bg-yellow-400')}
      ${renderBar('Omega-3', m.omega3Mg, MICRO_TARGETS.omega3Mg, 'mg', 'bg-emerald-400')}
    </div>
    <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">${presetsHtml}</div>
    <div class="space-y-1.5">${tipsHtml}</div>
  `;
}

// ==========================================
// FRIDGE / RECEIPT PHOTO SCANNER
// ==========================================
export function openFridgeScannerModal() {
  openModal('fridge-scan-modal');
  renderFridgeChips();
}

export function toggleFridgeDetectedChip(name) {
  if (detectedFridgeItems.has(name)) detectedFridgeItems.delete(name);
  else detectedFridgeItems.add(name);
  renderFridgeChips();
}

export function renderFridgeChips() {
  const box = document.getElementById('fs-chips-box');
  if (!box) return;
  const all = [...new Set([...FRIDGE_QUICK_ITEMS, ...detectedFridgeItems])];
  box.innerHTML = all.map((item) => {
    const active = detectedFridgeItems.has(item);
    return `<button type="button" onclick="toggleFridgeDetectedChip('${escapeAttr(item)}')" class="px-2.5 py-1 rounded-full text-[10px] font-bold transition ${active ? 'accent-bg' : 'surface-soft border text-muted'}">${active ? '✓ ' : '+ '}${escapeHtml(item)}</button>`;
  }).join('');
}

export async function handleFridgePhotoFile(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  const statusEl = document.getElementById('fs-status');
  const prevImg = document.getElementById('fs-preview');

  const reader = new FileReader();
  reader.onload = async () => {
    const dataUrl = String(reader.result || '');
    if (prevImg) { prevImg.src = dataUrl; prevImg.classList.remove('hidden'); }
    const apiKey = integrations.ai?.apiKey;
    const proxyUrl = integrations.ai?.proxyUrl || (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APEX_AI_PROXY_URL) || '';
    if (!apiKey && !proxyUrl) {
      if (statusEl) statusEl.textContent = '✓ Foto bereit — tippe unten einfach deine erkannten Zutaten an!';
      return;
    }
    if (statusEl) statusEl.textContent = '🔍 Smart-Vision erkennt Zutaten auf dem Foto...';
    try {
      const b64 = dataUrl.split(',')[1] || '';
      const mime = file.type || 'image/jpeg';
      const bodyPayload = {
        contents: [{
          parts: [
            { text: 'Erkenne alle Lebensmittel/Zutaten auf diesem Kühlschrank- oder Kassenbon-Foto. Antworte NUR mit einem JSON-Array kurzer deutscher Wörter, z.B. ["Hähnchen","Eier","Spinat"].' },
            { inline_data: { mime_type: mime, data: b64 } }
          ]
        }]
      };
      const model = integrations.ai?.model || 'gemini-2.5-flash';
      const url = proxyUrl
        ? `${proxyUrl.replace(/\/+$/, '')}/ai`
        : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(proxyUrl ? { model, body: bodyPayload } : bodyPayload)
      });
      const json = await res.json();
      const rawTxt = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const match = rawTxt.match(/\[[\s\S]*\]/);
      if (match) {
        const list = JSON.parse(match[0]);
        if (Array.isArray(list)) {
          list.slice(0, 12).forEach((x) => { const clean = String(x || '').trim(); if (clean) detectedFridgeItems.add(clean); });
          renderFridgeChips();
          if (statusEl) statusEl.textContent = `✓ ${list.length} Zutaten erkannt!`;
          return;
        }
      }
      if (statusEl) statusEl.textContent = 'Tipp: Wähle erkannte Zutaten einfach unten direkt an.';
    } catch {
      if (statusEl) statusEl.textContent = 'Offline-Modus: Zutaten bitte kurz unten antippen.';
    }
  };
  reader.readAsDataURL(file);
  event.target.value = '';
}

export function applyFridgeIngredientsToChef() {
  const arr = [...detectedFridgeItems];
  closeModal('fridge-scan-modal');
  openMacroChefWithIngredientsFn(arr.join(', '));
  if (arr.length) toastFn(`👨‍🍳 ${arr.length} Zutaten an Macro-Chef übergeben!`);
}
