/**
 * APEX GYM v17 — Studio-Grade 3D Exercise Demo Engine (Hevy / McFIT Level)
 * - Echte 177-Muskel BodyParts3D-Anatomie (`public/models/muscles.glb`) als 17-Knochen GPU THREE.SkinnedMesh
 * - Semantisch-räumliche Hermite-Skin-Weights (saubere Gelenke ohne Ballons/Abrisse)
 * - RoomEnvironment PBR Studio-Reflections, gebürsteter Stahl, Chrom, rotes Leder, bewegliche Hantelstapel
 * - Dynamisches Live-Kabel & Langhantel-Tracking direkt an den echten Hand-Bones (wristL / wristR)
 * - Exaktes Box3 Auto-Framing über beide Extremphasen (garantiert Kopf bis Füße vollständig sichtbar!)
 * Lazy-loaded Modul (0 Bytes im Haupt-Bundle!).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TENDON_IDS, fetchAnatomyGlbBuffer, mapMeshNameToMuscleGroup } from './anatomyGlb.js';
import { createHighDefFiberTextures } from './anatomyMesh.js';

let viewerState = null;
let cachedRigTemplate = null; // Gecachte bind-pose Geometrie-Buckets (schneller Übungswechsel!)
let cachedMountSeq = 0;

// Exakte 17-Bone Gelenk-Landmarks passend zu muscles.glb (targetH = 1.78m, Füße auf y = 0.000)
const BONE_DEF = [
  { name: 'pelvis',    parent: -1, pos: [0,      0.940, -0.025] }, // 0
  { name: 'spine',     parent:  0, pos: [0,      0.130,  0.000] }, // 1 -> world (0, 1.070, -0.025)
  { name: 'chest',     parent:  1, pos: [0,      0.220,  0.000] }, // 2 -> world (0, 1.290, -0.025)
  { name: 'neck',      parent:  2, pos: [0,      0.210,  0.003] }, // 3 -> world (0, 1.500, -0.022)
  { name: 'head',      parent:  3, pos: [0,      0.110,  0.012] }, // 4 -> world (0, 1.610, -0.010)
  { name: 'shoulderL', parent:  2, pos: [-0.195, 0.140, -0.017] }, // 5 -> world (-0.195, 1.430, -0.042)
  { name: 'elbowL',    parent:  5, pos: [-0.043,-0.295,  0.010] }, // 6 -> world (-0.238, 1.135, -0.032)
  { name: 'wristL',    parent:  6, pos: [-0.057,-0.250,  0.040] }, // 7 -> world (-0.295, 0.885,  0.008)
  { name: 'shoulderR', parent:  2, pos: [ 0.195, 0.140, -0.017] }, // 8 -> world (+0.195, 1.430, -0.042)
  { name: 'elbowR',    parent:  8, pos: [ 0.043,-0.295,  0.010] }, // 9 -> world (+0.238, 1.135, -0.032)
  { name: 'wristR',    parent:  9, pos: [ 0.057,-0.250,  0.040] }, // 10 -> world (+0.295, 0.885, 0.008)
  { name: 'hipL',      parent:  0, pos: [-0.095,-0.025,  0.000] }, // 11 -> world (-0.095, 0.915, -0.025)
  { name: 'kneeL',     parent: 11, pos: [ 0,    -0.435,  0.013] }, // 12 -> world (-0.095, 0.480, -0.012)
  { name: 'ankleL',    parent: 12, pos: [ 0,    -0.398, -0.040] }, // 13 -> world (-0.095, 0.082, -0.052)
  { name: 'hipR',      parent:  0, pos: [ 0.095,-0.025,  0.000] }, // 14 -> world (+0.095, 0.915, -0.025)
  { name: 'kneeR',     parent: 14, pos: [ 0,    -0.435,  0.013] }, // 15 -> world (+0.095, 0.480, -0.012)
  { name: 'ankleR',    parent: 15, pos: [ 0,    -0.398, -0.040] }  // 16 -> world (+0.095, 0.082, -0.052)
];

const BONE_IDX = Object.fromEntries(BONE_DEF.map((b, i) => [b.name, i]));

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function normalizeWeights(pairs) {
  const merged = new Map();
  for (const [idx, w] of pairs) {
    if (w > 0.0005) merged.set(idx, (merged.get(idx) || 0) + w);
  }
  const top = [...merged.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = top.reduce((s, [, w]) => s + w, 0) || 1;
  const si = [0, 0, 0, 0];
  const sw = [0, 0, 0, 0];
  top.forEach(([idx, w], i) => { si[i] = idx; sw[i] = w / sum; });
  return { si, sw };
}

const HEAD_NECK_RE = /frontalis|occipital|epicran|temporo|orbicul|corrug|procer|nasal|depressor|levator-lab|zygomat|risor|buccin|mental|masseter|pteryg|platysma|digastr|stylohy|mylohy|geniohy|sternohy|omohy|sternothy|thyrohy|scalen|longus-c|rectus-cap|obliquus-cap|splenius-cap/;
const HAND_RE = /-hand$|palmar-inteross|pollicis-brevis|abductor-digiti-minimi-hand|opponens/;
const FOREARM_RE = /brachiorad|pronator|flexor-carpi|palmaris-long|flexor-digitorum-(superf|profund)|flexor-pollicis|supinator|extensor-carpi|extensor-digitorum$|extensor-digiti-minimi$|abductor-pollicis-long|extensor-pollicis|extensor-indicis/;
const UPPER_ARM_RE = /biceps-brachii|triceps-brachii|brachialis|coracobrach|anconeus/;
const FOOT_RE = /-foot$|calcaneal|extensor-hallucis-brevis|flexor-digitorum-brevis|abductor-hallucis|quadratus-plantae/;
const SHIN_RE = /gastrocnem|soleus|plantaris|tibialis|fibular|extensor-digitorum-long|extensor-hallucis-long|popliteus|flexor-digitorum-long|flexor-hallucis-long/;
const THIGH_RE = /rectus-femoris|vastus|biceps-femoris|semitend|semimemb|sartorius|pectineus|adductor|gracilis/;
const GLUTE_RE = /gluteus|piriform|gemell|obturator|quadratus-femoris|tensor-fasc/;

function computeVertexSkinning(rawId, x, y) {
  const id = String(rawId || '').toLowerCase();
  const isLeft = x < 0;

  if (HEAD_NECK_RE.test(id)) {
    const t = smoothstep(1.46, 1.58, y);
    return normalizeWeights([[BONE_IDX.neck, 1 - t], [BONE_IDX.head, t]]);
  }
  if (id === 'sternocleidomastoid' || id === 'splenius-cervicis' || id === 'levator-scapulae') {
    const t = smoothstep(1.43, 1.56, y);
    return normalizeWeights([[BONE_IDX.chest, (1 - t) * 0.6], [BONE_IDX.neck, 0.4 + 0.35 * t], [BONE_IDX.head, 0.25 * t]]);
  }
  if (HAND_RE.test(id) || (Math.abs(x) > 0.255 && y < 0.935)) {
    return normalizeWeights([[isLeft ? BONE_IDX.wristL : BONE_IDX.wristR, 1]]);
  }
  if (FOREARM_RE.test(id)) {
    const eB = isLeft ? BONE_IDX.elbowL : BONE_IDX.elbowR;
    const wB = isLeft ? BONE_IDX.wristL : BONE_IDX.wristR;
    const t = smoothstep(1.16, 0.90, y);
    return normalizeWeights([[eB, 1 - t * 0.85], [wB, t * 0.85]]);
  }
  if (UPPER_ARM_RE.test(id)) {
    const sB = isLeft ? BONE_IDX.shoulderL : BONE_IDX.shoulderR;
    const eB = isLeft ? BONE_IDX.elbowL : BONE_IDX.elbowR;
    const t = smoothstep(1.22, 1.09, y);
    return normalizeWeights([[sB, 1 - t * 0.72], [eB, t * 0.72]]);
  }
  if (id === 'deltoid') {
    const sB = isLeft ? BONE_IDX.shoulderL : BONE_IDX.shoulderR;
    const med = smoothstep(0.195, 0.14, Math.abs(x));
    return normalizeWeights([[sB, 1 - med * 0.35], [BONE_IDX.chest, med * 0.35]]);
  }
  if (id === 'pectoralis-major' || id === 'pectoralis-minor') {
    const sB = isLeft ? BONE_IDX.shoulderL : BONE_IDX.shoulderR;
    const lat = smoothstep(0.145, 0.205, Math.abs(x));
    return normalizeWeights([[BONE_IDX.chest, 1 - lat * 0.5], [sB, lat * 0.5]]);
  }
  if (FOOT_RE.test(id) || (y < 0.16 && Math.abs(x) < 0.24)) {
    return normalizeWeights([[isLeft ? BONE_IDX.ankleL : BONE_IDX.ankleR, 1]]);
  }
  if (SHIN_RE.test(id) || (y < 0.49 && Math.abs(x) < 0.24)) {
    const kB = isLeft ? BONE_IDX.kneeL : BONE_IDX.kneeR;
    const aB = isLeft ? BONE_IDX.ankleL : BONE_IDX.ankleR;
    const t = smoothstep(0.24, 0.08, y);
    return normalizeWeights([[kB, 1 - t * 0.78], [aB, t * 0.78]]);
  }
  if (THIGH_RE.test(id) || (y < 0.84 && Math.abs(x) < 0.22)) {
    const hB = isLeft ? BONE_IDX.hipL : BONE_IDX.hipR;
    const kB = isLeft ? BONE_IDX.kneeL : BONE_IDX.kneeR;
    const t = smoothstep(0.56, 0.40, y);
    return normalizeWeights([[hB, 1 - t * 0.7], [kB, t * 0.7]]);
  }
  if (GLUTE_RE.test(id)) {
    const hB = isLeft ? BONE_IDX.hipL : BONE_IDX.hipR;
    const t = smoothstep(0.96, 0.76, y);
    return normalizeWeights([[BONE_IDX.pelvis, 1 - t * 0.65], [hB, t * 0.65]]);
  }
  if (id === 'trapezius') {
    const up = smoothstep(1.42, 1.56, y);
    return normalizeWeights([[BONE_IDX.chest, 1 - up * 0.5], [BONE_IDX.neck, up * 0.5]]);
  }
  if (id === 'iliacus' || id === 'psoas-major') {
    const hB = isLeft ? BONE_IDX.hipL : BONE_IDX.hipR;
    const low = smoothstep(1.02, 0.88, y);
    return normalizeWeights([[BONE_IDX.spine, 1 - low * 0.6], [hB, low * 0.6]]);
  }
  if (y < 0.99) {
    const t = smoothstep(0.90, 1.03, y);
    return normalizeWeights([[BONE_IDX.pelvis, 1 - t], [BONE_IDX.spine, t]]);
  }
  if (y < 1.24) {
    const t = smoothstep(1.04, 1.24, y);
    return normalizeWeights([[BONE_IDX.spine, 1 - t], [BONE_IDX.chest, t]]);
  }
  if (y > 1.49) {
    const t = smoothstep(1.49, 1.60, y);
    return normalizeWeights([[BONE_IDX.neck, 1 - t], [BONE_IDX.head, t]]);
  }
  if (Math.abs(x) > 0.215 && y >= 0.82 && y <= 1.46) {
    const sB = isLeft ? BONE_IDX.shoulderL : BONE_IDX.shoulderR;
    const eB = isLeft ? BONE_IDX.elbowL : BONE_IDX.elbowR;
    const t = smoothstep(1.22, 1.06, y);
    return normalizeWeights([[sB, 1 - t], [eB, t]]);
  }
  return normalizeWeights([[BONE_IDX.chest, 1]]);
}

function makeSolidInternalCoreParts() {
  const parts = [];
  const pushPart = (geo, rawId) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.computeVertexNormals();
    const pos = g.attributes.position;
    const n = pos.count;
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const skin = computeVertexSkinning(rawId, pos.getX(i), pos.getY(i));
      si[i * 4] = skin.si[0]; si[i * 4 + 1] = skin.si[1]; si[i * 4 + 2] = skin.si[2]; si[i * 4 + 3] = skin.si[3];
      sw[i * 4] = skin.sw[0]; sw[i * 4 + 1] = skin.sw[1]; sw[i * 4 + 2] = skin.sw[2]; sw[i * 4 + 3] = skin.sw[3];
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    Object.keys(g.attributes).forEach((k) => {
      if (!['position', 'normal', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k);
    });
    parts.push(g);
  };
  const skull = new THREE.SphereGeometry(0.088, 16, 14);
  skull.scale(0.84, 1.05, 0.94);
  skull.translate(0, 1.66, -0.004);
  pushPart(skull, 'frontalis');

  const neck = new THREE.CylinderGeometry(0.046, 0.055, 0.16, 12);
  neck.translate(0, 1.50, -0.014);
  pushPart(neck, 'sternocleidomastoid');

  const chest = new THREE.CylinderGeometry(0.115, 0.095, 0.34, 14);
  chest.scale(1.0, 1.0, 0.56);
  chest.translate(0, 1.24, -0.012);
  pushPart(chest, 'rectus-abdominis');

  const pelvis = new THREE.SphereGeometry(0.098, 12, 10);
  pelvis.scale(1.08, 0.72, 0.62);
  pelvis.translate(0, 0.94, -0.018);
  pushPart(pelvis, 'gluteus-maximus');
  return parts;
}

async function prepareRigTemplate() {
  if (cachedRigTemplate) return cachedRigTemplate;
  const rawBuffer = await fetchAnatomyGlbBuffer('./models/muscles.glb');
  const parseCopy = rawBuffer.slice(0);
  const loader = new GLTFLoader();
  await MeshoptDecoder.ready;
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(parseCopy, '');

  const modelRoot = gltf.scene || gltf.scenes?.[0];
  if (!modelRoot) throw new Error('GLB enthält keine Szene.');

  modelRoot.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(modelRoot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  rawBox.getSize(size);
  rawBox.getCenter(center);

  const targetH = 1.78;
  const scale = size.y > 0.0001 ? targetH / size.y : 1;
  modelRoot.scale.setScalar(scale);
  modelRoot.position.set(-center.x * scale, -rawBox.min.y * scale, -center.z * scale);
  modelRoot.updateMatrixWorld(true);

  const bucketArrays = new Map();
  const addToBucket = (bucketKey, geo) => {
    if (!bucketArrays.has(bucketKey)) bucketArrays.set(bucketKey, []);
    bucketArrays.get(bucketKey).push(geo);
  };

  const tmpV = new THREE.Vector3();
  modelRoot.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
    const rawId = obj.userData?.structureId || obj.name || obj.parent?.name || '';
    const normId = String(rawId).trim().toLowerCase();
    const isTendon = TENDON_IDS.has(normId);
    const mappedGroup = mapMeshNameToMuscleGroup(rawId);
    const bucketKey = mappedGroup || (isTendon ? '__tendon__' : '__neutral__');

    let srcGeo = obj.geometry.clone();
    const posSrc = srcGeo.attributes.position;
    const bakedPos = new Float32Array(posSrc.count * 3);
    for (let i = 0; i < posSrc.count; i++) {
      tmpV.set(posSrc.getX(i), posSrc.getY(i), posSrc.getZ(i)).applyMatrix4(obj.matrixWorld);
      bakedPos[i * 3] = tmpV.x;
      bakedPos[i * 3 + 1] = tmpV.y;
      bakedPos[i * 3 + 2] = tmpV.z;
    }
    srcGeo.setAttribute('position', new THREE.BufferAttribute(bakedPos, 3));
    if (srcGeo.attributes.normal) srcGeo.deleteAttribute('normal');
    srcGeo.computeVertexNormals();
    if (srcGeo.index) {
      const nonIdx = srcGeo.toNonIndexed();
      srcGeo.dispose();
      srcGeo = nonIdx;
    }
    const pos = srcGeo.attributes.position;
    const n = pos.count;
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const skin = computeVertexSkinning(normId, pos.getX(i), pos.getY(i));
      si[i * 4] = skin.si[0]; si[i * 4 + 1] = skin.si[1]; si[i * 4 + 2] = skin.si[2]; si[i * 4 + 3] = skin.si[3];
      sw[i * 4] = skin.sw[0]; sw[i * 4 + 1] = skin.sw[1]; sw[i * 4 + 2] = skin.sw[2]; sw[i * 4 + 3] = skin.sw[3];
    }
    srcGeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    srcGeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    Object.keys(srcGeo.attributes).forEach((k) => {
      if (!['position', 'normal', 'skinIndex', 'skinWeight'].includes(k)) srcGeo.deleteAttribute(k);
    });
    addToBucket(bucketKey, srcGeo);
  });

  for (const part of makeSolidInternalCoreParts()) {
    addToBucket('__neutral__', part);
  }

  const buckets = [];
  for (const [key, geos] of bucketArrays.entries()) {
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (merged) buckets.push({ key, geometry: merged });
  }
  cachedRigTemplate = { buckets };
  return cachedRigTemplate;
}

function buildActivationLookup(activation = {}) {
  const map = new Map();
  (activation.primary || []).forEach((x) => { if (x?.muscle) map.set(x.muscle, { pct: x.pct || 95, tier: 'primary' }); });
  (activation.secondary || []).forEach((x) => { if (x?.muscle && !map.has(x.muscle)) map.set(x.muscle, { pct: x.pct || 60, tier: 'secondary' }); });
  (activation.stabilizer || []).forEach((x) => { if (x?.muscle && !map.has(x.muscle)) map.set(x.muscle, { pct: x.pct || 25, tier: 'stabilizer' }); });
  return map;
}

function instantiateSkinnedAthlete(template, activation, textures) {
  const actMap = buildActivationLookup(activation);
  const bones = BONE_DEF.map((def) => {
    const b = new THREE.Bone();
    b.name = def.name;
    b.position.set(def.pos[0], def.pos[1], def.pos[2]);
    return b;
  });
  BONE_DEF.forEach((def, i) => {
    if (def.parent >= 0) bones[def.parent].add(bones[i]);
  });

  const rigRoot = new THREE.Group();
  rigRoot.add(bones[0]);
  rigRoot.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  const dynamicMats = [];
  const meshes = [];
  for (const bucket of template.buckets) {
    const info = actMap.get(bucket.key);
    let color = 0x727c8c; // Kontrastreiches Graphit-Silber wie Referenzbild
    let emissive = 0x000000;
    let roughness = 0.44;
    let metalness = 0.16;
    let baseEmissive = 0;

    if (bucket.key === '__tendon__') {
      color = 0xc5ceda; roughness = 0.36; metalness = 0.12;
    } else if (bucket.key === '__neutral__') {
      color = 0x677181; roughness = 0.50; metalness = 0.10;
    } else if (info?.tier === 'primary') {
      color = 0xe83b0e; emissive = 0xc01d03; roughness = 0.30; metalness = 0.12; baseEmissive = 0.32;
    } else if (info?.tier === 'secondary') {
      color = 0xe88b1c; emissive = 0xab4f08; roughness = 0.36; metalness = 0.12; baseEmissive = 0.15;
    } else if (info?.tier === 'stabilizer') {
      color = 0x5c6bc9; emissive = 0x3846a3; roughness = 0.42; metalness = 0.14; baseEmissive = 0.08;
    }

    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: baseEmissive,
      roughness,
      metalness,
      bumpMap: bucket.key !== '__tendon__' ? (textures.bumpTex || null) : null,
      bumpScale: info ? 0.014 : 0.008
    });
    if (info) dynamicMats.push({ mat, tier: info.tier, baseEmissive });

    const sm = new THREE.SkinnedMesh(bucket.geometry, mat);
    sm.castShadow = true;
    sm.receiveShadow = true;
    sm.frustumCulled = false;
    sm.bind(skeleton);
    rigRoot.add(sm);
    meshes.push(sm);
  }

  return {
    root: rigRoot,
    bones,
    skeleton,
    b: Object.fromEntries(BONE_DEF.map((d, i) => [d.name, bones[i]])),
    dynamicMats,
    meshes
  };
}

function makeMats() {
  return {
    steel: new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.26, metalness: 0.82 }),
    steelLite: new THREE.MeshStandardMaterial({ color: 0x333c4d, roughness: 0.32, metalness: 0.72 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.13, metalness: 0.94 }),
    pad: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.40, metalness: 0.06 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.78, metalness: 0.08 }),
    accent: new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.32, metalness: 0.22 }),
    yellowPin: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.30, metalness: 0.3 }),
    matBlue: new THREE.MeshStandardMaterial({ color: 0x262f5c, roughness: 0.86, metalness: 0.04 })
  };
}

function makeOlympicBarbell(m, width = 1.62, plates = [0.21, 0.16]) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, width, 16), m.chrome);
  shaft.rotation.z = Math.PI / 2;
  shaft.castShadow = true;
  g.add(shaft);
  [-1, 1].forEach((side) => {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 16), m.chrome);
    sleeve.rotation.z = Math.PI / 2;
    sleeve.position.x = side * (width / 2 - 0.13);
    g.add(sleeve);
    plates.forEach((r, idx) => {
      const px = side * (width / 2 - 0.21 + idx * 0.052);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.042, 24), m.rubber);
      plate.rotation.z = Math.PI / 2;
      plate.position.x = px;
      plate.castShadow = true;
      g.add(plate);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.045, 20), idx === 0 ? m.accent : m.steelLite);
      ring.rotation.z = Math.PI / 2;
      ring.position.x = px;
      g.add(ring);
    });
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.032, 14), m.chrome);
    collar.rotation.z = Math.PI / 2;
    collar.position.x = side * (width / 2 - 0.06);
    g.add(collar);
  });
  return g;
}

function makeHexDumbbell(m) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.14, 12), m.chrome);
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  [-0.08, 0.08].forEach((x) => {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.054, 6), m.rubber);
    head.rotation.z = Math.PI / 2;
    head.position.x = x;
    head.castShadow = true;
    g.add(head);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.056, 6), m.steelLite);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = x;
    g.add(cap);
  });
  return g;
}

function buildCommercialCableTower(m, towerZ, topPulleyY = 2.08, hasSeat = true) {
  const g = new THREE.Group();
  const movingStack = new THREE.Group();
  [-0.24, 0.24].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.92), m.steel);
    rail.position.set(x, 0.028, towerZ - 0.08);
    rail.castShadow = true;
    g.add(rail);
  });
  [-0.20, 0.20].forEach((x) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.22, 0.06), m.steel);
    col.position.set(x, 1.11, towerZ);
    col.castShadow = true;
    g.add(col);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.92, 10), m.chrome);
    rod.position.set(x * 0.55, 1.0, towerZ);
    g.add(rod);
  });
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.075, 0.09), m.steel);
  topBeam.position.set(0, 2.22, towerZ);
  g.add(topBeam);
  const boomDir = towerZ < 0 ? 1 : -1;
  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.07, 0.62), m.steel);
  boom.position.set(0, topPulleyY + 0.09, towerZ + boomDir * 0.28);
  g.add(boom);
  const pulleyWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.022, 20), m.steelLite);
  pulleyWheel.rotation.z = Math.PI / 2;
  pulleyWheel.position.set(0, topPulleyY, towerZ + boomDir * 0.52);
  g.add(pulleyWheel);
  const pulleyPos = new THREE.Vector3(0, topPulleyY, towerZ + boomDir * 0.52);

  for (let i = 0; i < 12; i++) {
    const brick = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.048, 0.16), i === 6 ? m.steelLite : m.rubber);
    brick.position.set(0, 0.12 + i * 0.062, towerZ);
    brick.castShadow = true;
    if (i >= 6) movingStack.add(brick);
    else g.add(brick);
  }
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), m.yellowPin);
  pin.rotation.x = Math.PI / 2;
  pin.position.set(0, 0.12 + 6 * 0.062, towerZ + 0.04);
  movingStack.add(pin);
  g.add(movingStack);

  if (hasSeat) {
    const seatPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 0.07), m.steel);
    seatPost.position.set(0, 0.22, 0.0);
    g.add(seatPost);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.075, 0.40), m.pad);
    seat.position.set(0, 0.46, 0.0);
    seat.castShadow = true;
    g.add(seat);
  }

  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1.0, 8), m.rubber);
  g.add(cable);
  const handleBar = new THREE.Group();
  const barShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.88, 12), m.steelLite);
  barShaft.rotation.z = Math.PI / 2;
  barShaft.castShadow = true;
  handleBar.add(barShaft);
  [-0.36, 0.36].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.16, 12), m.rubber);
    grip.rotation.z = Math.PI / 2;
    grip.position.x = gx;
    handleBar.add(grip);
  });
  g.add(handleBar);

  return { group: g, parts: { movingStack, cable, handleBar, pulleyPos, pulleyWheel } };
}

function buildCommercialBench(m, incline = false) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 1.02), m.steel);
  base.position.set(0, 0.025, -0.27);
  base.castShadow = true;
  g.add(base);
  [-0.68, 0.10].forEach((z) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.068, incline && z < 0 ? 0.58 : 0.42, 0.068), m.steel);
    leg.position.set(0, incline && z < 0 ? 0.30 : 0.22, z);
    g.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.09), m.rubber);
    foot.position.set(0, 0.023, z);
    g.add(foot);
  });
  const padMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.072, incline ? 0.90 : 0.98), m.pad);
  padMesh.position.set(0, incline ? 0.57 : 0.44, incline ? -0.22 : -0.29);
  if (incline) padMesh.rotation.x = 0.44;
  padMesh.userData.collider = true;
  padMesh.castShadow = true;
  padMesh.receiveShadow = true;
  g.add(padMesh);
  return g;
}

function buildStudioEquipment(rigId, athlete) {
  const m = makeMats();
  const group = new THREE.Group();
  let parts = {};

  if (rigId === 'preacher_curl') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 1.06), m.steel);
    base.position.set(0, 0.025, 0.08);
    group.add(base);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.09), m.steel);
    spine.position.set(0, 0.47, 0.28);
    spine.rotation.x = -0.18;
    group.add(spine);
    const damper = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.42, 12), m.accent);
    damper.position.set(0, 0.32, 0.12);
    damper.rotation.x = 0.35;
    group.add(damper);
    const seatPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.52, 0.07), m.steel);
    seatPost.position.set(0, 0.27, -0.12);
    group.add(seatPost);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.36), m.pad);
    seat.position.set(0, 0.55, -0.12);
    seat.castShadow = true;
    group.add(seat);
    const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.40, 0.09), m.pad);
    armPad.position.set(0, 1.02, 0.28);
    armPad.rotation.x = 0.62;
    armPad.castShadow = true;
    group.add(armPad);
    const bar = makeOlympicBarbell(m, 0.78, [0.09]);
    group.add(bar);
    parts.bar = bar;
  } else if (rigId === 'lat_pulldown') {
    const tower = buildCommercialCableTower(m, 0.62, 2.08, true);
    group.add(tower.group);
    parts = tower.parts;
    const rollerBar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.48, 16), m.pad);
    rollerBar.rotation.z = Math.PI / 2;
    rollerBar.position.set(0, 0.72, 0.22);
    group.add(rollerBar);
  } else if (rigId === 'seated_row' || rigId === 'face_pull' || rigId === 'tricep_pushdown' || rigId === 'overhead_tricep' || rigId === 'cable_fly') {
    const pulleyY = rigId === 'seated_row' ? 0.92 : rigId === 'face_pull' ? 1.56 : 2.06;
    const zPos = rigId === 'seated_row' ? 0.85 : 0.74;
    const tower = buildCommercialCableTower(m, zPos, pulleyY, rigId === 'seated_row');
    if (rigId === 'tricep_pushdown' || rigId === 'overhead_tricep') tower.parts.handleBar.scale.y = 0.55;
    group.add(tower.group);
    parts = tower.parts;
  } else if (rigId === 'bench_press' || rigId === 'incline_press' || rigId === 'skullcrusher') {
    group.add(buildCommercialBench(m, rigId === 'incline_press'));
    const bar = makeOlympicBarbell(m, rigId === 'skullcrusher' ? 1.0 : 1.62, rigId === 'skullcrusher' ? [0.12] : [0.21, 0.16]);
    group.add(bar);
    parts.bar = bar;
  } else if (rigId === 'dumbbell_fly') {
    group.add(buildCommercialBench(m, false));
    athlete.b.wristL.add(makeHexDumbbell(m));
    athlete.b.wristR.add(makeHexDumbbell(m));
  } else if (rigId === 'squat' || rigId === 'deadlift' || rigId === 'rdl' || rigId === 'bent_row' || rigId === 'overhead_press' || rigId === 'hip_thrust') {
    const bar = makeOlympicBarbell(m, 1.66, rigId === 'overhead_press' ? [0.15] : [0.215, 0.165]);
    group.add(bar);
    parts.bar = bar;
    if (rigId === 'squat') {
      [-0.62, 0.62].forEach((x) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.05, 0.06), m.steel);
        post.position.set(x, 1.02, -0.34);
        post.castShadow = true;
        group.add(post);
      });
    } else if (rigId === 'hip_thrust') {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.40, 0.38), m.pad);
      bench.position.set(0, 0.20, -0.44);
      bench.castShadow = true;
      group.add(bench);
    }
  } else if (rigId === 'bicep_curl' || rigId === 'lateral_raise' || rigId === 'front_raise' || rigId === 'shrug' || rigId === 'lunge') {
    athlete.b.wristL.add(makeHexDumbbell(m));
    athlete.b.wristR.add(makeHexDumbbell(m));
  } else if (rigId === 'pullup' || rigId === 'leg_raise') {
    [-0.64, 0.64].forEach((x) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.065, 2.34, 0.065), m.steel);
      p.position.set(x, 1.17, 0);
      p.castShadow = true;
      group.add(p);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.92), m.steel);
      foot.position.set(x, 0.023, 0);
      group.add(foot);
    });
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 1.38, 14), m.chrome);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 2.26, 0);
    group.add(topBar);
  } else if (rigId === 'cycling') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 1.24), m.steel);
    base.position.set(0, 0.03, 0);
    group.add(base);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.065, 28), m.steelLite);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.44, 0.36);
    group.add(wheel);
    parts.wheel = wheel;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), m.steel);
    sp.position.set(0, 0.40, -0.26);
    group.add(sp);
    const sd = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.30), m.pad);
    sd.position.set(0, 0.80, -0.26);
    group.add(sd);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 0.06), m.steel);
    stem.position.set(0, 0.48, 0.36);
    group.add(stem);
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.48, 12), m.chrome);
    hb.rotation.z = Math.PI / 2;
    hb.position.set(0, 0.94, 0.32);
    group.add(hb);
  } else if (rigId === 'rowing') {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.065, 1.72), m.steel);
    rail.position.set(0, 0.22, 0);
    group.add(rail);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.26), m.pad);
    seat.position.set(0, 0.29, -0.2);
    group.add(seat);
    parts.seat = seat;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 24), m.steelLite);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 0.44, 0.78);
    group.add(drum);
  } else if (rigId === 'dip') {
    [-0.31, 0.31].forEach((x) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.24, 0.055), m.steel);
      p.position.set(x, 0.62, 0);
      group.add(p);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 12), m.chrome);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(x, 1.22, 0.16);
      group.add(rail);
    });
  } else if (rigId === 'leg_press' || rigId === 'leg_extension' || rigId === 'leg_curl' || rigId === 'chest_press_machine') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.055, 1.02), m.steel);
    base.position.set(0, 0.028, 0);
    group.add(base);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.44), m.pad);
    seat.position.set(0, 0.54, -0.02);
    seat.castShadow = true;
    group.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.08), m.pad);
    back.position.set(0, 0.86, -0.26);
    back.rotation.x = -0.18;
    back.castShadow = true;
    group.add(back);
  } else if (['pushup', 'plank', 'side_plank', 'crunch_situp', 'mountain_climber', 'yoga_flow', 'yoga_dog', 'yoga_cobra', 'pilates_core', 'russian_twist'].includes(rigId)) {
    const mat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.022, 1.92), m.matBlue);
    mat.position.set(0, 0.011, 0);
    mat.receiveShadow = true;
    group.add(mat);
  }

  return { group, parts };
}

function resetBonesToBind(athlete) {
  BONE_DEF.forEach((def, i) => {
    const bone = athlete.bones[i];
    bone.position.set(def.pos[0], def.pos[1], def.pos[2]);
    bone.rotation.set(0, 0, 0);
  });
}

const lerp = (a, b, t) => a + (b - a) * t;
const _vL = new THREE.Vector3();
const _vR = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _ikPos = new THREE.Vector3();

// Binärsuche über knee.rotation.x, damit der Fuß sauber am Boden (targetY ≈ 0.085) steht.
function plantFoot(athlete, side, targetY = 0.085) {
  const hip = side === 'L' ? athlete.b.hipL : athlete.b.hipR;
  const knee = side === 'L' ? athlete.b.kneeL : athlete.b.kneeR;
  const ankle = side === 'L' ? athlete.b.ankleL : athlete.b.ankleR;
  let lo = 0.25;
  let hi = 2.35;
  athlete.root.updateMatrixWorld(true);
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) * 0.5;
    knee.rotation.x = mid;
    hip.updateMatrixWorld(true);
    ankle.getWorldPosition(_ikPos);
    if (_ikPos.y < targetY) lo = mid;
    else hi = mid;
  }
  knee.rotation.x = (lo + hi) * 0.5;
  // Fußgelenk flach zum Boden ausrichten
  ankle.rotation.x = -(athlete.b.pelvis.rotation.x + hip.rotation.x + knee.rotation.x) - 0.14;
  hip.updateMatrixWorld(true);
}

function applyPose(athlete, equip, rigId, rawPhase01) {
  resetBonesToBind(athlete);
  athlete.root.position.y = 0;
  const { b } = athlete;
  const w = 0.5 - 0.5 * Math.cos(rawPhase01 * Math.PI * 2);

  switch (rigId) {
    case 'preacher_curl': {
      b.pelvis.position.set(0, 0.62, -0.12);
      b.spine.rotation.x = 0.14;
      b.chest.rotation.x = 0.22;
      b.hipL.rotation.x = -1.22; b.hipR.rotation.x = -1.22;
      b.kneeL.rotation.x = 1.24; b.kneeR.rotation.x = 1.24;
      b.shoulderL.rotation.set(-0.92, 0, 0.08);
      b.shoulderR.rotation.set(-0.92, 0, -0.08);
      const curl = lerp(-0.18, -1.65, w);
      b.elbowL.rotation.x = curl; b.elbowR.rotation.x = curl;
      break;
    }
    case 'lat_pulldown': {
      b.pelvis.position.set(0, 0.54, 0.0);
      b.hipL.rotation.x = -1.42; b.hipR.rotation.x = -1.42;
      b.kneeL.rotation.x = 1.44; b.kneeR.rotation.x = 1.44;
      b.spine.rotation.x = lerp(-0.04, -0.22, w);
      b.shoulderL.rotation.set(lerp(-2.85, -1.28, w), 0, -0.45);
      b.shoulderR.rotation.set(lerp(-2.85, -1.28, w), 0, 0.45);
      b.elbowL.rotation.x = lerp(-0.15, -1.35, w);
      b.elbowR.rotation.x = lerp(-0.15, -1.35, w);
      break;
    }
    case 'seated_row': {
      b.pelvis.position.set(0, 0.54, -0.04);
      b.hipL.rotation.x = -1.32; b.hipR.rotation.x = -1.32;
      b.kneeL.rotation.x = 0.42; b.kneeR.rotation.x = 0.42;
      b.spine.rotation.x = lerp(0.24, -0.14, w);
      b.shoulderL.rotation.x = lerp(-1.35, -0.25, w);
      b.shoulderR.rotation.x = lerp(-1.35, -0.25, w);
      b.elbowL.rotation.x = lerp(-0.12, -1.35, w);
      b.elbowR.rotation.x = lerp(-0.12, -1.35, w);
      break;
    }
    case 'tricep_pushdown':
    case 'overhead_tricep': {
      if (rigId === 'overhead_tricep') {
        b.shoulderL.rotation.x = -2.6; b.shoulderR.rotation.x = -2.6;
        b.elbowL.rotation.x = lerp(-1.55, -0.12, w); b.elbowR.rotation.x = lerp(-1.55, -0.12, w);
      } else {
        b.spine.rotation.x = 0.14;
        b.shoulderL.rotation.x = -0.2; b.shoulderR.rotation.x = -0.2;
        b.elbowL.rotation.x = lerp(-1.5, -0.12, w); b.elbowR.rotation.x = lerp(-1.5, -0.12, w);
      }
      break;
    }
    case 'face_pull': {
      b.shoulderL.rotation.set(-1.38, 0, -0.18); b.shoulderR.rotation.set(-1.38, 0, 0.18);
      b.elbowL.rotation.x = lerp(-0.18, -1.62, w); b.elbowR.rotation.x = lerp(-0.18, -1.62, w);
      break;
    }
    case 'cable_fly': {
      b.spine.rotation.x = 0.12;
      b.shoulderL.rotation.set(-1.35, 0, lerp(-1.18, -0.12, w));
      b.shoulderR.rotation.set(-1.35, 0, lerp(1.18, 0.12, w));
      b.elbowL.rotation.x = -0.26; b.elbowR.rotation.x = -0.26;
      break;
    }
    case 'bench_press':
    case 'incline_press':
    case 'dumbbell_fly':
    case 'skullcrusher': {
      const inc = rigId === 'incline_press' ? 0.44 : 0;
      b.pelvis.position.set(0, inc ? 0.54 : 0.57, inc ? 0.24 : 0.19);
      b.pelvis.rotation.x = -Math.PI / 2 + inc;
      // Hüft-Abduktion + leicht nach vorn geführte Oberschenkel -> kein Clipping mit der Bank
      b.hipL.rotation.set(Math.PI / 2 - inc - 1.08, 0, -0.40);
      b.hipR.rotation.set(Math.PI / 2 - inc - 1.08, 0, 0.40);
      plantFoot(athlete, 'L', 0.085);
      plantFoot(athlete, 'R', 0.085);
      if (rigId === 'dumbbell_fly') {
        const open = lerp(0.18, 1.15, w);
        b.shoulderL.rotation.set(-1.45, 0, -open); b.shoulderR.rotation.set(-1.45, 0, open);
        b.elbowL.rotation.x = -0.25; b.elbowR.rotation.x = -0.25;
      } else if (rigId === 'skullcrusher') {
        b.shoulderL.rotation.x = -2.25; b.shoulderR.rotation.x = -2.25;
        b.elbowL.rotation.x = lerp(-1.5, -0.1, w); b.elbowR.rotation.x = lerp(-1.5, -0.1, w);
      } else {
        b.shoulderL.rotation.set(lerp(-1.15, -1.62, w), 0, lerp(-0.55, -0.18, w));
        b.shoulderR.rotation.set(lerp(-1.15, -1.62, w), 0, lerp(0.55, 0.18, w));
        b.elbowL.rotation.x = lerp(-1.25, -0.10, w); b.elbowR.rotation.x = lerp(-1.25, -0.10, w);
      }
      break;
    }
    case 'squat': {
      b.pelvis.position.set(0, lerp(0.94, 0.56, w), lerp(-0.025, -0.14, w));
      b.spine.rotation.x = lerp(0.04, 0.34, w);
      b.hipL.rotation.x = lerp(0, -1.32, w); b.hipR.rotation.x = lerp(0, -1.32, w);
      b.kneeL.rotation.x = lerp(0, 1.56, w); b.kneeR.rotation.x = lerp(0, 1.56, w);
      b.ankleL.rotation.x = lerp(0, -0.24, w); b.ankleR.rotation.x = lerp(0, -0.24, w);
      b.shoulderL.rotation.set(-0.35, 0, -0.82); b.shoulderR.rotation.set(-0.35, 0, 0.82);
      b.elbowL.rotation.x = -1.72; b.elbowR.rotation.x = -1.72;
      break;
    }
    case 'deadlift':
    case 'rdl': {
      const hinge = rigId === 'rdl' ? lerp(0.04, 1.08, w) : lerp(0.04, 0.96, w);
      b.pelvis.position.set(0, rigId === 'rdl' ? lerp(0.94, 0.86, w) : lerp(0.94, 0.72, w), lerp(-0.025, -0.16, w));
      b.spine.rotation.x = hinge * 0.55;
      b.chest.rotation.x = hinge * 0.45;
      b.hipL.rotation.x = -hinge * 0.7; b.hipR.rotation.x = -hinge * 0.7;
      b.kneeL.rotation.x = rigId === 'rdl' ? lerp(0.06, 0.24, w) : lerp(0.06, 0.92, w);
      b.kneeR.rotation.x = rigId === 'rdl' ? lerp(0.06, 0.24, w) : lerp(0.06, 0.92, w);
      b.shoulderL.rotation.x = -hinge * 0.85; b.shoulderR.rotation.x = -hinge * 0.85;
      break;
    }
    case 'bent_row': {
      b.pelvis.position.set(0, 0.84, -0.06);
      b.spine.rotation.x = 0.42; b.chest.rotation.x = 0.36;
      b.hipL.rotation.x = -0.35; b.hipR.rotation.x = -0.35;
      b.kneeL.rotation.x = 0.35; b.kneeR.rotation.x = 0.35;
      b.shoulderL.rotation.x = lerp(-0.82, -0.18, w); b.shoulderR.rotation.x = lerp(-0.82, -0.18, w);
      b.elbowL.rotation.x = lerp(-0.08, -1.48, w); b.elbowR.rotation.x = lerp(-0.08, -1.48, w);
      break;
    }
    case 'overhead_press': {
      b.shoulderL.rotation.set(lerp(-1.25, -2.95, w), 0, lerp(-0.34, -0.1, w));
      b.shoulderR.rotation.set(lerp(-1.25, -2.95, w), 0, lerp(0.34, 0.1, w));
      b.elbowL.rotation.x = lerp(-1.35, -0.06, w); b.elbowR.rotation.x = lerp(-1.35, -0.06, w);
      break;
    }
    case 'lateral_raise':
    case 'front_raise': {
      if (rigId === 'front_raise') {
        b.shoulderL.rotation.x = lerp(-0.08, -1.55, w); b.shoulderR.rotation.x = lerp(-0.08, -1.55, w);
      } else {
        b.shoulderL.rotation.z = lerp(-0.08, -1.48, w); b.shoulderR.rotation.z = lerp(0.08, 1.48, w);
      }
      b.elbowL.rotation.x = -0.18; b.elbowR.rotation.x = -0.18;
      break;
    }
    case 'bicep_curl': {
      const c = lerp(-0.08, -2.02, w);
      b.elbowL.rotation.x = c; b.elbowR.rotation.x = c;
      break;
    }
    case 'pullup': {
      b.pelvis.position.set(0, lerp(1.08, 1.48, w), 0);
      b.shoulderL.rotation.set(-2.95, 0, lerp(-0.42, -0.68, w));
      b.shoulderR.rotation.set(-2.95, 0, lerp(0.42, 0.68, w));
      b.elbowL.rotation.x = lerp(-0.12, -1.58, w); b.elbowR.rotation.x = lerp(-0.12, -1.58, w);
      b.kneeL.rotation.x = 0.48; b.kneeR.rotation.x = 0.48;
      break;
    }
    case 'dip': {
      b.pelvis.position.set(0, lerp(1.08, 0.86, w), 0.14);
      b.spine.rotation.x = 0.22;
      b.shoulderL.rotation.x = lerp(0.12, 0.68, w); b.shoulderR.rotation.x = lerp(0.12, 0.68, w);
      b.elbowL.rotation.x = lerp(-0.12, -1.42, w); b.elbowR.rotation.x = lerp(-0.12, -1.42, w);
      b.kneeL.rotation.x = 0.68; b.kneeR.rotation.x = 0.68;
      break;
    }
    case 'pushup': {
      b.pelvis.position.set(0, lerp(0.32, 0.16, w), 0);
      b.pelvis.rotation.x = 1.38;
      b.shoulderL.rotation.x = lerp(-1.32, -0.72, w); b.shoulderR.rotation.x = lerp(-1.32, -0.72, w);
      b.elbowL.rotation.x = lerp(-0.1, -1.45, w); b.elbowR.rotation.x = lerp(-0.1, -1.45, w);
      break;
    }
    case 'plank':
    case 'side_plank': {
      b.pelvis.position.set(0, 0.34, 0);
      b.pelvis.rotation.x = 1.48;
      if (rigId === 'side_plank') b.pelvis.rotation.z = 1.2;
      b.shoulderL.rotation.x = -1.4; b.shoulderR.rotation.x = -1.4;
      b.elbowL.rotation.x = -1.45; b.elbowR.rotation.x = -1.45;
      break;
    }
    case 'crunch_situp':
    case 'pilates_core':
    case 'russian_twist': {
      b.pelvis.position.set(0, 0.18, 0.12);
      b.pelvis.rotation.x = -0.35;
      b.spine.rotation.x = lerp(-0.98, -0.1, w);
      if (rigId === 'russian_twist') {
        b.spine.rotation.x = -0.3;
        b.chest.rotation.y = Math.sin(rawPhase01 * Math.PI * 2) * 0.58;
      }
      b.hipL.rotation.x = -0.82; b.hipR.rotation.x = -0.82;
      b.kneeL.rotation.x = 1.42; b.kneeR.rotation.x = 1.42;
      b.shoulderL.rotation.x = -1.2; b.shoulderR.rotation.x = -1.2;
      break;
    }
    case 'leg_raise': {
      b.pelvis.position.set(0, 1.28, 0);
      b.shoulderL.rotation.x = -2.98; b.shoulderR.rotation.x = -2.98;
      b.hipL.rotation.x = lerp(0, -1.48, w); b.hipR.rotation.x = lerp(0, -1.48, w);
      break;
    }
    case 'cycling': {
      const a = rawPhase01 * Math.PI * 2;
      b.pelvis.position.set(0, 0.88, -0.24);
      b.spine.rotation.x = 0.28; b.chest.rotation.x = 0.2;
      b.shoulderL.rotation.x = -0.82; b.shoulderR.rotation.x = -0.82;
      b.hipL.rotation.x = -1.1 + Math.sin(a) * 0.42; b.hipR.rotation.x = -1.1 - Math.sin(a) * 0.42;
      b.kneeL.rotation.x = 1.15 + Math.cos(a) * 0.4; b.kneeR.rotation.x = 1.15 - Math.cos(a) * 0.4;
      if (equip.parts.wheel) equip.parts.wheel.rotation.x = a * 2;
      break;
    }
    case 'rowing': {
      b.pelvis.position.set(0, 0.36, lerp(0.18, -0.34, w));
      b.spine.rotation.x = lerp(0.32, -0.24, w);
      b.hipL.rotation.x = lerp(-1.52, -0.5, w); b.hipR.rotation.x = lerp(-1.52, -0.5, w);
      b.kneeL.rotation.x = lerp(1.68, 0.25, w); b.kneeR.rotation.x = lerp(1.68, 0.25, w);
      b.shoulderL.rotation.x = lerp(-1.32, -0.2, w); b.shoulderR.rotation.x = lerp(-1.32, -0.2, w);
      b.elbowL.rotation.x = lerp(-0.1, -1.32, w); b.elbowR.rotation.x = lerp(-0.1, -1.32, w);
      if (equip.parts.seat) equip.parts.seat.position.z = lerp(0.18, -0.34, w);
      break;
    }
    case 'lunge': {
      b.pelvis.position.set(0, lerp(0.94, 0.64, w), 0);
      b.hipL.rotation.x = lerp(-0.2, -1.18, w); b.kneeL.rotation.x = lerp(0.2, 1.38, w);
      b.hipR.rotation.x = lerp(0.2, 0.68, w); b.kneeR.rotation.x = lerp(0.12, 1.38, w);
      break;
    }
    case 'calf_raise': {
      b.pelvis.position.set(0, lerp(0.94, 1.05, w), 0);
      b.ankleL.rotation.x = lerp(0, 0.42, w); b.ankleR.rotation.x = lerp(0, 0.42, w);
      break;
    }
    case 'hip_thrust': {
      b.pelvis.position.set(0, lerp(0.28, 0.56, w), 0.16);
      b.pelvis.rotation.x = lerp(-0.98, -1.48, w);
      b.hipL.rotation.set(lerp(0.1, 0.9, w), 0, -0.22);
      b.hipR.rotation.set(lerp(0.1, 0.9, w), 0, 0.22);
      plantFoot(athlete, 'L', 0.085);
      plantFoot(athlete, 'R', 0.085);
      break;
    }
    case 'leg_extension': {
      b.pelvis.position.set(0, 0.58, -0.02);
      b.hipL.rotation.x = -1.48; b.hipR.rotation.x = -1.48;
      b.kneeL.rotation.x = lerp(1.42, 0.1, w); b.kneeR.rotation.x = lerp(1.42, 0.1, w);
      break;
    }
    case 'leg_curl': {
      b.pelvis.position.set(0, 0.58, -0.02);
      b.hipL.rotation.x = -1.35; b.hipR.rotation.x = -1.35;
      b.kneeL.rotation.x = lerp(0.22, 1.52, w); b.kneeR.rotation.x = lerp(0.22, 1.52, w);
      break;
    }
    default: {
      b.elbowL.rotation.x = lerp(-0.1, -1.55, w);
      b.elbowR.rotation.x = lerp(-0.1, -1.55, w);
    }
  }

  athlete.root.updateMatrixWorld(true);

  // Generischer Ground-Lock: hebt die Figur nur an, falls ein Fuß unter Bodenhöhe sinkt (nie absenken!)
  b.ankleL.getWorldPosition(_vL);
  b.ankleR.getWorldPosition(_vR);
  const minAnkleY = Math.min(_vL.y, _vR.y);
  if (minAnkleY < 0.075) {
    athlete.root.position.y += 0.075 - minAnkleY;
    athlete.root.updateMatrixWorld(true);
  }

  if (equip.parts.bar || equip.parts.cable) {
    b.wristL.getWorldPosition(_vL);
    b.wristR.getWorldPosition(_vR);
    _mid.addVectors(_vL, _vR).multiplyScalar(0.5);

    if (equip.parts.bar) {
      equip.parts.bar.position.copy(_mid);
    }
    if (equip.parts.handleBar) {
      equip.parts.handleBar.position.copy(_mid);
    }
    if (equip.parts.cable && equip.parts.pulleyPos) {
      const pPos = equip.parts.pulleyPos;
      _dir.subVectors(_mid, pPos);
      const len = Math.max(0.15, _dir.length());
      equip.parts.cable.scale.set(1, len, 1);
      equip.parts.cable.position.addVectors(pPos, _mid).multiplyScalar(0.5);
      equip.parts.cable.quaternion.setFromUnitVectors(_up, _dir.normalize());
    }
    if (equip.parts.movingStack) {
      equip.parts.movingStack.position.y = w * 0.42;
    }
  }

  athlete.dynamicMats.forEach(({ mat, tier, baseEmissive }) => {
    if (tier === 'primary') mat.emissiveIntensity = baseEmissive + w * 0.56;
    else if (tier === 'secondary') mat.emissiveIntensity = baseEmissive + w * 0.24;
    else mat.emissiveIntensity = baseEmissive + w * 0.10;
  });

  const phaseLabel = rigId === 'plank' || rigId === 'side_plank'
    ? '🔥 Spannung halten'
    : rawPhase01 < 0.42
      ? '⬆️ Konzentrisch'
      : rawPhase01 < 0.58
        ? '🔥 Spitzenkontraktion'
        : '⬇️ Exzentrisch';

  return { phaseLabel, intensity: w };
}

function computeCombinedFramingBox(athlete, equip, rigId) {
  const box = new THREE.Box3();
  const pt = new THREE.Vector3();
  for (const ph of [0, 0.5]) {
    applyPose(athlete, equip, rigId, ph);
    athlete.bones.forEach((bn) => {
      bn.getWorldPosition(pt);
      box.expandByPoint(pt);
    });
    const eqBox = new THREE.Box3().setFromObject(equip.group);
    if (!eqBox.isEmpty()) box.union(eqBox);
  }
  box.min.y = Math.min(box.min.y - 0.10, 0);
  box.max.y += 0.22;
  box.min.x -= 0.18;
  box.max.x += 0.18;
  box.min.z -= 0.16;
  box.max.z += 0.16;
  return box;
}

export function getExercise3DRig(rigId = 'bench_press') {
  return rigId;
}

// Reiner Skelett-Sampler (ohne GLB/Canvas) für automatische Kollisions- & Boden-Tests in Node
export function sampleRigJointPositions(rigId = 'bench_press', phases = [0, 0.25, 0.5, 0.75]) {
  const bones = BONE_DEF.map((d) => {
    const bn = new THREE.Bone();
    bn.name = d.name;
    bn.position.set(d.pos[0], d.pos[1], d.pos[2]);
    return bn;
  });
  BONE_DEF.forEach((d, i) => {
    if (d.parent >= 0) bones[d.parent].add(bones[i]);
  });
  const b = Object.fromEntries(bones.map((bn) => [bn.name, bn]));
  const root = new THREE.Group();
  root.add(bones[0]);
  const stub = { bones, b, root, dynamicMats: [] };
  const equip = buildStudioEquipment(rigId, stub);
  root.updateMatrixWorld(true);
  equip.group.updateMatrixWorld(true);

  const colliders = [];
  equip.group.traverse((obj) => {
    if (obj.isMesh && obj.userData?.collider && obj.geometry?.parameters) {
      colliders.push(obj);
    }
  });

  const testColliderHit = (worldPt, radius = 0.06) => {
    for (const mesh of colliders) {
      const p = mesh.geometry.parameters;
      const hx = (p.width || 0) * 0.5 + radius;
      const hy = (p.height || 0) * 0.5 + radius;
      const hz = (p.depth || 0) * 0.5 + radius;
      const local = mesh.worldToLocal(worldPt.clone());
      if (Math.abs(local.x) < hx && Math.abs(local.y) < hy && Math.abs(local.z) < hz) {
        return true;
      }
    }
    return false;
  };

  const wp = (bn) => {
    const v = new THREE.Vector3();
    bn.getWorldPosition(v);
    return v;
  };

  const samples = phases.map((ph) => {
    applyPose(stub, equip, rigId, ph);
    const joints = {
      pelvis: wp(b.pelvis),
      hipL: wp(b.hipL), kneeL: wp(b.kneeL), ankleL: wp(b.ankleL),
      hipR: wp(b.hipR), kneeR: wp(b.kneeR), ankleR: wp(b.ankleR)
    };
    const hits = [];
    [['hipL', 'kneeL'], ['kneeL', 'ankleL'], ['hipR', 'kneeR'], ['kneeR', 'ankleR']].forEach(([aKey, bKey]) => {
      for (const t of [0.35, 0.55, 0.75, 1.0]) {
        const pt = new THREE.Vector3().lerpVectors(joints[aKey], joints[bKey], t);
        if (testColliderHit(pt, 0.06)) hits.push({ seg: `${aKey}->${bKey}`, t, pt: pt.toArray() });
      }
    });
    return { phase: ph, joints: Object.fromEntries(Object.entries(joints).map(([k, v]) => [k, v.toArray()])), colliderHits: hits };
  });

  return { rigId, colliderCount: colliders.length, samples };
}

export function disposeExercise3DViewer() {
  if (!viewerState) return;
  try {
    if (viewerState.rafId) cancelAnimationFrame(viewerState.rafId);
    viewerState.scene?.traverse((obj) => {
      if (obj.geometry && !obj.isSkinnedMesh) {
        try { obj.geometry.dispose(); } catch {}
      }
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => { try { m.dispose(); } catch {} });
        else { try { obj.material.dispose(); } catch {} }
      }
    });
    viewerState.envRT?.dispose?.();
    viewerState.textures?.bumpTex?.dispose?.();
    viewerState.textures?.roughTex?.dispose?.();
    viewerState.renderer?.dispose?.();
  } catch {}
  viewerState = null;
}

export function setEx3DView(preset = 'iso') {
  if (!viewerState) return;
  if (preset === 'front') { viewerState.rotY = 0; viewerState.rotX = 0.06; }
  else if (preset === 'side') { viewerState.rotY = Math.PI / 2; viewerState.rotX = 0.05; }
  else { viewerState.rotY = 0.62; viewerState.rotX = 0.14; }
}

export function toggleEx3DPlay() {
  if (!viewerState) return false;
  viewerState.playing = !viewerState.playing;
  const btn = document.getElementById('ex3d-play-btn');
  if (btn) btn.textContent = viewerState.playing ? '⏸' : '▶';
  return viewerState.playing;
}

export function cycleEx3DSpeed() {
  if (!viewerState) return 1;
  const speeds = [0.5, 1, 1.5];
  const next = speeds[(speeds.indexOf(viewerState.speed) + 1) % speeds.length];
  viewerState.speed = next;
  const btn = document.getElementById('ex3d-speed-btn');
  if (btn) btn.textContent = `${next}×`;
  return next;
}

export function zoomEx3D(delta = 0) {
  if (!viewerState) return 1;
  viewerState.zoomMult = Math.max(0.68, Math.min(1.65, (viewerState.zoomMult || 1) + Number(delta || 0)));
  return viewerState.zoomMult;
}

export function mountExercise3DViewer(containerEl, { rigId = 'preacher_curl', activation = {} } = {}) {
  if (!containerEl || typeof document === 'undefined') return false;
  disposeExercise3DViewer();
  const seq = ++cachedMountSeq;

  containerEl.innerHTML = `
    <div class="relative w-full h-[320px] bg-[radial-gradient(circle_at_50%_24%,#f8fafc_0%,#e5e9f0_58%,#cbd5e1_100%)] overflow-hidden">
      <canvas id="ex3d-canvas" class="w-full h-full block cursor-grab active:cursor-grabbing"></canvas>
      <div id="ex3d-loading" class="absolute inset-0 flex items-center justify-center bg-slate-100/75 text-[11px] font-extrabold text-slate-600 pointer-events-none">Lade HD 3D-Anatomie…</div>
      <div class="absolute top-2 left-2 flex items-center gap-1 z-10">
        <button type="button" onclick="setEx3DView('iso')" class="px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[9px] font-bold">Iso</button>
        <button type="button" onclick="setEx3DView('front')" class="px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[9px] font-bold">Vorne</button>
        <button type="button" onclick="setEx3DView('side')" class="px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[9px] font-bold">Seite</button>
      </div>
      <div id="ex3d-phase-badge" class="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-slate-900/80 text-orange-300 text-[9px] font-extrabold z-10">HD 3D</div>
      <div class="absolute bottom-2 left-2 right-2 flex items-center gap-1.5 z-10">
        <button type="button" id="ex3d-play-btn" onclick="toggleEx3DPlay()" class="w-7 h-7 rounded-full bg-slate-900/85 text-white text-[11px] font-black flex items-center justify-center shrink-0">⏸</button>
        <div class="flex-1 h-1.5 rounded-full bg-slate-900/20 overflow-hidden">
          <div id="ex3d-progress-bar" class="h-full bg-gradient-to-r from-orange-600 to-rose-500 transition-none" style="width:0%"></div>
        </div>
        <button type="button" onclick="zoomEx3D(-0.14)" aria-label="Heranzoomen" class="w-6 h-6 rounded-full bg-slate-900/75 text-white text-[11px] font-bold flex items-center justify-center shrink-0">+</button>
        <button type="button" onclick="zoomEx3D(0.14)" aria-label="Herauszoomen" class="w-6 h-6 rounded-full bg-slate-900/75 text-white text-[11px] font-bold flex items-center justify-center shrink-0">−</button>
        <button type="button" id="ex3d-speed-btn" onclick="cycleEx3DSpeed()" class="px-2 py-0.5 rounded-full bg-slate-900/80 text-white font-mono text-[9px] font-bold shrink-0">1×</button>
      </div>
    </div>`;

  const canvas = containerEl.querySelector('#ex3d-canvas');
  if (!canvas) return false;

  prepareRigTemplate()
    .then((template) => {
      if (seq !== cachedMountSeq || !document.body.contains(canvas)) return;
      const loadEl = containerEl.querySelector('#ex3d-loading');
      if (loadEl) loadEl.remove();

      const width = containerEl.clientWidth || 336;
      const height = 320;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 30);

      scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.72));
      const key = new THREE.DirectionalLight(0xffffff, 1.5);
      key.position.set(2.6, 4.8, 3.8);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xdbeafe, 0.75);
      rim.position.set(-3.2, 2.8, -2.8);
      scene.add(rim);

      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(3.2, 48),
        new THREE.MeshStandardMaterial({ color: 0xe6eaf0, roughness: 0.9, metalness: 0.02 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      const textures = createHighDefFiberTextures();
      const athlete = instantiateSkinnedAthlete(template, activation, textures);
      scene.add(athlete.root);
      const equip = buildStudioEquipment(rigId, athlete);
      scene.add(equip.group);

      const frameBox = computeCombinedFramingBox(athlete, equip, rigId);
      const boxCenter = new THREE.Vector3();
      const boxSize = new THREE.Vector3();
      frameBox.getCenter(boxCenter);
      frameBox.getSize(boxSize);

      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const fitDist = Math.max(
        (boxSize.y * 0.5) / Math.tan(vFov / 2),
        (Math.max(boxSize.x, boxSize.z) * 0.52) / Math.tan(hFov / 2)
      ) * 1.18;

      let dragging = false;
      let prevX = 0;
      let prevY = 0;
      canvas.addEventListener('pointerdown', (e) => { dragging = true; prevX = e.clientX; prevY = e.clientY; });
      canvas.addEventListener('pointermove', (e) => {
        if (!dragging || !viewerState) return;
        viewerState.rotY += (e.clientX - prevX) * 0.012;
        viewerState.rotX = Math.max(-0.18, Math.min(0.62, viewerState.rotX + (e.clientY - prevY) * 0.008));
        prevX = e.clientX;
        prevY = e.clientY;
      });
      const endDrag = () => { dragging = false; };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointerleave', endDrag);

      const rearRigs = new Set(['lat_pulldown', 'seated_row', 'bent_row', 'rdl', 'deadlift', 'pullup', 'face_pull', 'hip_thrust', 'leg_curl', 'calf_raise']);
      const defaultRotY = rearRigs.has(rigId) ? Math.PI - 0.56 : 0.62;
      viewerState = {
        scene,
        renderer,
        camera,
        envRT,
        textures,
        rafId: null,
        playing: true,
        speed: 1,
        zoomMult: 1,
        rotY: defaultRotY,
        rotX: 0.15
      };

      let lastTs = performance.now();
      let phase = 0;
      const tick = (now) => {
        if (!viewerState || seq !== cachedMountSeq) return;
        const dt = Math.min(0.08, (now - lastTs) / 1000);
        lastTs = now;
        if (viewerState.playing) phase = (phase + dt * 0.34 * viewerState.speed) % 1;

        const res = applyPose(athlete, equip, rigId, phase);
        const badge = document.getElementById('ex3d-phase-badge');
        if (badge) badge.textContent = res.phaseLabel;
        const bar = document.getElementById('ex3d-progress-bar');
        if (bar) bar.style.width = `${Math.round(phase * 100)}%`;

        const dist = fitDist * (viewerState.zoomMult || 1);
        camera.position.set(
          boxCenter.x + Math.sin(viewerState.rotY) * Math.cos(viewerState.rotX) * dist,
          boxCenter.y + Math.sin(viewerState.rotX) * dist,
          boxCenter.z + Math.cos(viewerState.rotY) * Math.cos(viewerState.rotX) * dist
        );
        camera.lookAt(boxCenter);
        renderer.render(scene, camera);
        viewerState.rafId = requestAnimationFrame(tick);
      };
      viewerState.rafId = requestAnimationFrame(tick);
    })
    .catch(() => {
      const loadEl = containerEl.querySelector('#ex3d-loading');
      if (loadEl) loadEl.textContent = '3D-Modell konnte nicht geladen werden.';
    });

  return true;
}
