// 100% offline animierte Technik-SVGs, 2D-Muskel-Heatmap & Atem-Guide (lazy-loaded im Übungs-Info-Modal)
import { getExerciseMuscleActivation, getExerciseRig } from '../data/catalog.js';

const PATTERN_META = {
  bench_press: {
    label: 'Drückbewegung (Brust)',
    breathIn: 'Beim Absenken zur Brust tief einatmen (Spannung halten).',
    breathOut: 'Beim Hochdrücken kontrolliert ausatmen.',
    tempo: '3-1-1-0',
    phaseHint: 'Stange bis leicht über Brust senken, 1s kontrollieren, explosiv hoch.'
  },
  squat: {
    label: 'Kniebeuge-Muster (Beine)',
    breathIn: 'Oben tief in den Bauch atmen (Bracing aufbauen).',
    breathOut: 'Im oberen Drittel beim Aufstehen kräftig ausatmen.',
    tempo: '3-1-1-0',
    phaseHint: 'Knie über Fußspitzen, Rücken neutral, Fersen fest am Boden.'
  },
  deadlift: {
    label: 'Hip-Hinge / Kreuzheben',
    breathIn: 'Vor dem Ziehen tief einatmen und Lat fest anspannen.',
    breathOut: 'Oben im Lockout ausatmen (Hüfte strecken, nicht überstrecken).',
    tempo: '3-0-1-1',
    phaseHint: 'Stange eng am Schienbein/Oberschenkel führen, Hüfte nach hinten.'
  },
  overhead_press: {
    label: 'Überkopf-Drücken (Schulter)',
    breathIn: 'Vor/während des Absenkens ruhig einatmen, Core fest.',
    breathOut: 'Über den Kopf drücken und oben sauber ausatmen.',
    tempo: '2-1-1-0',
    phaseHint: 'Kein Hohlkreuz – Po & Bauch aktiv anspannen.'
  },
  row_pull: {
    label: 'Zugbewegung (Rücken)',
    breathIn: 'In der Dehnung (gestreckte Arme) einatmen.',
    breathOut: 'Beim Heranziehen der Ellbogen ausatmen.',
    tempo: '2-1-2-0',
    phaseHint: 'Zug mit den Schulterblättern starten, 1s Spitzenkontraktion.'
  },
  bicep_curl: {
    label: 'Armbeuge (Bizeps)',
    breathIn: 'Beim kontrollierten Absenken einatmen.',
    breathOut: 'Beim Anheben/Beugen ausatmen.',
    tempo: '3-0-1-1',
    phaseHint: 'Ellbogen fixiert am Körper halten – kein Schwung aus der Hüfte.'
  },
  tricep_ext: {
    label: 'Armstreckung (Trizeps)',
    breathIn: 'In der Beugung/Dehnung ruhig einatmen.',
    breathOut: 'Beim vollen Durchstrecken ausatmen.',
    tempo: '2-1-1-0',
    phaseHint: 'Oberarme ruhig halten, Bewegung nur im Ellbogengelenk.'
  },
  core_plank: {
    label: 'Core / Rumpfspannung',
    breathIn: 'Ruhig durch die Nase in Bauch & Flanken atmen.',
    breathOut: 'Gleichmäßig lang ausatmen – Bauchnabel sanft einziehen.',
    tempo: 'Kontinuierlich',
    phaseHint: 'Kopf, Rücken und Hüfte in einer geraden Linie stabilisieren.'
  }
};

export function classifyExercisePattern(exName = '', group = '') {
  const s = `${exName} ${group}`.toLowerCase();
  if (/kniebeug|squat|beinpress|hackenschmidt|ausfallschritt|lunge|beinstreck/.test(s)) return 'squat';
  if (/kreuzheb|deadlift|rdl|rumän|hip\s*thrust|glute\s*bridge|hyperext|good\s*morning/.test(s)) return 'deadlift';
  if (/schulterdrück|ohp|arnold|seitheb|frontheb|schulterpresse|landmine/.test(s)) return 'overhead_press';
  if (/bankdrück|schrägbank|brustpresse|butterfly|pec\s*deck|fliegend|cable\s*cross|fly|liegestütz|floor.?press|brust/.test(s) && !/trizeps|bizeps/.test(s)) return 'bench_press';
  if (/klimmz|latzieh|ruder|row|face\s*pull|reverse\s*butterfly|shrug|trapez|lat\s*\/\s*rücken/.test(s)) return 'row_pull';
  if (/curl|bizeps|hammer/.test(s)) return 'bicep_curl';
  if (/trizeps|skull|stirndrück|dip|enges\s*bank/.test(s)) return 'tricep_ext';
  if (/plank|crunch|sit.?up|beinheb|ab.?wheel|russian|mountain|core|bauch|oblique|yoga|pilates|mobility|dehn/.test(s)) return 'core_plank';
  return 'bench_press';
}

function svgShell(label, inner) {
  return `<svg viewBox="0 0 260 148" class="w-full h-[148px] block" role="img" aria-label="${label} Technik-Animation">
    <defs>
      <linearGradient id="exBgGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1E1B4B"/>
        <stop offset="100%" stop-color="#090D16"/>
      </linearGradient>
      <filter id="muscleGlow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="3" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <rect width="260" height="148" fill="url(#exBgGrad)"/>
    <line x1="20" y1="126" x2="240" y2="126" stroke="#334155" stroke-width="2" stroke-linecap="round"/>
    <text x="12" y="18" fill="#A5B4FC" font-size="9" font-weight="800" font-family="system-ui, sans-serif">${label}</text>
    <text x="248" y="18" text-anchor="end" fill="#64748B" font-size="8" font-weight="700" font-family="ui-monospace, monospace">START ⇄ END</text>
    ${inner}
  </svg>`;
}

function renderPatternSvg(pattern, label) {
  switch (pattern) {
    case 'bench_press':
      return svgShell(label, `
        <!-- Bank -->
        <rect x="65" y="96" width="120" height="10" rx="5" fill="#475569"/>
        <rect x="80" y="106" width="8" height="20" rx="2" fill="#334155"/>
        <rect x="162" y="106" width="8" height="20" rx="2" fill="#334155"/>
        <!-- Athlet liegend -->
        <circle cx="80" cy="84" r="9" fill="#CBD5E1"/>
        <line x1="90" y1="90" x2="148" y2="90" stroke="#CBD5E1" stroke-width="9" stroke-linecap="round"/>
        <line x1="148" y1="90" x2="178" y2="96" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
        <line x1="178" y1="96" x2="188" y2="124" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
        <!-- Zielmuskel Brust (pulsiert bei Push) -->
        <ellipse cx="114" cy="87" rx="12" ry="6" fill="#F43F5E" filter="url(#muscleGlow)">
          <animate attributeName="opacity" values="0.35;0.95;0.35" dur="4s" repeatCount="indefinite"/>
        </ellipse>
        <!-- Richtungspfeil -->
        <line x1="114" y1="40" x2="114" y2="75" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.6"/>
        <!-- Animierte Langhantel + Arme -->
        <g>
          <animateTransform attributeName="transform" type="translate" values="0,0;0,30;0,0" keyTimes="0;0.55;1" dur="4s" repeatCount="indefinite"/>
          <line x1="114" y1="46" x2="114" y2="54" stroke="#E2E8F0" stroke-width="5" stroke-linecap="round"/>
          <line x1="78" y1="44" x2="150" y2="44" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>
          <rect x="74" y="31" width="9" height="26" rx="3" fill="#6366F1"/>
          <rect x="145" y="31" width="9" height="26" rx="3" fill="#6366F1"/>
        </g>
        <text x="165" y="48" fill="#38BDF8" font-size="8" font-family="system-ui">Drücken ↑</text>
        <text x="165" y="76" fill="#94A3B8" font-size="8" font-family="system-ui">Senken ↓</text>
      `);
    case 'squat':
      return svgShell(label, `
        <line x1="130" y1="30" x2="130" y2="118" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.45"/>
        <!-- Füße fix -->
        <line x1="112" y1="124" x2="146" y2="124" stroke="#94A3B8" stroke-width="5" stroke-linecap="round"/>
        <!-- Beine & Torso animiert -->
        <g>
          <animateTransform attributeName="transform" type="translate" values="0,0;0,26;0,0" keyTimes="0;0.55;1" dur="4s" repeatCount="indefinite"/>
          <circle cx="130" cy="36" r="10" fill="#CBD5E1"/>
          <!-- Hantel auf Schultern -->
          <line x1="94" y1="48" x2="166" y2="48" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>
          <rect x="90" y="36" width="9" height="24" rx="3" fill="#6366F1"/>
          <rect x="161" y="36" width="9" height="24" rx="3" fill="#6366F1"/>
          <!-- Torso -->
          <line x1="130" y1="48" x2="124" y2="82" stroke="#CBD5E1" stroke-width="9" stroke-linecap="round"/>
          <!-- Quadrizeps Glow -->
          <ellipse cx="134" cy="95" rx="7" ry="13" fill="#F97316" filter="url(#muscleGlow)">
            <animate attributeName="opacity" values="0.3;0.95;0.3" dur="4s" repeatCount="indefinite"/>
          </ellipse>
          <line x1="124" y1="82" x2="142" y2="100" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
        </g>
        <text x="180" y="68" fill="#38BDF8" font-size="8" font-family="system-ui">Tief &amp; stabil</text>
        <text x="180" y="80" fill="#94A3B8" font-size="8" font-family="system-ui">Fersen fest</text>
      `);
    case 'deadlift':
      return svgShell(label, `
        <line x1="150" y1="36" x2="150" y2="120" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.45"/>
        <!-- Füße & Unterschenkel -->
        <line x1="130" y1="124" x2="134" y2="94" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
        <!-- Oberkörper Hinge Rotation -->
        <g transform="translate(130,86)">
          <animateTransform attributeName="transform" type="rotate" values="0 130 86;48 130 86;0 130 86" additive="replace" keyTimes="0;0.55;1" dur="4.2s" repeatCount="indefinite"/>
          <line x1="0" y1="0" x2="0" y2="-40" stroke="#CBD5E1" stroke-width="9" stroke-linecap="round"/>
          <circle cx="0" cy="-50" r="9" fill="#CBD5E1"/>
          <ellipse cx="-6" cy="-14" rx="7" ry="12" fill="#F43F5E" filter="url(#muscleGlow)">
            <animate attributeName="opacity" values="0.9;0.35;0.9" dur="4.2s" repeatCount="indefinite"/>
          </ellipse>
        </g>
        <!-- Hantel eng am Körper -->
        <g>
          <animateTransform attributeName="transform" type="translate" values="0,0;0,34;0,0" keyTimes="0;0.55;1" dur="4.2s" repeatCount="indefinite"/>
          <line x1="146" y1="48" x2="146" y2="82" stroke="#E2E8F0" stroke-width="5" stroke-linecap="round"/>
          <circle cx="146" cy="84" r="10" fill="#6366F1" stroke="#A5B4FC" stroke-width="2"/>
        </g>
        <text x="26" y="76" fill="#F43F5E" font-size="8" font-family="system-ui">Rücken neutral</text>
        <text x="26" y="88" fill="#94A3B8" font-size="8" font-family="system-ui">Hüfte zurück</text>
      `);
    case 'overhead_press':
      return svgShell(label, `
        <line x1="130" y1="22" x2="130" y2="68" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.5"/>
        <!-- Athlet stehend -->
        <circle cx="130" cy="56" r="10" fill="#CBD5E1"/>
        <line x1="130" y1="68" x2="130" y2="100" stroke="#CBD5E1" stroke-width="10" stroke-linecap="round"/>
        <line x1="124" y1="100" x2="120" y2="124" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
        <line x1="136" y1="100" x2="140" y2="124" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
        <!-- Schultern Glow -->
        <circle cx="116" cy="70" r="6" fill="#F97316" filter="url(#muscleGlow)">
          <animate attributeName="opacity" values="0.35;1;0.35" dur="3.8s" repeatCount="indefinite"/>
        </circle>
        <circle cx="144" cy="70" r="6" fill="#F97316" filter="url(#muscleGlow)">
          <animate attributeName="opacity" values="0.35;1;0.35" dur="3.8s" repeatCount="indefinite"/>
        </circle>
        <!-- Animierte Hantel -->
        <g>
          <animateTransform attributeName="transform" type="translate" values="0,34;0,0;0,34" keyTimes="0;0.5;1" dur="3.8s" repeatCount="indefinite"/>
          <line x1="92" y1="30" x2="168" y2="30" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>
          <rect x="88" y="19" width="9" height="22" rx="3" fill="#6366F1"/>
          <rect x="163" y="19" width="9" height="22" rx="3" fill="#6366F1"/>
        </g>
        <text x="178" y="54" fill="#38BDF8" font-size="8" font-family="system-ui">Core fest</text>
        <text x="178" y="66" fill="#94A3B8" font-size="8" font-family="system-ui">Kein Hohlkreuz</text>
      `);
    case 'row_pull':
      return svgShell(label, `
        <!-- Kabelzug -->
        <line x1="42" y1="30" x2="42" y2="124" stroke="#475569" stroke-width="5" stroke-linecap="round"/>
        <circle cx="42" cy="72" r="6" fill="#6366F1"/>
        <!-- Sitzender Athlet -->
        <circle cx="164" cy="48" r="10" fill="#CBD5E1"/>
        <line x1="162" y1="60" x2="154" y2="98" stroke="#CBD5E1" stroke-width="10" stroke-linecap="round"/>
        <line x1="154" y1="98" x2="112" y2="112" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
        <!-- Lat Glow -->
        <ellipse cx="165" cy="78" rx="8" ry="14" fill="#A855F7" filter="url(#muscleGlow)">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="4s" repeatCount="indefinite"/>
        </ellipse>
        <!-- Animierter Zug -->
        <g>
          <animateTransform attributeName="transform" type="translate" values="0,0;38,0;0,0" keyTimes="0;0.5;1" dur="4s" repeatCount="indefinite"/>
          <line x1="46" y1="72" x2="112" y2="72" stroke="#38BDF8" stroke-width="2" stroke-dasharray="4 2"/>
          <rect x="108" y="64" width="8" height="16" rx="4" fill="#E2E8F0"/>
        </g>
        <text x="64" y="56" fill="#A855F7" font-size="8" font-family="system-ui">Ellbogen ziehen →</text>
      `);
    case 'bicep_curl':
      return svgShell(label, `
        <circle cx="122" cy="36" r="10" fill="#CBD5E1"/>
        <line x1="122" y1="48" x2="122" y2="96" stroke="#CBD5E1" stroke-width="10" stroke-linecap="round"/>
        <line x1="122" y1="96" x2="122" y2="124" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
        <!-- Oberarm fix -->
        <line x1="126" y1="54" x2="132" y2="82" stroke="#E2E8F0" stroke-width="6" stroke-linecap="round"/>
        <!-- Bizeps Glow -->
        <ellipse cx="136" cy="68" rx="6" ry="9" fill="#F43F5E" filter="url(#muscleGlow)">
          <animate attributeName="opacity" values="0.25;1;0.25" dur="3.6s" repeatCount="indefinite"/>
        </ellipse>
        <!-- Unterarm Curl -->
        <g>
          <animateTransform attributeName="transform" type="rotate" values="70 132 82;-35 132 82;70 132 82" keyTimes="0;0.45;1" dur="3.6s" repeatCount="indefinite"/>
          <line x1="132" y1="82" x2="164" y2="82" stroke="#E2E8F0" stroke-width="5" stroke-linecap="round"/>
          <circle cx="168" cy="82" r="7" fill="#6366F1" stroke="#C7D2FE" stroke-width="2"/>
        </g>
        <text x="180" y="64" fill="#38BDF8" font-size="8" font-family="system-ui">Kontrolliert</text>
        <text x="180" y="76" fill="#94A3B8" font-size="8" font-family="system-ui">ablassen ↓</text>
      `);
    case 'tricep_ext':
      return svgShell(label, `
        <line x1="126" y1="22" x2="126" y2="82" stroke="#38BDF8" stroke-width="2" stroke-dasharray="3 3" opacity="0.6"/>
        <circle cx="96" cy="40" r="10" fill="#CBD5E1"/>
        <line x1="96" y1="52" x2="96" y2="100" stroke="#CBD5E1" stroke-width="10" stroke-linecap="round"/>
        <line x1="96" y1="100" x2="96" y2="124" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
        <line x1="102" y1="58" x2="112" y2="82" stroke="#E2E8F0" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="102" cy="70" rx="5" ry="9" fill="#38BDF8" filter="url(#muscleGlow)">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="3.6s" repeatCount="indefinite"/>
        </ellipse>
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-15 112 82;58 112 82;-15 112 82" keyTimes="0;0.5;1" dur="3.6s" repeatCount="indefinite"/>
          <line x1="112" y1="82" x2="146" y2="82" stroke="#E2E8F0" stroke-width="5" stroke-linecap="round"/>
          <rect x="142" y="74" width="10" height="16" rx="4" fill="#6366F1"/>
        </g>
        <text x="166" y="64" fill="#38BDF8" font-size="8" font-family="system-ui">Oberarm fix</text>
        <text x="166" y="76" fill="#94A3B8" font-size="8" font-family="system-ui">Voll strecken ↓</text>
      `);
    default: // core_plank
      return svgShell(label, `
        <!-- Gerade Plank-Linie -->
        <circle cx="72" cy="82" r="9" fill="#CBD5E1"/>
        <line x1="82" y1="86" x2="188" y2="108" stroke="#CBD5E1" stroke-width="9" stroke-linecap="round"/>
        <!-- Unterarmstütz -->
        <line x1="88" y1="88" x2="86" y2="122" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
        <line x1="86" y1="122" x2="68" y2="122" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
        <!-- Fußspitzen -->
        <line x1="188" y1="108" x2="190" y2="124" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
        <!-- Core Glow -->
        <ellipse cx="132" cy="96" rx="22" ry="7" fill="#10B981" filter="url(#muscleGlow)">
          <animate attributeName="opacity" values="0.35;0.95;0.35" dur="3.5s" repeatCount="indefinite"/>
        </ellipse>
        <text x="132" y="66" text-anchor="middle" fill="#10B981" font-size="9" font-weight="700" font-family="system-ui">Rumpf fest • gleichmäßig atmen</text>
      `);
  }
}

function colorForActivationPct(pct = 0) {
  if (pct >= 75) return '#EF4444';
  if (pct >= 40) return '#F59E0B';
  if (pct >= 15) return '#6366F1';
  return '#334155';
}

export function buildExercise2DHeatmapSvg(activation = { primary: [], secondary: [], stabilizer: [] }) {
  const pctMap = new Map();
  (activation?.primary || []).forEach((x) => { if (x?.muscle) pctMap.set(x.muscle, Math.max(pctMap.get(x.muscle) || 0, Number(x.pct) || 95)); });
  (activation?.secondary || []).forEach((x) => { if (x?.muscle) pctMap.set(x.muscle, Math.max(pctMap.get(x.muscle) || 0, Number(x.pct) || 60)); });
  (activation?.stabilizer || []).forEach((x) => { if (x?.muscle) pctMap.set(x.muscle, Math.max(pctMap.get(x.muscle) || 0, Number(x.pct) || 25)); });

  const fillOf = (m) => colorForActivationPct(pctMap.get(m) || 0);
  const opOf = (m) => (pctMap.get(m) ? '0.96' : '0.45');

  const pills = [
    ...(activation?.primary || []).map((x) => `<span class="px-2 py-0.5 rounded-full bg-red-500/20 border border-red-400/40 text-red-300 text-[9px] font-extrabold">🔴 ${x.muscle} ${x.pct}%</span>`),
    ...(activation?.secondary || []).map((x) => `<span class="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[9px] font-bold">🟠 ${x.muscle} ${x.pct}%</span>`),
    ...(activation?.stabilizer || []).map((x) => `<span class="px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 text-[9px] font-bold">🟣 ${x.muscle} ${x.pct}%</span>`)
  ].join('');

  return `
    <div class="surface-soft rounded-2xl p-3 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-muted">2D Muskel-Beanspruchung</span>
        <div class="flex items-center gap-2 text-[9px] font-bold text-muted">
          <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-red-500"></span>Primär</span>
          <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-500"></span>Sekundär</span>
          <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-indigo-500"></span>Stab.</span>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2 text-center">
        <div class="surface-card rounded-2xl p-2 border border-white/5">
          <div class="text-[9px] font-bold text-muted mb-0.5">Vorderseite</div>
          <svg viewBox="0 0 120 225" class="w-full h-36 mx-auto" role="img" aria-label="2D Muskel-Heatmap Vorderseite">
            <ellipse cx="60" cy="18" rx="10" ry="12.5" fill="#475569" opacity="0.32"/>
            <path d="M54,29 L66,29 L67,38 L53,38 Z" fill="#475569" opacity="0.28"/>
            <path d="M53,32 Q45,38 36,44 L47,46 L59,39 Z M67,32 Q75,38 84,44 L73,46 L61,39 Z" fill="${fillOf('Trapez')}" opacity="${opOf('Trapez')}"/>
            <path d="M36,45 Q26,48 24,59 Q31,64 38,56 Q41,49 36,45 Z M84,45 Q94,48 96,59 Q89,64 82,56 Q79,49 84,45 Z" fill="${fillOf('Vordere Schulter')}" opacity="${opOf('Vordere Schulter')}"/>
            <path d="M40,46 Q50,43 59,48 L59,70 Q47,73 39,65 Q37,54 40,46 Z M80,46 Q70,43 61,48 L61,70 Q73,73 81,65 Q83,54 80,46 Z" fill="${fillOf('Brust')}" opacity="${opOf('Brust')}"/>
            <path d="M25,62 Q20,76 23,90 Q29,92 33,86 Q34,72 32,62 Z M95,62 Q100,76 97,90 Q91,92 87,86 Q86,72 88,62 Z" fill="${fillOf('Bizeps')}" opacity="${opOf('Bizeps')}"/>
            <path d="M21,92 Q15,108 17,122 L23,122 Q28,108 29,93 Z M99,92 Q105,108 103,122 L97,122 Q92,108 91,93 Z" fill="${fillOf('Unterarme')}" opacity="${opOf('Unterarme')}"/>
            <path d="M49,73 Q54,72 59,73 L59,83 L49,83 Z M61,73 Q66,72 71,73 L71,83 L61,83 Z M49,85 L59,85 L59,95 L49,95 Z M61,85 L71,85 L71,95 L61,95 Z M50,97 L59,97 L59,109 Q52,110 50,104 Z M61,97 L70,97 L70,104 Q68,110 61,109 Z" fill="${fillOf('Core / Bauch')}" opacity="${opOf('Core / Bauch')}"/>
            <path d="M39,69 Q46,72 47,78 L47,108 Q41,105 39,98 Q40,83 39,69 Z M81,69 Q74,72 73,78 L73,108 Q79,105 81,98 Q80,83 81,69 Z" fill="${fillOf('Obliques')}" opacity="${opOf('Obliques')}"/>
            <path d="M39,112 Q49,113 58,120 Q59,144 54,162 Q47,166 42,160 Q35,136 39,112 Z M81,112 Q71,113 62,120 Q61,144 66,162 Q73,166 78,160 Q85,136 81,112 Z" fill="${fillOf('Quadrizeps')}" opacity="${opOf('Quadrizeps')}"/>
            <path d="M43,168 Q49,165 54,170 Q56,187 51,206 L46,206 Q40,187 43,168 Z M77,168 Q71,165 66,170 Q64,187 69,206 L74,206 Q80,187 77,168 Z" fill="${fillOf('Waden')}" opacity="${opOf('Waden')}"/>
          </svg>
        </div>
        <div class="surface-card rounded-2xl p-2 border border-white/5">
          <div class="text-[9px] font-bold text-muted mb-0.5">Rückseite</div>
          <svg viewBox="0 0 120 225" class="w-full h-36 mx-auto" role="img" aria-label="2D Muskel-Heatmap Rückseite">
            <ellipse cx="60" cy="18" rx="10" ry="12.5" fill="#475569" opacity="0.32"/>
            <path d="M52,31 Q60,33 68,31 L82,45 Q69,56 60,72 Q51,56 38,45 Z" fill="${fillOf('Trapez')}" opacity="${opOf('Trapez')}"/>
            <path d="M36,45 Q26,48 24,59 Q31,64 38,56 Q41,49 36,45 Z M84,45 Q94,48 96,59 Q89,64 82,56 Q79,49 84,45 Z" fill="${fillOf('Hintere Schulter')}" opacity="${opOf('Hintere Schulter')}"/>
            <path d="M38,56 L58,72 L53,96 Q43,88 39,74 Z M82,56 L62,72 L67,96 Q77,88 81,74 Z" fill="${fillOf('Lat / Rücken')}" opacity="${opOf('Lat / Rücken')}"/>
            <path d="M52,79 L59,79 L59,108 L51,106 Z M61,79 L68,79 L69,106 L61,108 Z" fill="${fillOf('Unterer Rücken')}" opacity="${opOf('Unterer Rücken')}"/>
            <path d="M25,62 Q19,76 23,90 Q29,92 33,86 Q34,72 32,62 Z M95,62 Q101,76 97,90 Q91,92 87,86 Q86,72 88,62 Z" fill="${fillOf('Trizeps')}" opacity="${opOf('Trizeps')}"/>
            <path d="M21,92 Q15,108 17,122 L23,122 Q28,108 29,93 Z M99,92 Q105,108 103,122 L97,122 Q92,108 91,93 Z" fill="${fillOf('Unterarme')}" opacity="${opOf('Unterarme')}"/>
            <path d="M40,108 Q50,104 59,112 Q59,129 48,133 Q38,128 40,108 Z M80,108 Q70,104 61,112 Q61,129 72,133 Q82,128 80,108 Z" fill="${fillOf('Glutes / Po')}" opacity="${opOf('Glutes / Po')}"/>
            <path d="M40,134 Q49,136 58,134 L55,163 Q47,166 42,160 Q38,148 40,134 Z M80,134 Q71,136 62,134 L65,163 Q73,166 78,160 Q82,148 80,134 Z" fill="${fillOf('Hamstrings')}" opacity="${opOf('Hamstrings')}"/>
            <path d="M42,168 Q49,165 54,170 Q56,184 51,206 L46,206 Q39,184 42,168 Z M78,168 Q71,165 66,170 Q64,184 69,206 L74,206 Q81,184 78,168 Z" fill="${fillOf('Waden')}" opacity="${opOf('Waden')}"/>
          </svg>
        </div>
      </div>
      <div class="flex flex-wrap gap-1 justify-center">${pills}</div>
    </div>`;
}

export function buildExerciseVisualGuide(exName = '', group = '') {
  const pattern = classifyExercisePattern(exName, group);
  const meta = PATTERN_META[pattern] || PATTERN_META.bench_press;
  const rigId = getExerciseRig(exName, group);
  const activation = getExerciseMuscleActivation(exName, group);
  return {
    pattern,
    rigId,
    activation,
    label: meta.label,
    svg: renderPatternSvg(pattern, meta.label),
    heatmap2dHtml: buildExercise2DHeatmapSvg(activation),
    breathIn: meta.breathIn,
    breathOut: meta.breathOut,
    tempo: meta.tempo,
    phaseHint: meta.phaseHint
  };
}
