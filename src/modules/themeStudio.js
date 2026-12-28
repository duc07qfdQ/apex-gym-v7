import { DEFAULT_THEME_SETTINGS, persistStateOnly, saveState, state } from '../state/store.js';

export const STUDIO_THEMES = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    icon: '🌌',
    bg1: '#060812',
    bg2: '#12122E',
    bg3: '#05070E',
    accent: '#6366F1',
    accent2: '#38BDF8',
    glow: '#6366F1',
    glow2: '#38BDF8',
    cardTint: '#0F172A',
    borderRgb: '148,163,184'
  },
  gold: {
    id: 'gold',
    label: 'Gold',
    icon: '🏆',
    bg1: '#090806',
    bg2: '#211808',
    bg3: '#070604',
    accent: '#FACC15',
    accent2: '#F59E0B',
    glow: '#FACC15',
    glow2: '#F59E0B',
    cardTint: '#1C160A',
    borderRgb: '250,204,21'
  },
  crimson: {
    id: 'crimson',
    label: 'Thermal',
    icon: '🔥',
    bg1: '#0B0609',
    bg2: '#250C17',
    bg3: '#070406',
    accent: '#F43F5E',
    accent2: '#FB923C',
    glow: '#F43F5E',
    glow2: '#FB923C',
    cardTint: '#1E0E14',
    borderRgb: '244,63,94'
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    icon: '💚',
    bg1: '#040C09',
    bg2: '#0B251B',
    bg3: '#030806',
    accent: '#10B981',
    accent2: '#34D399',
    glow: '#10B981',
    glow2: '#2DD4BF',
    cardTint: '#0A1C16',
    borderRgb: '52,211,153'
  }
};

function clamp(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function hexToRgb(hex) {
  const clean = String(hex || '').trim().replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return { r: 99, g: 102, b: 241 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

export function rgbToHex(r, g, b) {
  const toH = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

export function mixHex(hexA, hexB, t) {
  const ratio = clamp(t, 0, 1, 0.5);
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * ratio,
    a.g + (b.g - a.g) * ratio,
    a.b + (b.b - a.b) * ratio
  );
}

export function shiftHueLightness(hex, lightenAmt = 0.25) {
  const target = lightenAmt >= 0 ? '#FFFFFF' : '#000000';
  return mixHex(hex, target, Math.abs(lightenAmt));
}

export function isLightColor(hex) {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  const lum = 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
  return lum > 0.56;
}

function rgbaStr(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Number(alpha).toFixed(3)})`;
}

function ensureThemeObj() {
  if (!state.settings) state.settings = {};
  if (!state.settings.theme || typeof state.settings.theme !== 'object') {
    state.settings.theme = { ...DEFAULT_THEME_SETTINGS };
  }
  return state.settings.theme;
}

export function computeThemeCssVars(themeCfg = DEFAULT_THEME_SETTINGS, isDark = true) {
  const cfg = { ...DEFAULT_THEME_SETTINGS, ...(themeCfg || {}) };
  const isCustom = cfg.preset === 'custom';
  const preset = STUDIO_THEMES[cfg.preset] || STUDIO_THEMES.obsidian;

  const accent = isCustom ? (cfg.customAccent || preset.accent) : preset.accent;
  const accent2 = isCustom ? shiftHueLightness(accent, 0.24) : preset.accent2;
  const accentInk = isLightColor(accent) ? '#09090B' : '#FFFFFF';

  const baseBg1 = isCustom ? (cfg.customBg || preset.bg1) : preset.bg1;
  const baseBg2 = isCustom ? mixHex(baseBg1, accent, 0.19) : preset.bg2;
  const baseBg3 = isCustom ? mixHex(baseBg1, '#000000', 0.25) : preset.bg3;
  const baseCardTint = isCustom ? mixHex(baseBg1, '#FFFFFF', 0.08) : preset.cardTint;
  const borderRgbObj = isCustom ? hexToRgb(mixHex(accent, '#CBD5E1', 0.52)) : null;
  const borderRgb = isCustom ? `${borderRgbObj.r},${borderRgbObj.g},${borderRgbObj.b}` : preset.borderRgb;

  const oledDepth = clamp(cfg.oledDepth, 0, 100, DEFAULT_THEME_SETTINGS.oledDepth);
  const oledRatio = oledDepth / 100;
  // At oledDepth = 100, primary background reaches pure #000000
  const bg1 = oledDepth >= 98 ? '#000000' : mixHex(baseBg1, '#000000', oledRatio * 0.92);
  const bg2 = oledDepth >= 98 ? '#000000' : mixHex(baseBg2, '#000000', oledRatio * 0.88);
  const bg3 = oledDepth >= 98 ? '#000000' : mixHex(baseBg3, '#000000', oledRatio * 0.95);
  const cardTint = oledDepth >= 98 ? '#07080C' : mixHex(baseCardTint, '#000000', oledRatio * 0.62);

  const contrast = clamp(cfg.cardContrast, 40, 100, DEFAULT_THEME_SETTINGS.cardContrast);
  const cNorm = (contrast - 40) / 60; // 0..1
  const cardAlpha = 0.46 + cNorm * 0.44;
  const borderAlpha = 0.09 + cNorm * 0.25;
  const insetAlpha = 0.04 + cNorm * 0.09;

  const glow = clamp(cfg.glowIntensity, 0, 100, DEFAULT_THEME_SETTINGS.glowIntensity) / 100;
  const glow1Alpha = glow * 0.36;
  const glow2Alpha = glow * 0.24;

  const accentTextDark = isLightColor(accent) ? shiftHueLightness(accent, 0.14) : mixHex(accent, '#FFFFFF', 0.38);
  const accentTextLight = isLightColor(accent) ? mixHex(accent, '#09090B', 0.42) : mixHex(accent, '#0F172A', 0.12);

  const gridAlpha = cfg.studioGrid ? '0.038' : '0';

  return {
    '--studio-bg-1': bg1,
    '--studio-bg-2': bg2,
    '--studio-bg-3': bg3,
    '--studio-card-bg': rgbaStr(cardTint, cardAlpha),
    '--studio-card-border': `rgba(${borderRgb},${borderAlpha.toFixed(3)})`,
    '--studio-card-inset': insetAlpha.toFixed(3),
    '--studio-soft-bg': rgbaStr(mixHex(cardTint, '#FFFFFF', 0.07), Math.min(0.86, cardAlpha * 0.88)),
    '--studio-soft-border': `rgba(${borderRgb},${(borderAlpha * 0.58).toFixed(3)})`,
    '--studio-input-bg': rgbaStr(mixHex(cardTint, '#000000', 0.28), Math.min(0.95, cardAlpha + 0.12)),
    '--studio-topbar-bg': rgbaStr(bg1, 0.82),
    '--studio-nav-bg': rgbaStr(mixHex(cardTint, bg1, 0.38), 0.88),
    '--studio-accent': accent,
    '--studio-accent-2': accent2,
    '--studio-accent-ink': accentInk,
    '--studio-accent-text': isDark ? accentTextDark : accentTextLight,
    '--studio-accent-soft': rgbaStr(accent, isDark ? 0.22 : 0.12),
    '--studio-glow-1': rgbaStr(isCustom ? accent : preset.glow, glow1Alpha),
    '--studio-glow-2': rgbaStr(isCustom ? accent2 : preset.glow2, glow2Alpha),
    '--studio-grid-alpha': gridAlpha,
    '--studio-focus-bg': bg1
  };
}

export function applyThemeCalibration() {
  const cfg = ensureThemeObj();
  const isDark = Boolean(state.darkMode);
  const vars = computeThemeCssVars(cfg, isDark);

  const root = typeof document !== 'undefined' ? document.documentElement : null;
  if (root?.classList?.toggle) {
    root.classList.toggle('dark-mode', isDark);
  }
  if (root?.style?.setProperty) {
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  }
  if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && typeof meta.setAttribute === 'function') {
      meta.setAttribute('content', isDark ? vars['--studio-bg-1'] : '#F8FAFC');
    }
  }
  syncThemeControlsUI();
  return vars;
}

export function syncThemeControlsUI() {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  const cfg = ensureThemeObj();

  Object.keys(STUDIO_THEMES).forEach((id) => {
    const btn = document.getElementById(`theme-preset-${id}`);
    if (!btn) return;
    const active = cfg.preset === id;
    btn.classList.toggle('ring-2', active);
    btn.classList.toggle('ring-white/80', active);
    btn.classList.toggle('border-transparent', active);
    btn.classList.toggle('opacity-75', !active);
  });

  const preset = STUDIO_THEMES[cfg.preset] || STUDIO_THEMES.obsidian;
  const bgInput = document.getElementById('theme-custom-bg');
  if (bgInput) bgInput.value = cfg.preset === 'custom' ? cfg.customBg : preset.bg1;
  const accInput = document.getElementById('theme-custom-accent');
  if (accInput) accInput.value = cfg.preset === 'custom' ? cfg.customAccent : preset.accent;

  const setRange = (id, valId, val) => {
    const el = document.getElementById(id);
    if (el) el.value = String(val);
    const lbl = document.getElementById(valId);
    if (lbl) lbl.textContent = `${val}%`;
  };
  setRange('theme-oled-slider', 'theme-oled-val', cfg.oledDepth);
  setRange('theme-contrast-slider', 'theme-contrast-val', cfg.cardContrast);
  setRange('theme-glow-slider', 'theme-glow-val', cfg.glowIntensity);

  const gridEl = document.getElementById('theme-grid-toggle');
  if (gridEl) gridEl.checked = Boolean(cfg.studioGrid);
  const darkEl = document.getElementById('theme-dark-toggle');
  if (darkEl) darkEl.checked = Boolean(state.darkMode);
}

export function selectStudioThemePreset(presetId) {
  const th = STUDIO_THEMES[presetId];
  if (!th) return;
  const cfg = ensureThemeObj();
  cfg.preset = presetId;
  cfg.customBg = th.bg1;
  cfg.customAccent = th.accent;
  state.darkMode = true;
  applyThemeCalibration();
  saveState();
}

export function setCustomThemeColor(field, hexVal) {
  const val = String(hexVal || '').trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(val)) return;
  const cfg = ensureThemeObj();
  const basePreset = STUDIO_THEMES[cfg.preset] || STUDIO_THEMES.obsidian;
  if (cfg.preset !== 'custom') {
    cfg.customBg = basePreset.bg1;
    cfg.customAccent = basePreset.accent;
  }
  cfg.preset = 'custom';
  if (field === 'customBg') cfg.customBg = val;
  if (field === 'customAccent') cfg.customAccent = val;
  applyThemeCalibration();
  persistStateOnly();
}

export function updateThemeSlider(field, val) {
  const cfg = ensureThemeObj();
  if (field === 'oledDepth') cfg.oledDepth = Math.round(clamp(val, 0, 100, DEFAULT_THEME_SETTINGS.oledDepth));
  if (field === 'cardContrast') cfg.cardContrast = Math.round(clamp(val, 40, 100, DEFAULT_THEME_SETTINGS.cardContrast));
  if (field === 'glowIntensity') cfg.glowIntensity = Math.round(clamp(val, 0, 100, DEFAULT_THEME_SETTINGS.glowIntensity));
  applyThemeCalibration();
  persistStateOnly();
}

export function toggleStudioGrid(checked) {
  const cfg = ensureThemeObj();
  cfg.studioGrid = Boolean(checked);
  applyThemeCalibration();
  persistStateOnly();
}

export function resetThemeCalibration() {
  state.settings.theme = { ...DEFAULT_THEME_SETTINGS };
  state.darkMode = true;
  applyThemeCalibration();
  saveState();
}
