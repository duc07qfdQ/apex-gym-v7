import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/**
 * Exaktes Mapping aller relevanten BodyParts3D-Struktur-IDs (177 Muskeln & Sehnen)
 * auf die 15 Trainings-Muskelgruppen von APEX GYM.
 */
export const GLB_MUSCLE_MAP = {
  'Brust': [
    'pectoralis-major', 'pectoralis-minor', 'subclavius', 'serratus-anterior'
  ],
  'Vordere Schulter': [
    'deltoid'
  ],
  'Hintere Schulter': [
    'infraspinatus', 'teres-minor', 'teres-major', 'supraspinatus', 'subscapularis'
  ],
  'Trapez': [
    'trapezius', 'levator-scapulae', 'splenius-capitis', 'splenius-cervicis', 'sternocleidomastoid'
  ],
  'Lat / Rücken': [
    'latissimus-dorsi', 'rhomboid-major', 'rhomboid-minor', 'serratus-posterior-superior', 'serratus-posterior-inferior'
  ],
  'Unterer Rücken': [
    'iliocostalis', 'longissimus', 'spinalis', 'semispinalis', 'multifidus', 'rotatores',
    'quadratus-lumborum', 'interspinales', 'intertransversarii', 'levatores-costarum'
  ],
  'Core / Bauch': [
    'rectus-abdominis', 'pyramidalis', 'transversus-abdominis'
  ],
  'Obliques': [
    'external-oblique', 'internal-oblique', 'external-intercostals', 'internal-intercostals', 'innermost-intercostals'
  ],
  'Bizeps': [
    'biceps-brachii', 'brachialis', 'coracobrachialis'
  ],
  'Trizeps': [
    'triceps-brachii', 'anconeus'
  ],
  'Unterarme': [
    'brachioradialis', 'pronator-teres', 'flexor-carpi-radialis', 'palmaris-longus',
    'flexor-carpi-ulnaris', 'flexor-digitorum-superficialis', 'flexor-digitorum-profundus',
    'flexor-pollicis-longus', 'pronator-quadratus', 'supinator',
    'extensor-carpi-radialis-longus', 'extensor-carpi-radialis-brevis',
    'extensor-digitorum', 'extensor-digiti-minimi', 'extensor-carpi-ulnaris',
    'abductor-pollicis-longus', 'extensor-pollicis-brevis', 'extensor-pollicis-longus', 'extensor-indicis'
  ],
  'Glutes / Po': [
    'gluteus-maximus', 'gluteus-medius', 'gluteus-minimus', 'tensor-fasciae-latae',
    'piriformis', 'gemellus-superior', 'obturator-internus', 'gemellus-inferior',
    'quadratus-femoris', 'obturator-externus'
  ],
  'Quadrizeps': [
    'rectus-femoris', 'vastus-lateralis', 'vastus-medialis', 'vastus-intermedius',
    'sartorius', 'pectineus', 'adductor-longus', 'adductor-brevis', 'adductor-magnus',
    'adductor-minimus', 'gracilis', 'iliacus', 'psoas-major'
  ],
  'Hamstrings': [
    'biceps-femoris', 'semitendinosus', 'semimembranosus'
  ],
  'Waden': [
    'gastrocnemius', 'soleus', 'plantaris', 'tibialis-anterior',
    'fibularis-longus', 'fibularis-brevis', 'fibularis-tertius',
    'extensor-digitorum-longus', 'extensor-hallucis-longus', 'popliteus',
    'flexor-digitorum-longus', 'flexor-hallucis-longus', 'tibialis-posterior'
  ]
};

export const TENDON_IDS = new Set([
  'calcaneal-tendon',
  'linea-alba',
  'epicranial-aponeurosis'
]);

const REVERSE_MAP = new Map();
Object.entries(GLB_MUSCLE_MAP).forEach(([group, ids]) => {
  ids.forEach((id) => REVERSE_MAP.set(id, group));
});

let cachedGlbBuffer = null;

export function formatStructureLabel(rawId = '') {
  const clean = String(rawId || '').replace(/[_-]+/g, ' ').trim();
  if (!clean) return '';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/**
 * Ordnet einen Mesh-Namen (BodyParts3D-ID oder beliebiger Custom-GLB-Name) einer
 * der 15 APEX-GYM-Muskelgruppen zu. Gibt null zurück für neutrale Sehnen/Gesicht/Füße.
 */
export function mapMeshNameToMuscleGroup(rawName = '') {
  const id = String(rawName || '').trim().toLowerCase();
  if (!id || TENDON_IDS.has(id)) return null;
  if (REVERSE_MAP.has(id)) return REVERSE_MAP.get(id);

  // Heuristik für benutzerdefinierte .glb-Modelle (z.B. Sketchfab / Blender Exports)
  if (/pectoral|pec\b|chest|brust|serratus.ant/.test(id)) return 'Brust';
  if (/biceps.fem|hamstring|semitend|semimemb/.test(id)) return 'Hamstrings';
  if (/trapezius|trap\b|nacken|sternocleido|levator.scap/.test(id)) return 'Trapez';
  if (/latiss|rhomboid|\blat\b|teres.maj/.test(id)) return 'Lat / Rücken';
  if (/infraspin|supraspin|teres.min|subscap|rear.delt|posterior.delt/.test(id)) return 'Hintere Schulter';
  if (/deltoid|delt\b|shoulder|schulter/.test(id)) return 'Vordere Schulter';
  if (/erector|iliocost|longiss|spinalis|multifid|quadratus.lumb|lower.back/.test(id)) return 'Unterer Rücken';
  if (/rectus.abd|pyramidalis|transversus.abd|\babs?\b|core|bauch/.test(id)) return 'Core / Bauch';
  if (/oblique|intercostal/.test(id)) return 'Obliques';
  if (/biceps|brachialis|coracobrach/.test(id)) return 'Bizeps';
  if (/triceps|anconeus/.test(id)) return 'Trizeps';
  if (/brachiorad|forearm|pronator|supinator|flexor.carpi|extensor.carpi|palmaris/.test(id)) return 'Unterarme';
  if (/glute|piriformis|tensor.fasc/.test(id)) return 'Glutes / Po';
  if (/quad|rectus.fem|vastus|sartorius|adductor|gracilis|pectineus|iliacus|psoas/.test(id)) return 'Quadrizeps';
  if (/gastroc|soleus|calf|wade|tibialis|fibularis|plantaris/.test(id)) return 'Waden';
  return null;
}

/**
 * Wendet ein nahtloses, kontinuierliches Proportions-Morphing für 'f' an,
 * ohne Nähte oder Lücken zwischen den 177 Einzelmuskeln zu erzeugen.
 */
function smoothBell(t, center, width) {
  const d = (t - center) / width;
  return Math.exp(-d * d * 2.5);
}

/**
 * Wendet ein nahtloses, kontinuierliches Proportions-Morphing für 'f' an.
 * WICHTIG: Das meshopt-komprimierte BodyParts3D-GLB nutzt quantisierte
 * Integer-Buffer (KHR_mesh_quantization). Deshalb wird JEDE Position zunächst
 * in ein neues Float32Array de-quantisiert, bevor wir die Proportionen verformen.
 */
function applyFemaleProportionWarp(root) {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const invMat = new THREE.Matrix4();
  const seenGeos = new Set();

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
    // Falls zwei Meshes dieselbe BufferGeometry teilen, zuerst klonen
    if (seenGeos.has(obj.geometry)) {
      obj.geometry = obj.geometry.clone();
    }
    const geo = obj.geometry;
    seenGeos.add(geo);

    const srcPos = geo.attributes.position;
    const count = srcPos.count;
    const outArr = new Float32Array(count * 3);
    invMat.copy(obj.matrixWorld).invert();

    for (let i = 0; i < count; i++) {
      // Three.js de-quantisiert normalized/Int16 automatisch beim Lesen mit getX/Y/Z
      v.set(srcPos.getX(i), srcPos.getY(i), srcPos.getZ(i));
      v.applyMatrix4(obj.matrixWorld);

      const t = Math.max(0, Math.min(1, (v.y + 1.61) / 3.22));
      // Sanfte, anatomisch stimmige weibliche Silhouette (keine Nähte/Risse)
      const shFactor = 1 - 0.08 * smoothBell(t, 0.80, 0.09);
      const waistFactor = 1 - 0.11 * smoothBell(t, 0.62, 0.08);
      const hipFactor = 1 + 0.075 * smoothBell(t, 0.49, 0.08);
      const gluteZ = 1 + 0.085 * smoothBell(t, 0.48, 0.07) * (v.z < 0 ? 1 : 0.18);

      v.x *= shFactor * waistFactor * hipFactor;
      v.z *= (1 - 0.05 * smoothBell(t, 0.62, 0.07)) * gluteZ;
      v.y = (v.y + 1.61) * 0.97 - 1.61;

      v.applyMatrix4(invMat);
      outArr[i * 3] = v.x;
      outArr[i * 3 + 1] = v.y;
      outArr[i * 3 + 2] = v.z;
    }

    // Frischer nicht-quantisierter Float32Buffer (verhindert Overflow/Spikes!)
    geo.setAttribute('position', new THREE.BufferAttribute(outArr, 3));
    // Alte quantisierte Normalen verwerfen & sauber neu berechnen
    if (geo.attributes.normal) geo.deleteAttribute('normal');
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  });
}

/**
 * Dezenter, tief innenliegender neutraler Anatomie-Kern im hellen Ecorché-Ton,
 * damit Augenhöhlen, Sternum und Kreuzbein harmonisch geschlossen wirken.
 */
function addSubtleInternalCore(bodyGroup, bodyType = 'm') {
  const isF = bodyType === 'f';
  const skullCoreMat = new THREE.MeshStandardMaterial({
    color: 0x64748B,
    roughness: 0.72,
    metalness: 0.06
  });
  const bodyCoreMat = new THREE.MeshStandardMaterial({
    color: 0x94A3B8,
    roughness: 0.68,
    metalness: 0.08
  });

  const headCore = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 16), skullCoreMat);
  headCore.scale.set(0.80, 1.02, 0.88);
  headCore.position.set(0, isF ? 1.29 : 1.37, -0.025);
  bodyGroup.add(headCore);

  const neckCore = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.22, 14), bodyCoreMat);
  neckCore.position.set(0, isF ? 1.06 : 1.14, -0.015);
  bodyGroup.add(neckCore);

  const chestCore = new THREE.Mesh(new THREE.CylinderGeometry(isF ? 0.145 : 0.158, isF ? 0.122 : 0.135, 0.52, 18), bodyCoreMat);
  chestCore.scale.set(1.0, 1.0, 0.48);
  chestCore.position.set(0, isF ? 0.64 : 0.69, -0.02);
  bodyGroup.add(chestCore);

  const pelvisCore = new THREE.Mesh(new THREE.SphereGeometry(isF ? 0.14 : 0.132, 16, 14), bodyCoreMat);
  pelvisCore.scale.set(1.08, 0.72, 0.52);
  pelvisCore.position.set(0, isF ? 0.12 : 0.15, -0.012);
  bodyGroup.add(pelvisCore);
}

export function getCachedGlbBuffer() {
  return cachedGlbBuffer;
}

export async function fetchAnatomyGlbBuffer(url = './models/muscles.glb') {
  if (cachedGlbBuffer && url === './models/muscles.glb') {
    return cachedGlbBuffer;
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GLB HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  if (url === './models/muscles.glb') cachedGlbBuffer = buf;
  return buf;
}

/**
 * Lädt und normalisiert das echte BodyParts3D-Anatomiemodell (177 Muskeln & Sehnen,
 * meshopt-komprimiert) für Three.js und mappt alle Meshes auf die 15 APEX-GYM-Gruppen.
 */
export async function loadMedicalAnatomyGLB({
  url = './models/muscles.glb',
  buffer = null,
  textures = {},
  bodyType = 'm',
  cache = true
} = {}) {
  let rawBuffer = buffer;
  if (!rawBuffer) {
    if (cache && cachedGlbBuffer && url === './models/muscles.glb') {
      rawBuffer = cachedGlbBuffer;
    } else {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`GLB HTTP ${res.status}`);
      rawBuffer = await res.arrayBuffer();
      if (cache && url === './models/muscles.glb') cachedGlbBuffer = rawBuffer;
    }
  } else if (cache) {
    cachedGlbBuffer = rawBuffer;
  }

  // Defensive Kopie, da GLTFLoader Buffer konsumieren/transferieren kann
  const parseCopy = rawBuffer.slice(0);
  const loader = new GLTFLoader();
  await MeshoptDecoder.ready;
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(parseCopy, '');

  const modelRoot = gltf.scene || gltf.scenes?.[0];
  if (!modelRoot) throw new Error('GLB enthält keine Szene.');

  // Auf Standardhöhe 3.22 normieren, mittig auf X/Z, Füße bündig bei y = -1.61
  modelRoot.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(modelRoot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  rawBox.getSize(size);
  rawBox.getCenter(center);

  const targetH = 3.22;
  const scale = size.y > 0.0001 ? targetH / size.y : 1;
  modelRoot.scale.setScalar(scale);
  modelRoot.position.set(
    -center.x * scale,
    -1.61 - rawBox.min.y * scale,
    -center.z * scale
  );

  const bodyGroup = new THREE.Group();
  bodyGroup.add(modelRoot);
  bodyGroup.updateMatrixWorld(true);

  if (bodyType === 'f') {
    applyFemaleProportionWarp(modelRoot);
  }

  addSubtleInternalCore(bodyGroup, bodyType);

  const muscleMeshes = [];
  const mappedGroups = new Set();
  let totalMeshes = 0;

  modelRoot.traverse((obj) => {
    if (!obj.isMesh) return;
    totalMeshes++;

    const rawId = obj.userData?.structureId || obj.name || obj.parent?.name || '';
    const normId = String(rawId).trim().toLowerCase();
    const isTendon = TENDON_IDS.has(normId);
    const mappedGroup = mapMeshNameToMuscleGroup(rawId);

    // Klonen & Altmaterial sicher entsorgen
    if (obj.material) {
      const oldMats = Array.isArray(obj.material) ? obj.material : [obj.material];
      oldMats.forEach((m) => { try { m.dispose(); } catch (e) {} });
    }

    if (mappedGroup) {
      obj.material = new THREE.MeshStandardMaterial({
        color: 0xCBD5E1,
        emissive: 0x0F172A,
        emissiveIntensity: 0.06,
        roughness: 0.44,
        metalness: 0.08,
        bumpMap: textures.bumpTex || null,
        bumpScale: textures.bumpTex ? 0.012 : 0
      });
      obj.userData.muscle = mappedGroup;
      obj.userData.structureId = normId;
      obj.userData.structureLabel = formatStructureLabel(normId);
      muscleMeshes.push(obj);
      mappedGroups.add(mappedGroup);
    } else if (isTendon) {
      obj.material = new THREE.MeshStandardMaterial({
        color: 0xE2E8F0,
        roughness: 0.36,
        metalness: 0.12
      });
    } else {
      obj.material = new THREE.MeshStandardMaterial({
        color: 0xBAC6D4,
        roughness: 0.48,
        metalness: 0.06
      });
    }
  });

  return {
    bodyGroup,
    muscleMeshes,
    totalMeshes,
    mappedGroups: [...mappedGroups],
    rawBuffer
  };
}
