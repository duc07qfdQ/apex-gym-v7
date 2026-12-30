import { EXERCISE_CATALOG } from '../data/catalog.js';
import {
  ensureDayLog,
  getDayTotals,
  getEffectiveMuscleMap,
  integrations,
  saveState,
  state
} from '../state/store.js';
import {
  computeBodyFatValue,
  escapeHtml,
  getLastNDaysKeys,
  getTodayKey
} from '../utils/helpers.js';

let toastFn = () => {};
let lastGeneratedPlan = null;
let coachBusy = false;

export function configureCoach({ showToast }) {
  if (typeof showToast === 'function') toastFn = showToast;
}

export function askCoachPreset(question) {
  const inp = document.getElementById('coach-input');
  if (inp) inp.value = question;
  sendCoachMsg();
}

export function getCoachContextSummary() {
  const rd = state.readiness || { sleep: 8, energy: 8, fresh: 8 };
  const rdScore = Math.round(((rd.sleep + rd.energy + rd.fresh) / 30) * 100);
  const goals = state.nutritionGoals || { kcal: 2400, p: 160, c: 260, fat: 75, water: 2500 };
  const todayKey = getTodayKey();
  const todayLog = ensureDayLog(todayKey);
  const tot = getDayTotals(todayKey);
  const effMap = getEffectiveMuscleMap();

  const keys7 = getLastNDaysKeys(todayKey, 7);
  const loggedDays = keys7.map((k) => getDayTotals(k)).filter((t) => t.kcal > 0);
  const avg7Kcal = loggedDays.length ? Math.round(loggedDays.reduce((s, x) => s + x.kcal, 0) / loggedDays.length) : 0;
  const avg7P = loggedDays.length ? Math.round(loggedDays.reduce((s, x) => s + x.p, 0) / loggedDays.length) : 0;

  const pushLoad = (effMap['Brust'] || 0) + (effMap['Vordere Schulter'] || 0) + (effMap['Trizeps'] || 0);
  const pullLoad = (effMap['Lat / Rücken'] || 0) + (effMap['Bizeps'] || 0) + (effMap['Hintere Schulter'] || 0) + (effMap['Trapez'] || 0);
  const legLoad = (effMap['Quadrizeps'] || 0) + (effMap['Hamstrings'] || 0) + (effMap['Glutes / Po'] || 0) + (effMap['Waden'] || 0);

  const splits = [
    { key: 'push', name: 'Push (Brust/Schulter/Trizeps)', load: Number(pushLoad.toFixed(1)) },
    { key: 'pull', name: 'Pull (Rücken/Bizeps)', load: Number(pullLoad.toFixed(1)) },
    { key: 'legs', name: 'Leg Day (Beine/Po)', load: Number(legLoad.toFixed(1)) }
  ].sort((a, b) => a.load - b.load);

  const fatigued = Object.entries(effMap)
    .filter(([, s]) => s >= 5.5)
    .map(([k]) => k);

  const wLogs = state.weightLogs || [78];
  const curW = wLogs[wLogs.length - 1];
  const wDelta = (curW - wLogs[0]).toFixed(1);
  const kfa = computeBodyFatValue(state.bodyStats).toFixed(1);
  const lastWorkout = state.workoutHistory?.[0] || null;
  const prCount = Object.keys(state.exercisePRs || {}).length;

  return {
    rd,
    rdScore,
    goals,
    todayLog,
    tot,
    avg7Kcal,
    avg7P,
    effMap,
    splits,
    fatigued,
    curW,
    wDelta,
    kfa,
    lastWorkout,
    prCount
  };
}

export function generateCoachReply(rawQuestion) {
  const q = String(rawQuestion || '').toLowerCase();
  const ctx = getCoachContextSummary();

  if (
    q.includes('makro') || q.includes('kalorien') || q.includes('kcal') ||
    q.includes('essen') || q.includes('protein') || q.includes('ernährung') || q.includes('wasser')
  ) {
    const leftKcal = ctx.goals.kcal - Math.round(ctx.tot.kcal);
    const leftP = Math.max(0, Math.round(ctx.goals.p - ctx.tot.p));
    const leftW = Math.max(0, ctx.goals.water - (ctx.todayLog.waterMl || 0));
    const kcalText = leftKcal >= 0
      ? `Heute: ${Math.round(ctx.tot.kcal)}/${ctx.goals.kcal} kcal (noch ${leftKcal} offen).`
      : `Heute liegst du ${Math.abs(leftKcal)} kcal über deinem Ziel (${ctx.goals.kcal} kcal).`;
    const pText = leftP > 0
      ? ` Dir fehlen noch ${leftP}g Protein (${ctx.tot.p.toFixed(0)}/${ctx.goals.p}g).`
      : ` Proteinziel (${ctx.goals.p}g) bereits erreicht!`;
    const avgText = ctx.avg7Kcal > 0 ? ` 7-Tage-Schnitt: ${ctx.avg7Kcal} kcal / ${ctx.avg7P}g P.` : '';
    const wText = leftW > 0 ? ` Noch ca. ${leftW} ml Wasser.` : ` Wasserziel erreicht!`;
    return `${kcalText}${pText}${avgText}${wText}`;
  }

  if (
    q.includes('trainier') || q.includes('split') || q.includes('plan') ||
    q.includes('workout') || q.includes('übung') || q.includes('heute')
  ) {
    if (ctx.rdScore < 50) {
      return `Deine Readiness liegt nur bei ${ctx.rdScore}% (Schlaf ${ctx.rd.sleep}/10). Heute lieber aktive Erholung oder den 5-Min Mobility Flow!`;
    }
    const avoidTxt = ctx.fatigued.length ? ` Vorbelastet (72h): ${ctx.fatigued.join(', ')}.` : '';
    const lastTxt = ctx.lastWorkout ? ` Letzte Session: ${ctx.lastWorkout.name} (${ctx.lastWorkout.volume.toLocaleString('de-DE')} kg).` : '';
    const intens = ctx.rdScore >= 75
      ? 'Top-Readiness – ideal für schwere Sätze & PRs!'
      : 'Solide Readiness – fokussiere dich auf saubere Technik.';
    return `Laut deiner 72h-Heatmap ist **${ctx.splits[0].name}** am frischesten (${ctx.splits[0].load} eff. Sätze).${avoidTxt}${lastTxt} ${intens}`;
  }

  if (q.includes('pr') || q.includes('rekord') || q.includes('stärker') || q.includes('leistung')) {
    const prs = Object.values(state.exercisePRs || {})
      .sort((a, b) => (Number(b.best1RM) || 0) - (Number(a.best1RM) || 0))
      .slice(0, 3);
    if (!prs.length) {
      return 'Noch keine PRs gespeichert – hake im nächsten Workout Sätze ab, dann tracke ich deine Bestwerte automatisch!';
    }
    return `Du hast ${ctx.prCount} gespeicherte Übungs-PRs. Top-Werte: ${prs.map((p) => `${p.name} (${p.bestWeight} kg, e1RM ~${Math.round(p.best1RM)} kg)`).join(' • ')}.`;
  }

  if (
    q.includes('readiness') || q.includes('schlaf') || q.includes('müde') ||
    q.includes('regenerat') || q.includes('pause') || q.includes('erhol')
  ) {
    const supMiss = ['creatin', 'omega', 'vitd'].filter((k) => !ctx.todayLog.supplements?.[k]);
    const supHint = supMiss.length
      ? ` Offene Supplements: ${supMiss.map((k) => (k === 'creatin' ? 'Kreatin' : k === 'omega' ? 'Omega-3' : 'Vitamin D3')).join(', ')}.`
      : ' Alle Supplements heute abgehakt!';
    return `Readiness: ${ctx.rdScore}% (Schlaf ${ctx.rd.sleep}/10, Energie ${ctx.rd.energy}/10, Frische ${ctx.rd.fresh}/10).${ctx.fatigued.length ? ` Gönne ${ctx.fatigued.join(', ')} noch Regeneration.` : ' Alle Muskelgruppen sind bereit.'}${supHint}`;
  }

  if (
    q.includes('gewicht') || q.includes('kfa') || q.includes('abnehm') ||
    q.includes('aufbau') || q.includes('diät') || q.includes('fett')
  ) {
    return `Gewicht: ${ctx.curW} kg (Trend: ${Number(ctx.wDelta) > 0 ? '+' : ''}${ctx.wDelta} kg), geschätzter KFA: ${ctx.kfa}%. Tagesziel: ${ctx.goals.kcal} kcal (${ctx.goals.p}g Protein).`;
  }

  if (q.includes('bank') || q.includes('kniebeug') || q.includes('squat') || q.includes('kreuzheb') || q.includes('technik')) {
    return 'Technik-Tipp: Schulterblätter fixieren, Core vor jeder Wiederholung anspannen (Bracing), kontrollierte Exzentrik (2–3s) und volle ROM. Nutze den Hantelscheiben- & 1RM-Rechner im Training-Tab!';
  }

  if (q.includes('fasten') || q.includes('supplement') || q.includes('kreatin')) {
    const fastTxt = state.fastingStart
      ? `Dein Fasten-Timer läuft (${document.getElementById('fasting-clock')?.textContent || 'aktiv'}).`
      : 'Aktuell läuft kein Fasten-Timer.';
    return `${fastTxt} Kreatin (5g täglich) konstant jeden Tag nehmen – Zielwasser: ${ctx.goals.water} ml.`;
  }

  return `Status: Readiness ${ctx.rdScore}% • ${Math.round(ctx.tot.kcal)}/${ctx.goals.kcal} kcal (${ctx.tot.p.toFixed(0)}/${ctx.goals.p}g P) • ${ctx.prCount} PRs • Beste Wahl: ${ctx.splits[0].name}. Tippe auf „✨ Plan“, um direkt ein Workout zu erstellen!`;
}

async function callGeminiAPI(promptText) {
  const apiKey = integrations.ai?.apiKey?.trim();
  const proxyUrl = (integrations.ai?.proxyUrl || (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APEX_AI_PROXY_URL) || '').trim();
  if (!apiKey && !proxyUrl) return null;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  const model = integrations.ai?.model || 'gemini-2.5-flash';
  const bodyPayload = {
    contents: [{ parts: [{ text: promptText }] }],
    generationConfig: { temperature: 0.6, maxOutputTokens: 500 }
  };
  const url = proxyUrl
    ? `${proxyUrl.replace(/\/+$/, '')}/ai`
    : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(proxyUrl ? { model, body: bodyPayload } : bodyPayload)
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return text ? String(text).trim() : null;
}

export function generateOfflinePlan() {
  const ctx = getCoachContextSummary();
  const splitKey = ctx.splits[0].key;
  const setsCount = ctx.rdScore >= 75 ? 4 : ctx.rdScore < 50 ? 2 : 3;

  const blueprints = {
    push: {
      name: 'Smart Push (KI-Offline)',
      exercises: [
        { name: 'Bankdrücken (Langhantel)', group: 'Brust', sets: Array.from({ length: setsCount }, () => ({ w: 60, r: 8, type: 'N', done: false })) },
        { name: 'Schrägbankdrücken (Kurzhantel)', group: 'Brust', sets: Array.from({ length: 3 }, () => ({ w: 22.5, r: 10, type: 'N', done: false })) },
        { name: 'Seitheben (Kurzhantel)', group: 'Vordere Schulter', sets: Array.from({ length: 3 }, () => ({ w: 10, r: 14, type: 'N', done: false })) },
        { name: 'Trizepsdrücken am Kabel (Seil)', group: 'Trizeps', sets: Array.from({ length: 3 }, () => ({ w: 25, r: 12, type: 'N', done: false })) }
      ]
    },
    pull: {
      name: 'Smart Pull (KI-Offline)',
      exercises: [
        { name: 'Klimmzüge', group: 'Lat / Rücken', sets: Array.from({ length: setsCount }, () => ({ w: 0, r: 8, type: 'N', done: false })) },
        { name: 'Rudern am Kabel (sitzend)', group: 'Lat / Rücken', sets: Array.from({ length: 3 }, () => ({ w: 50, r: 10, type: 'N', done: false })) },
        { name: 'Face Pulls', group: 'Hintere Schulter', sets: Array.from({ length: 3 }, () => ({ w: 20, r: 15, type: 'N', done: false })) },
        { name: 'Hammer Curls', group: 'Bizeps', sets: Array.from({ length: 3 }, () => ({ w: 14, r: 12, type: 'N', done: false })) }
      ]
    },
    legs: {
      name: 'Smart Legs (KI-Offline)',
      exercises: [
        { name: 'Kniebeugen (Squats)', group: 'Quadrizeps', sets: Array.from({ length: setsCount }, () => ({ w: 70, r: 8, type: 'N', done: false })) },
        { name: 'Rumänisches Kreuzheben (RDL)', group: 'Hamstrings', sets: Array.from({ length: 3 }, () => ({ w: 60, r: 10, type: 'N', done: false })) },
        { name: 'Beinpresse', group: 'Quadrizeps', sets: Array.from({ length: 3 }, () => ({ w: 110, r: 12, type: 'N', done: false })) },
        { name: 'Wadenheben (stehend)', group: 'Waden', sets: Array.from({ length: 3 }, () => ({ w: 40, r: 15, type: 'N', done: false })) }
      ]
    }
  };

  return blueprints[splitKey] || blueprints.push;
}

function appendCoachBubble(html, isUser = false) {
  const box = document.getElementById('coach-messages');
  if (!box) return;
  if (isUser) {
    box.innerHTML += `<div class="flex justify-end"><div class="px-3 py-1.5 rounded-2xl accent-bg">${html}</div></div>`;
  } else {
    box.innerHTML += `<div class="surface-soft px-3 py-2 rounded-2xl">${html}</div>`;
  }
  box.scrollTop = box.scrollHeight;
}

export async function generatePlanInCoach() {
  if (coachBusy) return;
  coachBusy = true;
  appendCoachBubble('✨ Erstelle mir einen passenden Trainingsplan für heute', true);

  const ctx = getCoachContextSummary();
  let plan = null;
  let source = 'Offline-Coach';

  const hasCloudAi = Boolean(integrations.ai?.apiKey?.trim() || integrations.ai?.proxyUrl?.trim());
  if (hasCloudAi && navigator.onLine) {
    try {
      const prompt = `Du bist ein erfahrener Fitnesstrainer. Erstelle einen kompakten Trainingsplan (4 Übungen) als reines JSON ohne Markdown-Codeblock.
Kontext: Readiness ${ctx.rdScore}%, frischester Split: ${ctx.splits[0].name}, vorbelastete Muskeln: ${ctx.fatigued.join(', ') || 'keine'}.
Nutze idealerweise Übungen aus: ${EXERCISE_CATALOG.slice(0, 45).map((e) => e.name).join(', ')}.
Format: {"name":"Planname","exercises":[{"name":"Übung","group":"Brust","sets":[{"w":60,"r":10,"type":"N"}]}]}`;
      const raw = await callGeminiAPI(prompt);
      if (raw) {
        const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const parsed = JSON.parse(cleaned);
        if (parsed?.name && Array.isArray(parsed.exercises) && parsed.exercises.length) {
          plan = {
            name: String(parsed.name).slice(0, 50),
            exercises: parsed.exercises.slice(0, 6).map((ex) => ({
              name: String(ex.name || 'Übung').slice(0, 50),
              group: String(ex.group || 'Core / Bauch'),
              sets: Array.isArray(ex.sets) && ex.sets.length
                ? ex.sets.slice(0, 6).map((s) => ({ w: Number(s.w) || 0, r: Number(s.r) || 10, type: s.type || 'N', done: false }))
                : [{ w: 20, r: 10, type: 'N', done: false }, { w: 20, r: 10, type: 'N', done: false }, { w: 20, r: 10, type: 'N', done: false }]
            }))
          };
          source = 'Gemini 2.5 KI';
        }
      }
    } catch (e) {}
  }

  if (!plan) {
    plan = generateOfflinePlan();
    source = 'APEX Smart-KI';
  }
  lastGeneratedPlan = plan;
  const exListHtml = plan.exercises.map((ex) => `• <b>${escapeHtml(ex.name)}</b> (${ex.sets.length}×${ex.sets[0]?.r || 10})`).join('<br>');
  appendCoachBubble(`
    <div class="space-y-1.5">
      <div class="text-[10px] font-bold uppercase accent-text">${escapeHtml(source)} • Plan-Vorschlag</div>
      <div class="font-black">${escapeHtml(plan.name)}</div>
      <div class="text-[11px] leading-relaxed">${exListHtml}</div>
      <button type="button" onclick="saveLastGeneratedPlan()" class="w-full mt-1 py-1.5 rounded-full accent-bg text-[11px] font-extrabold">+ Als Trainingsplan speichern</button>
    </div>
  `);
  coachBusy = false;
}

export function saveLastGeneratedPlan() {
  if (!lastGeneratedPlan) return toastFn('Kein Plan-Vorschlag vorhanden.');
  state.templates.unshift({
    id: 'ai_' + Date.now(),
    name: lastGeneratedPlan.name,
    exercises: JSON.parse(JSON.stringify(lastGeneratedPlan.exercises))
  });
  saveState();
  toastFn(`Plan "${lastGeneratedPlan.name}" gespeichert!`);
}

export async function sendCoachMsg() {
  const inp = document.getElementById('coach-input');
  const txt = inp?.value.trim();
  if (!txt || coachBusy) return;
  inp.value = '';
  appendCoachBubble(escapeHtml(txt), true);

  let reply = null;
  let badge = '';

  const hasCloudAi = Boolean(integrations.ai?.apiKey?.trim() || integrations.ai?.proxyUrl?.trim());
  if (hasCloudAi && typeof navigator !== 'undefined' && navigator.onLine) {
    coachBusy = true;
    const ctx = getCoachContextSummary();
    try {
      const prompt = `Du bist APEX Smart-Coach, ein knapper, motivierender deutscher Fitness-Coach. Antworte in max. 3 kurzen Sätzen.
Live-Daten des Nutzers: Readiness ${ctx.rdScore}%, Kalorien heute ${Math.round(ctx.tot.kcal)}/${ctx.goals.kcal} kcal, Protein ${ctx.tot.p.toFixed(0)}/${ctx.goals.p}g, 7-Tage-Schnitt ${ctx.avg7Kcal} kcal, Gewicht ${ctx.curW} kg (KFA ${ctx.kfa}%), frischester Split laut 72h-Heatmap: ${ctx.splits[0].name}, vorbelastet: ${ctx.fatigued.join(', ') || 'keine'}, PRs: ${ctx.prCount}.
Frage: ${txt}`;
      const aiText = await callGeminiAPI(prompt);
      if (aiText) {
        reply = aiText;
        badge = '<div class="text-[9px] font-extrabold uppercase accent-text mb-0.5">✨ Gemini 2.5 KI</div>';
      }
    } catch (e) {
      // Automatischer Fallback auf Smart-KI
    } finally {
      coachBusy = false;
    }
  }

  if (!reply) reply = generateCoachReply(txt);
  const formattedReply = escapeHtml(reply).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  appendCoachBubble(`${badge}${formattedReply}`);
}

export function updateCoachModeBadge() {
  const el = document.getElementById('coach-mode-badge');
  if (!el) return;
  const hasCloud = Boolean(integrations.ai?.apiKey?.trim() || integrations.ai?.proxyUrl?.trim());
  el.textContent = hasCloud ? '✨ Gemini 2.5' : '✨ Smart KI';
}
