import './styles/main.css';
import { Activity, Apple, Dumbbell, Home, Hourglass, Moon, Music, Settings, Sparkles, Users, createIcons } from 'lucide';
import { registerSW } from 'virtual:pwa-register';

const APP_ICONS = { Activity, Apple, Dumbbell, Home, Hourglass, Moon, Music, Settings, Sparkles, Users };

import {
  ensureDayLog,
  exportBackupString,
  getDayTotals,
  getTotalDiaryEntries,
  importBackupObject,
  integrations,
  loadState,
  onStateChange,
  persistStateOnly,
  saveIntegrations,
  saveState,
  state
} from './state/store.js';
import {
  escapeHtml,
  formatLocalDateKey,
  formatVolume,
  getTodayKey,
  playBeep,
  vibrate
} from './utils/helpers.js';
import { closeModal, initModals, openModal } from './modules/modals.js';
import {
  addExToDraft,
  addExerciseToActiveSession,
  addExerciseToActiveSessionByIdx,
  addFocusSet,
  addNwBuilderSet,
  addPresetPlan,
  addSetToActiveEx,
  adjustFocusRestTarget,
  advanceMesocycleWeek,
  applyJointSafeSwap,
  applyMesocycleWeekToPlans,
  applyProgressionInFocus,
  applyProgressionToActiveEx,
  calc1RM,
  calcBodyFat,
  closeExerciseInfoModal,
  closeFocusMode,
  closeMobilityFlow,
  closeNewWorkoutModal,
  completeFocusSet,
  configureTraining,
  copySharedPlanCode,
  copySharedPlanLink,
  copyWorkoutSummary,
  createDeloadWorkoutPlan,
  cycleActiveSetRPE,
  cycleActiveSetType,
  cycleEx3DSpeed,
  cycleExerciseMode,
  cycleExerciseRest,
  cycleFocusRestPreset,
  cycleFocusSetRPE,
  cycleFocusSetType,
  cycleTempoPreset,
  deleteFocusSet,
  deleteTemplateByIdx,
  filterExerciseLibrary,
  finishActiveWorkout,
  generateWarmupSets,
  getActiveSessionMeta,
  importSharedPlanFromInput,
  importSharedPlanFromUrl,
  jumpFocusToSet,
  logWeightEntry,
  moveDraftEx,
  nextMobilityStep,
  openEditWorkoutModal,
  openExerciseInfoModal,
  openExerciseLibraryModal,
  openFocusMode,
  openJointGuardModal,
  openLockScreenPreview,
  openMobilityFlow,
  openNewWorkoutModal,
  openPlanImportModal,
  openPlanShareModal,
  openPlateModal,
  openPlateModalFromFocus,
  openTemplatesModal,
  removeDraftEx,
  removeNwBuilderSet,
  removeSetFromActiveEx,
  renderActiveExSuggestions,
  renderBodyHistoryChart,
  renderExerciseProgress,
  renderNwExerciseSuggestions,
  renderOvertrainingRadar,
  renderPlateCalculation,
  renderTemplates,
  renderTrainingAnalytics,
  renderWeightChart,
  renderWorkoutHistory,
  resetFocusRest,
  resetMesocycle,
  saveCustomWorkout,
  selectJointGuard,
  selectNwSuggestionByIdx,
  selectProgressExercise,
  setBodyHistoryMetric,
  setEx3DView,
  setHistoryFilter,
  setHistorySearch,
  setNwCategoryFilter,
  setNwWeight,
  skipFocusSet,
  startMesocycle,
  startWorkout,
  startWorkoutByIdx,
  stepActiveSetVal,
  stepFocusVal,
  submitManualVoiceCommand,
  swapCurrentExercise,
  swapExerciseAt,
  syncBodyStatsInputs,
  syncCompletedSessionToTemplate,
  syncFocusRestFromClock,
  toggleActiveAddExercise,
  toggleActiveSet,
  toggleActiveSuperset,
  toggleDraftSuperset,
  toggleEx3DPlay,
  toggleFocusCustomizePopup,
  toggleFocusLockScreenWidget,
  toggleFocusModule,
  toggleHistoryItem,
  toggleNwExtraWeight,
  toggleSkipActiveSet,
  toggleTempoCoach,
  toggleVoiceWorkoutLogger,
  updateActiveSetVal,
  updateExerciseNote,
  updateNwBuilderSet,
  zoomEx3D
} from './modules/training.js';
import { getStorageVaultStats, restoreStateFromVault } from './utils/storageVault.js';
import {
  SUPABASE_SQL_SETUP,
  configureCloud,
  fetchSocialData,
  initCloud,
  isConnected,
  pullCloudState,
  pushCloudState,
  saveCloudConfig,
  signInCloud,
  signInWithGoogle,
  signInWithMagicLink,
  signOutCloud,
  signUpCloud
} from './modules/cloud.js';
// v15 Lazy-loaded Coach, Nutrition, Social, Pose & Micros (Bundle Turbo < 200 kB!)
let nutritionModPromise = null;
let nutritionModCache = null;
function getNutritionMod() {
  if (!nutritionModPromise) {
    nutritionModPromise = import('./modules/nutrition.js').then((mod) => {
      nutritionModCache = mod;
      mod.configureNutrition({ showToast, hasActiveWorkout: () => Boolean(getActiveSessionMeta()) });
      return mod;
    });
  }
  return nutritionModPromise;
}

let socialModPromise = null;
let socialModCache = null;
function getSocialMod() {
  if (!socialModPromise) {
    socialModPromise = import('./modules/social.js').then((mod) => {
      socialModCache = mod;
      mod.configureSocial({
        showToast,
        cloudProvider: { isConnected, fetchSocialData },
        onDuelsTabOpen: () => getChallengesMod().then((c) => c.renderChallengesPanel()),
        onLiveTabOpen: () => getLiveHubMod().then((l) => l.renderLiveHubPanel())
      });
      mod.initBuddySwipeGestures();
      return mod;
    });
  }
  return socialModPromise;
}

let coachModPromise = null;
let coachModCache = null;
function getCoachMod() {
  if (!coachModPromise) {
    coachModPromise = import('./modules/coach.js').then((mod) => {
      coachModCache = mod;
      mod.configureCoach({ showToast });
      return mod;
    });
  }
  return coachModPromise;
}

let poseCoachModPromise = null;
function getPoseCoachMod() {
  if (!poseCoachModPromise) {
    poseCoachModPromise = import('./modules/poseCoach.js').then((mod) => {
      mod.configurePoseCoach({ showToast });
      return mod;
    });
  }
  return poseCoachModPromise;
}

let microsModPromise = null;
let microsModCache = null;
function getMicrosMod() {
  if (!microsModPromise) {
    microsModPromise = import('./modules/microsNutri.js').then((mod) => {
      microsModCache = mod;
      mod.configureMicros({
        showToast,
        openMacroChefWithIngredients: (ingText) => {
          getNutritionMod().then((n) => {
            n.openMacroChefModal();
            setTimeout(() => {
              const inp = document.getElementById('mc-fridge-input');
              if (inp && ingText) { inp.value = ingText; n.renderMacroChefModal(); }
            }, 60);
          });
        }
      });
      return mod;
    });
  }
  return microsModPromise;
}

let lastDayKeySeen = getTodayKey();
function checkDayRollover() {
  const nowKey = getTodayKey();
  if (nowKey !== lastDayKeySeen) {
    lastDayKeySeen = nowKey;
    nutritionModCache?.checkDayRollover?.();
    return true;
  }
  return false;
}

async function restoreFromVaultUI() {
  const snap = await restoreStateFromVault();
  if (!snap) {
    showToast('Noch kein IndexedDB-Snapshot vorhanden — erst etwas speichern.');
    return;
  }
  try {
    importBackupObject(snap);
    applyThemeCalibration();
    renderAll();
    showToast('✓ Zustand aus IndexedDB-Vault wiederhergestellt!');
  } catch {
    showToast('Vault-Wiederherstellung fehlgeschlagen.');
  }
}
import {
  applyThemeCalibration,
  resetThemeCalibration,
  selectStudioThemePreset,
  setCustomThemeColor,
  syncThemeControlsUI,
  toggleStudioGrid,
  updateThemeSlider
} from './modules/themeStudio.js';
import {
  checkReminders,
  claimQuestReward,
  completeOnboarding,
  configureEngagement,
  exportNutritionCsv,
  exportWorkoutsCsv,
  generateWorkoutShareCard,
  onboardingStepTo,
  openOnboardingModal,
  openPrintableReport,
  renderOnboardingBanner,
  renderQuestsCard,
  saveReminderSettings,
  sendTestReminder,
  skipOnboarding,
  syncReminderInputs,
  updateOnboardingPreview
} from './modules/engagement.js';
import {
  configureFormCheck,
  deleteFormCheckPhoto,
  handleFormCheckUpload,
  initFormCheck,
  setFormCheckCompare,
  updateFormCheckSlider
} from './modules/formcheck.js';

let currentTab = 'home';
let currentTrainingSubTab = 'workouts';
let deferredInstallPrompt = null;
let globalTimerPreset = 90;
let globalTimerSec = 90;
let globalTimerEndAt = null;
let globalTimerInt = null;

// Lazy-loaded heavy modules (Three.js + GLB & IRON RUSH)
let legalModPromise = null;
function getLegalMod() {
  if (!legalModPromise) {
    legalModPromise = import('./modules/legalPrivacy.js').then((mod) => {
      mod.configureLegalPrivacy({ showToast, exportBackup });
      return mod;
    });
  }
  return legalModPromise;
}

let heatmapModPromise = null;
let heatmapModCache = null;
function getHeatmapMod() {
  if (!heatmapModPromise) {
    heatmapModPromise = import('./modules/heatmap3d.js').then((mod) => {
      heatmapModCache = mod;
      mod.configureHeatmap({
        isTrainingTab: () => currentTab === 'analytics',
        showToast
      });
      return mod;
    });
  }
  return heatmapModPromise;
}

let arcadeModPromise = null;
function getArcadeMod() {
  if (!arcadeModPromise) {
    arcadeModPromise = import('./modules/arcade.js');
  }
  return arcadeModPromise;
}

// v13 Lazy-loaded Music Studio & i18n
let audioModPromise = null;
let audioModCache = null;
function getAudioMod() {
  if (!audioModPromise) {
    audioModPromise = import('./modules/audio.js').then((mod) => {
      audioModCache = mod;
      mod.configureAudio({
        showToast,
        openFocusMode,
        switchTab,
  lifeAction: (name, ...a) => getLifeMod().then((m) => m.lifeAction(name, ...a)),
        hasActiveWorkout: () => Boolean(getActiveSessionMeta())
      });
      return mod;
    });
  }
  return audioModPromise;
}

let i18nModPromise = null;
function getI18nMod() {
  if (!i18nModPromise) {
    i18nModPromise = import('./modules/i18n.js').then((mod) => {
      mod.configureI18n({ showToast, onLanguageChange: () => renderAll() });
      return mod;
    });
  }
  return i18nModPromise;
}

// v14 Lazy-loaded Flagship Modules
let healthModPromise = null;
let healthModCache = null;
function getHealthMod() {
  if (!healthModPromise) {
    healthModPromise = import('./modules/healthWearables.js').then((mod) => {
      healthModCache = mod;
      mod.configureHealth({ showToast, onHealthChanged: () => renderAll() });
      return mod;
    });
  }
  return healthModPromise;
}

let wrappedModPromise = null;
let wrappedModCache = null;
function getWrappedMod() {
  if (!wrappedModPromise) {
    wrappedModPromise = import('./modules/wrappedAnalytics.js').then((mod) => {
      wrappedModCache = mod;
      mod.configureWrapped({ showToast });
      return mod;
    });
  }
  return wrappedModPromise;
}

let liveHubModPromise = null;
let liveHubModCache = null;
function getLiveHubMod() {
  if (!liveHubModPromise) {
    liveHubModPromise = import('./modules/liveHub.js').then((mod) => {
      liveHubModCache = mod;
      mod.configureLiveHub({
        showToast,
        onCloudApplied: () => {
          initCloud().then(() => {
            if (isConnected()) socialModCache?.refreshCloudSocial?.();
          });
        }
      });
      return mod;
    });
  }
  return liveHubModPromise;
}

// v12 Lazy-loaded Super-Feature Modules
let storyCardModPromise = null;
function getStoryCardMod() {
  if (!storyCardModPromise) {
    storyCardModPromise = import('./modules/storyCard3d.js').then((mod) => {
      mod.configureStoryCard({ showToast, getHeatmapMod });
      return mod;
    });
  }
  return storyCardModPromise;
}

let autopilotModPromise = null;
function getAutopilotMod() {
  if (!autopilotModPromise) {
    autopilotModPromise = import('./modules/autopilot.js').then((mod) => {
      mod.configureAutopilot({ showToast, startWorkout, switchTab });
      return mod;
    });
  }
  return autopilotModPromise;
}

let lifeModPromise = null;
let lifeModCache = null;
function getLifeMod() {
  if (!lifeModPromise) {
    lifeModPromise = import('./modules/lifeQuality.js').then((mod) => {
      lifeModCache = mod;
      mod.configureLife({
        showToast,
        switchTab,
        startNextWorkout,
        openMacroChef: () => {
          switchTab('nutrition');
          getNutritionMod().then((n) => n.openMacroChefModal());
        },
        openExerciseLibrary: (cat) => openExerciseLibraryModal(cat)
      });
      return mod;
    });
  }
  return lifeModPromise;
}

let challengesModPromise = null;
let challengesModCache = null;
function getChallengesMod() {
  if (!challengesModPromise) {
    challengesModPromise = import('./modules/challenges.js').then((mod) => {
      challengesModCache = mod;
      mod.configureChallenges({
        showToast,
        openDuelsTab: () => {
          switchTab('social');
          switchSocialTab('duels');
        }
      });
      return mod;
    });
  }
  return challengesModPromise;
}

function showToast(msg, undoAction = null) {
  const c = document.getElementById('toast-container');
  if (!c) return;
  const d = document.createElement('div');
  if (typeof undoAction === 'function') {
    d.className = 'pointer-events-auto px-3.5 py-2 rounded-full bg-zinc-950 text-white border border-purple-500/50 text-xs font-bold shadow-xl flex items-center gap-2.5';
    const txt = document.createElement('span');
    txt.textContent = msg;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shrink-0';
    btn.textContent = '↩ Rückgängig';
    btn.onclick = () => {
      d.remove();
      try { undoAction(); } catch {}
    };
    d.appendChild(txt);
    d.appendChild(btn);
    c.appendChild(d);
    setTimeout(() => d.remove(), 5200);
  } else {
    d.className = 'px-4 py-2 rounded-full bg-zinc-950 text-white border border-purple-500/40 text-xs font-bold shadow-xl';
    d.textContent = msg;
    c.appendChild(d);
    setTimeout(() => d.remove(), 2600);
  }
}

async function triggerPwaInstall() {
  if (!deferredInstallPrompt && window.__apexDeferredInstall) {
    deferredInstallPrompt = window.__apexDeferredInstall;
  }
  if (!deferredInstallPrompt) {
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
    if (isIos) {
      showToast('🍎 Safari: Unten auf Teilen (↑) → „Zum Home-Bildschirm“ tippen.');
    } else {
      showToast('📲 Browser-Menü (⋮ oben rechts) → „App installieren“ oder „Zum Startbildschirm“.');
    }
    return;
  }
  try {
    deferredInstallPrompt.prompt();
    const res = await deferredInstallPrompt.userChoice;
    if (res?.outcome === 'accepted') {
      showToast('📲 APEX LIFE wird installiert!');
      document.getElementById('pwa-install-banner')?.classList.add('hidden');
    }
  } catch {}
  deferredInstallPrompt = null;
  window.__apexDeferredInstall = null;
}

function toggleDarkMode() {
  state.darkMode = !state.darkMode;
  applyThemeCalibration();
  saveState();
}

function switchSettingsTab(tab = 'studio') {
  const valid = ['studio', 'gym', 'cloud'];
  const next = valid.includes(tab) ? tab : 'studio';
  valid.forEach((k) => {
    document.getElementById(`settings-panel-${k}`)?.classList.toggle('hidden', k !== next);
    const btn = document.getElementById(`settab-${k}`);
    if (btn) {
      btn.className = k === next
        ? 'py-1.5 rounded-full accent-bg transition'
        : 'py-1.5 rounded-full text-muted transition';
    }
  });
}

function setUiMode(mode = 'simple') {
  const next = mode === 'pro' ? 'pro' : 'simple';
  if (!state.settings) state.settings = {};
  state.settings.uiMode = next;
  document.documentElement.classList.toggle('ui-simple', next === 'simple');
  syncUiModeButtons();
  saveState();
  showToast(next === 'pro' ? '⚡ Pro-Modus: Alle Experten-Tools eingeblendet.' : '✨ Einfach-Modus: Schlanke, ruhige Ansicht.');
}

function syncUiModeButtons() {
  const isPro = state.settings?.uiMode === 'pro';
  const bs = document.getElementById('uimode-simple');
  const bp = document.getElementById('uimode-pro');
  if (bs) bs.className = !isPro ? 'px-2.5 py-1 rounded-full accent-bg' : 'px-2.5 py-1 rounded-full text-muted';
  if (bp) bp.className = isPro ? 'px-2.5 py-1 rounded-full accent-bg' : 'px-2.5 py-1 rounded-full text-muted';
}

function startNextWorkout() {
  if (getActiveSessionMeta()) {
    switchTab('training');
    return;
  }
  if ((state.templates || []).length > 0) {
    startWorkoutByIdx(0);
  } else {
    switchTab('training');
  }
}

function openProfileHubModal(tab = 'progress') {
  switchProfileHubTab(tab);
  openModal('profile-hub-modal');
}

function switchProfileHubTab(tab = 'progress') {
  const isAcc = tab === 'account';
  document.getElementById('ph-panel-progress')?.classList.toggle('hidden', isAcc);
  document.getElementById('ph-panel-account')?.classList.toggle('hidden', !isAcc);
  const bp = document.getElementById('ph-tab-progress');
  const ba = document.getElementById('ph-tab-account');
  if (bp) bp.className = !isAcc ? 'py-1.5 rounded-full accent-bg' : 'py-1.5 rounded-full text-muted';
  if (ba) ba.className = isAcc ? 'py-1.5 rounded-full accent-bg' : 'py-1.5 rounded-full text-muted';
}

function toggleFounderProPlan() {
  if (!state.profile) state.profile = {};
  state.profile.plan = state.profile.plan === 'free' ? 'pro' : 'free';
  saveState();
  showToast(state.profile.plan === 'pro' ? '✨ APEX Pro (Founder Beta) aktiv!' : 'Free-Plan Vorschau aktiv.');
}

async function handleCloudGoogleSignIn() {
  await signInWithGoogle();
}

async function handleCloudMagicLink() {
  const email = document.getElementById('ph-magic-email')?.value || '';
  await signInWithMagicLink(email);
}

let currentExtrasSubTab = 'audio';

function switchExtrasSubTab(sub = 'audio') {
  currentExtrasSubTab = ['audio', 'social', 'arcade'].includes(sub) ? sub : 'audio';
  ['audio', 'social', 'arcade'].forEach((k) => {
    document.getElementById(`extras-sub-${k}`)?.classList.toggle('hidden', k !== currentExtrasSubTab);
    const btn = document.getElementById(`extras-btn-${k}`);
    if (btn) {
      btn.className = k === currentExtrasSubTab
        ? 'py-1.5 rounded-full text-[11px] font-extrabold accent-bg transition'
        : 'py-1.5 rounded-full text-[11px] font-extrabold text-muted transition';
    }
  });
  if (currentExtrasSubTab === 'social') {
    getSocialMod().then((s) => {
      s.initBuddySwipeGestures();
      s.renderSocialAll();
      s.refreshCloudSocial();
    });
  } else if (currentExtrasSubTab === 'audio') {
    getAudioMod().then((a) => a.renderMusicStudioUI());
  } else if (currentExtrasSubTab === 'arcade') {
    const hsEl = document.getElementById('extras-arcade-best');
    if (hsEl) hsEl.textContent = String(state.arcadeBest || 0);
    const shEl = document.getElementById('extras-arcade-shakes');
    if (shEl) shEl.textContent = String(state.arcadeShakes || 0);
  }
}

function switchTrainingSubTab(sub = 'workouts') {
  if (sub === 'analytics') {
    switchTab('analytics');
    return;
  }
  currentTrainingSubTab = ['workouts', 'body'].includes(sub) ? sub : 'workouts';
  ['workouts', 'body'].forEach((k) => {
    document.getElementById(`train-sub-${k}`)?.classList.toggle('hidden', k !== currentTrainingSubTab);
    const btn = document.getElementById(`tsub-btn-${k}`);
    if (btn) {
      btn.className = k === currentTrainingSubTab
        ? 'py-1.5 rounded-full accent-bg'
        : 'py-1.5 rounded-full text-muted';
    }
  });
  heatmapModCache?.stopHeatmap3DLoop?.();
  if (currentTrainingSubTab === 'body') {
    renderWeightChart();
    renderBodyHistoryChart();
    calc1RM();
    getWrappedMod().then((w) => w.renderBodyAnalyticsCards());
    getHealthMod().then((h) => h.renderBodyHealthCard());
  }
}

function switchTab(tab) {
  // Rückwärtskompatibilität für direkte Sprünge auf Musik/Buddies/Arcade
  let targetExtrasSub = null;
  if (tab === 'social' || tab === 'audio' || tab === 'arcade') {
    targetExtrasSub = tab;
    tab = 'extras';
  }
  currentTab = tab;
  document.querySelectorAll('.tab-content').forEach((el) => el.classList.add('hidden'));
  document.getElementById(`tab-${tab}`)?.classList.remove('hidden');
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.remove('active-nav');
    b.classList.add('text-muted');
  });
  const n = document.getElementById(`nav-${tab}`);
  if (n) {
    n.classList.add('active-nav');
    n.classList.remove('text-muted');
  }
  updateActiveWorkoutBanner();
  if (tab === 'training') {
    heatmapModCache?.stopHeatmap3DLoop?.();
    renderWeightChart();
    renderBodyHistoryChart();
    renderWorkoutHistory();
    switchTrainingSubTab(getActiveSessionMeta() ? 'workouts' : currentTrainingSubTab);
  } else if (tab === 'analytics') {
    renderTrainingAnalytics();
    renderWeightChart();
    renderExerciseProgress();
    setTimeout(async () => {
      const hm = await getHeatmapMod();
      hm.initHeatmap3D();
      hm.renderHeatmap();
      hm.resizeHeatmap3D();
      hm.startHeatmap3DLoop();
    }, 30);
    getWrappedMod().then((w) => w.renderProExerciseChart());
  } else {
    heatmapModCache?.stopHeatmap3DLoop?.();
  }
  if (tab === 'nutrition') {
    getNutritionMod().then((n) => n.renderNutritionTabAll());
    getMicrosMod().then((m) => m.renderMicrosCard());
  }
  if (tab === 'life') {
    getLifeMod().then((m) => m.renderLifeTab());
  }
  if (tab === 'extras') {
    switchExtrasSubTab(targetExtrasSub || currentExtrasSubTab);
  }
}

// Globales „Aktives Workout“-Banner (sichtbar in allen Tabs außer Training)
function updateActiveWorkoutBanner() {
  const banner = document.getElementById('global-active-banner');
  if (!banner) return;
  const meta = getActiveSessionMeta();
  if (!meta || currentTab === 'training') {
    banner.classList.add('hidden');
    return;
  }
  banner.classList.remove('hidden');
  const title = document.getElementById('gab-title');
  const time = document.getElementById('gab-time');
  if (title) title.textContent = meta.name;
  if (time) time.textContent = `${meta.elapsedMin} Min`;
}

// Home-Tab: 4 animierte SVG-Fortschrittsringe + Mo–So Wochen-Streak
function getCurrentWeekDates() {
  const now = new Date();
  const day = now.getDay(); // 0 = So, 1 = Mo ... 6 = Sa
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);
  const labels = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  return labels.map((label, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    return { label, key: formatLocalDateKey(d) };
  });
}

function renderSvgRing(pct, color, valueTxt, subTxt) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const r = 22;
  const circ = 2 * Math.PI * r;
  const dash = circ - (clamped / 100) * circ;
  return `<div class="flex flex-col items-center gap-1">
    <div class="relative w-14 h-14 flex items-center justify-center">
      <svg viewBox="0 0 56 56" class="w-14 h-14 -rotate-90">
        <circle cx="28" cy="28" r="${r}" fill="none" stroke="currentColor" stroke-opacity="0.12" stroke-width="5.5"/>
        <circle cx="28" cy="28" r="${r}" fill="none" stroke="${color}" stroke-width="5.5" stroke-linecap="round"
          stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dash.toFixed(1)}" style="transition:stroke-dashoffset 0.45s ease"/>
      </svg>
      <span class="absolute text-[10px] font-mono font-black">${escapeHtml(valueTxt)}</span>
    </div>
    <span class="text-[10px] font-bold text-muted">${escapeHtml(subTxt)}</span>
  </div>`;
}

function renderHomeDashboard() {
  const ringsBox = document.getElementById('home-rings-grid');
  const weekBox = document.getElementById('home-week-streak');
  const todayKey = getTodayKey();
  const goals = state.nutritionGoals || { kcal: 2400, p: 160, water: 2500 };
  const todayLog = ensureDayLog(todayKey);
  const tot = getDayTotals(todayKey);

  const weekDates = getCurrentWeekDates();
  const trainedSet = new Set((state.workoutHistory || []).map((w) => w.date));
  const weekWorkoutsCount = weekDates.filter((d) => trainedSet.has(d.key)).length;
  const weekGoal = Math.max(1, Number(state.settings?.weeklyGoalWorkouts) || 4);

  if (ringsBox) {
    const kcalPct = (tot.kcal / Math.max(1, goals.kcal)) * 100;
    const pPct = (tot.p / Math.max(1, goals.p)) * 100;
    const wPct = ((todayLog.waterMl || 0) / Math.max(1, goals.water)) * 100;
    const gPct = (weekWorkoutsCount / weekGoal) * 100;
    ringsBox.innerHTML =
      renderSvgRing(kcalPct, '#8B5CF6', `${Math.round(tot.kcal)}`, 'kcal') +
      renderSvgRing(pPct, '#10B981', `${Math.round(tot.p)}g`, 'Protein') +
      renderSvgRing(wPct, '#38BDF8', `${((todayLog.waterMl || 0) / 1000).toFixed(1)}L`, 'Wasser') +
      renderSvgRing(gPct, '#F59E0B', `${weekWorkoutsCount}/${weekGoal}`, 'Woche');
  }

  if (weekBox) {
    weekBox.innerHTML = weekDates
      .map((d) => {
        const done = trainedSet.has(d.key);
        const isToday = d.key === todayKey;
        const cls = done
          ? 'accent-bg text-white shadow-sm'
          : isToday
            ? 'border border-indigo-400/60 accent-text surface-card'
            : 'surface-soft text-muted';
        return `<div class="flex flex-col items-center gap-0.5">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-extrabold ${cls}">${done ? '✓' : d.label}</div>
          <span class="text-[9px] font-semibold ${isToday ? 'accent-text' : 'text-muted'}">${d.label}</span>
        </div>`;
      })
      .join('');
  }

  const stepsVal = Number(todayLog.steps) || 0;
  const stepGoal = Number(state.stepGoal) || 8000;
  const sValEl = document.getElementById('home-steps-val');
  const sKcalEl = document.getElementById('home-steps-kcal');
  const sBarEl = document.getElementById('home-steps-bar');
  if (sValEl) sValEl.textContent = stepsVal.toLocaleString('de-DE');
  if (sKcalEl) sKcalEl.textContent = String(Math.round(stepsVal * 0.04));
  if (sBarEl) sBarEl.style.width = `${Math.min(100, Math.round((stepsVal / stepGoal) * 100))}%`;
}

// Readiness & Trophäen
function updateReadiness(fromLoad = false) {
  const sEl = document.getElementById('rd-sleep');
  const eEl = document.getElementById('rd-energy');
  const fEl = document.getElementById('rd-fresh');
  if (!sEl || !eEl || !fEl) return;
  if (fromLoad && state.readiness) {
    sEl.value = state.readiness.sleep ?? 8;
    eEl.value = state.readiness.energy ?? 8;
    fEl.value = state.readiness.fresh ?? 8;
  }
  const sleep = Number(sEl.value) || 8;
  const energy = Number(eEl.value) || 8;
  const fresh = Number(fEl.value) || 8;
  state.readiness = { sleep, energy, fresh };
  const setT = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setT('rd-sleep-val', sleep);
  setT('rd-energy-val', energy);
  setT('rd-fresh-val', fresh);
  const score = Math.round(((sleep + energy + fresh) / 30) * 100);
  setT('readiness-score-badge', `${score}%`);
  setT(
    'readiness-advice',
    score >= 75
      ? 'Top-Form heute – perfekter Tag für schwere Sätze & PRs!'
      : score >= 50
        ? 'Solide Form – moderates Volumen & saubere Technik empfohlen.'
        : 'Erholung priorisieren – leichtes Training oder Mobility-Flow!'
  );
  if (!fromLoad) {
    persistStateOnly();
    renderOvertrainingRadar();
  }
}

function renderTrophies() {
  const grid = document.getElementById('trophy-grid');
  const countEl = document.getElementById('trophy-count');
  if (!grid) return;
  const prCount = Object.keys(state.exercisePRs || {}).length;
  const list = [
    { icon: '🏋️', title: 'Erstes Eisen', ok: (state.totalWorkouts || 0) >= 1 },
    { icon: '🔥', title: '3-Tage Streak', ok: (state.streak || 0) >= 3 },
    { icon: '💪', title: '5.000 kg', ok: (state.totalVolume || 0) >= 5000 },
    { icon: '🏆', title: 'Erster PR', ok: prCount >= 1 },
    { icon: '⚡', title: '15 IRON RUSH', ok: (state.flappyHighScore || 0) >= 15 },
    { icon: '🥗', title: 'Food-Tracker', ok: getTotalDiaryEntries() >= 3 }
  ];
  const unlocked = list.filter((t) => t.ok).length;
  if (countEl) countEl.textContent = `${unlocked}/${list.length}`;
  grid.innerHTML = list
    .map(
      (t) => `<div class="p-2.5 rounded-2xl border ${t.ok ? 'surface-card border-indigo-400/40' : 'surface-soft opacity-50'}">
        <div class="text-lg">${t.icon}</div>
        <div class="text-[10px] font-extrabold mt-0.5 truncate">${escapeHtml(t.title)}</div>
      </div>`
    )
    .join('');
}

// Globaler Pausen-Timer (Timestamp-basiert, läuft auch im Hintergrund exakt weiter)
function openTimerModal() {
  openModal('timer-modal');
}

function setGlobalTimer(s) {
  clearInterval(globalTimerInt);
  globalTimerInt = null;
  globalTimerEndAt = null;
  globalTimerPreset = s;
  globalTimerSec = s;
  const btn = document.getElementById('global-timer-btn');
  if (btn) btn.textContent = 'Start';
  updateGlobalTimerUI();
}

function syncGlobalTimerFromClock() {
  if (!globalTimerEndAt) return;
  const left = Math.max(0, Math.ceil((globalTimerEndAt - Date.now()) / 1000));
  globalTimerSec = left;
  updateGlobalTimerUI();
  if (left <= 0) {
    clearInterval(globalTimerInt);
    globalTimerInt = null;
    globalTimerEndAt = null;
    const btn = document.getElementById('global-timer-btn');
    if (btn) btn.textContent = 'Start';
    try { audioModCache?.duckMusicForRestCue?.(2400); } catch {}
    playBeep(880, 0.3);
    vibrate([80, 40, 80], state.settings?.haptics !== false);
    showToast('⏱️ Pause vorbei – nächster Satz!');
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification('APEX LIFE ⏱️', { body: 'Pause vorbei – nächster Satz!' });
      }
    } catch {}
  }
}

function toggleGlobalTimer() {
  const btn = document.getElementById('global-timer-btn');
  if (globalTimerInt) {
    syncGlobalTimerFromClock();
    clearInterval(globalTimerInt);
    globalTimerInt = null;
    globalTimerEndAt = null;
    if (btn) btn.textContent = 'Start';
    return;
  }
  if (globalTimerSec <= 0) globalTimerSec = globalTimerPreset || 90;
  globalTimerEndAt = Date.now() + globalTimerSec * 1000;
  if (btn) btn.textContent = 'Pause';
  updateGlobalTimerUI();
  globalTimerInt = setInterval(syncGlobalTimerFromClock, 500);
}

function updateGlobalTimerUI() {
  const txt = `${String(Math.floor(globalTimerSec / 60)).padStart(2, '0')}:${String(globalTimerSec % 60).padStart(2, '0')}`;
  const disp = document.getElementById('timer-display');
  const badge = document.getElementById('header-timer-badge');
  if (disp) disp.textContent = txt;
  if (badge) badge.textContent = txt;
}

// Backup Export / Import
function exportBackup() {
  const blob = new Blob([exportBackupString()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `apex_gym_backup_${getTodayKey()}.json`;
  a.click();
  if (!state.settings) state.settings = {};
  state.settings.lastBackupAt = Date.now();
  persistStateOnly();
  updateBackupHealthBadge();
  showToast('Backup exportiert (ohne API-Keys).');
}

function updateBackupHealthBadge() {
  const el = document.getElementById('backup-health-badge');
  if (!el) return;
  const last = Number(state.settings?.lastBackupAt) || 0;
  if (!last) {
    el.textContent = 'Noch kein Backup';
    el.className = 'text-[9px] font-bold text-amber-400';
    return;
  }
  const days = Math.floor((Date.now() - last) / 86400000);
  if (days <= 14) {
    el.textContent = `✓ Backup vor ${days === 0 ? 'heute' : days + 'T'}`;
    el.className = 'text-[9px] font-bold text-emerald-400';
  } else {
    el.textContent = `⚠ Backup vor ${days}T (empfohlen)`;
    el.className = 'text-[9px] font-bold text-amber-400';
  }
}

function importBackup(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      importBackupObject(JSON.parse(r.result));
      applyThemeCalibration();
      if (state.settings?.lang) getI18nMod().then((m) => m.applyLanguageToDom(state.settings.lang));
      updateReadiness(true);
      syncBodyStatsInputs();
      showToast('Backup erfolgreich geladen!');
    } catch {
      showToast('Ungültige Backup-Datei.');
    }
  };
  r.readAsText(f);
  e.target.value = '';
}

// Einstellungen Modal
function openSettingsModal() {
  const setV = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v ?? '';
  };
  const hapticsEl = document.getElementById('set-haptics');
  if (hapticsEl) hapticsEl.checked = state.settings?.haptics !== false;
  const wakeEl = document.getElementById('set-wakelock');
  if (wakeEl) wakeEl.checked = state.settings?.wakeLock !== false;
  setV('set-barbell', state.settings?.barbellWeight || 20);
  setV('set-weekly-goal', state.settings?.weeklyGoalWorkouts || 4);
  setV('set-weight-unit', state.settings?.weightUnit === 'lb' ? 'lb' : 'kg');

  setV('cloud-url', integrations.cloud?.url || '');
  setV('cloud-anon-key', integrations.cloud?.anonKey || '');
  setV('cloud-display-name', integrations.cloud?.displayName || '');
  setV('cloud-gym', integrations.cloud?.gym || '');
  const autoEl = document.getElementById('cloud-autosync');
  if (autoEl) autoEl.checked = Boolean(integrations.cloud?.autoSync);

  setV('ai-api-key', integrations.ai?.apiKey || '');
  setV('ai-model', integrations.ai?.model || 'gemini-2.0-flash');
  setV('ai-proxy-url', integrations.ai?.proxyUrl || '');
  syncReminderInputs();

  const sqlEl = document.getElementById('supabase-sql-box');
  if (sqlEl) sqlEl.textContent = SUPABASE_SQL_SETUP;

  switchSettingsTab('studio');
  syncThemeControlsUI();
  const vs = getStorageVaultStats('apex_gym_complete_single_v1', state);
  const vbox = document.getElementById('vault-status-box');
  if (vbox) {
    vbox.textContent = `Speicher: ${vs.localStorageKb} kB • ${vs.workoutsCount} Workouts • ${vs.indexedDbSupported ? 'IndexedDB Vault aktiv ✓' : 'Nur LocalStorage'}`;
  }
  getI18nMod().then((m) => m.applyLanguageToDom(state.settings?.lang || 'de'));
  openModal('settings-modal');
}

function closeSettingsModal() {
  closeModal('settings-modal');
}

function saveAppPreferences() {
  state.settings = {
    ...(state.settings || {}),
    haptics: Boolean(document.getElementById('set-haptics')?.checked),
    wakeLock: Boolean(document.getElementById('set-wakelock')?.checked),
    barbellWeight: Number(document.getElementById('set-barbell')?.value) || 20,
    weeklyGoalWorkouts: Math.max(1, Math.min(7, Number(document.getElementById('set-weekly-goal')?.value) || 4)),
    bodyType: state.settings?.bodyType === 'f' ? 'f' : 'm',
    weightUnit: document.getElementById('set-weight-unit')?.value === 'lb' ? 'lb' : 'kg'
  };
  saveState();
  showToast('App-Einstellungen gespeichert.');
}

async function handleSaveCloudConfig() {
  await saveCloudConfig({
    url: document.getElementById('cloud-url')?.value,
    anonKey: document.getElementById('cloud-anon-key')?.value,
    autoSync: document.getElementById('cloud-autosync')?.checked,
    displayName: document.getElementById('cloud-display-name')?.value,
    gym: document.getElementById('cloud-gym')?.value
  });
}

async function handleCloudSignUp() {
  const email = document.getElementById('cloud-email')?.value || '';
  const pw = document.getElementById('cloud-password')?.value || '';
  if (!email || !pw) return showToast('Bitte E-Mail & Passwort eingeben.');
  try {
    await signUpCloud(email, pw);
    showToast('Registrierung erfolgreich! Prüfe ggf. deine E-Mail.');
  } catch (err) {
    showToast(`Cloud-Fehler: ${err.message || err}`);
  }
}

async function handleCloudSignIn() {
  const email = document.getElementById('cloud-email')?.value || '';
  const pw = document.getElementById('cloud-password')?.value || '';
  if (!email || !pw) return showToast('Bitte E-Mail & Passwort eingeben.');
  try {
    await signInCloud(email, pw);
    showToast('In Cloud angemeldet!');
    await socialModCache?.refreshCloudSocial?.();
  } catch (err) {
    showToast(`Login-Fehler: ${err.message || err}`);
  }
}

async function handleCloudPush() {
  try {
    await pushCloudState();
    showToast('☁️ Daten in die Cloud hochgeladen!');
  } catch (err) {
    showToast(`Upload-Fehler: ${err.message || err}`);
  }
}

async function handleCloudPull() {
  try {
    const ok = await pullCloudState();
    if (ok) {
      applyThemeCalibration();
      updateReadiness(true);
      syncBodyStatsInputs();
      showToast('☁️ Daten aus der Cloud geladen!');
    } else {
      showToast('Kein Cloud-Backup gefunden.');
    }
  } catch (err) {
    showToast(`Download-Fehler: ${err.message || err}`);
  }
}

async function copySupabaseSql() {
  try {
    await navigator.clipboard.writeText(SUPABASE_SQL_SETUP);
    showToast('SQL-Schema kopiert!');
  } catch {
    showToast('Bitte SQL manuell markieren & kopieren.');
  }
}

function handleSaveAiConfig() {
  saveIntegrations({
    ai: {
      apiKey: String(document.getElementById('ai-api-key')?.value || '').trim(),
      model: String(document.getElementById('ai-model')?.value || 'gemini-2.5-flash').trim()
    }
  });
  coachModCache?.updateCoachModeBadge?.();
  showToast('KI-Konfiguration gespeichert (Gemini 2.5).');
}

function renderCloudStatusUI(info) {
  const pill = document.getElementById('cloud-status-badge');
  const txt = document.getElementById('cloud-status-text');
  if (pill) {
    pill.textContent = info.connected ? 'Verbunden' : info.configured ? 'Bereit' : 'Lokal';
    pill.className = info.connected
      ? 'px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 text-[10px] font-extrabold'
      : 'px-2 py-0.5 rounded-full surface-soft text-muted text-[10px] font-extrabold';
  }
  if (txt) {
    if (info.connected) {
      const syncTxt = info.lastSyncAt
        ? ` • Letzter Sync: ${new Date(info.lastSyncAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`
        : '';
      txt.textContent = `Angemeldet als ${info.email}${syncTxt}`;
    } else if (info.configured) {
      txt.textContent = 'Supabase konfiguriert – melde dich unten an.';
    } else {
      txt.textContent = 'Läuft 100 % lokal. Optional Supabase verbinden für Cloud-Sync & Live-Liga.';
    }
  }
}

function updateOfflineBadge() {
  const pill = document.getElementById('offline-pill');
  if (pill) pill.classList.toggle('hidden', navigator.onLine);
}

function renderAll() {
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setTxt('header-streak', state.streak);
  setTxt('header-workouts', state.totalWorkouts);
  setTxt('home-volume-total', formatVolume(state.totalVolume || 0, state.settings?.weightUnit || 'kg'));
  setTxt('home-arcade-best', state.flappyHighScore || 0);
  setTxt('home-shakes', state.shakes || 0);
  setTxt('home-next-wo-name', state.templates?.[0]?.name || 'Ersten Plan erstellen');
  const proBadge = document.getElementById('pro-plan-badge');
  if (proBadge) {
    const isPro = state.profile?.plan !== 'free';
    proBadge.textContent = isPro ? 'PRO • Beta' : 'FREE';
    proBadge.className = isPro
      ? 'px-2 py-0.5 rounded-full accent-bg text-[9px] font-black'
      : 'px-2 py-0.5 rounded-full surface-card border text-[9px] font-black text-muted';
  }
  syncUiModeButtons();

  setTxt('home-kcal-badge', Math.round(getDayTotals(getTodayKey()).kcal || 0));
  renderHomeDashboard();
  lifeModCache?.renderLifeHomeCard?.();
  if (currentTab === 'life') lifeModCache?.renderLifeTab?.();
  renderOnboardingBanner();
  renderTemplates();
  renderTrophies();
  renderQuestsCard();
  renderWorkoutHistory();
  renderTrainingAnalytics();
  renderExerciseProgress();
  nutritionModCache?.renderNutritionTabAll?.();
  microsModCache?.renderMicrosCard?.();
  renderWeightChart();
  renderBodyHistoryChart();
  heatmapModCache?.renderHeatmap?.();
  socialModCache?.renderSocialAll?.();
  challengesModCache?.renderChallengesPanel?.();
  wrappedModCache?.renderBodyAnalyticsCards?.();
  healthModCache?.renderBodyHealthCard?.();
  healthModCache?.renderFocusHrPill?.();
  liveHubModCache?.renderLiveHubPanel?.();
  updateBackupHealthBadge();
  calc1RM();
  updateGlobalTimerUI();
  coachModCache?.updateCoachModeBadge?.();
  updateActiveWorkoutBanner();
  createIcons({ icons: APP_ICONS });
}

// Globale Handler für HTML onclick / oninput / onchange / onkeydown
Object.assign(window, {
  showToast,
  triggerPwaInstall,
  toggleDarkMode,
  setUiMode,
  startNextWorkout,
  openProfileHubModal,
  switchProfileHubTab,
  toggleFounderProPlan,
  handleCloudGoogleSignIn,
  handleCloudMagicLink,
  switchTab,
  lifeAction: (name, ...a) => getLifeMod().then((m) => m.lifeAction(name, ...a)),
  updateReadiness,
  openTimerModal,
  setGlobalTimer,
  toggleGlobalTimer,
  exportBackup,
  importBackup,
  openSettingsModal,
  closeSettingsModal,
  saveAppPreferences,
  handleSaveCloudConfig,
  handleCloudSignUp,
  handleCloudSignIn,
  handleCloudPush,
  handleCloudPull,
  signOutCloud,
  copySupabaseSql,
  handleSaveAiConfig,
  closeModal,
  // Heatmap (Lazy-loaded)
  switchHeatmapView: (m) => getHeatmapMod().then((h) => h.switchHeatmapView(m)),
  setHeatmapColorMode: (m) => getHeatmapMod().then((h) => h.setHeatmapColorMode(m)),
  setHeatmap3DView: (s) => getHeatmapMod().then((h) => h.setHeatmap3DView(s)),
  setHeatmapBodyType: (t) => getHeatmapMod().then((h) => h.setHeatmapBodyType(t)),
  toggleHeatmap3DSpin: () => getHeatmapMod().then((h) => h.toggleHeatmap3DSpin()),
  zoomHeatmap3D: (d) => getHeatmapMod().then((h) => h.zoomHeatmap3D(d)),
  resetHeatmapCamera: () => getHeatmapMod().then((h) => h.resetHeatmapCamera()),
  handleCustomGlbUpload: (e) => getHeatmapMod().then((h) => h.handleCustomGlbUpload(e)),
  selectMuscleInfo: (m) => getHeatmapMod().then((h) => h.selectMuscleInfo(m)),
  adjustSelectedMuscle: (d) => getHeatmapMod().then((h) => h.adjustSelectedMuscle(d)),
  loadHeatmapDemo: () => getHeatmapMod().then((h) => h.loadHeatmapDemo()),
  resetHeatmap: () => getHeatmapMod().then((h) => h.resetHeatmap()),
  // Training & Sub-Tabs & Plan Sharing
  switchTrainingSubTab,
  switchExtrasSubTab,
  setNwCategoryFilter,
  addNwBuilderSet,
  removeNwBuilderSet,
  updateNwBuilderSet,
  toggleNwExtraWeight,
  openExerciseLibraryModal,
  filterExerciseLibrary,
  closeExerciseInfoModal,
  setEx3DView,
  toggleEx3DPlay,
  cycleEx3DSpeed,
  zoomEx3D,
  jumpFocusToSet,
  addFocusSet,
  skipFocusSet,
  deleteFocusSet,
  toggleSkipActiveSet,
  toggleFocusLockScreenWidget,
  openLockScreenPreview,
  openLegalModal: (t) => getLegalMod().then((m) => m.openLegalModal(t)),
  switchLegalTab: (t) => getLegalMod().then((m) => m.switchLegalTab(t)),
  clearAppCacheOnly: () => getLegalMod().then((m) => m.clearAppCacheOnly()),
  deleteAllUserDataGdpr: () => getLegalMod().then((m) => m.deleteAllUserDataGdpr()),
  exportBackupAndShow: () => getLegalMod().then((m) => m.exportBackupAndShow()),
  estimateMealQuickPick: (id) => getNutritionMod().then((n) => n.estimateMealQuickPick(id)),
  createDeloadWorkoutPlan,
  toggleVoiceWorkoutLogger,
  submitManualVoiceCommand,
  toggleTempoCoach,
  cycleTempoPreset,
  stepActiveSetVal,
  stepFocusVal,
  syncCompletedSessionToTemplate,
  openJointGuardModal,
  selectJointGuard,
  applyJointSafeSwap,
  startMesocycle,
  applyMesocycleWeekToPlans,
  advanceMesocycleWeek,
  resetMesocycle,
  openPlanShareModal,
  openPlanImportModal,
  copySharedPlanCode,
  copySharedPlanLink,
  importSharedPlanFromInput,
  openNewWorkoutModal,
  openEditWorkoutModal,
  closeNewWorkoutModal,
  deleteTemplateByIdx,
  openTemplatesModal,
  addPresetPlan,
  renderNwExerciseSuggestions,
  selectNwSuggestionByIdx,
  setNwWeight,
  addExToDraft,
  toggleDraftSuperset,
  moveDraftEx,
  removeDraftEx,
  saveCustomWorkout,
  startWorkout,
  startWorkoutByIdx,
  toggleActiveSet,
  toggleActiveSuperset,
  applyProgressionToActiveEx,
  applyProgressionInFocus,
  openExerciseInfoModal,
  cycleActiveSetType,
  cycleActiveSetRPE,
  cycleExerciseMode,
  cycleExerciseRest,
  generateWarmupSets,
  updateActiveSetVal,
  swapExerciseAt,
  updateExerciseNote,
  addSetToActiveEx,
  removeSetFromActiveEx,
  toggleActiveAddExercise,
  renderActiveExSuggestions,
  addExerciseToActiveSession,
  addExerciseToActiveSessionByIdx,
  openFocusMode,
  closeFocusMode,
  cycleFocusSetType,
  cycleFocusSetRPE,
  cycleFocusRestPreset,
  swapCurrentExercise,
  openPlateModalFromFocus,
  resetFocusRest,
  completeFocusSet,
  finishActiveWorkout,
  copyWorkoutSummary,
  selectProgressExercise,
  toggleHistoryItem,
  openPlateModal,
  renderPlateCalculation,
  openMobilityFlow,
  closeMobilityFlow,
  nextMobilityStep,
  logWeightEntry,
  calcBodyFat,
  setBodyHistoryMetric,
  calc1RM,
  // Ernährung (Lazy-loaded Bundle Turbo)
  shiftNutritionDay: (d) => getNutritionMod().then((n) => n.shiftNutritionDay(d)),
  jumpNutritionToday: () => getNutritionMod().then((n) => n.jumpNutritionToday()),
  openMacroChefModal: () => getNutritionMod().then((n) => n.openMacroChefModal()),
  renderMacroChefModal: () => getNutritionMod().then((n) => n.renderMacroChefModal()),
  setMacroChefSlot: (s) => getNutritionMod().then((n) => n.setMacroChefSlot(s)),
  addMacroChefFridgeChip: (c) => getNutritionMod().then((n) => n.addMacroChefFridgeChip(c)),
  logMacroChefMeal: (id, sc) => getNutritionMod().then((n) => n.logMacroChefMeal(id, sc)),
  logMacroChefCombo: () => getNutritionMod().then((n) => n.logMacroChefCombo()),
  addMacroChefToShopping: (id) => getNutritionMod().then((n) => n.addMacroChefToShopping(id)),
  generateAiMacroChefRecipe: () => getNutritionMod().then((n) => n.generateAiMacroChefRecipe()),
  logAiMacroChefRecipe: (i) => getNutritionMod().then((n) => n.logAiMacroChefRecipe(i)),
  addAiMacroChefToShopping: (i) => getNutritionMod().then((n) => n.addAiMacroChefToShopping(i)),
  openMealPrepModal: () => getNutritionMod().then((n) => n.openMealPrepModal()),
  generateWeeklyMealPlan: () => getNutritionMod().then((n) => n.generateWeeklyMealPlan()),
  logWeeklyPlanDay: (i) => getNutritionMod().then((n) => n.logWeeklyPlanDay(i)),
  addWeeklyPlanToShoppingList: () => getNutritionMod().then((n) => n.addWeeklyPlanToShoppingList()),
  addSteps: (nVal) => getNutritionMod().then((n) => n.addSteps(nVal)),
  setStepsManual: (v) => getNutritionMod().then((n) => n.setStepsManual(v)),
  applyCalibratedTdee: () => getNutritionMod().then((n) => n.applyCalibratedTdee()),
  shareShoppingListChecklist: () => getNutritionMod().then((n) => n.shareShoppingListChecklist()),
  // Form-Check (IndexedDB)
  handleFormCheckUpload,
  setFormCheckCompare,
  updateFormCheckSlider,
  deleteFormCheckPhoto,
  openNutritionGoalsModal: () => getNutritionMod().then((n) => n.openNutritionGoalsModal()),
  closeNutritionGoalsModal: () => getNutritionMod().then((n) => n.closeNutritionGoalsModal()),
  autoCalculateNutritionGoals: () => getNutritionMod().then((n) => n.autoCalculateNutritionGoals()),
  saveNutritionGoals: () => getNutritionMod().then((n) => n.saveNutritionGoals()),
  setFoodCategoryByIdx: (i) => getNutritionMod().then((n) => n.setFoodCategoryByIdx(i)),
  renderFoodList: () => getNutritionMod().then((n) => n.renderFoodList()),
  selectMealSlot: (s) => getNutritionMod().then((n) => n.selectMealSlot(s)),
  addWater: (ml) => getNutritionMod().then((n) => n.addWater(ml)),
  selectDisplayedFood: (i) => getNutritionMod().then((n) => n.selectDisplayedFood(i)),
  toggleFavoriteDisplayedFood: () => getNutritionMod().then((n) => n.toggleFavoriteDisplayedFood()),
  deleteCustomFoodDisplayed: () => getNutritionMod().then((n) => n.deleteCustomFoodDisplayed()),
  searchFoodOnline: () => getNutritionMod().then((n) => n.searchFoodOnline()),
  setCalcGrams: (g) => getNutritionMod().then((n) => n.setCalcGrams(g)),
  updateFoodCalc: () => getNutritionMod().then((n) => n.updateFoodCalc()),
  logSelectedFood: () => getNutritionMod().then((n) => n.logSelectedFood()),
  copyYesterdayMeals: () => getNutritionMod().then((n) => n.copyYesterdayMeals()),
  saveMealSlotAsFavorite: (s) => getNutritionMod().then((n) => n.saveMealSlotAsFavorite(s)),
  logSavedMeal: (id) => getNutritionMod().then((n) => n.logSavedMeal(id)),
  deleteSavedMeal: (id) => getNutritionMod().then((n) => n.deleteSavedMeal(id)),
  removeDiaryItem: (i) => getNutritionMod().then((n) => n.removeDiaryItem(i)),
  addSelectedToShoppingList: () => getNutritionMod().then((n) => n.addSelectedToShoppingList()),
  addRecipeToShoppingList: () => getNutritionMod().then((n) => n.addRecipeToShoppingList()),
  openFoodPhotoModal: () => getNutritionMod().then((n) => n.openFoodPhotoModal()),
  handleFoodPhotoFile: (e) => getNutritionMod().then((n) => n.handleFoodPhotoFile(e)),
  logScannedPhotoFood: () => getNutritionMod().then((n) => n.logScannedPhotoFood()),
  toggleShoppingItem: (i) => getNutritionMod().then((n) => n.toggleShoppingItem(i)),
  clearShoppingList: () => getNutritionMod().then((n) => n.clearShoppingList()),
  openCustomFoodModal: () => getNutritionMod().then((n) => n.openCustomFoodModal()),
  closeCustomFoodModal: () => getNutritionMod().then((n) => n.closeCustomFoodModal()),
  switchCustomFoodTab: (t) => getNutritionMod().then((n) => n.switchCustomFoodTab(t)),
  saveSingleCustomFood: () => getNutritionMod().then((n) => n.saveSingleCustomFood()),
  renderRecipeSuggestions: () => getNutritionMod().then((n) => n.renderRecipeSuggestions()),
  addRecipeIngredientByIdx: (i) => getNutritionMod().then((n) => n.addRecipeIngredientByIdx(i)),
  removeRecipeIngredient: (i) => getNutritionMod().then((n) => n.removeRecipeIngredient(i)),
  saveRecipe: () => getNutritionMod().then((n) => n.saveRecipe()),
  openBarcodeScanner: () => getNutritionMod().then((n) => n.openBarcodeScanner()),
  closeBarcodeScanner: () => getNutritionMod().then((n) => n.closeBarcodeScanner()),
  lookupBarcode: (c) => getNutritionMod().then((n) => n.lookupBarcode(c)),
  setWeeklyChartMetric: (m) => getNutritionMod().then((n) => n.setWeeklyChartMetric(m)),
  toggleFasting: () => getNutritionMod().then((n) => n.toggleFasting()),
  toggleSupplement: (s) => getNutritionMod().then((n) => n.toggleSupplement(s)),
  // Social (Lazy-loaded Bundle Turbo + IG/MBTI Overhaul)
  switchBuddyMode: (m) => getSocialMod().then((s) => s.switchBuddyMode(m)),
  switchSocialTab: (t) => getSocialMod().then((s) => s.switchSocialTab(t)),
  triggerBuddySwipe: (l) => getSocialMod().then((s) => s.triggerBuddySwipe(l)),
  openBuddyDetailModal: (p) => getSocialMod().then((s) => s.openBuddyDetailModal(p)),
  triggerBuddySwipeFromDetail: (l) => getSocialMod().then((s) => s.triggerBuddySwipeFromDetail(l)),
  openChatFromMatchPopup: () => getSocialMod().then((s) => s.openChatFromMatchPopup()),
  openMatchChatByIdx: (i) => getSocialMod().then((s) => s.openMatchChatByIdx(i)),
  closeMatchChat: () => getSocialMod().then((s) => s.closeMatchChat()),
  sendMatchChat: () => getSocialMod().then((s) => s.sendMatchChat()),
  setSocialSort: (k) => getSocialMod().then((s) => s.setSocialSort(k)),
  setSocialFilterTag: (t) => getSocialMod().then((s) => s.setSocialFilterTag(t)),
  matchAlternativeProfile: (id) => getSocialMod().then((s) => s.matchAlternativeProfile(id)),
  openMySocialProfile: () => getSocialMod().then((s) => s.openMySocialProfile()),
  openMatchedProfileByIdx: (i) => getSocialMod().then((s) => s.openMatchedProfileByIdx(i)),
  showIgPostCaption: (i) => getSocialMod().then((s) => s.showIgPostCaption(i)),
  openPersonalityQuizModal: () => getSocialMod().then((s) => s.openPersonalityQuizModal()),
  answerQuizQuestion: (q, c) => getSocialMod().then((s) => s.answerQuizQuestion(q, c)),
  toggleQuizInterest: (t) => getSocialMod().then((s) => s.toggleQuizInterest(t)),
  finishPersonalityQuiz: () => getSocialMod().then((s) => s.finishPersonalityQuiz()),
  openEditSocialProfileModal: () => getSocialMod().then((s) => s.openEditSocialProfileModal()),
  handleSocialAvatarUpload: (e) => getSocialMod().then((s) => s.handleSocialAvatarUpload(e)),
  toggleEditInterest: (t) => getSocialMod().then((s) => s.toggleEditInterest(t)),
  saveSocialProfileEdits: () => getSocialMod().then((s) => s.saveSocialProfileEdits()),
  // v15 Pose Coach, Micros, Fridge Scan & Vault
  restoreFromVaultUI,
  openPoseCoachModal: (ex) => getPoseCoachMod().then((p) => p.openPoseCoachModal(ex)),
  closePoseCoachModal: () => getPoseCoachMod().then((p) => p.closePoseCoachModal()),
  selectPoseExercise: (ex) => getPoseCoachMod().then((p) => p.selectPoseExercise(ex)),
  startPoseCamera: () => getPoseCoachMod().then((p) => p.startPoseCamera()),
  togglePoseDemo: () => getPoseCoachMod().then((p) => p.togglePoseDemo()),
  resetPoseCounter: () => getPoseCoachMod().then((p) => p.resetPoseCounter()),
  applyPoseRepsToWorkout: () => getPoseCoachMod().then((p) => p.applyPoseRepsToWorkout()),
  addMicroPreset: (id) => getMicrosMod().then((m) => m.addMicroPreset(id)),
  resetTodayMicros: () => getMicrosMod().then((m) => m.resetTodayMicros()),
  openFridgeScannerModal: () => getMicrosMod().then((m) => m.openFridgeScannerModal()),
  handleFridgePhotoFile: (e) => getMicrosMod().then((m) => m.handleFridgePhotoFile(e)),
  toggleFridgeDetectedChip: (n) => getMicrosMod().then((m) => m.toggleFridgeDetectedChip(n)),
  applyFridgeIngredientsToChef: () => getMicrosMod().then((m) => m.applyFridgeIngredientsToChef()),
  // v14 Health / Wearables, Wrapped & Live P2P Hub (Lazy-loaded)
  setHistorySearch,
  setHistoryFilter,
  openHealthHubModal: () => getHealthMod().then((h) => h.openHealthHubModal()),
  connectBleHeartRate: () => getHealthMod().then((h) => h.connectBleHeartRate()),
  disconnectBleHeartRate: () => getHealthMod().then((h) => h.disconnectBleHeartRate()),
  toggleHrSimulator: () => getHealthMod().then((h) => h.toggleHrSimulator()),
  handleHealthFileImport: (e) => getHealthMod().then((h) => h.handleHealthFileImport(e)),
  importDemoHealthData: () => getHealthMod().then((h) => h.importDemoHealthData()),
  setMaxHrSetting: (v) => getHealthMod().then((h) => h.setMaxHrSetting(v)),
  toggleHealthHrInFocus: (c) => getHealthMod().then((h) => h.toggleHealthHrInFocus(c)),
  openWrappedModal: (p) => getWrappedMod().then((w) => w.openWrappedModal(p)),
  setWrappedPeriod: (p) => getWrappedMod().then((w) => w.setWrappedPeriod(p)),
  shareWrappedStoryCard: () => getWrappedMod().then((w) => w.shareWrappedStoryCard()),
  setExProgressMetric: (m) => getWrappedMod().then((w) => w.setExProgressMetric(m)),
  setTargetWeight: (v) => getWrappedMod().then((w) => w.setTargetWeight(v)),
  createLiveGymRoom: () => getLiveHubMod().then((l) => l.createLiveGymRoom()),
  joinLiveGymRoom: () => getLiveHubMod().then((l) => l.joinLiveGymRoom()),
  applyLiveRoomAnswer: () => getLiveHubMod().then((l) => l.applyLiveRoomAnswer()),
  startLiveDemoPartner: () => getLiveHubMod().then((l) => l.startLiveDemoPartner()),
  leaveLiveGymRoom: () => getLiveHubMod().then((l) => l.leaveLiveGymRoom()),
  sendLiveRoomChat: () => getLiveHubMod().then((l) => l.sendLiveRoomChat()),
  copyLiveSignalOut: () => getLiveHubMod().then((l) => l.copyLiveSignalOut()),
  saveAiProxyUrl: () => getLiveHubMod().then((l) => l.saveAiProxyUrl()),
  copyCloudInviteLink: () => getLiveHubMod().then((l) => l.copyCloudInviteLink()),
  importCloudInviteFromInput: () => getLiveHubMod().then((l) => l.importCloudInviteFromInput()),
  copyEdgeWorkerCode: () => getLiveHubMod().then((l) => l.copyEdgeWorkerCode()),
  // v13 Settings Studio, Theme & i18n
  switchSettingsTab,
  selectStudioThemePreset,
  setCustomThemeColor,
  updateThemeSlider,
  toggleStudioGrid,
  resetThemeCalibration,
  setAppLanguage: (lang) => getI18nMod().then((m) => m.setAppLanguage(lang)),
  toggleFocusCustomizePopup,
  toggleFocusModule,
  adjustFocusRestTarget,
  // Audio Studio & Widgets (Lazy-loaded)
  switchAudioMode: (m) => getAudioMod().then((a) => a.switchAudioMode(m)),
  loadCustomSpotify: () => getAudioMod().then((a) => a.loadCustomSpotify()),
  loadCustomApple: () => getAudioMod().then((a) => a.loadCustomApple()),
  handleMp3Upload: (e) => getAudioMod().then((a) => a.handleMp3Upload(e)),
  playMp3Track: (i) => getAudioMod().then((a) => a.playMp3Track(i)),
  selectSpotifyPreset: (id) => getAudioMod().then((a) => a.selectSpotifyPreset(id)),
  selectApplePreset: (id) => getAudioMod().then((a) => a.selectApplePreset(id)),
  playFocusBeat: (id) => getAudioMod().then((a) => a.playFocusBeat(id)),
  pinEmbedToWidget: (s) => getAudioMod().then((a) => a.pinEmbedToWidget(s)),
  saveSpotifyClientId: () => getAudioMod().then((a) => a.saveSpotifyClientId()),
  copySpotifyRedirectUri: () => getAudioMod().then((a) => a.copySpotifyRedirectUri()),
  connectSpotifyPKCE: () => getAudioMod().then((a) => a.connectSpotifyPKCE()),
  disconnectSpotify: () => getAudioMod().then((a) => a.disconnectSpotify()),
  initSpotifyWebPlaybackSDK: () => getAudioMod().then((a) => a.initSpotifyWebPlaybackSDK()),
  saveAppleDevToken: () => getAudioMod().then((a) => a.saveAppleDevToken()),
  connectAppleMusicKit: () => getAudioMod().then((a) => a.connectAppleMusicKit()),
  disconnectAppleMusic: () => getAudioMod().then((a) => a.disconnectAppleMusic()),
  musicTogglePlay: () => getAudioMod().then((a) => a.musicTogglePlay()),
  musicNextTrack: () => getAudioMod().then((a) => a.musicNextTrack()),
  musicPrevTrack: () => getAudioMod().then((a) => a.musicPrevTrack()),
  musicSetVolume: (v) => getAudioMod().then((a) => a.musicSetVolume(v)),
  toggleMusicWidgetPopup: (f) => getAudioMod().then((a) => a.toggleMusicWidgetPopup(f)),
  dismissMusicWidget: () => getAudioMod().then((a) => a.dismissMusicWidget()),
  openMusicStudioFromWidget: () => getAudioMod().then((a) => a.openMusicStudioFromWidget()),
  openFocusFromMusicWidget: () => getAudioMod().then((a) => a.openFocusFromMusicWidget()),
  // Coach (Lazy-loaded Bundle Turbo)
  askCoachPreset: (q) => getCoachMod().then((c) => c.askCoachPreset(q)),
  sendCoachMsg: () => getCoachMod().then((c) => c.sendCoachMsg()),
  generatePlanInCoach: () => getCoachMod().then((c) => c.generatePlanInCoach()),
  saveLastGeneratedPlan: () => getCoachMod().then((c) => c.saveLastGeneratedPlan()),
  // IRON RUSH Arcade (Lazy-loaded)
  openArcadeGame: () => getArcadeMod().then((a) => a.openArcadeGame()),
  closeArcadeGame: () => getArcadeMod().then((a) => a.closeArcadeGame()),
  resetArcadeGame: () => getArcadeMod().then((a) => a.resetArcadeGame()),
  boostArcadeHero: () => getArcadeMod().then((a) => a.boostArcadeHero()),
  toggleArcadeMute: () => getArcadeMod().then((a) => a.toggleArcadeMute()),
  toggleArcadePause: () => getArcadeMod().then((a) => a.toggleArcadePause()),
  toggleArcadeShop: () => getArcadeMod().then((a) => a.toggleArcadeShop()),
  buyOrEquipSkin: (id) => getArcadeMod().then((a) => a.buyOrEquipSkin(id)),
  buyOrEquipArena: (id) => getArcadeMod().then((a) => a.buyOrEquipArena(id)),
  // Engagement (Onboarding, Quests, Share-Card, Exports, Reminders)
  openOnboardingModal,
  onboardingStepTo,
  updateOnboardingPreview,
  completeOnboarding,
  skipOnboarding,
  claimQuestReward,
  generateWorkoutShareCard,
  exportWorkoutsCsv,
  exportNutritionCsv,
  openPrintableReport,
  saveReminderSettings,
  sendTestReminder,
  // v12 Super-Features (Lazy-loaded)
  openAnatomyStoryModal: () => getStoryCardMod().then((s) => s.openAnatomyStoryModal()),
  setStoryCardTheme: (t) => getStoryCardMod().then((s) => s.setStoryCardTheme(t)),
  setStoryCardMode: (m) => getStoryCardMod().then((s) => s.setStoryCardMode(m)),
  shareAnatomyStoryCard: () => getStoryCardMod().then((s) => s.shareAnatomyStoryCard()),
  copyStoryCardCaption: () => getStoryCardMod().then((s) => s.copyStoryCardCaption()),
  openAutopilotModal: () => getAutopilotMod().then((a) => a.openAutopilotModal()),
  setAutopilotOption: (k, v) => getAutopilotMod().then((a) => a.setAutopilotOption(k, v)),
  rerollAutopilotExercise: (i) => getAutopilotMod().then((a) => a.rerollAutopilotExercise(i)),
  saveAutopilotPlan: (s) => getAutopilotMod().then((a) => a.saveAutopilotPlan(s)),
  selectChallengeMode: (m) => getChallengesMod().then((c) => c.selectChallengeMode(m)),
  createChallenge: () => getChallengesMod().then((c) => c.createChallenge()),
  createDemoRivalChallenge: () => getChallengesMod().then((c) => c.createDemoRivalChallenge()),
  shareChallengeById: (id) => getChallengesMod().then((c) => c.shareChallengeById(id)),
  copyChallengeCodeById: (id) => getChallengesMod().then((c) => c.copyChallengeCodeById(id)),
  importChallengeFromInput: () => getChallengesMod().then((c) => c.importChallengeFromInput()),
  deleteChallengeById: (id) => getChallengesMod().then((c) => c.deleteChallengeById(id))
});

// App Bootstrap
function boot() {
  initModals();
  configureTraining({
    showToast,
    switchTab: (tab) => {
      if (tab === 'training') currentTrainingSubTab = 'workouts';
      switchTab(tab);
    },
    onActiveSessionChange: () => updateActiveWorkoutBanner(),
    onHeatmapChanged: () => heatmapModCache?.renderHeatmap?.(),
    onRestCueDuck: (ms) => audioModCache?.duckMusicForRestCue?.(ms),
    onFocusModeOpen: (isOpen = true) => getAudioMod().then((a) => a.setFocusModeOpen(isOpen)),
    onWorkoutSetBroadcast: (ev) => liveHubModCache?.broadcastLiveWorkoutEvent?.(ev),
    onProChartRender: (ex) => getWrappedMod().then((w) => w.renderProExerciseChart(ex)),
    isApexAudioPlaying: () => Boolean(audioModCache?.isApexAudioPlaying?.())
  });
  configureEngagement({
    showToast,
    onUpdate: () => renderAll(),
    onBodyTypeChanged: (gender) => {
      if (heatmapModCache) heatmapModCache.setHeatmapBodyType(gender);
    }
  });
  configureCloud({ showToast, onStatusChange: renderCloudStatusUI });
  configureFormCheck({ showToast });

  loadState();
  initFormCheck();
  importSharedPlanFromUrl();
  if (typeof window !== 'undefined' && window.location?.search?.includes('challenge=')) {
    getChallengesMod().then((c) => c.importChallengeFromUrl());
  }
  if (typeof window !== 'undefined' && window.location?.search?.includes('cloud=')) {
    getLiveHubMod().then((l) => l.importCloudInviteFromUrl());
  }
  if (typeof window !== 'undefined' && window.location?.search?.includes('live=')) {
    getLiveHubMod().then((l) => l.prefillLiveInviteFromUrl());
  }
  if (typeof window !== 'undefined' && window.location?.search?.includes('legal=')) {
    const leg = new URLSearchParams(window.location.search).get('legal');
    getLegalMod().then((m) => m.openLegalModal(leg === 'privacy' ? 'privacy' : 'impressum'));
  }
  onStateChange(() => renderAll());

  applyThemeCalibration();
  document.documentElement.classList.toggle('ui-simple', (state.settings?.uiMode || 'simple') === 'simple');
  if (state.settings?.lang && state.settings.lang !== 'de') {
    getI18nMod().then((m) => m.applyLanguageToDom(state.settings.lang));
  }
  try {
    if (window.location?.search?.includes('code=') && sessionStorage?.getItem?.('apex_sp_verifier')) {
      getAudioMod().then((a) => a.handleSpotifyOAuthCallback());
    } else if (integrations.music?.spotifyAccessToken) {
      getAudioMod().then((a) => a.resumeConnectedMusicIfAny());
    }
  } catch {}
  updateReadiness(true);
  syncBodyStatsInputs();
  updateOfflineBadge();
  renderAll();
  setTimeout(() => getLifeMod().then((m) => m.renderLifeHomeCard()), 250);
  handleShortcutFromUrl();
  initCloud().then(() => {
    if (isConnected()) getSocialMod().then((s) => s.refreshCloudSocial());
  });

  try {
    const isStandalone = window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator?.standalone === true;
    if (window.__apexDeferredInstall) {
      deferredInstallPrompt = window.__apexDeferredInstall;
    }
    if (!isStandalone) {
      document.getElementById('pwa-install-banner')?.classList.remove('hidden');
    }
    registerSW({
      immediate: true,
      onOfflineReady() {
        showToast('✅ App ist jetzt komplett offline bereit!');
      }
    });
  } catch {}

  setInterval(() => {
    nutritionModCache?.updateFastingUI?.();
    updateActiveWorkoutBanner();
    checkReminders();
    if (checkDayRollover()) renderAll();
  }, 30000);
}

function handleShortcutFromUrl() {
  if (typeof window === 'undefined' || !window.location?.search) return;
  const params = new URLSearchParams(window.location.search);
  const sc = params.get('shortcut');
  if (!sc) return;
  if (sc === 'workout') {
    currentTrainingSubTab = 'workouts';
    switchTab('training');
  } else if (sc === 'food') {
    switchTab('nutrition');
  } else if (sc === 'chef') {
    switchTab('nutrition');
    getNutritionMod().then((n) => n.openMacroChefModal());
  } else if (sc === '3d') {
    currentTrainingSubTab = 'analytics';
    switchTab('training');
  } else if (sc === 'life') {
    switchTab('life');
  } else if (sc === 'bored') {
    switchTab('life');
    getLifeMod().then((m) => m.lifeAction('openBored'));
  }
  params.delete('shortcut');
  const clean = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}${window.location.hash}`;
  window.history?.replaceState?.({}, '', clean);
}

window.addEventListener('DOMContentLoaded', boot);
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById('pwa-install-banner')?.classList.remove('hidden');
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  document.getElementById('pwa-install-banner')?.classList.add('hidden');
  showToast('✅ APEX LIFE wurde als App installiert!');
});
window.addEventListener('online', () => {
  updateOfflineBadge();
  showToast('🌐 Wieder online!');
  if (isConnected()) socialModCache?.refreshCloudSocial?.();
});
window.addEventListener('offline', () => {
  updateOfflineBadge();
  showToast('📡 Offline-Modus aktiv');
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    syncGlobalTimerFromClock();
    syncFocusRestFromClock();
    if (checkDayRollover()) renderAll();
  }
});
window.addEventListener('resize', () => heatmapModCache?.resizeHeatmap3D?.());
