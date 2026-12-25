import * as THREE from 'three';

/**
 * Erzeugt hochauflösende 512×512 prozedurale Muskelfaser-Texturen (Bump & Roughness)
 * für realistische Lichtbrechung auf anatomischen Muskelbäuchen.
 */
export function createHighDefFiberTextures() {
  if (typeof document === 'undefined') {
    return { bumpTex: null, roughTex: null };
  }
  const size = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  bCtx.fillStyle = '#7f7f7f';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#767676';
  rCtx.fillRect(0, 0, size, size);

  // Feine longitudinale Muskelfaserbündel (Striations)
  for (let i = 0; i < 180; i++) {
    const x = (i / 180) * size;
    const waveAmp = 4 + (i % 5) * 1.4;
    const bright = 105 + Math.sin(i * 0.85) * 38 + (i % 3) * 8;
    const rough = 92 + Math.cos(i * 0.85) * 28;
    bCtx.strokeStyle = `rgb(${Math.round(bright)},${Math.round(bright)},${Math.round(bright)})`;
    bCtx.lineWidth = 2.6;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.bezierCurveTo(x + waveAmp, size * 0.33, x - waveAmp, size * 0.66, x, size);
    bCtx.stroke();

    rCtx.strokeStyle = `rgb(${Math.round(rough)},${Math.round(rough)},${Math.round(rough)})`;
    rCtx.lineWidth = 2.8;
    rCtx.beginPath();
    rCtx.moveTo(x, 0);
    rCtx.bezierCurveTo(x + waveAmp, size * 0.33, x - waveAmp, size * 0.66, x, size);
    rCtx.stroke();
  }

  // Zarte Faszien-Querlinien für Tiefe
  for (let y = 0; y < size; y += 32) {
    bCtx.strokeStyle = 'rgba(255,255,255,0.06)';
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.quadraticCurveTo(size * 0.5, y + ((y % 64) ? 4 : -4), size, y);
    bCtx.stroke();
  }

  // Sehniger Auslauf oben/unten (glatter, weniger rau)
  const g = rCtx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, 'rgba(60,60,60,0.45)');
  g.addColorStop(0.18, 'rgba(0,0,0,0)');
  g.addColorStop(0.82, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(60,60,60,0.45)');
  rCtx.fillStyle = g;
  rCtx.fillRect(0, 0, size, size);

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(1, 1);

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(1, 1);

  return { bumpTex, roughTex };
}

/**
 * Erzeugt ein glatt geloftetes, anatomisch konturiertes Körpersegment aus Querschnitts-Ringen.
 * Winkel theta: 0 = rechts (+X), PI/2 = vorne (+Z), PI = links (-X), -PI/2 = hinten (-Z).
 */
export function createLoftedBodyPart(rings, radialSegs = 36) {
  const numRings = rings.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r < numRings; r++) {
    const ring = rings[r];
    const v = numRings > 1 ? r / (numRings - 1) : 0;
    const xOff = ring.xOff || 0;
    const zOff = ring.zOff || 0;
    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const theta = u * Math.PI * 2;
      const mod = ring.shape ? ring.shape(theta) : 1;
      const x = xOff + Math.cos(theta) * ring.rx * mod;
      const z = zOff + Math.sin(theta) * ring.rz * mod;
      positions.push(x, ring.y, z);
      uvs.push(u, v);
    }
  }

  const stride = radialSegs + 1;
  // Winding-Order nach außen für sauberes FrontSide-Rendering
  for (let r = 0; r < numRings - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Kappen oben & unten sauber schließen
  const bottomCenterIdx = positions.length / 3;
  const r0 = rings[0];
  positions.push(r0.xOff || 0, r0.y, r0.zOff || 0);
  uvs.push(0.5, 0);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(bottomCenterIdx, s, s + 1);
  }

  const topCenterIdx = positions.length / 3;
  const rn = rings[numRings - 1];
  const topStart = (numRings - 1) * stride;
  positions.push(rn.xOff || 0, rn.y, rn.zOff || 0);
  uvs.push(0.5, 1);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(topCenterIdx, topStart + s + 1, topStart + s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Erzeugt einen echten anatomischen Muskelbauch (gespindelt, gebogen, zu Sehnen verjüngt),
 * optional mit mittlerer Teilungsfurche (grooveDepth) und Asymmetrie (skewX/skewZ).
 */
export function createAnatomicalMuscleGeo({
  length = 0.3,
  width = 0.14,
  thickness = 0.08,
  archX = 0,
  archZ = 0,
  taperStart = 0.18,
  taperEnd = 0.18,
  skewX = 0,
  skewZ = 0,
  bellPos = 0.5,
  grooveDepth = 0,
  fanTop = 1,
  fanBottom = 1,
  segmentsU = 22,
  segmentsV = 18
} = {}) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let j = 0; j <= segmentsV; j++) {
    const v = j / segmentsV; // 0 = unten/Ende, 1 = oben/Ursprung
    const y = (v - 0.5) * length;

    // Organische Muskelbauch-Hüllkurve (bellPos steuert wo die größte Dicke sitzt)
    const warpedV = Math.pow(Math.max(0.0001, Math.min(0.9999, v)), Math.log(0.5) / Math.log(Math.max(0.15, Math.min(0.85, bellPos))));
    const env = Math.sin(warpedV * Math.PI);
    const endBlend = v < 0.5 ? taperStart + (1 - taperStart) * Math.pow(env, 0.72) : taperEnd + (1 - taperEnd) * Math.pow(env, 0.72);
    const fan = fanBottom + (fanTop - fanBottom) * v;

    const curveX = Math.sin(v * Math.PI) * archX + (v - 0.5) * skewX;
    const curveZ = Math.sin(v * Math.PI) * archZ + (v - 0.5) * skewZ;

    for (let i = 0; i <= segmentsU; i++) {
      const u = i / segmentsU;
      const theta = u * Math.PI * 2;
      const cx = Math.cos(theta);
      const sz = Math.sin(theta);

      // Leichte Abflachung auf der Rückseite (liegt bündig am Skelett-Chassis an)
      const backFlatten = sz < 0 ? 0.58 : 1.0;
      // Optional leichte Längs-Furche auf der Vorderseite (z. B. Quad/Wade/Bizeps-Teilung)
      const groove = grooveDepth > 0 && sz > 0.2 ? 1 - grooveDepth * Math.exp(-cx * cx * 22) * env : 1;

      const x = curveX + cx * (width * 0.5) * endBlend * fan;
      const z = curveZ + sz * (thickness * 0.5) * endBlend * backFlatten * groove;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = segmentsU + 1;
  for (let j = 0; j < segmentsV; j++) {
    for (let i = 0; i < segmentsU; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = (j + 1) * stride + i;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function mirrorRings(rings, side) {
  return rings.map((r) => ({ ...r, xOff: (r.xOff || 0) * side }));
}

function addSymLoft(parent, rings, mat, radialSegs = 24) {
  [-1, 1].forEach((side) => {
    const geo = createLoftedBodyPart(mirrorRings(rings, side), radialSegs);
    const mesh = new THREE.Mesh(geo, mat);
    parent.add(mesh);
  });
}

/**
 * Erzeugt die komplette anatomische 3D-Figur (Chassis + alle 15 Muskelgruppen beidseitig).
 * bodyType: 'm' (athletisch männlich) | 'f' (athletisch weiblich)
 * Gibt { bodyGroup, muscleMeshes } zurück.
 */
export function buildAnatomicalFigure3D(textures = {}, bodyType = 'm') {
  const isF = bodyType === 'f';
  const bodyGroup = new THREE.Group();
  const muscleMeshes = [];

  // Proportionsfaktoren für weibliche vs. männliche Athleten-Silhouette
  const shScale = isF ? 0.86 : 1.0;    // schmalere Schultern/Clavicula
  const chestW = isF ? 0.88 : 1.0;     // schmalerer Brustkorb
  const waistW = isF ? 0.82 : 1.0;     // schmalere Taille
  const hipW = isF ? 1.12 : 1.0;       // breitere, geschwungenere Hüfte
  const armS = isF ? 0.86 : 1.0;       // schlankere Arme
  const legS = isF ? 1.02 : 1.0;       // athletische Beine
  const gluteS = isF ? 1.16 : 1.0;     // ausgeprägtere Glutes
  const headS = isF ? 0.94 : 1.0;      // feinere Kopf-/Kieferlinie

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x64748B,
    metalness: 0.14,
    roughness: 0.56,
    side: THREE.FrontSide
  });

  const jointMat = new THREE.MeshStandardMaterial({
    color: 0x94A3B8,
    metalness: 0.18,
    roughness: 0.48,
    side: THREE.FrontSide
  });

  const addMuscleMesh = (muscleName, geo, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xCBD5E1,
      emissive: 0x0F172A,
      emissiveIntensity: 0.06,
      metalness: 0.08,
      roughness: 0.44,
      bumpMap: textures.bumpTex || null,
      bumpScale: textures.bumpTex ? 0.032 : 0,
      roughnessMap: textures.roughTex || null,
      side: THREE.FrontSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.userData.muscle = muscleName;
    bodyGroup.add(mesh);
    muscleMeshes.push(mesh);
    return mesh;
  };

  // --- 1. ANATOMISCHER TORSO & BECKEN (Brustbein-Rinne, Wirbelsäulen-Furche, V-Taper) ---
  const torsoShape = (spineDepth, chestFlat, ribWidth) => (theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    let m = 1;
    // Schulter-/Rippenbreite seitlich leicht betonen
    m += ribWidth * Math.pow(Math.abs(c), 2.2);
    // Wirbelsäulen-Furche hinten (s < 0)
    if (s < -0.5) m -= spineDepth * Math.pow((-s - 0.5) * 2, 2.5);
    // Brustbein-/Linea-alba-Rinne vorne (s > 0.7)
    if (s > 0.68) m -= chestFlat * Math.pow((s - 0.68) / 0.32, 2.2);
    return m;
  };

  const torsoGeo = createLoftedBodyPart([
    { y: -0.06, zOff: -0.015, rx: 0.13 * hipW, rz: 0.11 * (isF ? 1.06 : 1), shape: torsoShape(0.06, 0.02, 0.0) },
    { y: 0.02, zOff: -0.022, rx: 0.22 * hipW, rz: 0.155 * (isF ? 1.08 : 1), shape: torsoShape(0.08, 0.03, 0.04) }, // Becken unten
    { y: 0.13, zOff: -0.018, rx: 0.235 * (isF ? 1.07 : 1), rz: 0.15 * (isF ? 1.04 : 1), shape: torsoShape(0.09, 0.03, 0.05) }, // Beckenkamm
    { y: 0.28, zOff: 0.005, rx: 0.198 * waistW, rz: 0.136 * (isF ? 0.92 : 1), shape: torsoShape(0.11, 0.04, 0.02) }, // schmale Taille
    { y: 0.44, zOff: 0.018, rx: 0.212 * (isF ? 0.87 : 1), rz: 0.145 * (isF ? 0.93 : 1), shape: torsoShape(0.11, 0.04, 0.03) }, // unterer Rippenbogen
    { y: 0.62, zOff: 0.015, rx: 0.252 * chestW, rz: 0.162 * (isF ? 0.98 : 1), shape: torsoShape(0.10, 0.05, 0.06) }, // mittlerer Brustkorb
    { y: 0.80, zOff: 0.004, rx: 0.296 * shScale, rz: 0.168 * (isF ? 0.95 : 1), shape: torsoShape(0.09, 0.06, 0.08) }, // Brust / Latissimus-Basis
    { y: 0.94, zOff: -0.012, rx: 0.282 * shScale, rz: 0.148 * (isF ? 0.92 : 1), shape: torsoShape(0.08, 0.04, 0.05) }, // Schlüsselbein-Ebene
    { y: 1.03, zOff: -0.01, rx: 0.13 * (isF ? 0.88 : 1), rz: 0.098 * (isF ? 0.88 : 1) }, // Nackenansatz
    { y: 1.15, zOff: 0.004, rx: 0.086 * (isF ? 0.86 : 1), rz: 0.088 * (isF ? 0.86 : 1) }, // Hals Mitte
    { y: 1.24, zOff: 0.016, rx: 0.078 * (isF ? 0.86 : 1), rz: 0.084 * (isF ? 0.86 : 1) }  // Hals oben
  ], 40);
  bodyGroup.add(new THREE.Mesh(torsoGeo, chassisMat));

  // Schlüsselbeine (dezent angedeutet für realistische Schulterlinie)
  [-1, 1].forEach((side) => {
    const clavGeo = new THREE.CylinderGeometry(0.015 * armS, 0.019 * armS, 0.24 * shScale, 12);
    const clav = new THREE.Mesh(clavGeo, jointMat);
    clav.position.set(side * 0.15 * shScale, 0.985, 0.092 * (isF ? 0.95 : 1));
    clav.rotation.set(0.22, -side * 0.25, side * 1.44);
    bodyGroup.add(clav);
  });

  // --- 2. ANATOMISCHER KOPF (Kieferlinie, Kinn, Brauenbogen, Hinterkopf) ---
  const headShape = (browBoost = 0, jawTaper = 0, chinBoost = 0) => (theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    let m = 1;
    // Kiefer schmaler nach vorne/unten
    if (jawTaper > 0 && s > 0) m -= jawTaper * Math.pow(s, 1.5) * (1 - Math.abs(c) * 0.45);
    // Kinnspitze
    if (chinBoost > 0 && s > 0.72) m += chinBoost * Math.pow((s - 0.72) / 0.28, 2);
    // Brauenbogen
    if (browBoost > 0 && s > 0.55) m += browBoost * Math.pow((s - 0.55) / 0.45, 2) * (1 - Math.abs(c) * 0.5);
    return m;
  };
  const headGeo = createLoftedBodyPart([
    { y: 1.21, zOff: 0.06, rx: 0.042 * headS, rz: 0.055 * headS, shape: headShape(0, isF ? 0.30 : 0.25, isF ? 0.10 : 0.14) }, // Kinn
    { y: 1.26, zOff: 0.045, rx: 0.078 * (isF ? 0.88 : 1), rz: 0.096 * headS, shape: headShape(0, isF ? 0.24 : 0.18, isF ? 0.09 : 0.12) }, // Kieferlinie
    { y: 1.34, zOff: 0.025, rx: 0.098 * headS, rz: 0.118 * headS, shape: headShape(0.02, 0.06, 0.05) }, // Wangenknochen
    { y: 1.42, zOff: 0.015, rx: 0.106 * headS, rz: 0.128 * headS, shape: headShape(isF ? 0.05 : 0.09, 0, 0) }, // Stirn / Brauenbogen
    { y: 1.50, zOff: -0.005, rx: 0.102 * headS, rz: 0.124 * headS }, // Schädel oben
    { y: 1.565, zOff: -0.012, rx: 0.074 * headS, rz: 0.092 * headS }, // Scheitel
    { y: 1.595, zOff: -0.012, rx: 0.028 * headS, rz: 0.035 * headS }
  ], 32);
  bodyGroup.add(new THREE.Mesh(headGeo, jointMat));

  // Nasenrücken & dezente Ohren für sofort erkennbare Silhouette
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.020 * headS, 0.062 * headS, 0.030 * headS), jointMat);
  nose.position.set(0, 1.355, 0.145 * headS);
  nose.rotation.x = -0.22;
  bodyGroup.add(nose);
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.021 * headS, 10, 10), jointMat);
    ear.scale.set(0.45, 1.25, 0.85);
    ear.position.set(side * 0.106 * headS, 1.365, 0.01);
    bodyGroup.add(ear);
  });

  // Weibliche Silhouette: subtiler Zopf / Pferdeschwanz am Hinterkopf für sofortige Erkennbarkeit
  if (isF) {
    const ponyBase = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 14), jointMat);
    ponyBase.position.set(0, 1.46, -0.122);
    ponyBase.scale.set(0.85, 0.9, 1.0);
    bodyGroup.add(ponyBase);

    const ponyGeo = createLoftedBodyPart([
      { y: 1.24, zOff: -0.175, rx: 0.024, rz: 0.026 },
      { y: 1.34, zOff: -0.185, rx: 0.044, rz: 0.042 },
      { y: 1.43, zOff: -0.165, rx: 0.046, rz: 0.040 },
      { y: 1.47, zOff: -0.132, rx: 0.032, rz: 0.032 }
    ], 18);
    bodyGroup.add(new THREE.Mesh(ponyGeo, jointMat));
  }

  // --- 3. ARME (Oberarm → Ellbogen → Unterarm → Handgelenk → Hand in A-Pose) ---
  const armX = (x) => (x - 0.34) * (isF ? 0.96 : 1) + 0.34 * shScale;
  addSymLoft(bodyGroup, [
    { y: 0.90, xOff: armX(0.34), zOff: -0.01, rx: 0.066 * armS, rz: 0.072 * armS }, // Schultergelenk
    { y: 0.72, xOff: armX(0.39), zOff: -0.008, rx: 0.056 * armS, rz: 0.064 * armS }, // Oberarm Mitte
    { y: 0.48, xOff: armX(0.445), zOff: -0.012, rx: 0.048 * armS, rz: 0.052 * armS }, // oberhalb Ellbogen
    { y: 0.40, xOff: armX(0.462), zOff: -0.014, rx: 0.045 * armS, rz: 0.048 * armS }, // Ellbogen
    { y: 0.28, xOff: armX(0.49), zOff: 0.01, rx: 0.051 * armS, rz: 0.054 * armS },   // Unterarm oben
    { y: 0.10, xOff: armX(0.528), zOff: 0.036, rx: 0.036 * armS, rz: 0.038 * armS }, // Handgelenk oben
    { y: 0.03, xOff: armX(0.542), zOff: 0.044, rx: 0.030 * armS, rz: 0.026 * armS }, // Handgelenk
    { y: -0.05, xOff: armX(0.556), zOff: 0.055, rx: 0.042 * armS, rz: 0.022 * armS }, // Handfläche
    { y: -0.145, xOff: armX(0.568), zOff: 0.066, rx: 0.030 * armS, rz: 0.016 * armS } // Finger
  ], chassisMat, 22);

  // --- 4. BEINE (Hüfte → Oberschenkel → Knie → Schienbein → Knöchel → Fuß) ---
  const hipXOff = isF ? 0.162 : 0.145;
  const legSpread = isF ? 0.014 : 0;
  addSymLoft(bodyGroup, [
    { y: 0.04, xOff: hipXOff, zOff: -0.01, rx: 0.098 * (isF ? 1.08 : 1), rz: 0.105 * (isF ? 1.08 : 1) }, // Hüftansatz
    { y: -0.18, xOff: 0.165 + legSpread, zOff: 0.0, rx: 0.095 * (isF ? 1.06 : 1), rz: 0.102 * (isF ? 1.05 : 1) },  // Oberschenkel oben
    { y: -0.45, xOff: 0.172 + legSpread * 0.6, zOff: 0.004, rx: 0.080 * legS, rz: 0.088 * legS },// Oberschenkel Mitte
    { y: -0.72, xOff: 0.168, zOff: 0.008, rx: 0.064 * (isF ? 0.96 : 1), rz: 0.068 * (isF ? 0.96 : 1) },// Knieansatz
    { y: -0.82, xOff: 0.166, zOff: 0.016, rx: 0.062 * (isF ? 0.95 : 1), rz: 0.068 * (isF ? 0.95 : 1) },// Knie / Patella
    { y: -0.96, xOff: 0.166, zOff: 0.002, rx: 0.060 * (isF ? 0.95 : 1), rz: 0.066 * (isF ? 0.95 : 1) },// Wade oben
    { y: -1.16, xOff: 0.168, zOff: -0.005, rx: 0.052 * (isF ? 0.94 : 1), rz: 0.056 * (isF ? 0.94 : 1) },// Schienbein Mitte
    { y: -1.42, xOff: 0.170, zOff: -0.004, rx: 0.039 * (isF ? 0.92 : 1), rz: 0.044 * (isF ? 0.92 : 1) },// Knöchel
    { y: -1.56, xOff: 0.172, zOff: 0.0, rx: 0.041 * (isF ? 0.92 : 1), rz: 0.052 * (isF ? 0.92 : 1) }    // Ferse/Sprunggelenk
  ], chassisMat, 26);

  // Anatomische Füße (Ferse → Spann → Vorfuß/Zehen)
  [-1, 1].forEach((side) => {
    const footGeo = createLoftedBodyPart([
      { y: -1.615, zOff: 0.035, rx: 0.056, rz: 0.135 },
      { y: -1.585, zOff: 0.025, rx: 0.054, rz: 0.125 },
      { y: -1.555, zOff: -0.01, rx: 0.045, rz: 0.072 }
    ], 20);
    const foot = new THREE.Mesh(footGeo, jointMat);
    foot.position.x = side * 0.174;
    foot.rotation.y = side * 0.1;
    bodyGroup.add(foot);
  });

  // --- 5. ALLE 15 MUSKELGRUPPEN (mehrköpfige, geschwungene 3D-Muskelbäuche) ---
  // Brust (Pectoralis major: klavikulär + sternokostal)
  const pecMainGeo = createAnatomicalMuscleGeo({ length: 0.22, width: 0.25, thickness: 0.105, archZ: 0.032, fanTop: 1.05, fanBottom: 0.88, taperStart: 0.24, taperEnd: 0.2, bellPos: 0.56 });
  const pecUpperGeo = createAnatomicalMuscleGeo({ length: 0.11, width: 0.22, thickness: 0.078, archZ: 0.02, fanTop: 0.9, fanBottom: 1.1, taperStart: 0.25, taperEnd: 0.2 });

  // Schultern (Deltoideus: anterior, lateral, posterior)
  const deltFrontGeo = createAnatomicalMuscleGeo({ length: 0.24, width: 0.13, thickness: 0.11, archZ: 0.022, fanTop: 1.18, fanBottom: 0.52, bellPos: 0.68, taperStart: 0.12, taperEnd: 0.36 });
  const deltSideGeo = createAnatomicalMuscleGeo({ length: 0.25, width: 0.135, thickness: 0.115, archX: 0.02, fanTop: 1.18, fanBottom: 0.48, bellPos: 0.70, taperStart: 0.1, taperEnd: 0.35 });
  const deltRearGeo = createAnatomicalMuscleGeo({ length: 0.21, width: 0.125, thickness: 0.10, archZ: -0.02, fanTop: 1.12, fanBottom: 0.55, bellPos: 0.68, taperStart: 0.12, taperEnd: 0.3 });

  // Trapez (oberer Nackenfächer + unteres Dreieck)
  const trapUpperGeo = createAnatomicalMuscleGeo({ length: 0.19, width: 0.18, thickness: 0.088, archZ: -0.015, fanTop: 0.68, fanBottom: 1.15, skewX: 0.06, taperStart: 0.24, taperEnd: 0.24 });
  const trapLowerGeo = createAnatomicalMuscleGeo({ length: 0.34, width: 0.135, thickness: 0.068, archZ: -0.018, fanTop: 1.15, fanBottom: 0.42, bellPos: 0.68, taperStart: 0.1, taperEnd: 0.24 });

  // Lat / Rücken (V-Flügel + Rhomboiden-Deckung)
  const latGeo = createAnatomicalMuscleGeo({ length: 0.48, width: 0.23, thickness: 0.095, archZ: -0.024, fanTop: 1.28, fanBottom: 0.56, bellPos: 0.64, taperStart: 0.12, taperEnd: 0.24, grooveDepth: 0.12 });
  const erectorGeo = createAnatomicalMuscleGeo({ length: 0.42, width: 0.105, thickness: 0.082, archZ: -0.018, bellPos: 0.46, taperStart: 0.2, taperEnd: 0.18 });

  // Bauch & Obliques (flache definierte Platten)
  const abPlateGeo = createAnatomicalMuscleGeo({ length: 0.118, width: 0.108, thickness: 0.058, archZ: 0.012, taperStart: 0.48, taperEnd: 0.48 });
  const abLowerGeo = createAnatomicalMuscleGeo({ length: 0.145, width: 0.098, thickness: 0.054, archZ: 0.01, fanTop: 1.04, fanBottom: 0.62, taperStart: 0.28, taperEnd: 0.45 });
  const obliqueGeo = createAnatomicalMuscleGeo({ length: 0.36, width: 0.12, thickness: 0.085, archX: 0.018, fanTop: 1.06, fanBottom: 0.82, bellPos: 0.54, taperStart: 0.2, taperEnd: 0.24, grooveDepth: 0.15 });

  // Oberarme & Unterarme
  const bicepGeo = createAnatomicalMuscleGeo({ length: 0.34, width: 0.098, thickness: 0.095, archZ: 0.02, bellPos: 0.48, taperStart: 0.16, taperEnd: 0.2, grooveDepth: 0.14 });
  const tricepLongGeo = createAnatomicalMuscleGeo({ length: 0.36, width: 0.105, thickness: 0.092, archZ: -0.022, bellPos: 0.58, taperStart: 0.15, taperEnd: 0.24, grooveDepth: 0.16 });
  const tricepLatGeo = createAnatomicalMuscleGeo({ length: 0.27, width: 0.08, thickness: 0.072, archX: 0.015, bellPos: 0.56, taperStart: 0.18, taperEnd: 0.22 });
  const forearmGeo = createAnatomicalMuscleGeo({ length: 0.34, width: 0.096, thickness: 0.088, archZ: 0.012, bellPos: 0.72, fanTop: 1.15, fanBottom: 0.62, taperStart: 0.22, taperEnd: 0.22 });

  // Po, Beine & Waden
  const gluteMaxGeo = createAnatomicalMuscleGeo({ length: 0.29, width: 0.225, thickness: 0.155, archZ: -0.036, bellPos: 0.46, taperStart: 0.24, taperEnd: 0.22 });
  const gluteMedGeo = createAnatomicalMuscleGeo({ length: 0.18, width: 0.145, thickness: 0.10, archX: 0.022, bellPos: 0.55, taperStart: 0.22, taperEnd: 0.28 });

  const quadRectusGeo = createAnatomicalMuscleGeo({ length: 0.62, width: 0.128, thickness: 0.105, archZ: 0.026, bellPos: 0.58, taperStart: 0.18, taperEnd: 0.22 });
  const quadLatGeo = createAnatomicalMuscleGeo({ length: 0.60, width: 0.126, thickness: 0.11, archX: 0.028, bellPos: 0.55, taperStart: 0.18, taperEnd: 0.22 });
  const quadMedGeo = createAnatomicalMuscleGeo({ length: 0.29, width: 0.105, thickness: 0.095, archZ: 0.022, bellPos: 0.38, taperStart: 0.25, taperEnd: 0.18 });

  const hamBicepsGeo = createAnatomicalMuscleGeo({ length: 0.60, width: 0.125, thickness: 0.108, archZ: -0.022, bellPos: 0.58, taperStart: 0.16, taperEnd: 0.22, grooveDepth: 0.12 });
  const hamSemiGeo = createAnatomicalMuscleGeo({ length: 0.58, width: 0.118, thickness: 0.102, archZ: -0.02, bellPos: 0.62, taperStart: 0.14, taperEnd: 0.22 });

  const calfMedGeo = createAnatomicalMuscleGeo({ length: 0.38, width: 0.104, thickness: 0.102, archZ: -0.024, bellPos: 0.68, fanTop: 1.08, fanBottom: 0.42, taperStart: 0.14, taperEnd: 0.22 });
  const calfLatGeo = createAnatomicalMuscleGeo({ length: 0.36, width: 0.098, thickness: 0.096, archZ: -0.022, bellPos: 0.70, fanTop: 1.08, fanBottom: 0.42, taperStart: 0.14, taperEnd: 0.22 });

  [-1, 1].forEach((s) => {
    // Brust (mit sichtbarer Sternum-Furche bei x=0)
    addMuscleMesh('Brust', pecMainGeo, [s * 0.142 * chestW, 0.785, 0.148 * (isF ? 1.06 : 1)], [0.06, s * 0.24, -s * 0.08], [chestW, isF ? 0.94 : 1, isF ? 1.15 : 1]);
    addMuscleMesh('Brust', pecUpperGeo, [s * 0.145 * shScale, 0.895, 0.132 * (isF ? 0.95 : 1)], [-0.18, s * 0.22, -s * 0.22], [chestW, 1, isF ? 0.92 : 1]);

    // Trapez (oberer + mittlerer/unterer Anteil)
    addMuscleMesh('Trapez', trapUpperGeo, [s * 0.128 * shScale, 1.025, -0.068], [0.24, -s * 0.18, -s * 0.52], [isF ? 0.84 : 1, isF ? 0.88 : 1, 1]);
    addMuscleMesh('Trapez', trapLowerGeo, [s * 0.068 * chestW, 0.81, -0.155 * (isF ? 0.92 : 1)], [0.06, -s * 0.14, -s * 0.14], [chestW, 1, isF ? 0.9 : 1]);

    // Schultern
    addMuscleMesh('Vordere Schulter', deltFrontGeo, [s * 0.325 * shScale, 0.895, 0.055 * (isF ? 0.94 : 1)], [0.16, s * 0.26, -s * 0.22], [armS, isF ? 0.92 : 1, armS]);
    addMuscleMesh('Vordere Schulter', deltSideGeo, [s * 0.362 * shScale, 0.89, -0.004], [0.02, 0, -s * 0.25], [armS, isF ? 0.92 : 1, armS]);
    addMuscleMesh('Hintere Schulter', deltRearGeo, [s * 0.325 * shScale, 0.885, -0.085 * (isF ? 0.94 : 1)], [-0.14, -s * 0.22, -s * 0.20], [armS, isF ? 0.92 : 1, armS]);

    // Rücken / Lat & unterer Rücken
    addMuscleMesh('Lat / Rücken', latGeo, [s * 0.205 * chestW, 0.635, -0.112 * (isF ? 0.94 : 1)], [-0.05, -s * 0.42, s * 0.24], [chestW, 1, isF ? 0.9 : 1]);
    addMuscleMesh('Unterer Rücken', erectorGeo, [s * 0.068 * waistW, 0.38, -0.135 * (isF ? 0.94 : 1)], [0.04, 0, s * 0.04], [waistW, 1, isF ? 0.9 : 1]);

    // Core / Bauch (3 obere Paare + unteres V-Segment)
    addMuscleMesh('Core / Bauch', abPlateGeo, [s * 0.056 * waistW, 0.605, 0.158 * (isF ? 0.92 : 1)], [0.05, s * 0.08, 0], [waistW, 1, isF ? 0.88 : 1]);
    addMuscleMesh('Core / Bauch', abPlateGeo, [s * 0.055 * waistW, 0.48, 0.152 * (isF ? 0.90 : 1)], [0.02, s * 0.08, 0], [waistW, 1, isF ? 0.88 : 1]);
    addMuscleMesh('Core / Bauch', abPlateGeo, [s * 0.053 * waistW, 0.355, 0.144 * (isF ? 0.90 : 1)], [-0.02, s * 0.08, 0], [waistW, 1, isF ? 0.88 : 1]);
    addMuscleMesh('Core / Bauch', abLowerGeo, [s * 0.048 * waistW, 0.215, 0.132 * (isF ? 0.94 : 1)], [-0.06, s * 0.08, -s * 0.05], [waistW, 1, isF ? 0.9 : 1]);

    // Obliques / seitlicher Rumpf
    addMuscleMesh('Obliques', obliqueGeo, [s * 0.188 * waistW, 0.39, 0.062 * (isF ? 0.94 : 1)], [0.02, s * 0.48, s * 0.10], [waistW, 1, isF ? 0.92 : 1]);

    // Bizeps & Trizeps (sauber an der A-Pose entlanggeführt)
    addMuscleMesh('Bizeps', bicepGeo, [s * armX(0.402), 0.64, 0.036 * armS], [0.02, s * 0.12, s * 0.18], [armS, 1, armS]);
    addMuscleMesh('Trizeps', tricepLongGeo, [s * armX(0.405), 0.65, -0.052 * armS], [-0.03, -s * 0.1, s * 0.18], [armS, 1, armS]);
    addMuscleMesh('Trizeps', tricepLatGeo, [s * armX(0.445), 0.645, -0.03 * armS], [-0.02, -s * 0.2, s * 0.22], [armS, 1, armS]);

    // Unterarme
    addMuscleMesh('Unterarme', forearmGeo, [s * armX(0.502), 0.23, 0.018 * armS], [0.11, s * 0.1, s * 0.17], [armS, 1, armS]);

    // Glutes / Po
    addMuscleMesh('Glutes / Po', gluteMaxGeo, [s * 0.132 * hipW, 0.005, -0.108 * gluteS], [0.06, -s * 0.12, -s * 0.08], [hipW, isF ? 1.06 : 1, gluteS]);
    addMuscleMesh('Glutes / Po', gluteMedGeo, [s * 0.215 * hipW, 0.115, -0.042 * (isF ? 1.05 : 1)], [0.02, -s * 0.55, s * 0.16], [isF ? 1.08 : 1, 1, isF ? 1.08 : 1]);

    // Quadrizeps (Rectus Femoris + Vastus Lateralis + Vastus Medialis Teardrop)
    addMuscleMesh('Quadrizeps', quadRectusGeo, [s * (0.168 + legSpread * 0.5), -0.375, 0.072 * legS], [0.02, 0, -s * 0.015], [legS, 1, legS]);
    addMuscleMesh('Quadrizeps', quadLatGeo, [s * (0.228 + legSpread * 0.65), -0.375, 0.022 * legS], [0.01, s * 0.35, -s * 0.03], [isF ? 1.06 : 1, 1, legS]);
    addMuscleMesh('Quadrizeps', quadMedGeo, [s * (0.118 + legSpread * 0.2), -0.57, 0.072 * legS], [0.05, -s * 0.25, s * 0.14], [isF ? 0.96 : 1, 1, isF ? 0.96 : 1]);

    // Hamstrings (zweiköpfig)
    addMuscleMesh('Hamstrings', hamBicepsGeo, [s * (0.205 + legSpread * 0.55), -0.405, -0.068 * legS], [-0.02, -s * 0.22, -s * 0.02], [legS, 1, legS]);
    addMuscleMesh('Hamstrings', hamSemiGeo, [s * (0.138 + legSpread * 0.3), -0.415, -0.074 * legS], [-0.02, s * 0.12, s * 0.02], [legS, 1, legS]);

    // Waden (Gastrocnemius medial + lateral)
    addMuscleMesh('Waden', calfMedGeo, [s * 0.138, -1.075, -0.054], [-0.06, s * 0.14, s * 0.04], [isF ? 0.94 : 1, 1, isF ? 0.94 : 1]);
    addMuscleMesh('Waden', calfLatGeo, [s * 0.198, -1.06, -0.048], [-0.06, -s * 0.18, -s * 0.05], [isF ? 0.94 : 1, 1, isF ? 0.94 : 1]);
  });

  return { bodyGroup, muscleMeshes };
}
