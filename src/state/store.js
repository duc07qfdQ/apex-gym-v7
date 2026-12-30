import { PRESET_PLANS } from '../data/catalog.js';
import { getTodayKey } from '../utils/helpers.js';
import { mirrorStateToVault } from '../utils/storageVault.js';

export const STORAGE_KEY = 'apex_gym_complete_single_v1';
export const INTEGRATIONS_KEY = 'apex_gym_integrations_v1';
export const RECOVERY_HOURS = 72;

export const DEFAULT_THEME_SETTINGS = {
  preset: 'obsidian', // 'obsidian' | 'gold' | 'crimson' | 'emerald' | 'custom'
  customBg: '#060812',
  customAccent: '#6366F1',
  oledDepth: 55,      // 0..100 (higher blends background toward pure #000000)
  cardContrast: 74,   // 40..100 (glass opacity & luminous rim border contrast)
  glowIntensity: 72,  // 0..100 (Story-Card radial studio spotlight halo)
  studioGrid: true    // Story-Card subtle 48px background grid texture
};

export const DEFAULT_FOCUS_MODULES = {
  musicWidget: false,
  ghostRace: false,
  tempoCoach: false,
  voiceBtn: false,
  progression: true,
  liveKcal: true,
  audioDuckOnRest: true,
  autoStartRest: true
};

const VALID_LANGS = ['de', 'en', 'es', 'fr'];
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function normalizeThemeSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const validPresets = ['obsidian', 'gold', 'crimson', 'emerald', 'custom'];
  const preset = validPresets.includes(src.preset) ? src.preset : DEFAULT_THEME_SETTINGS.preset;
  return {
    preset,
    customBg: HEX_COLOR_RE.test(String(src.customBg || '')) ? String(src.customBg) : DEFAULT_THEME_SETTINGS.customBg,
    customAccent: HEX_COLOR_RE.test(String(src.customAccent || '')) ? String(src.customAccent) : DEFAULT_THEME_SETTINGS.customAccent,
    oledDepth: Math.round(clampNum(src.oledDepth, 0, 100, DEFAULT_THEME_SETTINGS.oledDepth)),
    cardContrast: Math.round(clampNum(src.cardContrast, 40, 100, DEFAULT_THEME_SETTINGS.cardContrast)),
    glowIntensity: Math.round(clampNum(src.glowIntensity, 0, 100, DEFAULT_THEME_SETTINGS.glowIntensity)),
    studioGrid: typeof src.studioGrid === 'boolean' ? src.studioGrid : DEFAULT_THEME_SETTINGS.studioGrid
  };
}

function normalizeFocusModules(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  Object.keys(DEFAULT_FOCUS_MODULES).forEach((k) => {
    out[k] = typeof src[k] === 'boolean' ? src[k] : DEFAULT_FOCUS_MODULES[k];
  });
  return out;
}

const HOUR_MS = 3600000;

function createDemoMuscleLog(now = Date.now()) {
  return [
    { muscle: 'Brust', sets: 7, ts: now - 4 * HOUR_MS },
    { muscle: 'Vordere Schulter', sets: 4, ts: now - 10 * HOUR_MS },
    { muscle: 'Lat / Rücken', sets: 5, ts: now - 26 * HOUR_MS },
    { muscle: 'Bizeps', sets: 3, ts: now - 26 * HOUR_MS },
    { muscle: 'Core / Bauch', sets: 2, ts: now - 48 * HOUR_MS },
    { muscle: 'Quadrizeps', sets: 6, ts: now - 18 * HOUR_MS },
    { muscle: 'Waden', sets: 2, ts: now - 36 * HOUR_MS }
  ];
}

export function createDefaultState() {
  return {
    darkMode: true,
    profile: {
      name: 'Du',
      onboarded: false,
      goal: 'maintain',
      level: 'intermediate',
      trainingDays: 4,
      plan: 'pro',
      targetWeight: null
    },
    healthMetrics: {
      restingHr: null,
      hrvMs: null,
      sleepHours: null,
      lastSyncAt: null,
      source: '',
      hrHistory: []
    },
    streak: 1,
    lastWorkoutDate: null,
    totalWorkouts: 0,
    totalVolume: 0,
    flappyHighScore: 0,
    shakes: 0,
    templates: [
      {
        id: 't1',
        name: 'Push Day (Basis)',
        exercises: JSON.parse(JSON.stringify(PRESET_PLANS[0].exercises))
      }
    ],
    dailyLogs: {},
    shoppingList: [],
    savedMeals: [],
    weeklyMealPlan: null,
    stepGoal: 8000,
    weightEntries: [],
    mesocycle: null,
    weightLogs: [78.8, 78.4, 78.0, 77.6],
    volumeLogs: [1200, 1550, 1800, 2150],
    workoutHistory: [],
    exercisePRs: {},
    exerciseNotes: {},
    exerciseRestSec: {},
    muscleLog: createDemoMuscleLog(),
    favoriteFoodIds: [],
    recentFoodIds: [],
    customFoods: [],
    barcodeHistory: [],
    socialProfile: {
      handle: '@apex_athlete',
      displayName: '',
      bio: 'Krafttraining, gute Musik & konstante Progression 💪',
      gym: 'Mein Gym',
      avatarDataUrl: '',
      palette: ['#6366F1', '#38BDF8', '#EC4899'],
      mbti: '',
      mbtiArchetype: '',
      gymVibe: 'push_hard',
      split: 'Push/Pull/Legs',
      interests: ['Musik', 'Kaffee', 'Reisen'],
      topExercises: ['Bankdrücken', 'Kniebeugen', 'Klimmzüge'],
      posts: [
        { icon: '🏋️', title: 'Push Session', caption: 'Fokus auf saubere Technik & konstante Progression!' },
        { icon: '🧬', title: '3D Anatomie', caption: '72h Muskel-Regeneration immer im Blick.' },
        { icon: '☕', title: 'Post-Workout', caption: 'Shake & Kaffee nach einer starken Einheit.' }
      ],
      quizCompleted: false
    },
    fastingStart: null,
    readiness: { sleep: 8, energy: 8, fresh: 8 },
    bodyStats: { gender: 'm', height: 180, neck: 39, waist: 84, hip: 96, bicep: 36, chest: 100 },
    bodyHistory: [],
    quests: {
      xp: 0,
      claimedDaily: {},
      claimedWeekly: {}
    },
    reminders: {
      enabled: false,
      waterIntervalMin: 120,
      creatineTime: '09:00',
      streakAlertTime: '19:00',
      lastFired: {}
    },
    nutritionGoals: {
      kcal: 2400,
      p: 160,
      c: 260,
      fat: 75,
      water: 2500,
      goalMode: 'maintain',
      activity: 1.55,
      includeBurnedKcal: false,
      carbCycling: false,
      trainingDayBonusKcal: 250,
      trainingDayBonusCarbs: 55
    },
    arcadeShop: {
      ownedSkins: ['neon'],
      equippedSkin: 'neon',
      ownedArenas: ['studio'],
      equippedArena: 'studio'
    },
    settings: {
      haptics: true,
      wakeLock: true,
      barbellWeight: 20,
      weeklyGoalWorkouts: 4,
      bodyType: 'm',
      weightUnit: 'kg',
      uiMode: 'simple',
      lang: 'de',
      theme: { ...DEFAULT_THEME_SETTINGS },
      focusModules: { ...DEFAULT_FOCUS_MODULES },
      lockScreenWidget: true,
      health: { maxHr: 190, showHrInFocus: true },
      lastBackupAt: 0
    },
    matches: [],
    challenges: [],
    life: { v: 1, onboarded: false, baselineMin: null, limitMin: 60, age: null, prefCats: [], screenLogs: {}, questLog: [], activeQuest: null, rerolls: {}, dayPlans: {}, wakeTime: '07:00', sleepTime: '23:00', badges: [] },
    updatedAt: 0
  };
}

export function createDefaultIntegrations() {
  const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};
  return {
    cloud: {
      url: env.VITE_SUPABASE_URL || '',
      anonKey: env.VITE_SUPABASE_ANON_KEY || '',
      autoSync: false,
      displayName: '',
      gym: '',
      lastSyncAt: null
    },
    ai: {
      apiKey: '',
      model: 'gemini-2.5-flash',
      proxyUrl: env.VITE_APEX_AI_PROXY_URL || env.VITE_AI_PROXY_URL || ''
    },
    music: {
      spotifyClientId: '',
      spotifyAccessToken: '',
      spotifyRefreshToken: '',
      spotifyExpiresAt: 0,
      spotifyUserName: '',
      appleDevToken: '',
      appleUserToken: '',
      preferredVolume: 0.8
    }
  };
}

export let state = createDefaultState();
export let integrations = createDefaultIntegrations();

const listeners = new Set();
const persistListeners = new Set();

export function onStateChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function onStatePersist(fn) {
  persistListeners.add(fn);
  return () => persistListeners.delete(fn);
}

export function notifyStateChange() {
  listeners.forEach((fn) => {
    try { fn(state); } catch (e) {}
  });
}

export function ensureDayLog(dateKey = getTodayKey()) {
  if (!state.dailyLogs || typeof state.dailyLogs !== 'object') state.dailyLogs = {};
  if (!state.dailyLogs[dateKey]) {
    state.dailyLogs[dateKey] = {
      diary: [],
      waterMl: 0,
      supplements: {},
      steps: 0,
      micros: { caffeineMg: 0, caffeineLastHour: null, magnesiumMg: 0, sodiumMg: 0, potassiumMg: 0, vitDIu: 0, omega3Mg: 0 }
    };
  }
  const log = state.dailyLogs[dateKey];
  if (!Array.isArray(log.diary)) log.diary = [];
  if (typeof log.waterMl !== 'number') log.waterMl = 0;
  if (typeof log.steps !== 'number') log.steps = 0;
  if (!log.supplements || typeof log.supplements !== 'object') log.supplements = {};
  if (!log.micros || typeof log.micros !== 'object') {
    log.micros = { caffeineMg: 0, caffeineLastHour: null, magnesiumMg: 0, sodiumMg: 0, potassiumMg: 0, vitDIu: 0, omega3Mg: 0 };
  }
  return log;
}

export function migrateStateShape() {
  if (!state.dailyLogs || typeof state.dailyLogs !== 'object') state.dailyLogs = {};
  const todayKey = getTodayKey();

  // Migration älterer v1-Daten (diary/waterMl/supplements)
  const hasLegacyDiary = Array.isArray(state.diary) && state.diary.length > 0;
  const hasLegacyWater = typeof state.waterMl === 'number' && state.waterMl > 0;
  const hasLegacySup = state.supplements && Object.keys(state.supplements).length > 0;
  if (!state.dailyLogs[todayKey] && (hasLegacyDiary || hasLegacyWater || hasLegacySup)) {
    state.dailyLogs[todayKey] = {
      diary: hasLegacyDiary ? state.diary : [],
      waterMl: hasLegacyWater ? state.waterMl : 0,
      supplements: hasLegacySup ? state.supplements : {}
    };
  }
  delete state.diary;
  delete state.waterMl;
  delete state.supplements;

  // Migration Legacy muscleSets -> zeitgestempeltes muscleLog (72h-Regeneration)
  if (!Array.isArray(state.muscleLog)) state.muscleLog = [];
  if (state.muscleSets && typeof state.muscleSets === 'object') {
    const hasLegacyMuscle = Object.values(state.muscleSets).some((v) => Number(v) > 0);
    if (hasLegacyMuscle && state.muscleLog.length === 0) {
      const now = Date.now();
      Object.entries(state.muscleSets).forEach(([muscle, val]) => {
        const sets = Number(val) || 0;
        if (sets > 0) state.muscleLog.push({ muscle, sets, ts: now });
      });
    }
    delete state.muscleSets;
  }

  if (!Array.isArray(state.matches)) state.matches = [];
  if (!Array.isArray(state.challenges)) state.challenges = [];
  if (!Array.isArray(state.shoppingList)) state.shoppingList = [];
  if (!Array.isArray(state.savedMeals)) state.savedMeals = [];
  if (!Number.isFinite(Number(state.stepGoal)) || Number(state.stepGoal) < 1000) state.stepGoal = 8000;
  if (state.weeklyMealPlan && !Array.isArray(state.weeklyMealPlan.days)) state.weeklyMealPlan = null;
  if (!Array.isArray(state.weightEntries)) state.weightEntries = [];
  if (state.mesocycle && (typeof state.mesocycle !== 'object' || !state.mesocycle.id || !Number.isFinite(Number(state.mesocycle.totalWeeks)))) {
    state.mesocycle = null;
  }
  if (!Array.isArray(state.templates)) state.templates = [];
  if (!Array.isArray(state.workoutHistory)) state.workoutHistory = [];
  if (!Array.isArray(state.favoriteFoodIds)) state.favoriteFoodIds = [];
  if (!Array.isArray(state.recentFoodIds)) state.recentFoodIds = [];
  if (!Array.isArray(state.customFoods)) state.customFoods = [];
  if (!Array.isArray(state.barcodeHistory)) state.barcodeHistory = [];
  if (!state.socialProfile || typeof state.socialProfile !== 'object') {
    state.socialProfile = createDefaultState().socialProfile;
  } else {
    const defSp = createDefaultState().socialProfile;
    state.socialProfile = {
      ...defSp,
      ...state.socialProfile,
      interests: Array.isArray(state.socialProfile.interests) ? state.socialProfile.interests : defSp.interests,
      topExercises: Array.isArray(state.socialProfile.topExercises) ? state.socialProfile.topExercises : defSp.topExercises,
      palette: Array.isArray(state.socialProfile.palette) && state.socialProfile.palette.length >= 2 ? state.socialProfile.palette : defSp.palette,
      posts: Array.isArray(state.socialProfile.posts) && state.socialProfile.posts.length ? state.socialProfile.posts : defSp.posts
    };
  }
  if (!Array.isArray(state.weightLogs) || state.weightLogs.length === 0) state.weightLogs = [78.0];
  if (!Array.isArray(state.volumeLogs)) state.volumeLogs = [];
  if (!state.exercisePRs || typeof state.exercisePRs !== 'object') state.exercisePRs = {};
  if (!state.exerciseNotes || typeof state.exerciseNotes !== 'object') state.exerciseNotes = {};
  if (!state.exerciseRestSec || typeof state.exerciseRestSec !== 'object') state.exerciseRestSec = {};
  if (!state.profile || typeof state.profile !== 'object') {
    const hasHistory = (Number(state.totalWorkouts) || 0) > 0 || (state.workoutHistory || []).length > 0;
    state.profile = {
      name: 'Du',
      onboarded: hasHistory,
      goal: state.nutritionGoals?.goalMode || 'maintain',
      level: 'intermediate',
      trainingDays: Number(state.settings?.weeklyGoalWorkouts) || 4
    };
  } else {
    if (typeof state.profile.name !== 'string' || !state.profile.name.trim()) state.profile.name = 'Du';
    if (typeof state.profile.onboarded !== 'boolean') {
      state.profile.onboarded = (Number(state.totalWorkouts) || 0) > 0 || (state.workoutHistory || []).length > 0;
    }
    if (!state.profile.goal) state.profile.goal = state.nutritionGoals?.goalMode || 'maintain';
    if (!state.profile.level) state.profile.level = 'intermediate';
    if (!Number.isFinite(Number(state.profile.trainingDays))) state.profile.trainingDays = Number(state.settings?.weeklyGoalWorkouts) || 4;
    if (state.profile.plan !== 'free' && state.profile.plan !== 'pro') state.profile.plan = 'pro';
    if (state.profile.targetWeight !== null && state.profile.targetWeight !== undefined) {
      const tw = Number(state.profile.targetWeight);
      state.profile.targetWeight = Number.isFinite(tw) && tw >= 30 && tw <= 250 ? tw : null;
    } else {
      state.profile.targetWeight = null;
    }
  }
  if (!state.healthMetrics || typeof state.healthMetrics !== 'object') {
    state.healthMetrics = { restingHr: null, hrvMs: null, sleepHours: null, lastSyncAt: null, source: '', hrHistory: [] };
  } else {
    if (!Array.isArray(state.healthMetrics.hrHistory)) state.healthMetrics.hrHistory = [];
    if (typeof state.healthMetrics.source !== 'string') state.healthMetrics.source = '';
  }
  if (!state.quests || typeof state.quests !== 'object') {
    state.quests = { xp: 0, claimedDaily: {}, claimedWeekly: {} };
  } else {
    if (!Number.isFinite(Number(state.quests.xp))) state.quests.xp = 0;
    if (!state.quests.claimedDaily || typeof state.quests.claimedDaily !== 'object') state.quests.claimedDaily = {};
    if (!state.quests.claimedWeekly || typeof state.quests.claimedWeekly !== 'object') state.quests.claimedWeekly = {};
  }
  if (!state.reminders || typeof state.reminders !== 'object') {
    state.reminders = {
      enabled: false, waterIntervalMin: 120, creatineTime: '09:00', streakAlertTime: '19:00', lastFired: {}
    };
  } else {
    if (typeof state.reminders.enabled !== 'boolean') state.reminders.enabled = false;
    if (!Number.isFinite(Number(state.reminders.waterIntervalMin))) state.reminders.waterIntervalMin = 120;
    if (!state.reminders.creatineTime) state.reminders.creatineTime = '09:00';
    if (!state.reminders.streakAlertTime) state.reminders.streakAlertTime = '19:00';
    if (!state.reminders.lastFired || typeof state.reminders.lastFired !== 'object') state.reminders.lastFired = {};
  }
  if (!state.bodyStats || typeof state.bodyStats !== 'object') {
    state.bodyStats = { gender: 'm', height: 180, neck: 39, waist: 84, hip: 96, bicep: 36, chest: 100 };
  }
  if (!Array.isArray(state.bodyHistory)) state.bodyHistory = [];
  if (!state.nutritionGoals || typeof state.nutritionGoals !== 'object') {
    state.nutritionGoals = {
      kcal: 2400, p: 160, c: 260, fat: 75, water: 2500,
      goalMode: 'maintain', activity: 1.55, includeBurnedKcal: false,
      carbCycling: false, trainingDayBonusKcal: 250, trainingDayBonusCarbs: 55
    };
  } else {
    if (typeof state.nutritionGoals.includeBurnedKcal !== 'boolean') state.nutritionGoals.includeBurnedKcal = false;
    if (typeof state.nutritionGoals.carbCycling !== 'boolean') state.nutritionGoals.carbCycling = false;
    if (!Number.isFinite(Number(state.nutritionGoals.trainingDayBonusKcal))) state.nutritionGoals.trainingDayBonusKcal = 250;
    if (!Number.isFinite(Number(state.nutritionGoals.trainingDayBonusCarbs))) state.nutritionGoals.trainingDayBonusCarbs = 55;
  }
  if (!state.arcadeShop || typeof state.arcadeShop !== 'object') {
    state.arcadeShop = {
      ownedSkins: ['neon'],
      equippedSkin: 'neon',
      ownedArenas: ['studio'],
      equippedArena: 'studio'
    };
  } else {
    if (!Array.isArray(state.arcadeShop.ownedSkins) || !state.arcadeShop.ownedSkins.length) state.arcadeShop.ownedSkins = ['neon'];
    if (!state.arcadeShop.ownedSkins.includes('neon')) state.arcadeShop.ownedSkins.push('neon');
    if (!state.arcadeShop.equippedSkin) state.arcadeShop.equippedSkin = 'neon';
    if (!Array.isArray(state.arcadeShop.ownedArenas) || !state.arcadeShop.ownedArenas.length) state.arcadeShop.ownedArenas = ['studio'];
    if (!state.arcadeShop.ownedArenas.includes('studio')) state.arcadeShop.ownedArenas.push('studio');
    if (!state.arcadeShop.equippedArena) state.arcadeShop.equippedArena = 'studio';
  }
  if (!state.settings || typeof state.settings !== 'object') {
    state.settings = {
      haptics: true,
      wakeLock: true,
      barbellWeight: 20,
      weeklyGoalWorkouts: 4,
      bodyType: 'm',
      weightUnit: 'kg',
      uiMode: 'simple',
      lang: 'de',
      theme: { ...DEFAULT_THEME_SETTINGS },
      focusModules: { ...DEFAULT_FOCUS_MODULES }
    };
  } else {
    if (typeof state.settings.haptics !== 'boolean') state.settings.haptics = true;
    if (typeof state.settings.wakeLock !== 'boolean') state.settings.wakeLock = true;
    if (!Number.isFinite(Number(state.settings.barbellWeight))) state.settings.barbellWeight = 20;
    if (!Number.isFinite(Number(state.settings.weeklyGoalWorkouts)) || Number(state.settings.weeklyGoalWorkouts) < 1) {
      state.settings.weeklyGoalWorkouts = 4;
    }
    if (state.settings.bodyType !== 'f' && state.settings.bodyType !== 'm') state.settings.bodyType = 'm';
    if (state.settings.weightUnit !== 'lb' && state.settings.weightUnit !== 'kg') state.settings.weightUnit = 'kg';
    if (state.settings.uiMode !== 'simple' && state.settings.uiMode !== 'pro') state.settings.uiMode = 'simple';
    if (!VALID_LANGS.includes(state.settings.lang)) state.settings.lang = 'de';
    state.settings.theme = normalizeThemeSettings(state.settings.theme);
    state.settings.focusModules = normalizeFocusModules(state.settings.focusModules);
    if (!state.settings.focusLayoutV17) {
      state.settings.focusModules.musicWidget = false;
      state.settings.focusModules.ghostRace = false;
      state.settings.focusModules.tempoCoach = false;
      state.settings.focusModules.voiceBtn = false;
      state.settings.focusLayoutV17 = true;
    }
    if (typeof state.settings.lockScreenWidget !== 'boolean') state.settings.lockScreenWidget = true;
    if (!state.settings.health || typeof state.settings.health !== 'object') {
      state.settings.health = { maxHr: 190, showHrInFocus: true };
    } else {
      state.settings.health.maxHr = Math.round(clampNum(state.settings.health.maxHr, 120, 220, 190));
      state.settings.health.showHrInFocus = state.settings.health.showHrInFocus !== false;
    }
    if (!Number.isFinite(Number(state.settings.lastBackupAt))) state.settings.lastBackupAt = 0;
  }
  if (!state.readiness || typeof state.readiness !== 'object') {
    state.readiness = { sleep: 8, energy: 8, fresh: 8 };
  }
  const lv = state.life;
  if (!lv || typeof lv !== 'object') {
    state.life = { v: 1, onboarded: false, baselineMin: null, limitMin: 60, age: null, prefCats: [], screenLogs: {}, questLog: [], activeQuest: null, rerolls: {}, dayPlans: {}, wakeTime: '07:00', sleepTime: '23:00', badges: [] };
  } else {
    lv.v = 1;
    if (typeof lv.onboarded !== 'boolean') lv.onboarded = false;
    if (lv.baselineMin !== null && !Number.isFinite(Number(lv.baselineMin))) lv.baselineMin = null;
    if (!Number.isFinite(Number(lv.limitMin)) || Number(lv.limitMin) < 1) lv.limitMin = 60;
    if (lv.age !== null && !Number.isFinite(Number(lv.age))) lv.age = null;
    if (!Array.isArray(lv.prefCats)) lv.prefCats = [];
    if (!lv.screenLogs || typeof lv.screenLogs !== 'object' || Array.isArray(lv.screenLogs)) lv.screenLogs = {};
    if (!Array.isArray(lv.questLog)) lv.questLog = [];
    if (lv.activeQuest && (typeof lv.activeQuest !== 'object' || !lv.activeQuest.id)) lv.activeQuest = null;
    if (!lv.rerolls || typeof lv.rerolls !== 'object' || Array.isArray(lv.rerolls)) lv.rerolls = {};
    if (!lv.dayPlans || typeof lv.dayPlans !== 'object' || Array.isArray(lv.dayPlans)) lv.dayPlans = {};
    if (typeof lv.wakeTime !== 'string' || !/^\d{2}:\d{2}$/.test(lv.wakeTime)) lv.wakeTime = '07:00';
    if (typeof lv.sleepTime !== 'string' || !/^\d{2}:\d{2}$/.test(lv.sleepTime)) lv.sleepTime = '23:00';
    if (!Array.isArray(lv.badges)) lv.badges = [];
  }
  if (typeof state.updatedAt !== 'number') state.updatedAt = 0;

  pruneMuscleLog();
  ensureDayLog(todayKey);
}

// 72h-Muskel-Regeneration
export function pruneMuscleLog(now = Date.now()) {
  if (!Array.isArray(state.muscleLog)) {
    state.muscleLog = [];
    return;
  }
  const cutoff = now - RECOVERY_HOURS * HOUR_MS;
  state.muscleLog = state.muscleLog.filter(
    (entry) => entry && entry.muscle && Number(entry.sets) > 0 && Number(entry.ts) > cutoff
  );
}

export function getMuscleStatus(muscle, now = Date.now()) {
  const cutoff = now - RECOVERY_HOURS * HOUR_MS;
  let effectiveSets = 0;
  let rawSets = 0;
  let latestTs = 0;

  for (const entry of state.muscleLog || []) {
    if (!entry || entry.muscle !== muscle || Number(entry.ts) <= cutoff) continue;
    const sets = Number(entry.sets) || 0;
    const ageHours = Math.max(0, (now - Number(entry.ts)) / HOUR_MS);
    const factor = Math.max(0, 1 - ageHours / RECOVERY_HOURS);
    effectiveSets += sets * factor;
    rawSets += sets;
    if (Number(entry.ts) > latestTs) latestTs = Number(entry.ts);
  }

  effectiveSets = Number(effectiveSets.toFixed(2));
  const recoveryPct = effectiveSets <= 0.05
    ? 100
    : Math.max(10, Math.min(100, Math.round(100 - effectiveSets * 13)));
  const hoursUntilFresh = latestTs > 0
    ? Math.max(0, Math.ceil((latestTs + RECOVERY_HOURS * HOUR_MS - now) / HOUR_MS))
    : 0;

  return { muscle, effectiveSets, rawSets, recoveryPct, hoursUntilFresh, latestTs };
}

export function getEffectiveMuscleMap(now = Date.now()) {
  pruneMuscleLog(now);
  const map = {};
  const muscles = new Set((state.muscleLog || []).map((e) => e.muscle));
  muscles.forEach((m) => {
    const st = getMuscleStatus(m, now);
    if (st.effectiveSets > 0.05) map[m] = st.effectiveSets;
  });
  return map;
}

export function addMuscleLoad(muscle, delta = 1, ts = Date.now()) {
  if (!muscle || !delta) return;
  if (!Array.isArray(state.muscleLog)) state.muscleLog = [];
  if (delta > 0) {
    state.muscleLog.push({ muscle, sets: Number(delta), ts });
  } else {
    let toRemove = Math.abs(delta);
    for (let i = state.muscleLog.length - 1; i >= 0 && toRemove > 0; i--) {
      const e = state.muscleLog[i];
      if (!e || e.muscle !== muscle) continue;
      if (e.sets <= toRemove) {
        toRemove -= e.sets;
        state.muscleLog.splice(i, 1);
      } else {
        e.sets = Number((e.sets - toRemove).toFixed(2));
        toRemove = 0;
      }
    }
  }
  pruneMuscleLog();
}

export function setMuscleLog(entries) {
  state.muscleLog = Array.isArray(entries) ? entries.slice() : [];
  pruneMuscleLog();
}

export function clearMuscleLog() {
  state.muscleLog = [];
}

// Persistenz: Nutzdaten & Integrationen strikt getrennt
export function loadState() {
  try {
    const r = localStorage.getItem(STORAGE_KEY);
    if (r) {
      const parsed = JSON.parse(r);
      if (parsed && typeof parsed === 'object') {
        state = { ...createDefaultState(), ...parsed };
      }
    }
  } catch (e) {}
  migrateStateShape();
  loadIntegrations();
  return state;
}

export function loadIntegrations() {
  const def = createDefaultIntegrations();
  try {
    const r = localStorage.getItem(INTEGRATIONS_KEY);
    if (r) {
      const parsed = JSON.parse(r);
      if (parsed && typeof parsed === 'object') {
        integrations = {
          cloud: { ...def.cloud, ...(parsed.cloud || {}) },
          ai: { ...def.ai, ...(parsed.ai || {}) },
          music: { ...def.music, ...(parsed.music || {}) }
        };
        if (!integrations.ai.model || /^gemini-(1\.5|2\.0)-/i.test(integrations.ai.model)) {
          integrations.ai.model = 'gemini-2.5-flash';
        }
        return integrations;
      }
    }
  } catch (e) {}
  integrations = def;
  return integrations;
}

export function saveIntegrations(patch) {
  if (patch?.cloud) integrations.cloud = { ...integrations.cloud, ...patch.cloud };
  if (patch?.ai) integrations.ai = { ...integrations.ai, ...patch.ai };
  if (patch?.music) integrations.music = { ...integrations.music, ...patch.music };
  try {
    localStorage.setItem(INTEGRATIONS_KEY, JSON.stringify(integrations));
  } catch (e) {}
  return integrations;
}

export function persistStateOnly({ bumpUpdatedAt = true, skipSync = false } = {}) {
  if (bumpUpdatedAt) state.updatedAt = Date.now();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
  try {
    mirrorStateToVault(state)?.catch?.(() => {});
  } catch (e) {}
  if (!skipSync) {
    persistListeners.forEach((fn) => {
      try { fn(state); } catch (e) {}
    });
  }
}

export function saveState(opts = {}) {
  persistStateOnly(opts);
  notifyStateChange();
}

export function replaceStateFromRemote(remoteState) {
  if (!remoteState || typeof remoteState !== 'object' || Array.isArray(remoteState)) return false;
  state = { ...createDefaultState(), ...remoteState };
  migrateStateShape();
  persistStateOnly({ bumpUpdatedAt: false, skipSync: true });
  notifyStateChange();
  return true;
}

// Export/Import (exportiert NIEMALS private API-/Cloud-Keys aus integrations!)
export function getExportableBackupObject() {
  const clone = JSON.parse(JSON.stringify(state));
  delete clone.integrations;
  delete clone.apiKey;
  return clone;
}

export function exportBackupString() {
  return JSON.stringify(getExportableBackupObject(), null, 2);
}

export function importBackupObject(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Ungültiges Backup-Format');
  }
  const clean = { ...parsed };
  delete clean.integrations;
  delete clean.apiKey;
  state = { ...createDefaultState(), ...clean };
  migrateStateShape();
  saveState();
  return state;
}

export function getTotalDiaryEntries() {
  return Object.values(state.dailyLogs || {}).reduce((acc, d) => acc + ((d?.diary || []).length), 0);
}

export function getDayTotals(dateKey = getTodayKey()) {
  const log = ensureDayLog(dateKey);
  return log.diary.reduce(
    (a, x) => ({
      kcal: a.kcal + (x.kcal || 0),
      p: a.p + (x.p || 0),
      c: a.c + (x.c || 0),
      fat: a.fat + (x.fat || 0),
      f: a.f + (x.f || 0)
    }),
    { kcal: 0, p: 0, c: 0, fat: 0, f: 0 }
  );
}

export function getWorkoutKcalForDate(dateKey = getTodayKey()) {
  return (state.workoutHistory || [])
    .filter((w) => w && w.date === dateKey)
    .reduce((sum, w) => sum + (Number(w.kcal) || 0), 0);
}
