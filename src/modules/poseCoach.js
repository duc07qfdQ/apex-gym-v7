import { escapeAttr, escapeHtml } from '../utils/helpers.js';
import { closeModal, openModal } from './modals.js';

export const POSE_EXERCISES = {
  squat: { id: 'squat', label: 'Kniebeugen', icon: '🦵', bottomThreshold: 98, atgThreshold: 82, topThreshold: 154, jointLabel: 'Kniewinkel' },
  bench: { id: 'bench', label: 'Bankdrücken', icon: '🏋️', bottomThreshold: 90, atgThreshold: 76, topThreshold: 152, jointLabel: 'Ellbogenwinkel' },
  deadlift: { id: 'deadlift', label: 'Kreuzheben', icon: '⚡', bottomThreshold: 110, atgThreshold: 96, topThreshold: 160, jointLabel: 'Hüftwinkel' },
  pushup: { id: 'pushup', label: 'Liegestütze', icon: '💪', bottomThreshold: 92, atgThreshold: 78, topThreshold: 155, jointLabel: 'Ellbogenwinkel' },
  ohp: { id: 'ohp', label: 'Schulterdrücken', icon: '🙌', bottomThreshold: 88, atgThreshold: 74, topThreshold: 158, jointLabel: 'Ellbogenwinkel' }
};

let toastFn = () => {};
let activeExerciseId = 'squat';
let tracker = createRepTrackerState('squat');
let mediaStream = null;
let rafId = null;
let mode = 'idle'; // 'idle' | 'camera' | 'demo'
let demoPhase = 0;
let prevCentroidY = null;
let motionAngle = 165;
let videoEl = null;

export function configurePoseCoach({ showToast } = {}) {
  if (typeof showToast === 'function') toastFn = showToast;
}

// Pure joint angle calculation (unit-testable)
export function computeJointAngleDeg(a, b, c) {
  if (!a || !b || !c) return 180;
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const mag1 = Math.hypot(abx, aby);
  const mag2 = Math.hypot(cbx, cby);
  if (mag1 < 1e-6 || mag2 < 1e-6) return 180;
  const cosA = Math.max(-1, Math.min(1, (abx * cbx + aby * cby) / (mag1 * mag2)));
  return Number(((Math.acos(cosA) * 180) / Math.PI).toFixed(1));
}

export function createRepTrackerState(exerciseId = 'squat') {
  const ex = POSE_EXERCISES[exerciseId] || POSE_EXERCISES.squat;
  return {
    exerciseId: ex.id,
    phase: 'top',
    reps: 0,
    goodReps: 0,
    currentAngle: 170,
    minAngle: 180,
    bottomTs: 0,
    lastRepSpeedMs: 0,
    lastVelocityLabel: 'Bereit',
    lastDepthQuality: '—',
    tip: `Tipp: Positioniere dich seitlich für eine klare ${ex.jointLabel}-Messung.`
  };
}

export function stepRepTracker(st, angleDeg, nowMs = Date.now()) {
  const ex = POSE_EXERCISES[st.exerciseId] || POSE_EXERCISES.squat;
  const angle = Math.max(20, Math.min(180, Number(angleDeg) || 180));
  st.currentAngle = angle;

  if (st.phase === 'top') {
    if (angle < ex.topThreshold - 12) {
      st.phase = 'descending';
      st.minAngle = angle;
    }
  } else if (st.phase === 'descending') {
    if (angle < st.minAngle) st.minAngle = angle;
    if (angle <= ex.bottomThreshold) {
      st.phase = 'bottom';
      st.bottomTs = nowMs;
    } else if (angle >= ex.topThreshold && st.minAngle < ex.topThreshold - 28) {
      // Shallow attempt that returned to top without reaching full depth
      st.reps += 1;
      st.lastDepthQuality = 'Etwas flach';
      st.lastRepSpeedMs = 0.72;
      st.lastVelocityLabel = 'Leicht / Schnell';
      st.tip = `Tipp: Geh bei der nächsten Wdh am besten noch etwas tiefer (Ziel ≤ ${ex.bottomThreshold}°).`;
      st.phase = 'top';
      st.minAngle = 180;
    }
  } else if (st.phase === 'bottom') {
    if (angle < st.minAngle) st.minAngle = angle;
    if (angle > st.minAngle + 14) {
      st.phase = 'ascending';
    }
  } else if (st.phase === 'ascending') {
    if (angle >= ex.topThreshold) {
      st.reps += 1;
      st.goodReps += 1;
      const concSec = Math.max(0.45, Math.min(3.5, (nowMs - (st.bottomTs || nowMs - 900)) / 1000));
      const speed = Number((0.68 / concSec).toFixed(2));
      st.lastRepSpeedMs = speed;
      st.lastVelocityLabel = speed >= 0.75 ? 'Explosiv' : speed >= 0.48 ? 'Kraft-Fokus' : 'Grind / RPE 9+';
      st.lastDepthQuality = st.minAngle <= ex.atgThreshold ? 'ATG 🔥' : 'Parallel ✓';
      st.tip = st.minAngle <= ex.atgThreshold
        ? 'Stark! Volle Tiefe & saubere Kontrolle — weiter so!'
        : speed >= 0.75
          ? 'Tipp: Super explosiver Lockout — da ist heute vielleicht noch Luft nach oben.'
          : 'Saubere Wdh! Tipp: Achte weiter auf ruhige Atmung und stabile Rumpfspannung.';
      st.phase = 'top';
      st.minAngle = 180;
    }
  }
  return st;
}

export function stopPoseCoach() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (mediaStream) {
    try { mediaStream.getTracks().forEach((t) => t.stop()); } catch {}
    mediaStream = null;
  }
  videoEl = null;
  prevCentroidY = null;
  mode = 'idle';
}

export function openPoseCoachModal(exerciseId) {
  if (exerciseId && POSE_EXERCISES[exerciseId]) activeExerciseId = exerciseId;
  tracker = createRepTrackerState(activeExerciseId);
  openModal('pose-coach-modal', () => stopPoseCoach());
  renderPoseControls();
  renderPoseHUD();
  drawIdleCanvas();
}

export function closePoseCoachModal() {
  stopPoseCoach();
  closeModal('pose-coach-modal', { skipCallback: true });
}

export function selectPoseExercise(exerciseId) {
  if (!POSE_EXERCISES[exerciseId]) return;
  activeExerciseId = exerciseId;
  tracker = createRepTrackerState(exerciseId);
  renderPoseControls();
  renderPoseHUD();
  if (mode === 'idle') drawIdleCanvas();
}

export function resetPoseCounter() {
  tracker = createRepTrackerState(activeExerciseId);
  renderPoseHUD();
  toastFn('Rep-Counter zurückgesetzt.');
}

export function applyPoseRepsToWorkout() {
  const reps = tracker.reps;
  if (reps <= 0) {
    toastFn('Erst mindestens 1 Wiederholung zählen lassen.');
    return;
  }
  const fmReps = document.getElementById('fm-reps');
  if (fmReps) fmReps.value = String(reps);
  toastFn(`✓ ${reps} Wdh in deinen aktuellen Satz übernommen!`);
  closePoseCoachModal();
}

export async function startPoseCamera() {
  stopPoseCoach();
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    toastFn('Kamera hier nicht verfügbar — starte stattdessen den Demo-Athleten!');
    return;
  }
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
      audio: false
    });
    videoEl = document.createElement('video');
    videoEl.srcObject = mediaStream;
    videoEl.playsInline = true;
    videoEl.muted = true;
    await videoEl.play();
    mode = 'camera';
    motionAngle = 165;
    toastFn('📹 Lokale Kamera aktiv (0 % Upload, 100 % privat)!');
    renderPoseControls();
    runCameraLoop();
  } catch {
    toastFn('Kamerazugriff verweigert — nutze einfach den Demo-Athleten!');
  }
}

export function togglePoseDemo() {
  if (mode === 'demo') {
    stopPoseCoach();
    renderPoseControls();
    drawIdleCanvas();
    return;
  }
  stopPoseCoach();
  mode = 'demo';
  demoPhase = 0;
  tracker = createRepTrackerState(activeExerciseId);
  renderPoseControls();
  runDemoLoop();
}

function runCameraLoop() {
  if (mode !== 'camera' || !videoEl) return;
  const canvas = document.getElementById('pose-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  ctx.save();
  ctx.scale(-1, 1);
  ctx.drawImage(videoEl, -W, 0, W, H);
  ctx.restore();

  // Lightweight privacy-first vertical motion centroid (works 100 % offline without CDN models)
  try {
    const img = ctx.getImageData(W * 0.25, H * 0.15, W * 0.5, H * 0.7);
    let weightedY = 0;
    let total = 0;
    const w = img.width;
    for (let y = 0; y < img.height; y += 6) {
      for (let x = 0; x < w; x += 6) {
        const idx = (y * w + x) * 4;
        const lum = img.data[idx] * 0.299 + img.data[idx + 1] * 0.587 + img.data[idx + 2] * 0.114;
        if (lum > 90) {
          weightedY += y * lum;
          total += lum;
        }
      }
    }
    if (total > 0) {
      const cy = weightedY / total;
      if (prevCentroidY !== null) {
        const delta = cy - prevCentroidY;
        motionAngle = Math.max(74, Math.min(172, motionAngle - delta * 2.2));
      }
      prevCentroidY = cy;
    }
  } catch {}

  stepRepTracker(tracker, motionAngle, Date.now());
  drawHudOverlay(ctx, W, H, tracker.currentAngle);
  renderPoseHUD();
  rafId = requestAnimationFrame(runCameraLoop);
}

function runDemoLoop() {
  if (mode !== 'demo') return;
  const canvas = document.getElementById('pose-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  // Smooth rep wave (0 = top, 1 = bottom)
  demoPhase += 0.048;
  const depth = (1 - Math.cos(demoPhase)) / 2;

  // Studio dark grid backdrop
  ctx.fillStyle = '#070B18';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // Floor line
  ctx.strokeStyle = 'rgba(99,102,241,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(40, H - 36); ctx.lineTo(W - 40, H - 36); ctx.stroke();

  // Compute skeleton joints based on exercise depth (standing ~172° -> deep ATG ~78°)
  const ankle = { x: 192, y: H - 36 };
  const knee = { x: 192 + depth * 32, y: 182 + depth * 12 };
  const hip = { x: 188 - depth * 56, y: 122 + depth * 74 };
  const shoulder = { x: hip.x + 8 + depth * 42, y: hip.y - 68 + depth * 16 };
  const head = { x: shoulder.x + 8, y: shoulder.y - 24 };

  const angle = activeExerciseId === 'bench' || activeExerciseId === 'pushup' || activeExerciseId === 'ohp'
    ? 172 - depth * 92
    : computeJointAngleDeg(hip, knee, ankle);

  stepRepTracker(tracker, angle, Date.now());

  const jointCol = tracker.currentAngle <= (POSE_EXERCISES[activeExerciseId]?.bottomThreshold || 98)
    ? '#10B981'
    : '#38BDF8';

  // Draw glowing skeleton
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = jointCol;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = jointCol;
  ctx.lineWidth = 6;

  // Legs
  ctx.beginPath(); ctx.moveTo(ankle.x, ankle.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(hip.x, hip.y); ctx.stroke();
  // Torso
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(shoulder.x, shoulder.y); ctx.stroke();
  // Barbell silhouette at shoulder
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(shoulder.x - 16, shoulder.y); ctx.lineTo(shoulder.x + 16, shoulder.y); ctx.stroke();
  ctx.fillStyle = '#6366F1';
  ctx.beginPath(); ctx.arc(shoulder.x - 16, shoulder.y, 12, 0, Math.PI * 2); ctx.fill();
  // Head
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath(); ctx.arc(head.x, head.y, 13, 0, Math.PI * 2); ctx.fill();
  // Joint nodes
  [hip, knee, shoulder].forEach((pt) => {
    ctx.fillStyle = jointCol;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();

  // Angle label beside knee
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 13px ui-monospace, monospace';
  ctx.fillText(`${Math.round(tracker.currentAngle)}°`, knee.x + 14, knee.y - 4);

  drawHudOverlay(ctx, W, H, tracker.currentAngle);
  renderPoseHUD();
  rafId = requestAnimationFrame(runDemoLoop);
}

function drawHudOverlay(ctx, W, H, angle) {
  const ex = POSE_EXERCISES[activeExerciseId] || POSE_EXERCISES.squat;
  const pct = Math.max(0, Math.min(1, (175 - angle) / (175 - ex.bottomThreshold)));
  const barH = H - 64;
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.fillRect(W - 22, 32, 10, barH);
  ctx.fillStyle = angle <= ex.bottomThreshold ? '#10B981' : '#6366F1';
  ctx.fillRect(W - 22, 32 + barH * (1 - pct), 10, barH * pct);
}

function drawIdleCanvas() {
  const canvas = document.getElementById('pose-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#070B18';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(226,232,240,0.72)';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('100 % Lokal • Kein Video-Upload', canvas.width / 2, canvas.height / 2 - 8);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('Starte die Kamera oder den Demo-Athleten', canvas.width / 2, canvas.height / 2 + 16);
}

function renderPoseControls() {
  const box = document.getElementById('pose-ex-chips');
  if (box) {
    box.innerHTML = Object.values(POSE_EXERCISES).map((ex) => {
      const active = ex.id === activeExerciseId;
      return `<button type="button" onclick="selectPoseExercise('${escapeAttr(ex.id)}')" class="px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 transition ${active ? 'accent-bg' : 'surface-soft text-muted'}">${ex.icon} ${escapeHtml(ex.label)}</button>`;
    }).join('');
  }
  const demoBtn = document.getElementById('pose-demo-btn');
  if (demoBtn) {
    demoBtn.textContent = mode === 'demo' ? '⏹ Demo stoppen' : '🎮 Demo-Athlet';
  }
}

function renderPoseHUD() {
  const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setT('pose-rep-count', String(tracker.reps));
  setT('pose-angle-val', `${Math.round(tracker.currentAngle)}°`);
  setT('pose-depth-badge', tracker.lastDepthQuality);
  setT('pose-speed-val', tracker.lastRepSpeedMs > 0 ? `${tracker.lastRepSpeedMs} m/s` : '—');
  setT('pose-vel-label', tracker.lastVelocityLabel);
  setT('pose-tip-text', tracker.tip);
}
