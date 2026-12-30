/**
 * APEX GYM — 3D Anatomische Übungs-Demo-Engine (Écorché-Grafikniveau wie 3D-Heatmap)
 * - Nutzt dieselben 512×512 Muskelfaser-Bump/Roughness-Texturen & Muskelbauch-Geometrien aus anatomyMesh.js
 * - Silber-graue Faszien/Muskeln + dynamisch glühende Primär- (Rot-Orange) & Sekundärmuskeln (Amber)
 * - Matte Stahlgeräte & karmesinrote Lederpolster (Preacher-Curl, Bank, Kabelturm, Ergometer, Ruderer etc.)
 * - 360° Touch/Mouse Orbit, Kamera-Presets, Play/Pause, Tempo (0.5x/1x/1.5x) & Phasen-HUD
 * Lazy-loaded Modul (0 Bytes im Haupt-Bundle!).
 */
import * as THREE from 'three';
import { createAnatomicalMuscleGeo, createHighDefFiberTextures, createLoftedBodyPart } from './anatomyMesh.js';

let viewerState = null;

function buildActivationLookup(activation = {}) {
  const map = new Map();
  (activation.primary || []).forEach((x) => { if (x?.muscle) map.set(x.muscle, { pct: x.pct || 95, tier: 'primary' }); });
  (activation.secondary || []).forEach((x) => { if (x?.muscle && !map.has(x.muscle)) map.set(x.muscle, { pct: x.pct || 60, tier: 'secondary' }); });
  (activation.stabilizer || []).forEach((x) => { if (x?.muscle && !map.has(x.muscle)) map.set(x.muscle, { pct: x.pct || 25, tier: 'stabilizer' }); });
  return map;
}

function makeMuscleMat(muscleGroup, activationLookup, textures, dynamicMats) {
  const info = activationLookup.get(muscleGroup);
  let baseHex = 0x8d97a5; // silber-grauer Écorché-Look wie Referenzbild
  let emissiveHex = 0x000000;
  let roughness = 0.44;
  let metalness = 0.16;
  let baseEmissive = 0.0;
  if (info?.tier === 'primary') {
    baseHex = 0xec4114;
    emissiveHex = 0xc82605;
    roughness = 0.34;
    metalness = 0.12;
    baseEmissive = 0.34;
  } else if (info?.tier === 'secondary') {
    baseHex = 0xe88d24;
    emissiveHex = 0xb5570a;
    roughness = 0.4;
    metalness = 0.12;
    baseEmissive = 0.16;
  } else if (info?.tier === 'stabilizer') {
    baseHex = 0x6f7cd6;
    emissiveHex = 0x3f4fb0;
    roughness = 0.44;
    metalness = 0.14;
    baseEmissive = 0.08;
  }
  const mat = new THREE.MeshStandardMaterial({
    color: baseHex,
    emissive: emissiveHex,
    emissiveIntensity: baseEmissive,
    roughness,
    metalness,
    bumpMap: textures.bumpTex || null,
    bumpScale: info ? 0.055 : 0.042,
    roughnessMap: textures.roughTex || null
  });
  if (info) {
    dynamicMats.push({ mat, tier: info.tier, baseEmissive });
  }
  return mat;
}

function buildArticulatedEcorcheRig(activation, textures) {
  const actMap = buildActivationLookup(activation);
  const dynamicMats = [];
  const mm = (grp) => makeMuscleMat(grp, actMap, textures, dynamicMats);

  const jointMat = new THREE.MeshStandardMaterial({
    color: 0x6d7785,
    roughness: 0.56,
    metalness: 0.18
  });

  const root = new THREE.Group();

  // Becken / Pelvis (Zentrum)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.96, 0);
  root.add(pelvis);

  const pelvisCoreGeo = createLoftedBodyPart([
    { y: -0.11, rx: 0.155, rz: 0.112 },
    { y: -0.02, rx: 0.175, rz: 0.126 },
    { y: 0.09, rx: 0.162, rz: 0.116 }
  ], 24);
  const pelvisCore = new THREE.Mesh(pelvisCoreGeo, jointMat);
  pelvisCore.castShadow = true;
  pelvis.add(pelvisCore);

  // Glutes / Po links & rechts
  [-1, 1].forEach((side) => {
    const glute = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.22, width: 0.15, thickness: 0.11, archZ: -0.02, bellPos: 0.45, radialSegs: 16, heightSegs: 14 }),
      mm('Glutes / Po')
    );
    glute.position.set(side * 0.088, -0.02, -0.092);
    glute.rotation.x = 0.15;
    glute.castShadow = true;
    pelvis.add(glute);
  });

  // Torso (dreht um Hüfte)
  const torso = new THREE.Group();
  torso.position.set(0, 0.07, 0);
  pelvis.add(torso);

  const torsoCoreGeo = createLoftedBodyPart([
    { y: 0.0, rx: 0.145, rz: 0.102 },
    { y: 0.18, rx: 0.152, rz: 0.108 },
    { y: 0.36, rx: 0.195, rz: 0.128 },
    { y: 0.50, rx: 0.215, rz: 0.122 },
    { y: 0.58, rx: 0.135, rz: 0.094 }
  ], 26);
  const torsoCore = new THREE.Mesh(torsoCoreGeo, jointMat);
  torsoCore.castShadow = true;
  torso.add(torsoCore);

  // Brust (Pectoralis Major L/R)
  [-1, 1].forEach((side) => {
    const pec = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.18, width: 0.175, thickness: 0.082, archZ: 0.032, grooveDepth: 0.015, radialSegs: 18, heightSegs: 14 }),
      mm('Brust')
    );
    pec.position.set(side * 0.105, 0.43, 0.088);
    pec.rotation.z = side * -0.18;
    pec.rotation.y = side * 0.22;
    pec.castShadow = true;
    torso.add(pec);
  });

  // Core / Bauch (Rectus Abdominis 6-Pack)
  [0.09, 0.185, 0.28].forEach((yPos, idx) => {
    [-1, 1].forEach((side) => {
      const ab = new THREE.Mesh(
        createAnatomicalMuscleGeo({ length: 0.09, width: 0.074 - idx * 0.002, thickness: 0.044, archZ: 0.014, radialSegs: 12, heightSegs: 8 }),
        mm('Core / Bauch')
      );
      ab.position.set(side * 0.044, yPos, 0.098 + idx * 0.004);
      ab.castShadow = true;
      torso.add(ab);
    });
  });

  // Obliques (seitliche Bauchmuskeln)
  [-1, 1].forEach((side) => {
    const obl = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.26, width: 0.095, thickness: 0.064, archX: side * 0.015, radialSegs: 14, heightSegs: 12 }),
      mm('Obliques')
    );
    obl.position.set(side * 0.132, 0.20, 0.042);
    obl.rotation.z = side * -0.08;
    torso.add(obl);
  });

  // Lat / Rücken (V-Taper)
  [-1, 1].forEach((side) => {
    const lat = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.34, width: 0.145, thickness: 0.076, archX: side * 0.025, archZ: -0.018, taperStart: 0.12, taperEnd: 0.26, radialSegs: 16, heightSegs: 14 }),
      mm('Lat / Rücken')
    );
    lat.position.set(side * 0.122, 0.33, -0.078);
    lat.rotation.z = side * -0.22;
    lat.castShadow = true;
    torso.add(lat);
  });

  // Unterer Rücken (Erector Spinae)
  [-1, 1].forEach((side) => {
    const er = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.28, width: 0.074, thickness: 0.056, archZ: -0.012, radialSegs: 12, heightSegs: 12 }),
      mm('Unterer Rücken')
    );
    er.position.set(side * 0.048, 0.17, -0.088);
    torso.add(er);
  });

  // Trapez (oberer Rücken/Nacken)
  [-1, 1].forEach((side) => {
    const trap = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.24, width: 0.115, thickness: 0.068, archZ: -0.02, taperStart: 0.2, taperEnd: 0.15, radialSegs: 14, heightSegs: 12 }),
      mm('Trapez')
    );
    trap.position.set(side * 0.078, 0.51, -0.055);
    trap.rotation.z = side * 0.42;
    torso.add(trap);
  });

  // Kopf & Hals
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.58, 0);
  torso.add(headGroup);

  const neckGeo = createLoftedBodyPart([
    { y: 0.0, rx: 0.066, rz: 0.068 },
    { y: 0.08, rx: 0.058, rz: 0.062 },
    { y: 0.13, rx: 0.062, rz: 0.066 }
  ], 18);
  headGroup.add(new THREE.Mesh(neckGeo, jointMat));

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.112, 24, 20), makeMuscleMat('__head__', actMap, textures, dynamicMats));
  skull.scale.set(0.86, 1.12, 0.98);
  skull.position.set(0, 0.23, 0.012);
  skull.castShadow = true;
  headGroup.add(skull);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), jointMat);
  jaw.scale.set(0.9, 1.0, 1.08);
  jaw.position.set(0, 0.155, 0.048);
  headGroup.add(jaw);

  // Hilfsfunktion: Arm aufbauen (Schulter -> Oberarm -> Unterarm -> Hand)
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.245, 0.47, 0);
    torso.add(shoulder);

    // Deltoid (Vorne + Hinten Cap)
    const deltFront = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.17, width: 0.115, thickness: 0.095, archX: side * 0.02, bellPos: 0.55, radialSegs: 16, heightSegs: 12 }),
      mm('Vordere Schulter')
    );
    deltFront.position.set(side * 0.024, -0.025, 0.018);
    deltFront.castShadow = true;
    shoulder.add(deltFront);

    const deltRear = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.15, width: 0.105, thickness: 0.082, archZ: -0.015, bellPos: 0.55, radialSegs: 14, heightSegs: 12 }),
      mm('Hintere Schulter')
    );
    deltRear.position.set(side * 0.022, -0.028, -0.032);
    shoulder.add(deltRear);

    const upperBone = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.041, 0.28, 12), jointMat);
    upperBone.position.set(0, -0.15, 0);
    shoulder.add(upperBone);

    const bicep = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.22, width: 0.086, thickness: 0.072, archZ: 0.018, bellPos: 0.48, radialSegs: 14, heightSegs: 12 }),
      mm('Bizeps')
    );
    bicep.position.set(0, -0.155, 0.034);
    bicep.castShadow = true;
    shoulder.add(bicep);

    const tricep = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.22, width: 0.088, thickness: 0.074, archZ: -0.018, bellPos: 0.58, radialSegs: 14, heightSegs: 12 }),
      mm('Trizeps')
    );
    tricep.position.set(0, -0.145, -0.034);
    tricep.castShadow = true;
    shoulder.add(tricep);

    // Ellbogen / Unterarm
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.295, 0);
    shoulder.add(elbow);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), jointMat);
    elbow.add(elbowCap);

    const forearm = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.27, width: 0.082, thickness: 0.072, taperStart: 0.46, taperEnd: 0.9, bellPos: 0.68, radialSegs: 14, heightSegs: 12 }),
      mm('Unterarme')
    );
    forearm.position.set(0, -0.135, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.285, 0);
    elbow.add(hand);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.043, 12, 10), jointMat);
    fist.scale.set(0.85, 1.05, 1.15);
    hand.add(fist);

    return { shoulder, elbow, hand };
  }

  // Hilfsfunktion: Bein aufbauen (Hüfte -> Oberschenkel -> Knie/Unterschenkel -> Fuß)
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.04, 0);
    pelvis.add(hip);

    const thighCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.058, 0.42, 14), jointMat);
    thighCore.position.set(0, -0.22, 0);
    hip.add(thighCore);

    // Quadrizeps (vorn + außen)
    const quad = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.36, width: 0.14, thickness: 0.11, archZ: 0.025, grooveDepth: 0.012, bellPos: 0.56, radialSegs: 16, heightSegs: 14 }),
      mm('Quadrizeps')
    );
    quad.position.set(side * 0.008, -0.21, 0.036);
    quad.castShadow = true;
    hip.add(quad);

    // Hamstrings (hinten)
    const ham = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.34, width: 0.125, thickness: 0.095, archZ: -0.02, bellPos: 0.52, radialSegs: 14, heightSegs: 12 }),
      mm('Hamstrings')
    );
    ham.position.set(0, -0.21, -0.044);
    ham.castShadow = true;
    hip.add(ham);

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), jointMat);
    knee.add(kneeCap);

    const shinCore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.036, 0.40, 12), jointMat);
    shinCore.position.set(0, -0.21, 0);
    knee.add(shinCore);

    // Waden (Gastrocnemius + Soleus)
    const calf = new THREE.Mesh(
      createAnatomicalMuscleGeo({ length: 0.28, width: 0.105, thickness: 0.098, archZ: -0.026, grooveDepth: 0.01, bellPos: 0.62, taperStart: 0.34, radialSegs: 14, heightSegs: 12 }),
      mm('Waden')
    );
    calf.position.set(0, -0.155, -0.034);
    calf.castShadow = true;
    knee.add(calf);

    const foot = new THREE.Group();
    foot.position.set(0, -0.43, 0.01);
    knee.add(foot);
    const footMesh = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.056, 0.21), jointMat);
    footMesh.position.set(0, -0.028, 0.062);
    footMesh.castShadow = true;
    foot.add(footMesh);

    return { hip, knee, foot };
  }

  const lArm = buildArm(-1);
  const rArm = buildArm(1);
  const lLeg = buildLeg(-1);
  const rLeg = buildLeg(1);

  return { root, pelvis, torso, headGroup, lArm, rArm, lLeg, rLeg, dynamicMats };
}

function makeSteelMat() {
  return new THREE.MeshStandardMaterial({ color: 0x161b26, roughness: 0.36, metalness: 0.72 });
}
function makeChromeMat() {
  return new THREE.MeshStandardMaterial({ color: 0xdce3ec, roughness: 0.18, metalness: 0.9 });
}
function makePadMat() {
  return new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.08 });
}
function makePlateMat(hex = 0x111827) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.48, metalness: 0.35 });
}

function makeBarbell(barWidth = 1.38, plateR = 0.19) {
  const g = new THREE.Group();
  const chrome = makeChromeMat();
  const plateMat = makePlateMat(0x1f2937);
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xea380c, roughness: 0.35, metalness: 0.2 });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, barWidth, 16), chrome);
  bar.rotation.z = Math.PI / 2;
  bar.castShadow = true;
  g.add(bar);
  [-1, 1].forEach((side) => {
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(plateR, plateR, 0.045, 22), plateMat);
    p1.rotation.z = Math.PI / 2;
    p1.position.x = side * (barWidth / 2 - 0.12);
    g.add(p1);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(plateR * 0.56, plateR * 0.56, 0.049, 18), accentMat);
    ring.rotation.z = Math.PI / 2;
    ring.position.x = side * (barWidth / 2 - 0.12);
    g.add(ring);
  });
  return g;
}

function makeDumbbell() {
  const g = new THREE.Group();
  const chrome = makeChromeMat();
  const hex = makePlateMat(0x1e293b);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.14, 10), chrome);
  handle.rotation.z = Math.PI / 2;
  g.add(handle);
  [-0.075, 0.075].forEach((x) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.046, 6), hex);
    w.rotation.z = Math.PI / 2;
    w.position.x = x;
    g.add(w);
  });
  return g;
}

function buildEquipmentProp(rigId, rig) {
  const group = new THREE.Group();
  const steel = makeSteelMat();
  const pad = makePadMat();
  const chrome = makeChromeMat();
  const parts = {};

  if (rigId === 'preacher_curl') {
    // Wie Referenzbild: schwarzes Stahl-Gestell + karmesinrotes Preacher-Polster & Sitz
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 1.05), steel);
    base.position.set(0, 0.025, 0.1);
    group.add(base);
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.92, 0.08), steel);
    upright.position.set(0, 0.48, 0.25);
    upright.rotation.x = -0.18;
    group.add(upright);
    const seatPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.08), steel);
    seatPost.position.set(0, 0.29, -0.2);
    group.add(seatPost);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.34), pad);
    seat.position.set(0, 0.56, -0.18);
    seat.castShadow = true;
    group.add(seat);
    const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.10), pad);
    armPad.position.set(0, 0.96, 0.26);
    armPad.rotation.x = 0.62;
    armPad.castShadow = true;
    group.add(armPad);
    const bar = makeBarbell(0.72, 0.08);
    rig.lArm.hand.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 10), chrome).rotateZ(Math.PI / 2));
    rig.rArm.hand.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 10), chrome).rotateZ(Math.PI / 2));
    bar.position.set(0, 0.88, 0.55);
    group.add(bar);
    parts.bar = bar;
  } else if (rigId === 'bench_press' || rigId === 'incline_press' || rigId === 'dumbbell_fly' || rigId === 'skullcrusher') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 1.25), steel);
    base.position.set(0, 0.025, -0.1);
    group.add(base);
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.07), steel);
    leg1.position.set(0, 0.22, -0.58);
    group.add(leg1);
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.07), steel);
    leg2.position.set(0, 0.22, 0.34);
    group.add(leg2);
    const benchPad = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 1.18), pad);
    benchPad.position.set(0, 0.45, -0.12);
    if (rigId === 'incline_press') {
      benchPad.rotation.x = 0.48;
      benchPad.position.set(0, 0.60, -0.25);
    }
    benchPad.castShadow = true;
    group.add(benchPad);
    if (rigId === 'bench_press' || rigId === 'incline_press' || rigId === 'skullcrusher') {
      const bar = makeBarbell(rigId === 'skullcrusher' ? 0.9 : 1.38, rigId === 'skullcrusher' ? 0.11 : 0.18);
      group.add(bar);
      parts.bar = bar;
    } else {
      rig.lArm.hand.add(makeDumbbell());
      rig.rArm.hand.add(makeDumbbell());
    }
  } else if (rigId === 'squat' || rigId === 'deadlift' || rigId === 'rdl' || rigId === 'bent_row' || rigId === 'overhead_press' || rigId === 'hip_thrust') {
    const bar = makeBarbell(1.42, rigId === 'overhead_press' ? 0.14 : 0.19);
    group.add(bar);
    parts.bar = bar;
    if (rigId === 'hip_thrust') {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.38, 0.36), pad);
      bench.position.set(0, 0.19, -0.45);
      bench.castShadow = true;
      group.add(bench);
    }
  } else if (rigId === 'bicep_curl' || rigId === 'lateral_raise' || rigId === 'front_raise' || rigId === 'shrug' || rigId === 'lunge') {
    rig.lArm.hand.add(makeDumbbell());
    rig.rArm.hand.add(makeDumbbell());
  } else if (rigId === 'pullup' || rigId === 'leg_raise') {
    [-0.62, 0.62].forEach((x) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 2.35, 12), steel);
      post.position.set(x, 1.17, 0);
      group.add(post);
    });
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.32, 14), chrome);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 2.26, 0);
    group.add(topBar);
  } else if (rigId === 'lat_pulldown' || rigId === 'seated_row' || rigId === 'tricep_pushdown' || rigId === 'face_pull' || rigId === 'cable_fly' || rigId === 'overhead_tricep') {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.15, 0.28), steel);
    tower.position.set(0, 1.07, rigId === 'lat_pulldown' ? 0.55 : -0.68);
    group.add(tower);
    if (rigId === 'lat_pulldown' || rigId === 'seated_row') {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.44), pad);
      seat.position.set(0, 0.48, 0.0);
      group.add(seat);
      const seatLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), steel);
      seatLeg.position.set(0, 0.23, 0.0);
      group.add(seatLeg);
    }
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 8), chrome);
    group.add(cable);
    parts.cable = cable;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, rigId === 'lat_pulldown' ? 0.85 : 0.36, 12), chrome);
    handle.rotation.z = Math.PI / 2;
    group.add(handle);
    parts.handle = handle;
  } else if (rigId === 'cycling') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 1.15), steel);
    frame.position.set(0, 0.05, 0);
    group.add(frame);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 24), makePlateMat(0x27272a));
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.42, 0.36);
    group.add(wheel);
    parts.wheel = wheel;
    const saddlePost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), steel);
    saddlePost.position.set(0, 0.42, -0.25);
    group.add(saddlePost);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.28), pad);
    saddle.position.set(0, 0.80, -0.25);
    group.add(saddle);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 0.06), steel);
    stem.position.set(0, 0.48, 0.36);
    group.add(stem);
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 12), chrome);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 0.92, 0.34);
    group.add(handlebar);
  } else if (rigId === 'rowing') {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 1.65), steel);
    rail.position.set(0, 0.22, 0);
    group.add(rail);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.24), pad);
    seat.position.set(0, 0.30, -0.2);
    group.add(seat);
    parts.seat = seat;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 20), steel);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 0.44, 0.72);
    group.add(drum);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 10), chrome);
    handle.rotation.z = Math.PI / 2;
    group.add(handle);
    parts.handle = handle;
  } else if (rigId === 'pushup' || rigId === 'plank' || rigId === 'side_plank' || rigId === 'crunch_situp' || rigId === 'mountain_climber' || rigId === 'yoga_flow' || rigId === 'yoga_dog' || rigId === 'yoga_cobra' || rigId === 'pilates_core' || rigId === 'russian_twist') {
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.025, 1.88),
      new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.85, metalness: 0.05 })
    );
    mat.position.set(0, 0.012, 0);
    mat.receiveShadow = true;
    group.add(mat);
  } else if (rigId === 'dip' || rigId === 'leg_press' || rigId === 'leg_extension' || rigId === 'leg_curl' || rigId === 'chest_press_machine') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 0.88), steel);
    base.position.set(0, 0.025, 0);
    group.add(base);
    if (rigId === 'dip') {
      [-0.3, 0.3].forEach((x) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.25, 12), steel);
        p.position.set(x, 0.62, 0);
        group.add(p);
      });
    } else {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.44), pad);
      seat.position.set(0, 0.56, -0.05);
      group.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.08), pad);
      back.position.set(0, 0.86, -0.28);
      back.rotation.x = -0.18;
      group.add(back);
    }
  }

  return { group, parts };
}

function resetRigPose(rig) {
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.pelvis.position.set(0, 0.96, 0);
  rig.pelvis.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  [rig.lArm, rig.rArm].forEach((a) => {
    a.shoulder.rotation.set(0, 0, 0);
    a.elbow.rotation.set(0, 0, 0);
  });
  [rig.lLeg, rig.rLeg].forEach((l) => {
    l.hip.rotation.set(0, 0, 0);
    l.knee.rotation.set(0, 0, 0);
    l.foot.rotation.set(0, 0, 0);
  });
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Setzt die Gelenk-Kinematik für Phase t (0..1 -> sanfte Hin- & Rückbewegung).
 * Gibt { phaseLabel, intensity } zurück, damit Muskelglühen & HUD synchron laufen.
 */
function applyExercisePose(rig, prop, rigId, rawPhase01) {
  resetRigPose(rig);
  const w = 0.5 - 0.5 * Math.cos(rawPhase01 * Math.PI * 2); // 0 -> 1 -> 0
  const phaseLabel = rawPhase01 < 0.42
    ? '⬆️ Konzentrisch'
    : rawPhase01 < 0.58
      ? '🔥 Spitzenkontraktion'
      : '⬇️ Exzentrisch';

  const setBarPos = (x, y, z, rx = 0) => {
    if (!prop.parts.bar) return;
    prop.parts.bar.position.set(x, y, z);
    prop.parts.bar.rotation.x = rx;
  };
  const setHandlePos = (x, y, z, cy = 1.6) => {
    if (prop.parts.handle) prop.parts.handle.position.set(x, y, z);
    if (prop.parts.cable) {
      const len = Math.max(0.2, Math.abs(cy - y));
      prop.parts.cable.scale.y = len / 0.9;
      prop.parts.cable.position.set(x, (cy + y) / 2, z);
    }
  };

  switch (rigId) {
    case 'preacher_curl': {
      // Sitzende Position wie Referenzbild + Preacher Curl Hebel
      rig.pelvis.position.set(0, 0.62, -0.18);
      rig.torso.rotation.x = 0.34;
      rig.lLeg.hip.rotation.x = -1.22;
      rig.lLeg.knee.rotation.x = 1.24;
      rig.rLeg.hip.rotation.x = -1.22;
      rig.rLeg.knee.rotation.x = 1.24;
      const curl = lerp(-0.18, -1.68, w);
      rig.lArm.shoulder.rotation.x = -0.96;
      rig.rArm.shoulder.rotation.x = -0.96;
      rig.lArm.elbow.rotation.x = curl;
      rig.rArm.elbow.rotation.x = curl;
      setBarPos(0, lerp(0.84, 1.18, w), lerp(0.58, 0.36, w));
      break;
    }
    case 'bench_press':
    case 'incline_press':
    case 'dumbbell_fly':
    case 'skullcrusher': {
      const incline = rigId === 'incline_press' ? 0.45 : 0;
      rig.pelvis.position.set(0, 0.56, -0.05);
      rig.torso.rotation.x = -Math.PI / 2 + incline;
      rig.lLeg.hip.rotation.x = -0.95;
      rig.lLeg.knee.rotation.x = 1.25;
      rig.rLeg.hip.rotation.x = -0.95;
      rig.rLeg.knee.rotation.x = 1.25;
      if (rigId === 'dumbbell_fly') {
        const open = lerp(0.18, 1.15, w);
        rig.lArm.shoulder.rotation.set(-1.45, 0, -open);
        rig.rArm.shoulder.rotation.set(-1.45, 0, open);
        rig.lArm.elbow.rotation.x = -0.25;
        rig.rArm.elbow.rotation.x = -0.25;
      } else if (rigId === 'skullcrusher') {
        rig.lArm.shoulder.rotation.x = -2.25;
        rig.rArm.shoulder.rotation.x = -2.25;
        const ext = lerp(-1.55, -0.1, w);
        rig.lArm.elbow.rotation.x = ext;
        rig.rArm.elbow.rotation.x = ext;
        setBarPos(0, lerp(0.76, 1.05, w), lerp(-0.56, -0.32, w));
      } else {
        rig.lArm.shoulder.rotation.x = lerp(-1.15, -1.65, w);
        rig.rArm.shoulder.rotation.x = lerp(-1.15, -1.65, w);
        rig.lArm.shoulder.rotation.z = lerp(-0.6, -0.16, w);
        rig.rArm.shoulder.rotation.z = lerp(0.6, 0.16, w);
        rig.lArm.elbow.rotation.x = lerp(-1.25, -0.1, w);
        rig.rArm.elbow.rotation.x = lerp(-1.25, -0.1, w);
        setBarPos(0, lerp(0.76, 1.18, w) + (incline ? 0.18 : 0), -0.34);
      }
      break;
    }
    case 'squat': {
      rig.pelvis.position.set(0, lerp(0.96, 0.56, w), lerp(0, -0.14, w));
      rig.torso.rotation.x = lerp(0.06, 0.52, w);
      rig.lLeg.hip.rotation.x = lerp(0, -1.35, w);
      rig.rLeg.hip.rotation.x = lerp(0, -1.35, w);
      rig.lLeg.knee.rotation.x = lerp(0, 1.62, w);
      rig.rLeg.knee.rotation.x = lerp(0, 1.62, w);
      rig.lArm.shoulder.rotation.set(-0.35, 0, -0.78);
      rig.rArm.shoulder.rotation.set(-0.35, 0, 0.78);
      rig.lArm.elbow.rotation.x = -1.65;
      rig.rArm.elbow.rotation.x = -1.65;
      setBarPos(0, lerp(1.48, 0.99, w), lerp(-0.08, 0.04, w));
      break;
    }
    case 'deadlift':
    case 'rdl': {
      const hinge = rigId === 'rdl' ? lerp(0.05, 1.18, w) : lerp(0.05, 1.05, w);
      const kneeBend = rigId === 'rdl' ? lerp(0.08, 0.25, w) : lerp(0.05, 0.95, w);
      rig.pelvis.position.set(0, rigId === 'rdl' ? lerp(0.96, 0.88, w) : lerp(0.96, 0.72, w), lerp(0, -0.16, w));
      rig.torso.rotation.x = hinge;
      rig.lLeg.hip.rotation.x = -hinge * 0.72;
      rig.rLeg.hip.rotation.x = -hinge * 0.72;
      rig.lLeg.knee.rotation.x = kneeBend;
      rig.rLeg.knee.rotation.x = kneeBend;
      rig.lArm.shoulder.rotation.x = -hinge * 0.82;
      rig.rArm.shoulder.rotation.x = -hinge * 0.82;
      setBarPos(0, rigId === 'rdl' ? lerp(0.85, 0.44, w) : lerp(0.85, 0.24, w), 0.24);
      break;
    }
    case 'bent_row': {
      rig.pelvis.position.set(0, 0.86, -0.08);
      rig.torso.rotation.x = 0.82;
      rig.lLeg.hip.rotation.x = -0.35;
      rig.rLeg.hip.rotation.x = -0.35;
      rig.lLeg.knee.rotation.x = 0.35;
      rig.rLeg.knee.rotation.x = 0.35;
      rig.lArm.shoulder.rotation.x = lerp(-0.82, -0.15, w);
      rig.rArm.shoulder.rotation.x = lerp(-0.82, -0.15, w);
      rig.lArm.elbow.rotation.x = lerp(-0.08, -1.55, w);
      rig.rArm.elbow.rotation.x = lerp(-0.08, -1.55, w);
      setBarPos(0, lerp(0.68, 0.94, w), lerp(0.32, 0.16, w));
      break;
    }
    case 'overhead_press': {
      const press = lerp(-1.3, -2.95, w);
      rig.lArm.shoulder.rotation.x = press;
      rig.rArm.shoulder.rotation.x = press;
      rig.lArm.shoulder.rotation.z = lerp(-0.32, -0.1, w);
      rig.rArm.shoulder.rotation.z = lerp(0.32, 0.1, w);
      rig.lArm.elbow.rotation.x = lerp(-1.35, -0.06, w);
      rig.rArm.elbow.rotation.x = lerp(-1.35, -0.06, w);
      setBarPos(0, lerp(1.44, 2.02, w), 0.16);
      break;
    }
    case 'lateral_raise':
    case 'front_raise': {
      if (rigId === 'front_raise') {
        rig.lArm.shoulder.rotation.x = lerp(-0.08, -1.58, w);
        rig.rArm.shoulder.rotation.x = lerp(-0.08, -1.58, w);
      } else {
        rig.lArm.shoulder.rotation.z = lerp(-0.1, -1.52, w);
        rig.rArm.shoulder.rotation.z = lerp(0.1, 1.52, w);
      }
      rig.lArm.elbow.rotation.x = -0.18;
      rig.rArm.elbow.rotation.x = -0.18;
      break;
    }
    case 'bicep_curl': {
      const c = lerp(-0.1, -2.1, w);
      rig.lArm.elbow.rotation.x = c;
      rig.rArm.elbow.rotation.x = c;
      rig.lArm.shoulder.rotation.x = -0.08;
      rig.rArm.shoulder.rotation.x = -0.08;
      break;
    }
    case 'tricep_pushdown':
    case 'overhead_tricep': {
      if (rigId === 'overhead_tricep') {
        rig.lArm.shoulder.rotation.x = -2.65;
        rig.rArm.shoulder.rotation.x = -2.65;
        rig.lArm.elbow.rotation.x = lerp(-1.6, -0.1, w);
        rig.rArm.elbow.rotation.x = lerp(-1.6, -0.1, w);
        setHandlePos(0, lerp(1.62, 1.98, w), -0.05, 1.9);
      } else {
        rig.torso.rotation.x = 0.14;
        rig.lArm.shoulder.rotation.x = -0.18;
        rig.rArm.shoulder.rotation.x = -0.18;
        rig.lArm.elbow.rotation.x = lerp(-1.55, -0.12, w);
        rig.rArm.elbow.rotation.x = lerp(-1.55, -0.12, w);
        setHandlePos(0, lerp(1.24, 0.88, w), 0.24, 2.05);
      }
      break;
    }
    case 'face_pull': {
      rig.lArm.shoulder.rotation.set(-1.35, 0, -0.2);
      rig.rArm.shoulder.rotation.set(-1.35, 0, 0.2);
      rig.lArm.elbow.rotation.x = lerp(-0.15, -1.65, w);
      rig.rArm.elbow.rotation.x = lerp(-0.15, -1.65, w);
      setHandlePos(0, 1.48, lerp(0.55, 0.18, w), 1.5);
      break;
    }
    case 'shrug': {
      rig.lArm.shoulder.position.y = lerp(0.47, 0.56, w);
      rig.rArm.shoulder.position.y = lerp(0.47, 0.56, w);
      break;
    }
    case 'pullup': {
      rig.pelvis.position.set(0, lerp(1.18, 1.62, w), 0);
      rig.lArm.shoulder.rotation.set(-2.95, 0, lerp(-0.4, -0.7, w));
      rig.rArm.shoulder.rotation.set(-2.95, 0, lerp(0.4, 0.7, w));
      rig.lArm.elbow.rotation.x = lerp(-0.1, -1.65, w);
      rig.rArm.elbow.rotation.x = lerp(-0.1, -1.65, w);
      rig.lLeg.knee.rotation.x = 0.45;
      rig.rLeg.knee.rotation.x = 0.45;
      break;
    }
    case 'lat_pulldown': {
      rig.pelvis.position.set(0, 0.56, 0);
      rig.lLeg.hip.rotation.x = -1.42;
      rig.lLeg.knee.rotation.x = 1.45;
      rig.rLeg.hip.rotation.x = -1.42;
      rig.rLeg.knee.rotation.x = 1.45;
      rig.torso.rotation.x = lerp(0, -0.18, w);
      rig.lArm.shoulder.rotation.set(lerp(-2.9, -1.35, w), 0, -0.42);
      rig.rArm.shoulder.rotation.set(lerp(-2.9, -1.35, w), 0, 0.42);
      rig.lArm.elbow.rotation.x = lerp(-0.1, -1.4, w);
      rig.rArm.elbow.rotation.x = lerp(-0.1, -1.4, w);
      setHandlePos(0, lerp(1.62, 1.12, w), 0.14, 2.08);
      break;
    }
    case 'seated_row': {
      rig.pelvis.position.set(0, 0.56, -0.1);
      rig.lLeg.hip.rotation.x = -1.3;
      rig.lLeg.knee.rotation.x = 0.45;
      rig.rLeg.hip.rotation.x = -1.3;
      rig.rLeg.knee.rotation.x = 0.45;
      rig.torso.rotation.x = lerp(0.28, -0.12, w);
      rig.lArm.shoulder.rotation.x = lerp(-1.35, -0.25, w);
      rig.rArm.shoulder.rotation.x = lerp(-1.35, -0.25, w);
      rig.lArm.elbow.rotation.x = lerp(-0.1, -1.45, w);
      rig.rArm.elbow.rotation.x = lerp(-0.1, -1.45, w);
      setHandlePos(0, 0.92, lerp(0.45, 0.08, w), 0.95);
      break;
    }
    case 'cable_fly': {
      rig.torso.rotation.x = 0.14;
      rig.lArm.shoulder.rotation.set(-1.35, 0, lerp(-1.2, -0.15, w));
      rig.rArm.shoulder.rotation.set(-1.35, 0, lerp(1.2, 0.15, w));
      rig.lArm.elbow.rotation.x = -0.28;
      rig.rArm.elbow.rotation.x = -0.28;
      setHandlePos(0, 1.15, lerp(0.1, 0.45, w), 1.3);
      break;
    }
    case 'hip_thrust': {
      rig.pelvis.position.set(0, lerp(0.24, 0.56, w), 0.18);
      rig.torso.rotation.x = lerp(-1.05, -1.52, w);
      rig.lLeg.hip.rotation.x = lerp(-1.1, -0.1, w);
      rig.rLeg.hip.rotation.x = lerp(-1.1, -0.1, w);
      rig.lLeg.knee.rotation.x = 1.45;
      rig.rLeg.knee.rotation.x = 1.45;
      setBarPos(0, lerp(0.32, 0.65, w), 0.2);
      break;
    }
    case 'leg_press':
    case 'leg_extension':
    case 'leg_curl':
    case 'chest_press_machine': {
      rig.pelvis.position.set(0, 0.64, -0.05);
      rig.torso.rotation.x = -0.16;
      if (rigId === 'leg_extension') {
        rig.lLeg.hip.rotation.x = -1.48;
        rig.rLeg.hip.rotation.x = -1.48;
        rig.lLeg.knee.rotation.x = lerp(1.45, 0.08, w);
        rig.rLeg.knee.rotation.x = lerp(1.45, 0.08, w);
      } else if (rigId === 'leg_curl') {
        rig.lLeg.hip.rotation.x = -1.35;
        rig.rLeg.hip.rotation.x = -1.35;
        rig.lLeg.knee.rotation.x = lerp(0.25, 1.55, w);
        rig.rLeg.knee.rotation.x = lerp(0.25, 1.55, w);
      } else if (rigId === 'chest_press_machine') {
        rig.lLeg.hip.rotation.x = -1.42;
        rig.lLeg.knee.rotation.x = 1.45;
        rig.rLeg.hip.rotation.x = -1.42;
        rig.rLeg.knee.rotation.x = 1.45;
        rig.lArm.shoulder.rotation.x = lerp(-1.0, -1.55, w);
        rig.rArm.shoulder.rotation.x = lerp(-1.0, -1.55, w);
        rig.lArm.elbow.rotation.x = lerp(-1.4, -0.1, w);
        rig.rArm.elbow.rotation.x = lerp(-1.4, -0.1, w);
      } else {
        rig.lLeg.hip.rotation.x = lerp(-1.8, -0.8, w);
        rig.rLeg.hip.rotation.x = lerp(-1.8, -0.8, w);
        rig.lLeg.knee.rotation.x = lerp(1.7, 0.15, w);
        rig.rLeg.knee.rotation.x = lerp(1.7, 0.15, w);
      }
      break;
    }
    case 'lunge': {
      rig.pelvis.position.set(0, lerp(0.95, 0.64, w), 0);
      rig.lLeg.hip.rotation.x = lerp(-0.25, -1.2, w);
      rig.lLeg.knee.rotation.x = lerp(0.25, 1.4, w);
      rig.rLeg.hip.rotation.x = lerp(0.25, 0.72, w);
      rig.rLeg.knee.rotation.x = lerp(0.15, 1.45, w);
      break;
    }
    case 'calf_raise': {
      rig.pelvis.position.set(0, lerp(0.96, 1.07, w), 0);
      rig.lLeg.foot.rotation.x = lerp(0, 0.42, w);
      rig.rLeg.foot.rotation.x = lerp(0, 0.42, w);
      break;
    }
    case 'dip': {
      rig.pelvis.position.set(0, lerp(1.12, 0.86, w), 0);
      rig.torso.rotation.x = 0.24;
      rig.lArm.shoulder.rotation.x = lerp(0.1, 0.72, w);
      rig.rArm.shoulder.rotation.x = lerp(0.1, 0.72, w);
      rig.lArm.elbow.rotation.x = lerp(-0.15, -1.45, w);
      rig.rArm.elbow.rotation.x = lerp(-0.15, -1.45, w);
      rig.lLeg.knee.rotation.x = 0.65;
      rig.rLeg.knee.rotation.x = 0.65;
      break;
    }
    case 'pushup': {
      rig.root.position.set(0, lerp(0.32, 0.14, w), 0);
      rig.pelvis.position.set(0, 0.18, 0);
      rig.root.rotation.x = 1.38;
      rig.lArm.shoulder.rotation.x = lerp(-1.35, -0.7, w);
      rig.rArm.shoulder.rotation.x = lerp(-1.35, -0.7, w);
      rig.lArm.elbow.rotation.x = lerp(-0.1, -1.45, w);
      rig.rArm.elbow.rotation.x = lerp(-0.1, -1.45, w);
      break;
    }
    case 'plank':
    case 'side_plank': {
      rig.pelvis.position.set(0, 0.34 + Math.sin(rawPhase01 * Math.PI * 2) * 0.015, 0);
      rig.root.rotation.x = 1.5;
      if (rigId === 'side_plank') rig.root.rotation.z = 1.25;
      rig.lArm.shoulder.rotation.x = -1.4;
      rig.rArm.shoulder.rotation.x = -1.4;
      rig.lArm.elbow.rotation.x = -1.5;
      rig.rArm.elbow.rotation.x = -1.5;
      break;
    }
    case 'crunch_situp':
    case 'pilates_core':
    case 'russian_twist': {
      rig.pelvis.position.set(0, 0.18, 0);
      rig.torso.rotation.x = lerp(-1.42, -0.42, w);
      if (rigId === 'russian_twist') {
        rig.torso.rotation.x = -0.68;
        rig.torso.rotation.y = Math.sin(rawPhase01 * Math.PI * 2) * 0.62;
      }
      rig.lLeg.hip.rotation.x = -0.85;
      rig.rLeg.hip.rotation.x = -0.85;
      rig.lLeg.knee.rotation.x = 1.45;
      rig.rLeg.knee.rotation.x = 1.45;
      rig.lArm.shoulder.rotation.x = -1.35;
      rig.rArm.shoulder.rotation.x = -1.35;
      break;
    }
    case 'leg_raise': {
      rig.pelvis.position.set(0, 1.38, 0);
      rig.lArm.shoulder.rotation.x = -3.0;
      rig.rArm.shoulder.rotation.x = -3.0;
      rig.lLeg.hip.rotation.x = lerp(0, -1.55, w);
      rig.rLeg.hip.rotation.x = lerp(0, -1.55, w);
      break;
    }
    case 'mountain_climber': {
      const alt = Math.sin(rawPhase01 * Math.PI * 2);
      rig.pelvis.position.set(0, 0.36, 0);
      rig.root.rotation.x = 1.32;
      rig.lLeg.hip.rotation.x = -0.6 - alt * 0.6;
      rig.rLeg.hip.rotation.x = -0.6 + alt * 0.6;
      rig.lLeg.knee.rotation.x = 0.7 + alt * 0.6;
      rig.rLeg.knee.rotation.x = 0.7 - alt * 0.6;
      break;
    }
    case 'burpee': {
      const sq = Math.sin(rawPhase01 * Math.PI);
      rig.pelvis.position.set(0, lerp(0.96, 0.36, sq), 0);
      rig.torso.rotation.x = lerp(0, 1.15, sq);
      rig.lArm.shoulder.rotation.x = lerp(-2.7, -0.4, sq);
      rig.rArm.shoulder.rotation.x = lerp(-2.7, -0.4, sq);
      break;
    }
    case 'cycling': {
      const a = rawPhase01 * Math.PI * 2;
      rig.pelvis.position.set(0, 0.86, -0.24);
      rig.torso.rotation.x = 0.48;
      rig.lArm.shoulder.rotation.x = -0.82;
      rig.rArm.shoulder.rotation.x = -0.82;
      rig.lLeg.hip.rotation.x = -1.1 + Math.sin(a) * 0.45;
      rig.rLeg.hip.rotation.x = -1.1 - Math.sin(a) * 0.45;
      rig.lLeg.knee.rotation.x = 1.15 + Math.cos(a) * 0.42;
      rig.rLeg.knee.rotation.x = 1.15 - Math.cos(a) * 0.42;
      if (prop.parts.wheel) prop.parts.wheel.rotation.x = a * 2;
      break;
    }
    case 'rowing': {
      rig.pelvis.position.set(0, 0.36, lerp(0.18, -0.36, w));
      rig.torso.rotation.x = lerp(0.45, -0.32, w);
      rig.lLeg.hip.rotation.x = lerp(-1.55, -0.5, w);
      rig.rLeg.hip.rotation.x = lerp(-1.55, -0.5, w);
      rig.lLeg.knee.rotation.x = lerp(1.75, 0.25, w);
      rig.rLeg.knee.rotation.x = lerp(1.75, 0.25, w);
      rig.lArm.shoulder.rotation.x = lerp(-1.35, -0.2, w);
      rig.rArm.shoulder.rotation.x = lerp(-1.35, -0.2, w);
      rig.lArm.elbow.rotation.x = lerp(-0.1, -1.35, w);
      rig.rArm.elbow.rotation.x = lerp(-0.1, -1.35, w);
      if (prop.parts.seat) prop.parts.seat.position.z = lerp(0.18, -0.36, w);
      if (prop.parts.handle) prop.parts.handle.position.set(0, 0.68, lerp(0.48, -0.02, w));
      break;
    }
    case 'running':
    case 'jump_rope':
    case 'battle_ropes': {
      const a = rawPhase01 * Math.PI * 2;
      if (rigId === 'jump_rope') {
        rig.pelvis.position.set(0, 0.96 + Math.abs(Math.sin(a)) * 0.14, 0);
        rig.lArm.elbow.rotation.x = -0.75;
        rig.rArm.elbow.rotation.x = -0.75;
      } else if (rigId === 'battle_ropes') {
        rig.pelvis.position.set(0, 0.80, 0);
        rig.torso.rotation.x = 0.28;
        rig.lArm.shoulder.rotation.x = -0.8 + Math.sin(a * 2) * 0.55;
        rig.rArm.shoulder.rotation.x = -0.8 - Math.sin(a * 2) * 0.55;
      } else {
        rig.pelvis.position.set(0, 0.96 + Math.abs(Math.sin(a)) * 0.05, 0);
        rig.torso.rotation.x = 0.16;
        rig.lLeg.hip.rotation.x = Math.sin(a) * 0.65;
        rig.rLeg.hip.rotation.x = -Math.sin(a) * 0.65;
        rig.lLeg.knee.rotation.x = Math.max(0.1, Math.cos(a) * 0.8);
        rig.rLeg.knee.rotation.x = Math.max(0.1, -Math.cos(a) * 0.8);
        rig.lArm.shoulder.rotation.x = -Math.sin(a) * 0.65;
        rig.rArm.shoulder.rotation.x = Math.sin(a) * 0.65;
        rig.lArm.elbow.rotation.x = -1.1;
        rig.rArm.elbow.rotation.x = -1.1;
      }
      break;
    }
    case 'yoga_dog':
    case 'yoga_cobra':
    case 'yoga_flow': {
      rig.pelvis.position.set(0, lerp(0.76, 0.34, w), 0);
      rig.torso.rotation.x = rigId === 'yoga_cobra' ? lerp(1.5, 0.8, w) : lerp(2.05, 1.35, w);
      rig.lArm.shoulder.rotation.x = -1.8;
      rig.rArm.shoulder.rotation.x = -1.8;
      rig.lLeg.hip.rotation.x = rigId === 'yoga_cobra' ? 0.1 : lerp(-0.9, -0.1, w);
      rig.rLeg.hip.rotation.x = rigId === 'yoga_cobra' ? 0.1 : lerp(-0.9, -0.1, w);
      break;
    }
    default: {
      rig.lArm.elbow.rotation.x = lerp(-0.1, -1.6, w);
      rig.rArm.elbow.rotation.x = lerp(-0.1, -1.6, w);
    }
  }

  // Dynamisches Muskelglühen passend zur Kontraktion (w = 0..1)
  rig.dynamicMats.forEach(({ mat, tier, baseEmissive }) => {
    if (tier === 'primary') mat.emissiveIntensity = baseEmissive + w * 0.65;
    else if (tier === 'secondary') mat.emissiveIntensity = baseEmissive + w * 0.30;
    else mat.emissiveIntensity = baseEmissive + w * 0.12;
  });

  return {
    phaseLabel: rigId === 'plank' || rigId === 'side_plank' ? '🔥 Spannung halten' : phaseLabel,
    intensity: w
  };
}

export function getExercise3DRig(rigId = 'bench_press') {
  return rigId;
}

export function disposeExercise3DViewer() {
  if (!viewerState) return;
  try {
    if (viewerState.rafId) cancelAnimationFrame(viewerState.rafId);
    viewerState.scene?.traverse((obj) => {
      if (obj.geometry) { try { obj.geometry.dispose(); } catch {} }
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => { try { m.dispose(); } catch {} });
        else { try { obj.material.dispose(); } catch {} }
      }
    });
    viewerState.textures?.bumpTex?.dispose?.();
    viewerState.textures?.roughTex?.dispose?.();
    viewerState.renderer?.dispose?.();
  } catch {}
  viewerState = null;
}

export function setEx3DView(preset = 'iso') {
  if (!viewerState) return;
  if (preset === 'front') { viewerState.rotY = 0; viewerState.rotX = 0.08; }
  else if (preset === 'side') { viewerState.rotY = Math.PI / 2; viewerState.rotX = 0.06; }
  else { viewerState.rotY = 0.58; viewerState.rotX = 0.16; }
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

export function mountExercise3DViewer(containerEl, { rigId = 'preacher_curl', activation = {} } = {}) {
  if (!containerEl || typeof document === 'undefined') return false;
  disposeExercise3DViewer();

  // UI-Shell mit hellem Studio-Hintergrund (wie Referenzbild) + Steuerung
  containerEl.innerHTML = `
    <div class="relative w-full h-[258px] bg-[radial-gradient(circle_at_50%_26%,#f4f5f7_0%,#e2e6ed_62%,#cfd6e1_100%)] overflow-hidden">
      <canvas id="ex3d-canvas" class="w-full h-full block cursor-grab active:cursor-grabbing"></canvas>
      <div class="absolute top-2 left-2 flex items-center gap-1 z-10">
        <button type="button" onclick="setEx3DView('iso')" class="px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[9px] font-bold">Iso</button>
        <button type="button" onclick="setEx3DView('front')" class="px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[9px] font-bold">Vorne</button>
        <button type="button" onclick="setEx3DView('side')" class="px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[9px] font-bold">Seite</button>
      </div>
      <div id="ex3d-phase-badge" class="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-slate-900/80 text-orange-300 text-[9px] font-extrabold z-10">3D Demo</div>
      <div class="absolute bottom-2 left-2 right-2 flex items-center gap-2 z-10">
        <button type="button" id="ex3d-play-btn" onclick="toggleEx3DPlay()" class="w-7 h-7 rounded-full bg-slate-900/85 text-white text-[11px] font-black flex items-center justify-center shrink-0">⏸</button>
        <div class="flex-1 h-1.5 rounded-full bg-slate-900/20 overflow-hidden">
          <div id="ex3d-progress-bar" class="h-full bg-gradient-to-r from-orange-600 to-rose-500 transition-none" style="width:0%"></div>
        </div>
        <button type="button" id="ex3d-speed-btn" onclick="cycleEx3DSpeed()" class="px-2 py-0.5 rounded-full bg-slate-900/80 text-white font-mono text-[9px] font-bold shrink-0">1×</button>
      </div>
    </div>`;

  const canvas = containerEl.querySelector('#ex3d-canvas');
  if (!canvas) return false;

  try {
    const width = containerEl.clientWidth || 320;
    const height = 258;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);

    // 3-Punkt Studio-Beleuchtung für starke Muskelfaser-Plastizität
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc8d0db, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 1.65);
    key.position.set(2.8, 4.6, 3.6);
    key.castShadow = true;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xcfe4ff, 0.85);
    rim.position.set(-3.2, 2.4, -2.8);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0xffeedd, 0.45);
    fill.position.set(0, -1.5, 2.5);
    scene.add(fill);

    // Dezenter Studio-Boden mit Schatten
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 40),
      new THREE.MeshStandardMaterial({ color: 0xe6eaf0, roughness: 0.92, metalness: 0.02 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    const textures = createHighDefFiberTextures();
    const pivot = new THREE.Group();
    scene.add(pivot);

    const rig = buildArticulatedEcorcheRig(activation, textures);
    pivot.add(rig.root);
    const prop = buildEquipmentProp(rigId, rig);
    pivot.add(prop.group);

    let rotY = 0.58;
    let rotX = 0.16;
    let dragging = false;
    let prevX = 0;
    let prevY = 0;

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging || !viewerState) return;
      viewerState.rotY += (e.clientX - prevX) * 0.012;
      viewerState.rotX = Math.max(-0.2, Math.min(0.65, viewerState.rotX + (e.clientY - prevY) * 0.008));
      prevX = e.clientX;
      prevY = e.clientY;
    });
    const endDrag = () => { dragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointerleave', endDrag);

    let lastTs = performance.now();
    let phase = 0;
    const baseDist = ['pullup', 'leg_raise', 'overhead_press', 'squat', 'deadlift'].includes(rigId) ? 3.55 : 2.95;
    const targetY = ['pushup', 'plank', 'side_plank', 'crunch_situp', 'hip_thrust', 'yoga_cobra', 'yoga_dog', 'pilates_core', 'russian_twist'].includes(rigId) ? 0.52 : 0.96;

    viewerState = {
      scene,
      renderer,
      camera,
      textures,
      rafId: null,
      playing: true,
      speed: 1,
      rotY,
      rotX
    };

    const tick = (now) => {
      if (!viewerState) return;
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      if (viewerState.playing) {
        phase = (phase + dt * 0.36 * viewerState.speed) % 1;
      }
      const res = applyExercisePose(rig, prop, rigId, phase);
      const badge = document.getElementById('ex3d-phase-badge');
      if (badge) badge.textContent = res.phaseLabel;
      const bar = document.getElementById('ex3d-progress-bar');
      if (bar) bar.style.width = `${Math.round(phase * 100)}%`;

      const camX = Math.sin(viewerState.rotY) * Math.cos(viewerState.rotX) * baseDist;
      const camY = targetY + Math.sin(viewerState.rotX) * baseDist + 0.16;
      const camZ = Math.cos(viewerState.rotY) * Math.cos(viewerState.rotX) * baseDist;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, targetY, 0);

      renderer.render(scene, camera);
      viewerState.rafId = requestAnimationFrame(tick);
    };
    viewerState.rafId = requestAnimationFrame(tick);
    return true;
  } catch (err) {
    return false;
  }
}
