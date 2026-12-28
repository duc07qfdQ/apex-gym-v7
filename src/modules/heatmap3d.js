import * as THREE from 'three';
import { MUSCLE_ANATOMY, STRENGTH_TIERS, getMuscleStrengthMap } from '../data/catalog.js';
import {
  addMuscleLoad,
  clearMuscleLog,
  getEffectiveMuscleMap,
  getMuscleStatus,
  saveState,
  setMuscleLog,
  state
} from '../state/store.js';
import { escapeHtml } from '../utils/helpers.js';
import { getCachedGlbBuffer, loadMedicalAnatomyGLB } from './anatomyGlb.js';
import { buildAnatomicalFigure3D, createHighDefFiberTextures } from './anatomyMesh.js';

const DEFAULT_CAM_DIST = 6.85;
const DEFAULT_CAM_Y = 0.08;

const MUSCLE_CAMERA_TARGETS = {
  'Brust': { y: 0.72, dist: 3.6, rotY: 0.0 },
  'Vordere Schulter': { y: 0.85, dist: 3.7, rotY: 0.35 },
  'Hintere Schulter': { y: 0.85, dist: 3.7, rotY: Math.PI - 0.35 },
  'Trapez': { y: 0.96, dist: 3.7, rotY: Math.PI },
  'Lat / Rücken': { y: 0.62, dist: 4.1, rotY: Math.PI },
  'Unterer Rücken': { y: 0.36, dist: 3.8, rotY: Math.PI },
  'Core / Bauch': { y: 0.42, dist: 3.6, rotY: 0.0 },
  'Obliques': { y: 0.40, dist: 3.7, rotY: 0.85 },
  'Bizeps': { y: 0.62, dist: 3.6, rotY: 0.55 },
  'Trizeps': { y: 0.64, dist: 3.6, rotY: Math.PI - 0.55 },
  'Unterarme': { y: 0.24, dist: 3.8, rotY: 0.65 },
  'Glutes / Po': { y: 0.04, dist: 3.8, rotY: Math.PI },
  'Quadrizeps': { y: -0.38, dist: 4.1, rotY: 0.0 },
  'Hamstrings': { y: -0.40, dist: 4.1, rotY: Math.PI },
  'Waden': { y: -1.04, dist: 3.9, rotY: Math.PI }
};

let isTrainingTabVisible = () => false;
let toastFn = () => {};

export function configureHeatmap({ isTrainingTab, showToast }) {
  if (typeof isTrainingTab === 'function') isTrainingTabVisible = isTrainingTab;
  if (typeof showToast === 'function') toastFn = showToast;
}

const hm3d = {
  initialized: false,
  scene: null,
  camera: null,
  renderer: null,
  bodyGroup: null,
  ringMesh: null,
  scanRing: null,
  muscleMeshes: [],
  textures: null,
  modelSource: 'procedural', // 'procedural' | 'glb' | 'custom'
  glbLoading: false,
  colorMode: 'fatigue', // 'fatigue' | 'strength'
  demoStrengthActive: false,
  selectedMuscle: null,
  hoveredMuscle: null,
  hoveredLabel: '',
  autoSpin: true,
  isDragging: false,
  dragMoved: false,
  prevX: 0,
  prevY: 0,
  rotY: 0.30,
  rotX: 0.04,
  targetRotY: null,
  camDist: DEFAULT_CAM_DIST,
  camY: DEFAULT_CAM_Y,
  targetCamDist: null,
  targetCamY: null,
  animId: null,
  clockTick: 0
};

function disposeObject3D(root) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => materials.add(m));
      else materials.add(obj.material);
    }
  });
  geometries.forEach((g) => { try { g.dispose(); } catch (e) {} });
  materials.forEach((m) => { try { m.dispose(); } catch (e) {} });
}

export function syncHeatmapBodyTypeButtons() {
  const type = state.settings?.bodyType === 'f' ? 'f' : 'm';
  const bm = document.getElementById('hm-body-m');
  const bf = document.getElementById('hm-body-f');
  const activeCls = 'px-2 py-1 rounded-full bg-indigo-500/80 text-white text-[10px] font-black transition';
  const idleCls = 'px-2 py-1 rounded-full text-white/70 hover:text-white text-[10px] font-bold transition';
  if (bm) bm.className = type === 'm' ? activeCls : idleCls;
  if (bf) bf.className = type === 'f' ? activeCls : idleCls;
}

function setModelBadge(text, isReady = false) {
  const el = document.getElementById('hm-model-badge');
  if (!el) return;
  el.textContent = text;
  el.className = isReady
    ? 'px-2 py-0.5 rounded-full bg-emerald-500/20 backdrop-blur-md border border-emerald-400/40 text-[9px] font-bold text-emerald-200 pointer-events-none'
    : 'px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[9px] font-bold text-slate-200 pointer-events-none';
}

function swapBodyGroup(built, sourceLabel) {
  if (!hm3d.scene || !built?.bodyGroup) return;
  if (hm3d.bodyGroup) {
    hm3d.scene.remove(hm3d.bodyGroup);
    disposeObject3D(hm3d.bodyGroup);
  }
  hm3d.bodyGroup = built.bodyGroup;
  hm3d.muscleMeshes = built.muscleMeshes || [];
  hm3d.bodyGroup.rotation.y = hm3d.rotY;
  hm3d.bodyGroup.rotation.x = hm3d.rotX;
  hm3d.scene.add(hm3d.bodyGroup);
  hm3d.modelSource = sourceLabel;
  updateHeatmap3DColors();
}

async function loadAndSwapMedicalGLB(bodyType, customBuffer = null) {
  if (hm3d.glbLoading) return;
  hm3d.glbLoading = true;
  setModelBadge(customBuffer ? 'Lade Custom GLB...' : 'Lade HD-Anatomie...');
  try {
    const built = await loadMedicalAnatomyGLB({
      url: './models/muscles.glb',
      buffer: customBuffer,
      textures: hm3d.textures || {},
      bodyType,
      cache: !customBuffer
    });
    if (!hm3d.initialized || !hm3d.scene) return;
    swapBodyGroup(built, customBuffer ? 'custom' : 'glb');
    setModelBadge(
      customBuffer
        ? `Custom 3D • ${built.muscleMeshes.length} Muskeln`
        : `HD 3D • 177 Muskeln`,
      true
    );
    if (customBuffer) {
      toastFn(`✅ Eigenes 3D-Modell geladen (${built.muscleMeshes.length} Muskeln gemappt)!`);
    }
  } catch (err) {
    console.warn('Medical GLB Fallback auf prozedurale Figur:', err);
    setModelBadge('3D Lokal (Fallback)');
    if (customBuffer) toastFn('GLB konnte nicht geladen werden.');
  } finally {
    hm3d.glbLoading = false;
  }
}

export async function handleCustomGlbUpload(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  try {
    const buf = await file.arrayBuffer();
    if (!hm3d.initialized) initHeatmap3D();
    const type = state.settings?.bodyType === 'f' ? 'f' : 'm';
    await loadAndSwapMedicalGLB(type, buf);
  } catch {
    toastFn('Ungültige .glb/.gltf-Datei.');
  } finally {
    if (event?.target) event.target.value = '';
  }
}

export function setHeatmapBodyType(type) {
  const next = type === 'f' ? 'f' : 'm';
  if (!state.settings) state.settings = {};
  state.settings.bodyType = next;
  saveState();
  syncHeatmapBodyTypeButtons();

  if (hm3d.initialized && hm3d.scene) {
    const cached = getCachedGlbBuffer();
    if (hm3d.modelSource === 'glb' && cached) {
      loadAndSwapMedicalGLB(next, null);
    } else {
      const built = buildAnatomicalFigure3D(hm3d.textures || {}, next);
      swapBodyGroup(built, 'procedural');
    }
  }
  toastFn(next === 'f' ? '♀ Athletische 3D-Anatomie aktiv' : '♂ Athletische 3D-Anatomie aktiv');
}

export function focusMuscleCamera(muscleName) {
  const target = MUSCLE_CAMERA_TARGETS[muscleName];
  if (!target) return;
  hm3d.autoSpin = false;
  const sb = document.getElementById('hm-spin-btn');
  if (sb) sb.className = 'px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[10px] font-bold text-white/75 transition';

  // Exakten Schwerpunkt Y der angetippten echten 3D-Muskelmeshes berechnen
  const matching = hm3d.muscleMeshes.filter((m) => m.userData?.muscle === muscleName);
  let focusY = target.y;
  if (matching.length && hm3d.bodyGroup) {
    hm3d.bodyGroup.updateMatrixWorld(true);
    const box = new THREE.Box3();
    matching.forEach((m) => box.expandByObject(m));
    const c = new THREE.Vector3();
    box.getCenter(c);
    if (Number.isFinite(c.y)) focusY = c.y;
  }

  hm3d.targetCamY = focusY;
  hm3d.targetCamDist = target.dist;
  hm3d.targetRotY = target.rotY;
  hm3d.rotX = 0.04;
}

export function resetHeatmapCamera() {
  hm3d.targetCamY = DEFAULT_CAM_Y;
  hm3d.targetCamDist = DEFAULT_CAM_DIST;
  hm3d.targetRotY = 0.30;
  hm3d.rotX = 0.04;
  hm3d.selectedMuscle = null;
  updateHeatmap3DColors();
}

export function getThermalColorForSets(effSets) {
  if (effSets >= 5.5) return { hex: '#EF4444', num: 0xEF4444, em: 0xDC2626, ei: 0.44, label: 'Maximal gereizt • Regeneration nötig' };
  if (effSets >= 2.5) return { hex: '#F97316', num: 0xF97316, em: 0xEA580C, ei: 0.34, label: 'Stark aktiviert • Guter Trainingsreiz' };
  if (effSets >= 0.5) return { hex: '#F59E0B', num: 0xF59E0B, em: 0xD97706, ei: 0.24, label: 'Leicht aktiviert • Noch Kapazität' };
  return { hex: '#CBD5E1', num: 0xCBD5E1, em: 0x1E293B, ei: 0.06, label: 'Frisch & bereit für Training' };
}

export function switchHeatmapView(mode) {
  const is3d = mode === '3d';
  document.getElementById('hm-3d-wrapper')?.classList.toggle('hidden', !is3d);
  document.getElementById('hm-2d-wrapper')?.classList.toggle('hidden', is3d);
  const b3 = document.getElementById('hm-btn-3d');
  const b2 = document.getElementById('hm-btn-2d');
  if (b3) b3.className = is3d ? 'px-2.5 py-1 rounded-full accent-bg' : 'px-2.5 py-1 rounded-full text-muted';
  if (b2) b2.className = !is3d ? 'px-2.5 py-1 rounded-full accent-bg' : 'px-2.5 py-1 rounded-full text-muted';
  if (is3d) {
    initHeatmap3D();
    resizeHeatmap3D();
    startHeatmap3DLoop();
  } else {
    stopHeatmap3DLoop();
  }
}

export function setHeatmap3DView(side) {
  hm3d.autoSpin = false;
  const sb = document.getElementById('hm-spin-btn');
  if (sb) sb.className = 'px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[10px] font-bold text-white/75 transition';
  hm3d.targetRotY = side === 'back' ? Math.PI : side === 'side' ? Math.PI * 0.5 : 0;
  hm3d.rotX = 0.04;
}

export function toggleHeatmap3DSpin() {
  hm3d.autoSpin = !hm3d.autoSpin;
  hm3d.targetRotY = null;
  const sb = document.getElementById('hm-spin-btn');
  if (sb) {
    sb.className = hm3d.autoSpin
      ? 'px-2.5 py-1 rounded-full bg-orange-500/30 backdrop-blur-md border border-orange-400/50 text-[10px] font-bold text-orange-100 transition'
      : 'px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[10px] font-bold text-white/75 transition';
  }
}

export function zoomHeatmap3D(delta) {
  hm3d.targetCamDist = null;
  hm3d.camDist = Math.max(2.8, Math.min(8.5, hm3d.camDist + delta));
  if (hm3d.camera) hm3d.camera.position.z = hm3d.camDist;
}

export function startHeatmap3DLoop() {
  if (!hm3d.initialized || hm3d.animId !== null) return;
  const wrapper = document.getElementById('hm-3d-wrapper');
  if (!isTrainingTabVisible() || !wrapper || wrapper.classList.contains('hidden')) return;
  animateHeatmap3D();
}

export function stopHeatmap3DLoop() {
  if (hm3d.animId !== null) {
    cancelAnimationFrame(hm3d.animId);
    hm3d.animId = null;
  }
}

function updateHoverHud(muscleName, structureLabel = '') {
  const pill = document.getElementById('hm-hover-pill');
  if (!pill) return;
  if (!muscleName) {
    pill.classList.add('hidden');
    return;
  }
  const meta = MUSCLE_ANATOMY[muscleName];
  const detail = structureLabel || (meta ? meta.latin : '');
  pill.textContent = detail ? `${muscleName} • ${detail}` : muscleName;
  pill.classList.remove('hidden');
}

const DEMO_STRENGTH_PRS = {
  bankdrücken: { name: 'Bankdrücken (Langhantel)', bestWeight: 85, best1RM: 95 },
  kniebeugen: { name: 'Kniebeugen (Squats)', bestWeight: 105, best1RM: 120 },
  kreuzheben: { name: 'Kreuzheben (Deadlift)', bestWeight: 135, best1RM: 150 },
  schulterdrücken: { name: 'Schulterdrücken (Langhantel / OHP)', bestWeight: 52.5, best1RM: 60 },
  klimmzüge: { name: 'Klimmzüge', bestWeight: 85, best1RM: 95 },
  bizepscurls: { name: 'Bizeps Curls (Kurzhantel)', bestWeight: 32, best1RM: 38 },
  hipthrusts: { name: 'Hip Thrusts', bestWeight: 115, best1RM: 130 },
  wadenheben: { name: 'Wadenheben (stehend)', bestWeight: 60, best1RM: 70 }
};

function getCurrentStrengthMap() {
  const bw = (Array.isArray(state.weightLogs) && state.weightLogs.length
    ? Number(state.weightLogs[state.weightLogs.length - 1])
    : 78) || 78;
  const gender = state.settings?.bodyType === 'f' ? 'f' : 'm';
  const realPRs = state.exercisePRs && typeof state.exercisePRs === 'object' ? state.exercisePRs : {};
  const hasReal = Object.keys(realPRs).length > 0;
  const prs = hasReal ? realPRs : (hm3d.demoStrengthActive ? DEMO_STRENGTH_PRS : {});
  return getMuscleStrengthMap(prs, bw, gender);
}

function renderStrengthSymmetryBox(smap) {
  const box = document.getElementById('hm-symmetry-box');
  if (!box) return;
  if (hm3d.colorMode !== 'strength') {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  const map = smap || getCurrentStrengthMap();
  if (map.trainedCount === 0) {
    box.innerHTML = `<div class="flex items-center justify-between gap-2">
      <span class="font-extrabold">🏆 Kraft-Rang & Symmetrie</span>
      <span class="px-2 py-0.5 rounded-full surface-card text-[10px] font-mono font-bold text-muted">0/15</span>
    </div>
    <div class="text-[10px] text-muted">Noch keine PRs gespeichert. Starte ein Workout oder tippe oben auf <b>Demo</b> für eine Vorschau!</div>`;
    return;
  }
  const top = map.strongest;
  const weak = map.weakest;
  const isDemo = Object.keys(state.exercisePRs || {}).length === 0 && hm3d.demoStrengthActive;
  box.innerHTML = `<div class="flex items-center justify-between gap-2 flex-wrap">
    <span class="font-extrabold">🏆 Gesamt: <span style="color:${map.overallTier.hex}">${escapeHtml(map.overallTier.label)}</span>${isDemo ? ' <span class="text-[9px] text-muted font-bold">(Demo)</span>' : ''}</span>
    <span class="px-2 py-0.5 rounded-full surface-card text-[10px] font-mono font-black">${map.overallScore}/100 • ${map.trainedCount}/15</span>
  </div>
  <div class="grid grid-cols-2 gap-2 text-[10px]">
    <div class="surface-card p-2 rounded-xl border border-emerald-500/20">
      <div class="text-muted font-bold">💪 Stärkster Muskel</div>
      <div class="font-extrabold truncate mt-0.5">${escapeHtml(top?.muscle || '—')}</div>
      <div class="font-mono font-bold" style="color:${top?.tier?.hex || '#94A3B8'}">${escapeHtml(top?.tier?.label || '—')} (${top?.score || 0})</div>
    </div>
    <div class="surface-card p-2 rounded-xl border border-amber-500/20">
      <div class="text-muted font-bold">🎯 Schwachstelle</div>
      <div class="font-extrabold truncate mt-0.5">${escapeHtml(weak?.muscle || '—')}</div>
      <div class="font-mono font-bold" style="color:${weak?.tier?.hex || '#94A3B8'}">${escapeHtml(weak?.tier?.label || '—')} (${weak?.score || 0})</div>
    </div>
  </div>`;
}

export function setHeatmapColorMode(mode) {
  hm3d.colorMode = mode === 'strength' ? 'strength' : 'fatigue';
  const isStrength = hm3d.colorMode === 'strength';
  const bf = document.getElementById('hm-mode-fatigue');
  const bs = document.getElementById('hm-mode-strength');
  if (bf) bf.className = !isStrength ? 'py-1 rounded-full accent-bg' : 'py-1 rounded-full text-muted';
  if (bs) bs.className = isStrength ? 'py-1 rounded-full accent-bg' : 'py-1 rounded-full text-muted';
  const sub = document.getElementById('hm-card-subtitle');
  if (sub) sub.textContent = isStrength ? 'Anatomie • Kraft-Rang & Symmetrie' : 'Anatomie • 72h Regeneration';
  document.getElementById('hm-legend-fatigue')?.classList.toggle('hidden', isStrength);
  document.getElementById('hm-legend-strength')?.classList.toggle('hidden', !isStrength);
  document.getElementById('hm-symmetry-box')?.classList.toggle('hidden', !isStrength);
  if (isStrength) {
    const act = document.getElementById('hm-quick-actions');
    if (act) {
      act.classList.add('hidden');
      act.classList.remove('flex');
    }
  } else if (hm3d.selectedMuscle) {
    const act = document.getElementById('hm-quick-actions');
    if (act) {
      act.classList.remove('hidden');
      act.classList.add('flex');
    }
  }
  renderHeatmap();
}

function formatMuscleInfoText(m) {
  const meta = MUSCLE_ANATOMY[m];
  const latinPart = meta ? ` (${meta.latin})` : '';
  if (hm3d.colorMode === 'strength') {
    const smap = getCurrentStrengthMap();
    const entry = smap.byMuscle[m];
    if (!entry) return `${m}${latinPart}`;
    const prTxt = entry.bestExercise
      ? ` • ${entry.bestExercise} e1RM ${Math.round(entry.best1RM)} kg`
      : ` • Noch kein PR (Platin-Ziel ~${entry.platinTargetKg} kg)`;
    return `${m}${latinPart}: 🏆 ${entry.tier.label} (Score ${entry.score}/100)${prTxt}`;
  }
  const status = getMuscleStatus(m);
  const freshHint = status.hoursUntilFresh > 0 ? ` • Frisch in ~${status.hoursUntilFresh}h` : ' • Voll erholt';
  return `${m}${latinPart}: ${status.effectiveSets.toFixed(1)} eff. Sätze • ${status.recoveryPct}% erholt${freshHint}`;
}

export function initHeatmap3D() {
  const canvas = document.getElementById('hm-3d-canvas');
  const wrapper = document.getElementById('hm-3d-wrapper');
  if (!canvas || !wrapper) return;
  if (hm3d.initialized) {
    updateHeatmap3DColors();
    resizeHeatmap3D();
    return;
  }

  try {
    const w = wrapper.clientWidth || 340;
    const h = wrapper.clientHeight || 400;

    hm3d.scene = new THREE.Scene();
    hm3d.camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 50);
    hm3d.camera.position.set(0, hm3d.camY, hm3d.camDist);

    hm3d.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    hm3d.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    hm3d.renderer.setSize(w, h, false);
    hm3d.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    hm3d.renderer.toneMappingExposure = 1.12;

    hm3d.textures = createHighDefFiberTextures();

    // Kontrastreiche Ecorché-Studio-Beleuchtung für hellgraues Muskelrelief
    hm3d.scene.add(new THREE.HemisphereLight(0xF8FAFC, 0x1E293B, 0.78));

    const keyLight = new THREE.DirectionalLight(0xFFFFFF, 1.75);
    keyLight.position.set(3.2, 4.8, 4.8);
    hm3d.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xDCE7FF, 0.78);
    fillLight.position.set(-3.8, 1.4, 3.2);
    hm3d.scene.add(fillLight);

    const backLight = new THREE.DirectionalLight(0xE2E8F0, 0.85);
    backLight.position.set(1.8, 2.6, -4.6);
    hm3d.scene.add(backLight);

    const coolRim = new THREE.DirectionalLight(0x60A5FA, 1.05);
    coolRim.position.set(-4.2, 2.8, -3.5);
    hm3d.scene.add(coolRim);

    // Medizinisch-futuristisches Scan-Podest
    const baseGroup = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.14, 0.05, 64),
      new THREE.MeshStandardMaterial({ color: 0x0F172A, metalness: 0.82, roughness: 0.24 })
    );
    disc.position.y = -1.65;
    baseGroup.add(disc);

    hm3d.ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.0, 64),
      new THREE.MeshBasicMaterial({ color: 0x38BDF8, side: THREE.DoubleSide, transparent: true, opacity: 0.62 })
    );
    hm3d.ringMesh.rotation.x = -Math.PI / 2;
    hm3d.ringMesh.position.y = -1.62;
    baseGroup.add(hm3d.ringMesh);

    const grid = new THREE.PolarGridHelper(0.95, 8, 4, 48, 0x334155, 0x1E293B);
    grid.position.y = -1.618;
    baseGroup.add(grid);

    hm3d.scanRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.74, 0.006, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.22 })
    );
    hm3d.scanRing.rotation.x = Math.PI / 2;
    hm3d.scanRing.position.y = 0;
    baseGroup.add(hm3d.scanRing);
    hm3d.scene.add(baseGroup);

    // Sofortiger Start mit prozeduraler Figur, danach nahtloser Upgrade auf echtes BodyParts3D GLB
    const initType = state.settings?.bodyType === 'f' ? 'f' : 'm';
    const built = buildAnatomicalFigure3D(hm3d.textures, initType);
    hm3d.bodyGroup = built.bodyGroup;
    hm3d.muscleMeshes = built.muscleMeshes;
    hm3d.scene.add(hm3d.bodyGroup);
    syncHeatmapBodyTypeButtons();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const hitMuscleAt = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, hm3d.camera);
      const hits = raycaster.intersectObjects(hm3d.muscleMeshes, false);
      if (!hits.length) return null;
      const obj = hits[0].object;
      return {
        muscle: obj.userData.muscle || null,
        structureLabel: obj.userData.structureLabel || ''
      };
    };

    const pickMuscleAt = (clientX, clientY) => {
      const hit = hitMuscleAt(clientX, clientY);
      if (hit?.muscle) {
        hm3d.selectedMuscle = hit.muscle;
        selectMuscleInfo(hit.muscle);
        updateHoverHud(hit.muscle, hit.structureLabel);
        focusMuscleCamera(hit.muscle);
        updateHeatmap3DColors();
      }
    };

    const onDown = (x, y) => {
      hm3d.isDragging = true;
      hm3d.dragMoved = false;
      hm3d.prevX = x;
      hm3d.prevY = y;
      hm3d.targetRotY = null;
      hm3d.targetCamY = null;
      hm3d.targetCamDist = null;
    };
    const onMove = (x, y) => {
      if (!hm3d.isDragging) return;
      const dx = x - hm3d.prevX;
      const dy = y - hm3d.prevY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hm3d.dragMoved = true;
      hm3d.rotY += dx * 0.011;
      hm3d.rotX = Math.max(-0.42, Math.min(0.42, hm3d.rotX + dy * 0.006));
      hm3d.prevX = x;
      hm3d.prevY = y;
      if (hm3d.dragMoved && hm3d.autoSpin) toggleHeatmap3DSpin();
    };
    const onUp = (x, y) => {
      if (!hm3d.isDragging) return;
      hm3d.isDragging = false;
      if (!hm3d.dragMoved) pickMuscleAt(x, y);
    };

    canvas.addEventListener('mousedown', (e) => onDown(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', (e) => onUp(e.clientX, e.clientY));

    // Desktop Hover-Highlight + spezifischer Muskelname im HUD
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || hm3d.isDragging) return;
      const hit = hitMuscleAt(e.clientX, e.clientY);
      const mName = hit?.muscle || null;
      const lbl = hit?.structureLabel || '';
      if (mName !== hm3d.hoveredMuscle || lbl !== hm3d.hoveredLabel) {
        hm3d.hoveredMuscle = mName;
        hm3d.hoveredLabel = lbl;
        canvas.style.cursor = mName ? 'pointer' : 'grab';
        updateHoverHud(mName, lbl);
        updateHeatmap3DColors();
      }
    });
    canvas.addEventListener('pointerleave', () => {
      if (hm3d.hoveredMuscle) {
        hm3d.hoveredMuscle = null;
        hm3d.hoveredLabel = '';
        updateHoverHud(null);
        updateHeatmap3DColors();
      }
    });

    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        e.preventDefault();
        onDown(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1) {
        e.preventDefault();
        onMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: false });
    canvas.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0];
      if (t) onUp(t.clientX, t.clientY);
    });

    hm3d.initialized = true;
    updateHeatmap3DColors();
    startHeatmap3DLoop();
    // Echtes medizinisches BodyParts3D-Modell asynchron nachladen (100% lokal gebündelt)
    loadAndSwapMedicalGLB(initType);
  } catch (err) {
    console.error('3D Heatmap Init Fehler:', err);
    switchHeatmapView('2d');
  }
}

export function updateHeatmap3DColors() {
  const hud = document.getElementById('hm-total-sets-hud');
  const unitEl = document.getElementById('hm-hud-unit');

  if (hm3d.colorMode === 'strength') {
    const smap = getCurrentStrengthMap();
    if (hud) hud.textContent = String(smap.overallScore);
    if (unitEl) unitEl.textContent = 'Kraft-Score';
    renderStrengthSymmetryBox(smap);
    if (!hm3d.initialized) return;
    hm3d.muscleMeshes.forEach((mesh) => {
      const m = mesh.userData.muscle;
      const entry = smap.byMuscle[m];
      const tier = entry?.tier || STRENGTH_TIERS[0];
      const isSelected = hm3d.selectedMuscle === m;
      const isHovered = hm3d.hoveredMuscle === m;
      const isUntrained = tier.id === 'none';
      mesh.material.color.setHex((isSelected || isHovered) && isUntrained ? 0x38BDF8 : tier.num);
      mesh.material.emissive.setHex(
        isSelected ? (!isUntrained ? tier.em : 0x0284C7) : isHovered ? (!isUntrained ? tier.em : 0x0369A1) : tier.em
      );
      mesh.material.emissiveIntensity = isSelected
        ? Math.min(0.95, tier.ei + 0.34)
        : isHovered
          ? Math.min(0.82, tier.ei + 0.2)
          : tier.ei;
    });
    return;
  }

  const effMap = getEffectiveMuscleMap();
  const totalEff = Object.values(effMap).reduce((a, b) => a + (Number(b) || 0), 0);
  if (hud) hud.textContent = totalEff.toFixed(1).replace(/\.0$/, '');
  if (unitEl) unitEl.textContent = 'eff. Sätze';
  if (!hm3d.initialized) return;
  hm3d.muscleMeshes.forEach((mesh) => {
    const m = mesh.userData.muscle;
    const eff = effMap[m] || 0;
    const isSelected = hm3d.selectedMuscle === m;
    const isHovered = hm3d.hoveredMuscle === m;
    const therm = getThermalColorForSets(eff);
    mesh.material.color.setHex((isSelected || isHovered) && eff < 0.5 ? 0x38BDF8 : therm.num);
    mesh.material.emissive.setHex(
      isSelected ? (eff >= 0.5 ? therm.em : 0x0284C7) : isHovered ? (eff >= 0.5 ? therm.em : 0x0369A1) : therm.em
    );
    mesh.material.emissiveIntensity = isSelected
      ? Math.min(0.95, therm.ei + 0.34)
      : isHovered
        ? Math.min(0.82, therm.ei + 0.2)
        : therm.ei;
  });
}

export function resizeHeatmap3D() {
  const wrapper = document.getElementById('hm-3d-wrapper');
  if (!hm3d.initialized || !wrapper || wrapper.classList.contains('hidden')) return;
  const w = wrapper.clientWidth;
  const h = wrapper.clientHeight;
  if (w > 0 && h > 0) {
    hm3d.camera.aspect = w / h;
    hm3d.camera.updateProjectionMatrix();
    hm3d.renderer.setSize(w, h, false);
  }
}

function animateHeatmap3D() {
  const wrapper = document.getElementById('hm-3d-wrapper');
  if (!hm3d.initialized || !hm3d.renderer || !hm3d.scene || !hm3d.camera || !isTrainingTabVisible() || !wrapper || wrapper.classList.contains('hidden')) {
    hm3d.animId = null;
    return;
  }
  hm3d.animId = requestAnimationFrame(animateHeatmap3D);
  if (wrapper.clientWidth === 0) return;

  hm3d.clockTick += 0.016;
  if (hm3d.targetRotY !== null) {
    // kürzesten Winkelweg nehmen
    let diff = hm3d.targetRotY - hm3d.rotY;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    hm3d.rotY += diff * 0.12;
    if (Math.abs(diff) < 0.01) {
      hm3d.rotY = hm3d.targetRotY;
      hm3d.targetRotY = null;
    }
  } else if (hm3d.autoSpin && !hm3d.isDragging) {
    hm3d.rotY += 0.005;
  }

  if (hm3d.targetCamDist !== null && hm3d.camera) {
    const dDiff = hm3d.targetCamDist - hm3d.camDist;
    hm3d.camDist += dDiff * 0.12;
    if (Math.abs(dDiff) < 0.02) {
      hm3d.camDist = hm3d.targetCamDist;
      hm3d.targetCamDist = null;
    }
    hm3d.camera.position.z = hm3d.camDist;
  }
  if (hm3d.targetCamY !== null && hm3d.camera) {
    const yDiff = hm3d.targetCamY - hm3d.camY;
    hm3d.camY += yDiff * 0.12;
    if (Math.abs(yDiff) < 0.01) {
      hm3d.camY = hm3d.targetCamY;
      hm3d.targetCamY = null;
    }
    hm3d.camera.position.y = hm3d.camY;
  }

  if (hm3d.bodyGroup) {
    hm3d.bodyGroup.rotation.y = hm3d.rotY;
    hm3d.bodyGroup.rotation.x = hm3d.rotX;
  }
  if (hm3d.ringMesh) hm3d.ringMesh.rotation.z += 0.004;
  if (hm3d.scanRing) hm3d.scanRing.position.y = Math.sin(hm3d.clockTick) * 1.15;
  hm3d.renderer.render(hm3d.scene, hm3d.camera);
}

export function renderHeatmap() {
  if (hm3d.colorMode === 'strength') {
    const smap = getCurrentStrengthMap();
    document.querySelectorAll('.hm-muscle').forEach((el) => {
      const m = el.getAttribute('data-m');
      const entry = smap.byMuscle[m];
      el.setAttribute('fill', entry?.tier?.hex || STRENGTH_TIERS[0].hex);
    });
    updateHeatmap3DColors();
    renderStrengthSymmetryBox(smap);
  } else {
    const effMap = getEffectiveMuscleMap();
    document.querySelectorAll('.hm-muscle').forEach((el) => {
      const m = el.getAttribute('data-m');
      const eff = effMap[m] || 0;
      el.setAttribute('fill', getThermalColorForSets(eff).hex);
    });
    updateHeatmap3DColors();
  }
  if (hm3d.selectedMuscle) {
    const info = document.getElementById('hm-info-box');
    if (info) info.textContent = formatMuscleInfoText(hm3d.selectedMuscle);
  }
}

export function selectMuscleInfo(m) {
  hm3d.selectedMuscle = m;
  updateHeatmap3DColors();
  const info = document.getElementById('hm-info-box');
  if (info) info.textContent = formatMuscleInfoText(m);
  const act = document.getElementById('hm-quick-actions');
  if (act) {
    const showQuick = hm3d.colorMode !== 'strength';
    act.classList.toggle('hidden', !showQuick);
    act.classList.toggle('flex', showQuick);
  }
}

export function adjustSelectedMuscle(delta) {
  if (!hm3d.selectedMuscle) return;
  addMuscleLoad(hm3d.selectedMuscle, delta);
  saveState();
  selectMuscleInfo(hm3d.selectedMuscle);
}

export function loadHeatmapDemo() {
  if (hm3d.colorMode === 'strength') {
    hm3d.demoStrengthActive = true;
    renderHeatmap();
    toastFn('🏆 3D Kraft-Rang-Demo aktiviert!');
    return;
  }
  const now = Date.now();
  const h = 3600000;
  setMuscleLog([
    { muscle: 'Brust', sets: 7, ts: now - 2 * h },
    { muscle: 'Vordere Schulter', sets: 4, ts: now - 8 * h },
    { muscle: 'Trizeps', sets: 5, ts: now - 4 * h },
    { muscle: 'Lat / Rücken', sets: 6, ts: now - 26 * h },
    { muscle: 'Hintere Schulter', sets: 3, ts: now - 26 * h },
    { muscle: 'Trapez', sets: 3, ts: now - 30 * h },
    { muscle: 'Bizeps', sets: 3, ts: now - 26 * h },
    { muscle: 'Unterarme', sets: 2, ts: now - 32 * h },
    { muscle: 'Unterer Rücken', sets: 2, ts: now - 42 * h },
    { muscle: 'Core / Bauch', sets: 2, ts: now - 50 * h },
    { muscle: 'Obliques', sets: 2, ts: now - 48 * h },
    { muscle: 'Quadrizeps', sets: 7, ts: now - 14 * h },
    { muscle: 'Hamstrings', sets: 4, ts: now - 28 * h },
    { muscle: 'Glutes / Po', sets: 4, ts: now - 18 * h },
    { muscle: 'Waden', sets: 2, ts: now - 40 * h }
  ]);
  saveState();
  toastFn('🔥 Anatomische 72h-Thermo-Demo geladen!');
}

export function resetHeatmap() {
  clearMuscleLog();
  hm3d.demoStrengthActive = false;
  hm3d.selectedMuscle = null;
  hm3d.hoveredMuscle = null;
  updateHoverHud(null);
  saveState();
  const info = document.getElementById('hm-info-box');
  if (info) info.textContent = 'Heatmap zurückgesetzt – tippe einen 3D-Muskel an.';
  const act = document.getElementById('hm-quick-actions');
  if (act) {
    act.classList.add('hidden');
    act.classList.remove('flex');
  }
}

export function captureHeatmap3DSnapshots({ mode = null } = {}) {
  const targetMode = mode === 'fatigue' ? 'fatigue' : mode === 'strength' ? 'strength' : (hm3d.colorMode || 'strength');
  const effMap = getEffectiveMuscleMap();
  const realPRs = state.exercisePRs && typeof state.exercisePRs === 'object' ? state.exercisePRs : {};
  const hasRealPRs = Object.keys(realPRs).length > 0;

  if (!hm3d.initialized) {
    try { initHeatmap3D(); } catch {}
  }

  if (!hm3d.initialized || !hm3d.renderer || !hm3d.scene || !hm3d.camera || !hm3d.bodyGroup) {
    const prevDemoFallback = hm3d.demoStrengthActive;
    if (targetMode === 'strength' && !hasRealPRs) hm3d.demoStrengthActive = true;
    const strengthMap = getCurrentStrengthMap();
    hm3d.demoStrengthActive = prevDemoFallback;
    return {
      frontDataUrl: null,
      backDataUrl: null,
      strengthMap,
      effMap,
      modelSource: hm3d.modelSource,
      mode: targetMode,
      isDemoData: targetMode === 'strength' && !hasRealPRs
    };
  }

  // Aktuellen Live-Zustand sichern
  const prevMode = hm3d.colorMode;
  const prevDemo = hm3d.demoStrengthActive;
  const prevRotY = hm3d.rotY;
  const prevRotX = hm3d.rotX;
  const prevCamDist = hm3d.camDist;
  const prevCamY = hm3d.camY;
  const prevSel = hm3d.selectedMuscle;
  const prevHov = hm3d.hoveredMuscle;
  const prevScanVis = hm3d.scanRing ? hm3d.scanRing.visible : true;
  const prevAspect = hm3d.camera.aspect;
  const prevPixelRatio = hm3d.renderer.getPixelRatio();
  const prevSize = new THREE.Vector2();
  hm3d.renderer.getSize(prevSize);

  const isDemoData = targetMode === 'strength' && !hasRealPRs;
  let frontDataUrl = null;
  let backDataUrl = null;
  let strengthMap = null;

  try {
    hm3d.colorMode = targetMode;
    hm3d.demoStrengthActive = isDemoData ? true : prevDemo;
    hm3d.selectedMuscle = null;
    hm3d.hoveredMuscle = null;
    if (hm3d.scanRing) hm3d.scanRing.visible = false;

    strengthMap = getCurrentStrengthMap();
    updateHeatmap3DColors();

    // Hochauflösendes Studio-Portrait-Framing (540x820 pro Ansicht)
    const capW = 540;
    const capH = 820;
    hm3d.renderer.setPixelRatio(1);
    hm3d.renderer.setSize(capW, capH, false);
    hm3d.camera.aspect = capW / capH;
    hm3d.camera.position.set(0, 0.04, 6.2);
    hm3d.camera.lookAt(0, 0.02, 0);
    hm3d.camera.updateProjectionMatrix();

    // Front 3/4 Studio-Ansicht
    hm3d.bodyGroup.rotation.y = 0.14;
    hm3d.bodyGroup.rotation.x = 0.02;
    hm3d.renderer.render(hm3d.scene, hm3d.camera);
    frontDataUrl = hm3d.renderer.domElement.toDataURL('image/png');

    // Back 3/4 Studio-Ansicht
    hm3d.bodyGroup.rotation.y = Math.PI - 0.14;
    hm3d.bodyGroup.rotation.x = 0.02;
    hm3d.renderer.render(hm3d.scene, hm3d.camera);
    backDataUrl = hm3d.renderer.domElement.toDataURL('image/png');
  } catch (err) {
    console.warn('3D Snapshot Fehler:', err);
  } finally {
    // Live-Zustand exakt wiederherstellen
    hm3d.colorMode = prevMode;
    hm3d.demoStrengthActive = prevDemo;
    hm3d.rotY = prevRotY;
    hm3d.rotX = prevRotX;
    hm3d.camDist = prevCamDist;
    hm3d.camY = prevCamY;
    hm3d.selectedMuscle = prevSel;
    hm3d.hoveredMuscle = prevHov;
    if (hm3d.scanRing) hm3d.scanRing.visible = prevScanVis;

    hm3d.renderer.setPixelRatio(prevPixelRatio);
    if (prevSize.x > 0 && prevSize.y > 0) {
      hm3d.renderer.setSize(prevSize.x, prevSize.y, false);
    }
    hm3d.camera.aspect = prevAspect;
    hm3d.camera.position.set(0, prevCamY, prevCamDist);
    hm3d.camera.lookAt(0, prevCamY, 0);
    hm3d.camera.updateProjectionMatrix();

    if (hm3d.bodyGroup) {
      hm3d.bodyGroup.rotation.y = prevRotY;
      hm3d.bodyGroup.rotation.x = prevRotX;
    }
    updateHeatmap3DColors();
    try { hm3d.renderer.render(hm3d.scene, hm3d.camera); } catch {}
  }

  return {
    frontDataUrl,
    backDataUrl,
    strengthMap: strengthMap || getCurrentStrengthMap(),
    effMap,
    modelSource: hm3d.modelSource,
    mode: targetMode,
    isDemoData
  };
}
