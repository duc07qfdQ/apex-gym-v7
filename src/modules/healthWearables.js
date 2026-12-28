import { ensureDayLog, persistStateOnly, saveState, state } from '../state/store.js';
import { escapeAttr, escapeHtml, formatLocalDateKey, getLastNDaysKeys, getTodayKey } from '../utils/helpers.js';
import { tr } from '../utils/i18nBridge.js';
import { openModal } from './modals.js';

let toastFn = () => {};
let onHealthChangedCb = () => {};

// Live BLE / Simulator sensor state
let bleDevice = null;
let bleCharacteristic = null;
let simTimer = null;
let simTick = 0;

const sensor = {
  connected: false,
  mode: 'idle', // 'idle' | 'ble' | 'sim'
  deviceName: '',
  bpm: 0,
  hrvMs: 0,
  batteryPct: null,
  contact: null,
  rrBuffer: [],
  samples: [] // last 40 BPM points
};

export function configureHealth({ showToast, onHealthChanged } = {}) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof onHealthChanged === 'function') onHealthChangedCb = onHealthChanged;
}

export function getLiveHrSnapshot() {
  return {
    connected: sensor.connected,
    mode: sensor.mode,
    deviceName: sensor.deviceName,
    bpm: sensor.bpm,
    hrvMs: sensor.hrvMs,
    batteryPct: sensor.batteryPct,
    zone: sensor.bpm > 0 ? getHeartRateZone(sensor.bpm, state.settings?.health?.maxHr || 190) : null
  };
}

// ==========================================
// 1. PURE BLE & HRV PARSERS (UNIT-TESTABLE)
// ==========================================
export function parseBleHeartRatePacket(dataView) {
  if (!dataView || dataView.byteLength < 2) return null;
  const flags = dataView.getUint8(0);
  const is16Bit = (flags & 0x01) !== 0;
  const contactSupported = (flags & 0x04) !== 0;
  const contactDetected = contactSupported ? (flags & 0x02) !== 0 : null;
  const hasEnergy = (flags & 0x08) !== 0;
  const hasRR = (flags & 0x10) !== 0;

  let offset = 1;
  let bpm = 0;
  if (is16Bit) {
    if (dataView.byteLength < offset + 2) return null;
    bpm = dataView.getUint16(offset, true);
    offset += 2;
  } else {
    bpm = dataView.getUint8(offset);
    offset += 1;
  }

  let energyKj = null;
  if (hasEnergy && dataView.byteLength >= offset + 2) {
    energyKj = dataView.getUint16(offset, true);
    offset += 2;
  }

  const rrIntervalsMs = [];
  if (hasRR) {
    while (offset + 1 < dataView.byteLength) {
      const rr1024 = dataView.getUint16(offset, true);
      const ms = Math.round((rr1024 / 1024) * 1000);
      if (ms >= 250 && ms <= 2500) rrIntervalsMs.push(ms);
      offset += 2;
    }
  }

  return { bpm, contactDetected, energyKj, rrIntervalsMs };
}

export function computeRmssdFromRR(rrMsArray = []) {
  const clean = (rrMsArray || []).map(Number).filter((v) => Number.isFinite(v) && v >= 250 && v <= 2500);
  if (clean.length < 3) return 0;
  let sumSq = 0;
  let count = 0;
  for (let i = 1; i < clean.length; i++) {
    const diff = clean[i] - clean[i - 1];
    sumSq += diff * diff;
    count++;
  }
  if (!count) return 0;
  return Math.max(5, Math.min(200, Math.round(Math.sqrt(sumSq / count))));
}

export function getHeartRateZone(bpm, maxHr = 190) {
  const max = Math.max(120, Math.min(220, Number(maxHr) || 190));
  const pct = Math.max(0, Math.min(100, Math.round((Number(bpm) / max) * 100)));
  if (pct < 60) return { zone: 1, label: 'Z1 Recovery', color: '#38BDF8', pct };
  if (pct < 70) return { zone: 2, label: 'Z2 Fatburn', color: '#10B981', pct };
  if (pct < 80) return { zone: 3, label: 'Z3 Aerobic', color: '#FACC15', pct };
  if (pct < 90) return { zone: 4, label: 'Z4 Pump', color: '#F97316', pct };
  return { zone: 5, label: 'Z5 Max PR', color: '#F43F5E', pct };
}

// ==========================================
// 2. UNIVERSAL HEALTH & ACTIVITY IMPORTERS
// ==========================================
function extractDatePart(str) {
  const m = String(str || '').match(/(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

export function parseAppleHealthXml(xmlText = '') {
  const text = String(xmlText || '');
  const stepsByDay = {};
  const weightByDay = {};
  const hrValues = [];
  const hrvValues = [];
  const sleepByDay = {};

  const recRe = /<Record\s+([^>]+?)\/?\s*>/g;
  const attrVal = (attrs, name) => {
    const m = attrs.match(new RegExp(`${name}="([^"]+)"`));
    return m ? m[1] : '';
  };

  let m;
  let count = 0;
  while ((m = recRe.exec(text)) !== null && count < 150000) {
    count++;
    const attrs = m[1];
    const type = attrVal(attrs, 'type');
    const dateKey = extractDatePart(attrVal(attrs, 'startDate'));
    if (!dateKey) continue;
    const rawVal = attrVal(attrs, 'value');
    const unit = attrVal(attrs, 'unit').toLowerCase();

    if (type.includes('StepCount')) {
      const n = Number(rawVal) || 0;
      if (n > 0) stepsByDay[dateKey] = Math.round((stepsByDay[dateKey] || 0) + n);
    } else if (type.includes('BodyMass')) {
      let w = Number(rawVal) || 0;
      if (unit === 'lb' || unit === 'lbs') w *= 0.45359237;
      if (w >= 30 && w <= 250) weightByDay[dateKey] = Number(w.toFixed(1));
    } else if (type.includes('RestingHeartRate') || type.endsWith('HeartRate')) {
      const hr = Number(rawVal) || 0;
      if (hr >= 35 && hr <= 220) hrValues.push(hr);
    } else if (type.includes('HeartRateVariabilitySDNN')) {
      const hrv = Number(rawVal) || 0;
      if (hrv >= 10 && hrv <= 220) hrvValues.push(hrv);
    } else if (type.includes('SleepAnalysis') && /Asleep|Core|Deep|REM/i.test(rawVal)) {
      const s = Date.parse(attrVal(attrs, 'startDate').replace(' ', 'T'));
      const e = Date.parse(attrVal(attrs, 'endDate').replace(' ', 'T'));
      if (Number.isFinite(s) && Number.isFinite(e) && e > s) {
        sleepByDay[dateKey] = Number(((sleepByDay[dateKey] || 0) + (e - s) / 3600000).toFixed(2));
      }
    }
  }

  const sleepVals = Object.values(sleepByDay).filter((h) => h >= 2 && h <= 14);
  const weightEntries = Object.entries(weightByDay)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-60)
    .map(([date, w]) => ({ date, w }));

  return {
    stepsByDay,
    stepsDays: Object.keys(stepsByDay).length,
    weightEntries,
    avgHr: hrValues.length ? Math.round(hrValues.slice(-50).reduce((a, b) => a + b, 0) / Math.min(50, hrValues.length)) : null,
    latestHrv: hrvValues.length ? Math.round(hrvValues[hrvValues.length - 1]) : null,
    latestSleepHrs: sleepVals.length ? Number(sleepVals[sleepVals.length - 1].toFixed(1)) : null
  };
}

export function parseGoogleHealthData(rawText = '', filename = '') {
  const txt = String(rawText || '').trim();
  const stepsByDay = {};
  const weightEntries = [];
  const hrValues = [];
  let latestHrv = null;
  let latestSleepHrs = null;

  if (txt.startsWith('{') || txt.startsWith('[') || /\.json$/i.test(filename)) {
    const parsed = JSON.parse(txt);
    const rows = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.data)
        ? parsed.data
        : Array.isArray(parsed.bucket)
          ? parsed.bucket
          : [parsed];
    for (const r of rows) {
      const dateKey = extractDatePart(r.date || r.day || r.startTime || r.startDate || getTodayKey());
      const steps = Number(r.steps ?? r.stepCount ?? r.StepCount);
      if (Number.isFinite(steps) && steps > 0) stepsByDay[dateKey] = Math.round(steps);
      const w = Number(r.weight ?? r.weightKg ?? r.bodyMass);
      if (Number.isFinite(w) && w >= 30 && w <= 250) weightEntries.push({ date: dateKey, w: Number(w.toFixed(1)) });
      const hr = Number(r.restingHr ?? r.heartRate ?? r.hr);
      if (Number.isFinite(hr) && hr >= 35 && hr <= 220) hrValues.push(hr);
      const hrv = Number(r.hrv ?? r.hrvMs);
      if (Number.isFinite(hrv) && hrv >= 10 && hrv <= 220) latestHrv = Math.round(hrv);
      const slp = Number(r.sleepHours ?? r.sleep);
      if (Number.isFinite(slp) && slp >= 2 && slp <= 16) latestSleepHrs = Number(slp.toFixed(1));
    }
  } else {
    // CSV parser (Date,Steps,Weight,HeartRate,Sleep,HRV)
    const lines = txt.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length >= 2) {
      const delim = lines[0].includes(';') ? ';' : ',';
      const headers = lines[0].split(delim).map((h) => h.trim().toLowerCase());
      const col = (...names) => headers.findIndex((h) => names.some((n) => h.includes(n)));
      const iDate = col('date', 'datum', 'day', 'tag');
      const iSteps = col('step', 'schritt');
      const iWeight = col('weight', 'gewicht', 'kg');
      const iHr = col('heart', 'puls', 'hr', 'bpm');
      const iSleep = col('sleep', 'schlaf');
      const iHrv = col('hrv', 'rmssd');
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(delim).map((c) => c.trim().replace(/^"|"$/g, ''));
        const dateKey = extractDatePart(iDate >= 0 ? parts[iDate] : '') || getTodayKey();
        if (iSteps >= 0) {
          const st = Number(parts[iSteps]);
          if (Number.isFinite(st) && st > 0) stepsByDay[dateKey] = Math.round(st);
        }
        if (iWeight >= 0) {
          const w = Number(String(parts[iWeight]).replace(',', '.'));
          if (Number.isFinite(w) && w >= 30 && w <= 250) weightEntries.push({ date: dateKey, w: Number(w.toFixed(1)) });
        }
        if (iHr >= 0) {
          const hr = Number(parts[iHr]);
          if (Number.isFinite(hr) && hr >= 35 && hr <= 220) hrValues.push(hr);
        }
        if (iSleep >= 0) {
          const slp = Number(String(parts[iSleep]).replace(',', '.'));
          if (Number.isFinite(slp) && slp >= 2 && slp <= 16) latestSleepHrs = Number(slp.toFixed(1));
        }
        if (iHrv >= 0) {
          const hrv = Number(parts[iHrv]);
          if (Number.isFinite(hrv) && hrv >= 10 && hrv <= 220) latestHrv = Math.round(hrv);
        }
      }
    }
  }

  return {
    stepsByDay,
    stepsDays: Object.keys(stepsByDay).length,
    weightEntries: weightEntries.sort((a, b) => a.date.localeCompare(b.date)).slice(-60),
    avgHr: hrValues.length ? Math.round(hrValues.reduce((a, b) => a + b, 0) / hrValues.length) : null,
    latestHrv,
    latestSleepHrs
  };
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function parseGpxOrTcxActivity(xmlText = '', filename = 'activity.gpx') {
  const text = String(xmlText || '');
  const isTcx = /\.tcx$/i.test(filename) || /<TrainingCenterDatabase/i.test(text);
  const nameMatch = text.match(/<name>([^<]+)<\/name>/i);
  const hrMatches = [...text.matchAll(/<(?:gpxtpx:|ns3:)?hr>(\d+)<\/(?:gpxtpx:|ns3:)?hr>/gi)].map((m) => Number(m[1]));
  const tcxHrMatches = [...text.matchAll(/<HeartRateBpm>\s*<Value>(\d+)<\/Value>/gi)].map((m) => Number(m[1]));
  const allHrs = [...hrMatches, ...tcxHrMatches].filter((n) => n >= 40 && n <= 225);

  const times = [...text.matchAll(/<(?:time|Time)>([^<]+)<\/(?:time|Time)>/g)]
    .map((m) => Date.parse(m[1]))
    .filter((t) => Number.isFinite(t));

  let distanceKm = 0;
  let elevationM = 0;

  if (isTcx) {
    const dists = [...text.matchAll(/<DistanceMeters>([\d.]+)<\/DistanceMeters>/gi)].map((m) => Number(m[1]));
    if (dists.length) distanceKm = Math.max(...dists) / 1000;
  } else {
    const pts = [...text.matchAll(/<trkpt[^>]*lat="([-\d.]+)"[^>]*lon="([-\d.]+)"[^>]*>([\s\S]*?)<\/trkpt>/gi)];
    let prev = null;
    for (const p of pts) {
      const lat = Number(p[1]);
      const lon = Number(p[2]);
      const eleM = p[3].match(/<ele>([-\d.]+)<\/ele>/i);
      const ele = eleM ? Number(eleM[1]) : null;
      if (prev) {
        distanceKm += haversineKm(prev.lat, prev.lon, lat, lon);
        if (ele !== null && prev.ele !== null && ele > prev.ele) elevationM += ele - prev.ele;
      }
      prev = { lat, lon, ele };
    }
  }

  const durationMin = times.length >= 2
    ? Math.max(1, Math.round((times[times.length - 1] - times[0]) / 60000))
    : Math.max(10, Math.round(distanceKm * 6));
  const date = times.length ? formatLocalDateKey(new Date(times[0])) : getTodayKey();
  const avgHr = allHrs.length ? Math.round(allHrs.reduce((a, b) => a + b, 0) / allHrs.length) : null;
  const maxHr = allHrs.length ? Math.max(...allHrs) : null;
  const kcal = Math.round(Math.max(distanceKm * 65, durationMin * (avgHr ? Math.max(6, avgHr * 0.08) : 7.5)));

  return {
    name: nameMatch ? nameMatch[1].trim() : isTcx ? 'TCX Cardio Activity' : 'GPX Run / Cardio',
    date,
    durationMin,
    distanceKm: Number(distanceKm.toFixed(2)),
    elevationM: Math.round(elevationM),
    avgHr,
    maxHr,
    kcal
  };
}

// ==========================================
// 3. LIVE BLE HEART RATE & SIMULATOR
// ==========================================
function pushLiveHrSample(bpm, rrIntervalsMs = []) {
  const cleanBpm = Math.max(35, Math.min(225, Math.round(Number(bpm) || 0)));
  if (!cleanBpm) return;
  sensor.bpm = cleanBpm;
  sensor.samples.push(cleanBpm);
  if (sensor.samples.length > 40) sensor.samples.shift();

  if (rrIntervalsMs.length) {
    sensor.rrBuffer.push(...rrIntervalsMs);
    if (sensor.rrBuffer.length > 24) sensor.rrBuffer.splice(0, sensor.rrBuffer.length - 24);
    const rmssd = computeRmssdFromRR(sensor.rrBuffer);
    if (rmssd > 0) sensor.hrvMs = rmssd;
  }

  if (!state.healthMetrics) state.healthMetrics = { restingHr: null, hrvMs: null, sleepHours: null, lastSyncAt: null, source: '', hrHistory: [] };
  if (sensor.hrvMs > 0) state.healthMetrics.hrvMs = sensor.hrvMs;
  state.healthMetrics.hrHistory = sensor.samples.slice(-30);
  renderHealthHubUI();
  renderFocusHrPill();
  renderBodyHealthCard();
}

export async function connectBleHeartRate() {
  if (typeof navigator === 'undefined' || !navigator.bluetooth?.requestDevice) {
    toastFn('Web Bluetooth hier nicht verfügbar (nutze Chrome/Edge Desktop oder Android). Starte den Live-Simulator!');
    return;
  }
  stopHrSimulatorOnly();
  try {
    const device = await navigator.bluetooth.requestDevice({
      filters: [{ services: ['heart_rate'] }],
      optionalServices: ['battery_service']
    });
    bleDevice = device;
    device.addEventListener('gattserverdisconnected', () => {
      sensor.connected = false;
      sensor.mode = 'idle';
      sensor.deviceName = '';
      renderHealthHubUI();
      renderFocusHrPill();
      toastFn('Pulsgurt getrennt.');
    });
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService('heart_rate');
    bleCharacteristic = await service.getCharacteristic('heart_rate_measurement');
    await bleCharacteristic.startNotifications();
    bleCharacteristic.addEventListener('characteristicvaluechanged', (ev) => {
      const parsed = parseBleHeartRatePacket(ev.target.value);
      if (!parsed) return;
      sensor.contact = parsed.contactDetected;
      pushLiveHrSample(parsed.bpm, parsed.rrIntervalsMs);
    });

    try {
      const batSrv = await server.getPrimaryService('battery_service');
      const batChar = await batSrv.getCharacteristic('battery_level');
      const batVal = await batChar.readValue();
      sensor.batteryPct = batVal.getUint8(0);
    } catch {}

    sensor.connected = true;
    sensor.mode = 'ble';
    sensor.deviceName = device.name || 'BLE HR Monitor';
    if (!state.healthMetrics) state.healthMetrics = {};
    state.healthMetrics.source = sensor.deviceName;
    state.healthMetrics.lastSyncAt = Date.now();
    persistStateOnly();
    renderHealthHubUI();
    renderFocusHrPill();
    toastFn(`🔵 Verbunden: ${sensor.deviceName}`);
  } catch (err) {
    if (err?.name !== 'NotFoundError') {
      toastFn(`BLE-Fehler: ${err?.message || err}`);
    }
  }
}

function stopHrSimulatorOnly() {
  if (simTimer) {
    clearInterval(simTimer);
    simTimer = null;
  }
}

export function disconnectBleHeartRate() {
  stopHrSimulatorOnly();
  try { bleDevice?.gatt?.disconnect?.(); } catch {}
  bleDevice = null;
  bleCharacteristic = null;
  sensor.connected = false;
  sensor.mode = 'idle';
  sensor.deviceName = '';
  sensor.bpm = 0;
  sensor.batteryPct = null;
  renderHealthHubUI();
  renderFocusHrPill();
  renderBodyHealthCard();
}

export function toggleHrSimulator() {
  if (sensor.mode === 'sim') {
    disconnectBleHeartRate();
    toastFn('HR-Simulator gestoppt.');
    return;
  }
  if (sensor.mode === 'ble') disconnectBleHeartRate();
  sensor.connected = true;
  sensor.mode = 'sim';
  sensor.deviceName = 'Gym-Sim Sensor';
  sensor.batteryPct = 94;
  sensor.rrBuffer = [];
  simTick = 0;

  const tick = () => {
    const wave = Math.sin(simTick * 0.42);
    const base = wave > 0 ? 136 + wave * 34 : 122 + wave * 18;
    const bpm = Math.round(base + (Math.random() * 4 - 2));
    const avgRR = 60000 / Math.max(45, bpm);
    const rr = [
      Math.round(avgRR + (Math.random() * 46 - 23)),
      Math.round(avgRR + (Math.random() * 52 - 26))
    ];
    pushLiveHrSample(bpm, rr);
    simTick++;
  };
  tick();
  simTimer = setInterval(tick, 1400);
  toastFn('🎮 Live-Herzfrequenz-Simulator aktiv!');
}

export function setMaxHrSetting(val) {
  if (!state.settings) state.settings = {};
  if (!state.settings.health) state.settings.health = { maxHr: 190, showHrInFocus: true };
  state.settings.health.maxHr = Math.max(120, Math.min(220, Math.round(Number(val) || 190)));
  persistStateOnly();
  renderHealthHubUI();
  renderFocusHrPill();
}

export function toggleHealthHrInFocus(checked) {
  if (!state.settings) state.settings = {};
  if (!state.settings.health) state.settings.health = { maxHr: 190, showHrInFocus: true };
  state.settings.health.showHrInFocus = Boolean(checked);
  persistStateOnly();
  renderFocusHrPill();
}

// ==========================================
// 4. MERGE HEALTH DATA INTO APP STATE
// ==========================================
function mergeImportedHealth(parsed, sourceName) {
  let stepDays = 0;
  Object.entries(parsed.stepsByDay || {}).forEach(([dateKey, steps]) => {
    const log = ensureDayLog(dateKey);
    if (steps > (Number(log.steps) || 0)) {
      log.steps = steps;
      stepDays++;
    }
  });
  let addedWeights = 0;
  if (!Array.isArray(state.weightEntries)) state.weightEntries = [];
  (parsed.weightEntries || []).forEach((entry) => {
    const idx = state.weightEntries.findIndex((x) => x.date === entry.date);
    if (idx >= 0) state.weightEntries[idx] = entry;
    else { state.weightEntries.push(entry); addedWeights++; }
  });
  state.weightEntries.sort((a, b) => a.date.localeCompare(b.date));
  if (state.weightEntries.length >= 2) {
    state.weightLogs = state.weightEntries.slice(-20).map((e) => e.w);
  }
  if (!state.healthMetrics) state.healthMetrics = {};
  if (parsed.avgHr) state.healthMetrics.restingHr = parsed.avgHr;
  if (parsed.latestHrv) state.healthMetrics.hrvMs = parsed.latestHrv;
  if (parsed.latestSleepHrs) {
    state.healthMetrics.sleepHours = parsed.latestSleepHrs;
    if (state.readiness) {
      state.readiness.sleep = Math.max(1, Math.min(10, Math.round(parsed.latestSleepHrs * 1.15)));
    }
  }
  state.healthMetrics.lastSyncAt = Date.now();
  state.healthMetrics.source = sourceName;
  saveState();
  onHealthChangedCb();
  return { stepDays, addedWeights };
}

export function handleHealthFileImport(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const content = String(reader.result || '');
      const name = file.name || 'health';
      if (/\.(gpx|tcx)$/i.test(name)) {
        const act = parseGpxOrTcxActivity(content, name);
        if (!Array.isArray(state.workoutHistory)) state.workoutHistory = [];
        state.workoutHistory.unshift({
          id: `cardio_${Date.now()}`,
          date: act.date,
          ts: Date.now(),
          name: `🏃 ${act.name} (${act.distanceKm} km)`,
          durationMin: act.durationMin,
          volume: Math.round(act.distanceKm * 100),
          kcal: act.kcal,
          prCount: 0,
          exercises: [
            { name: `${act.distanceKm} km • ${act.elevationM} hm${act.avgHr ? ` • Ø ${act.avgHr} BPM` : ''}`, group: 'Quadrizeps', mode: 'time', sets: [{ w: act.distanceKm, r: act.durationMin * 60, type: 'N', mode: 'time' }] }
          ]
        });
        if (act.avgHr) {
          if (!state.healthMetrics) state.healthMetrics = {};
          state.healthMetrics.source = name;
          state.healthMetrics.lastSyncAt = Date.now();
        }
        saveState();
        onHealthChangedCb();
        toastFn(`🏃 Aktivität importiert: ${act.distanceKm} km, ${act.durationMin} Min, ~${act.kcal} kcal!`);
      } else if (/\.xml$/i.test(name)) {
        const parsed = parseAppleHealthXml(content);
        const res = mergeImportedHealth(parsed, 'Apple Health XML');
        toastFn(`🍎 Apple Health: ${res.stepDays} Schritt-Tage & ${res.addedWeights} Gewichte importiert!`);
      } else {
        const parsed = parseGoogleHealthData(content, name);
        const res = mergeImportedHealth(parsed, 'Google Health / CSV');
        toastFn(`📊 Importiert: ${res.stepDays} Schritt-Tage & ${res.addedWeights} Gewichte!`);
      }
      renderHealthHubUI();
      renderBodyHealthCard();
    } catch (err) {
      toastFn(`Import-Fehler: ${err?.message || err}`);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

export function importDemoHealthData() {
  const keys = getLastNDaysKeys(getTodayKey(), 14);
  const stepsByDay = {};
  const weightEntries = [];
  const startW = Number(state.weightLogs?.[state.weightLogs.length - 1]) || 78.4;
  keys.forEach((k, i) => {
    stepsByDay[k] = 7400 + Math.round(Math.sin(i * 0.9) * 2100 + 2000);
    weightEntries.push({ date: k, w: Number((startW - i * 0.08 + (i % 3 === 0 ? 0.1 : -0.05)).toFixed(1)) });
  });
  mergeImportedHealth(
    { stepsByDay, weightEntries, avgHr: 56, latestHrv: 68, latestSleepHrs: 7.8 },
    'Demo Health Sync'
  );
  renderHealthHubUI();
  renderBodyHealthCard();
  toastFn('⚡ 14-Tage Wearable-Demo (Schritte, Gewicht, HRV & Schlaf) synchronisiert!');
}

// ==========================================
// 5. STUDIO UI RENDERERS
// ==========================================
export function openHealthHubModal() {
  openModal('health-hub-modal');
  renderHealthHubUI();
}

export function renderFocusHrPill() {
  const el = document.getElementById('fm-hr-pill');
  if (!el) return;
  const show = state.settings?.health?.showHrInFocus !== false && sensor.connected && sensor.bpm > 0;
  el.classList.toggle('hidden', !show);
  if (!show) return;
  const z = getHeartRateZone(sensor.bpm, state.settings?.health?.maxHr || 190);
  el.style.borderColor = `${z.color}88`;
  el.style.color = z.color;
  el.innerHTML = `<span class="hr-pulse-dot" style="background:${z.color}"></span><span>${sensor.bpm} BPM • Z${z.zone}</span>`;
}

export function renderBodyHealthCard() {
  const box = document.getElementById('body-health-card');
  if (!box) return;
  const hm = state.healthMetrics || {};
  const maxHr = state.settings?.health?.maxHr || 190;
  const liveTxt = sensor.connected && sensor.bpm > 0
    ? `${sensor.bpm} BPM (Z${getHeartRateZone(sensor.bpm, maxHr).zone})`
    : hm.restingHr ? `${hm.restingHr} BPM Ruhe` : 'Nicht verbunden';
  box.innerHTML = `<div class="flex items-center justify-between gap-2">
    <div class="min-w-0">
      <div class="text-[10px] font-bold uppercase tracking-wider text-muted">Web Bluetooth • Apple / Google / GPX</div>
      <h3 class="text-sm font-black truncate">${escapeHtml(tr('train.healthTitle', '❤️ Wearables & Health Hub'))}</h3>
    </div>
    <button type="button" onclick="openHealthHubModal()" class="px-3 py-1.5 rounded-full accent-bg text-[10px] font-black shrink-0">Öffnen</button>
  </div>
  <div class="grid grid-cols-3 gap-1.5 text-center text-[10px]">
    <div class="surface-soft p-2 rounded-2xl"><div class="text-muted font-bold">Puls</div><div class="font-mono font-black mt-0.5 truncate">${escapeHtml(liveTxt)}</div></div>
    <div class="surface-soft p-2 rounded-2xl"><div class="text-muted font-bold">${escapeHtml(tr('health.hrv', 'HRV'))}</div><div class="font-mono font-black mt-0.5">${hm.hrvMs ? `${hm.hrvMs} ms` : '—'}</div></div>
    <div class="surface-soft p-2 rounded-2xl"><div class="text-muted font-bold">${escapeHtml(tr('health.sleep', 'Schlaf'))}</div><div class="font-mono font-black mt-0.5">${hm.sleepHours ? `${hm.sleepHours} h` : '—'}</div></div>
  </div>`;
}

export function renderHealthHubUI() {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  const maxHr = state.settings?.health?.maxHr || 190;
  const maxHrIn = document.getElementById('hh-max-hr');
  if (maxHrIn && document.activeElement !== maxHrIn) maxHrIn.value = String(maxHr);
  const showChk = document.getElementById('fmod-hrMonitor');
  if (showChk) showChk.checked = state.settings?.health?.showHrInFocus !== false;

  const bpmEl = document.getElementById('hh-live-bpm');
  const zoneEl = document.getElementById('hh-live-zone');
  const statusEl = document.getElementById('hh-ble-status');
  const barEl = document.getElementById('hh-zone-bar');
  const sparkEl = document.getElementById('hh-sparkline');
  const simBtn = document.getElementById('hh-sim-btn');

  if (bpmEl) bpmEl.textContent = sensor.bpm > 0 ? String(sensor.bpm) : '—';
  if (simBtn) {
    simBtn.textContent = sensor.mode === 'sim' ? '⏹ Simulator stoppen' : tr('health.simHr', '🎮 Live-HR Simulator');
  }

  if (sensor.bpm > 0) {
    const z = getHeartRateZone(sensor.bpm, maxHr);
    if (zoneEl) {
      zoneEl.textContent = `${z.label} (${z.pct}%)`;
      zoneEl.style.color = z.color;
    }
    if (barEl) {
      barEl.style.width = `${z.pct}%`;
      barEl.style.background = z.color;
    }
  } else {
    if (zoneEl) { zoneEl.textContent = 'Bereit'; zoneEl.style.color = ''; }
    if (barEl) barEl.style.width = '0%';
  }

  if (statusEl) {
    if (sensor.connected) {
      const bat = sensor.batteryPct !== null ? ` • 🔋 ${sensor.batteryPct}%` : '';
      statusEl.textContent = `${sensor.mode === 'ble' ? '🔵 BLE' : '🎮 SIM'}: ${sensor.deviceName}${bat}`;
    } else {
      const hm = state.healthMetrics || {};
      statusEl.textContent = hm.source ? `Letzter Sync: ${hm.source}` : 'Kein Sensor gekoppelt';
    }
  }

  if (sparkEl) {
    const pts = sensor.samples.length ? sensor.samples : (state.healthMetrics?.hrHistory || []);
    if (pts.length >= 2) {
      const min = Math.min(...pts) - 5;
      const max = Math.max(...pts) + 5;
      const span = Math.max(10, max - min);
      const poly = pts.map((v, i) => {
        const x = (i / (pts.length - 1)) * 260;
        const y = 44 - ((v - min) / span) * 38;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      const zCol = sensor.bpm > 0 ? getHeartRateZone(sensor.bpm, maxHr).color : '#F43F5E';
      sparkEl.innerHTML = `<svg viewBox="0 0 260 50" class="w-full h-12">
        <polyline fill="none" stroke="${zCol}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />
      </svg>`;
    } else {
      sparkEl.innerHTML = `<div class="text-[10px] text-muted text-center py-3">Verbinde Pulsgurt oder starte den Simulator für die Live-Pulskurve.</div>`;
    }
  }

  const hm = state.healthMetrics || {};
  const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setT('hh-resting-hr', hm.restingHr ? `${hm.restingHr} BPM` : '—');
  setT('hh-hrv-val', hm.hrvMs ? `${hm.hrvMs} ms` : '—');
  setT('hh-sleep-val', hm.sleepHours ? `${hm.sleepHours} h` : '—');
}
