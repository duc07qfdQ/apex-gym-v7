export const INTEREST_CATALOG = [
  { id: 'Reisen', emoji: '✈️' },
  { id: 'Kochen', emoji: '🍳' },
  { id: 'Musik', emoji: '🎵' },
  { id: 'Kaffee', emoji: '☕' },
  { id: 'Wandern', emoji: '🥾' },
  { id: 'Gaming', emoji: '🎮' },
  { id: 'Filme & Serien', emoji: '🎬' },
  { id: 'Fotografie', emoji: '📸' },
  { id: 'Hunde', emoji: '🐶' },
  { id: 'Festivals', emoji: '🎉' },
  { id: 'Autos / Bikes', emoji: '🏍️' },
  { id: 'Lesen', emoji: '📚' },
  { id: 'Strand / Surfen', emoji: '🏄' },
  { id: 'Wellness / Sauna', emoji: '🧖' }
];

export const MBTI_ARCHETYPES = {
  ENFJ: { title: 'Mentor & Motivator', desc: 'Zieht andere mit Energie & Teamgeist hoch.' },
  ENFP: { title: 'Vibe-Creator', desc: 'Spontan, kreativ & voller guter Stimmung.' },
  ENTJ: { title: 'Performance-Leader', desc: 'Zielstrebig, strukturiert & liebt klare PR-Ziele.' },
  ENTP: { title: 'Ideen-Challenger', desc: 'Experimentiert gern mit Splits & neuen Reizen.' },
  ESFJ: { title: 'Gym-Community-Herz', desc: 'Verlässlich, aufmerksam & stark im Team.' },
  ESFP: { title: 'Energy-Booster', desc: 'Lebt im Moment, Musik laut & Spaß beim Training.' },
  ESTJ: { title: 'Disziplin-Maschine', desc: 'Plan, Timing & Progression auf den Punkt.' },
  ESTP: { title: 'Action-Athlet', desc: 'Direkt, wettkampfstark & liebt schwere Sätze.' },
  INFJ: { title: 'Fokus-Strateg:in', desc: 'Tiefgründig, ruhig & konsequent bei Zielen.' },
  INFP: { title: 'Mind-Muscle-Soul', desc: 'Authentisch, empathisch & trainiert mit Herz.' },
  INTJ: { title: 'Trainings-Architekt', desc: 'Analysiert Periodisierung, Technik & Zahlen.' },
  INTP: { title: 'Bio-Optimizer', desc: 'Neugierig auf Studien, Ernährung & Mechanik.' },
  ISFJ: { title: 'Treuer Spotter', desc: 'Beständig, hilfsbereit & immer pünktlich.' },
  ISFP: { title: 'Ästhetik-Athlet', desc: 'Gefühl für Flow, Musik & saubere Ausführung.' },
  ISTJ: { title: 'Logbuch-Profi', desc: 'Kontinuität, Technik & null Ausreden.' },
  ISTP: { title: 'Pragmatischer Macher', desc: 'Ruhig, fokussiert & liefert einfach ab.' }
};

export const PERSONALITY_QUIZ_QUESTIONS = [
  { id: 'q1', axis: 'EI', prompt: 'Nach einer harten Woche lädst du deine Energie am liebsten auf:', a: { label: '🎉 Mit Freunden, Gym-Crew & guter Musik', val: 'E' }, b: { label: '🎧 Allein mit Kopfhörern & Ruhe', val: 'I' } },
  { id: 'q2', axis: 'EI', prompt: 'Im Gym trainierst du am liebsten:', a: { label: '🤝 Gemeinsam — gegenseitig pushen & quatschen', val: 'E' }, b: { label: '🎯 Fokussiert mit Blick auf den eigenen Satz', val: 'I' } },
  { id: 'q3', axis: 'SN', prompt: 'Wie gehst du an einen neuen Trainingsplan heran?', a: { label: '📊 Bewährte Grundübungen & klare Sätze/kg', val: 'S' }, b: { label: '✨ Neues Konzept, Hybrid-Ideen & Variation', val: 'N' } },
  { id: 'q4', axis: 'SN', prompt: 'Worüber redest du bei einem Date am liebsten?', a: { label: '🌍 Konkrete Erlebnisse, Alltag & Lieblingsessen', val: 'S' }, b: { label: '🚀 Träume, Ideen & „Was wäre wenn?“-Themen', val: 'N' } },
  { id: 'q5', axis: 'TF', prompt: 'Was motiviert dich beim Partner / Buddy mehr?', a: { label: '📈 Ehrliches Technik-Feedback & Zahlen', val: 'T' }, b: { label: '💬 Positive Vibes, Ermutigung & Chemie', val: 'F' } },
  { id: 'q6', axis: 'TF', prompt: 'Bei einer Meinungsverschiedenheit ist dir wichtiger:', a: { label: '⚖️ Eine logische, faire Lösung', val: 'T' }, b: { label: '❤️ Dass sich beide verstanden fühlen', val: 'F' } },
  { id: 'q7', axis: 'JP', prompt: 'Dein Trainingstag läuft am liebsten:', a: { label: '📅 Feste Uhrzeit, fester Plan, alles getrackt', val: 'J' }, b: { label: '🌊 Spontan nach Lust, Tagesform & Energie', val: 'P' } },
  { id: 'q8', axis: 'JP', prompt: 'Wochenend-Ausflug oder Gym-Date?', a: { label: '🗺️ Vorab locker geplant mit gutem Spot', val: 'J' }, b: { label: '🎲 Einfach losziehen & schauen, was passiert', val: 'P' } },
  { id: 'q9', axis: 'VIBE', prompt: 'Welcher Gym-Vibe passt am besten zu dir?', a: { label: '🔥 Schweres Eisen & PRs jagen', val: 'push_hard' }, b: { label: '✨ Balance, Ästhetik & Wohlfühlen', val: 'aesthetic_flow' } },
  { id: 'q10', axis: 'VIBE', prompt: 'Nach dem gemeinsamen Training geht’s:', a: { label: '☕ Auf einen Kaffee, Matcha oder Shake', val: 'social_chill' }, b: { label: '🍳 Direkt nach Hause zum Kochen & Relaxen', val: 'calm_recovery' } }
];

export function scorePersonalityQuiz(answers = {}) {
  const counts = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
  let gymVibe = 'push_hard';
  PERSONALITY_QUIZ_QUESTIONS.forEach((q) => {
    const choice = answers[q.id];
    const picked = choice === 'b' ? q.b.val : q.a.val;
    if (q.axis === 'VIBE') {
      if (q.id === 'q9') gymVibe = picked;
    } else if (counts[picked] !== undefined) {
      counts[picked] += 1;
    }
  });
  const mbti = `${counts.E >= counts.I ? 'E' : 'I'}${counts.S >= counts.N ? 'S' : 'N'}${counts.T >= counts.F ? 'T' : 'F'}${counts.J >= counts.P ? 'J' : 'P'}`;
  const arch = MBTI_ARCHETYPES[mbti] || { title: 'Apex Allrounder', desc: 'Starke Mischung aus Fokus & Energie.' };
  return { mbti, archetype: arch.title, desc: arch.desc, gymVibe };
}

export function computeMbtiCompatibility(rawA = 'ENFP', rawB = 'INTJ') {
  const a = String(rawA || '').toUpperCase().padEnd(4, 'X');
  const b = String(rawB || '').toUpperCase().padEnd(4, 'X');
  if (!/^[EI][SN][TF][JP]$/.test(a) || !/^[EI][SN][TF][JP]$/.test(b)) return 74;
  if (a === b) return 86;
  let score = 62;
  // Shared N/S worldview boosts long-term communication
  score += a[1] === b[1] ? 16 : 4;
  // Balanced or complementary E/I
  score += a[0] !== b[0] ? 10 : 7;
  // Opposite J/P creates fun spark; same creates smooth planning
  score += a[3] !== b[3] ? 8 : 6;
  // T/F balance
  score += a[2] === b[2] ? 6 : 5;
  return Math.max(55, Math.min(99, score));
}

export const SOCIAL_PROFILES_DB = {
  buddy: [
    {
      id: 'b_lukas', name: 'Lukas', age: 24, handle: '@lukas.lifts', gym: 'McFIT MG', distanceKm: 1.4, distance: '1,4 km',
      schedule: 'Mo / Mi / Fr · 18:00', goal: 'Muskelaufbau', split: 'Push/Pull/Legs', prHighlight: '105 kg Bankdrücken',
      mbti: 'ESTP', gymVibe: 'push_hard', verified: true, online: true, workoutsCount: 164, streakDays: 21,
      palette: ['#6366F1', '#8B5CF6', '#38BDF8'], avatarStyle: 'barbell',
      interests: ['Musik', 'Gaming', 'Autos / Bikes', 'Kaffee'],
      exercises: [
        { name: 'Bankdrücken', weightKg: 95, reps: 6 },
        { name: 'Kniebeugen', weightKg: 120, reps: 8 },
        { name: 'Schulterdrücken', weightKg: 60, reps: 8 },
        { name: 'Klimmzüge', weightKg: 15, reps: 8 }
      ],
      bio: 'Suche festen Spotter für Push/Pull/Legs — Gewicht darf sich gern unterscheiden, Hauptsache gleiche Übungen!',
      posts: [
        { icon: '🏋️', title: '105kg PR', caption: 'Endlich die 105 kg sauber auf der Bank gedrückt.' },
        { icon: '🦵', title: 'Leg Day', caption: '120 kg Kniebeugen im Arbeitssatz!' },
        { icon: '☕', title: 'Pre-Session', caption: 'Doppelter Espresso vor 15 Uhr.' },
        { icon: '🎧', title: 'Gym Playlist', caption: 'Phonk + Hardstyle = +5 kg.' },
        { icon: '📈', title: 'Logbuch', caption: '21 Tage Streak ohne Ausrede.' },
        { icon: '🏍️', title: 'Weekend', caption: 'Nach dem Training ab auf die Straße.' }
      ]
    },
    {
      id: 'b_jonas', name: 'Jonas', age: 26, handle: '@jonas.iron', gym: 'Clever Fit', distanceKm: 2.8, distance: '2,8 km',
      schedule: '4× / Woche · Nachmittags', goal: 'Hypertrophie', split: 'Upper/Lower', prHighlight: '165 kg Kreuzheben',
      mbti: 'ISTJ', gymVibe: 'push_hard', verified: true, online: false, workoutsCount: 218, streakDays: 34,
      palette: ['#0EA5E9', '#2563EB', '#10B981'], avatarStyle: 'pullup',
      interests: ['Kochen', 'Wandern', 'Fotografie', 'Kaffee'],
      exercises: [
        { name: 'Kreuzheben', weightKg: 150, reps: 5 },
        { name: 'Klimmzüge', weightKg: 20, reps: 8 },
        { name: 'Rudern am Kabel', weightKg: 85, reps: 10 },
        { name: 'Bankdrücken', weightKg: 85, reps: 8 }
      ],
      bio: 'Sauberes Logbuch & kein Ego-Lifting. Wenn du dieselben Übungen fährst, pushen wir uns hoch!',
      posts: [
        { icon: '⚡', title: 'Deadlift Day', caption: '165 kg ohne Zughilfen gezogen.' },
        { icon: '🍳', title: 'Meal Prep', caption: 'Hähnchen-Bowl für 4 Tage.' },
        { icon: '🥾', title: 'Eifel Tour', caption: '18 km Wandern als Cardio.' },
        { icon: '📸', title: 'Golden Hour', caption: 'Gym-Pump + Kamera.' },
        { icon: '📊', title: 'Progress', caption: '34 Tage Konstanz!' },
        { icon: '☕', title: 'Recovery', caption: 'Matcha & Buch am Sonntag.' }
      ]
    },
    {
      id: 'b_tim', name: 'Tim', age: 25, handle: '@tim.powerbuild', gym: 'FitX', distanceKm: 3.2, distance: '3,2 km',
      schedule: 'Di / Do / Sa · 06:30', goal: 'Powerbuilding', split: 'Push/Pull/Legs', prHighlight: '145 kg Kniebeuge',
      mbti: 'INTJ', gymVibe: 'push_hard', verified: false, online: true, workoutsCount: 192, streakDays: 17,
      palette: ['#F97316', '#EF4444', '#F59E0B'], avatarStyle: 'squat',
      interests: ['Gaming', 'Lesen', 'Musik', 'Filme & Serien'],
      exercises: [
        { name: 'Kniebeugen', weightKg: 135, reps: 5 },
        { name: 'Bankdrücken', weightKg: 90, reps: 6 },
        { name: 'Kreuzheben', weightKg: 155, reps: 5 },
        { name: 'Schulterdrücken', weightKg: 55, reps: 8 }
      ],
      bio: 'Frühmorgens um 06:30 Grundübungen ballern. Periodisierung & Technik > alles.',
      posts: [
        { icon: '🌅', title: '06:30 Crew', caption: 'Leeres Rack, bester Start.' },
        { icon: '🦵', title: 'ATG Squats', caption: 'Volle Tiefe auf 135 kg.' },
        { icon: '📚', title: 'Science', caption: 'Neues Hypertrophie-Paper.' },
        { icon: '🎮', title: 'Abends', caption: 'Kurze Runde nach Protein-Pasta.' },
        { icon: '🎬', title: 'Sci-Fi Fan', caption: 'Dune Rewatch.' },
        { icon: '📈', title: 'Mesozyklus', caption: 'Woche 4 vor Deload.' }
      ]
    },
    {
      id: 'b_niko', name: 'Niko', age: 28, handle: '@niko.hybrid', gym: 'John Reed', distanceKm: 4.1, distance: '4,1 km',
      schedule: 'Mo–Fr · 19:30', goal: 'Upper / Lower & Mobility', split: 'Upper/Lower', prHighlight: '10 km in 43 min',
      mbti: 'ENFJ', gymVibe: 'aesthetic_flow', verified: true, online: true, workoutsCount: 245, streakDays: 29,
      palette: ['#10B981', '#059669', '#14B8A6'], avatarStyle: 'hybrid',
      interests: ['Reisen', 'Musik', 'Festivals', 'Wellness / Sauna'],
      exercises: [
        { name: 'Bankdrücken', weightKg: 75, reps: 10 },
        { name: 'Klimmzüge', weightKg: 10, reps: 10 },
        { name: 'Beinpresse', weightKg: 170, reps: 12 },
        { name: 'Rudern am Kabel', weightKg: 70, reps: 12 }
      ],
      bio: 'Hybrid-Athlet: schwere Sätze + Sauna + 10k-Runs. Immer offen für gemeinsame Sessions!',
      posts: [
        { icon: '🏃', title: 'Sub 43 10K', caption: 'Lockerer Lauf am Rhein.' },
        { icon: '🧖', title: 'Sauna', caption: 'Perfekte Regeneration.' },
        { icon: '✈️', title: 'Lissabon', caption: 'Surfen & Gym im Urlaub.' },
        { icon: '🎉', title: 'Summer Fest', caption: 'Beste Stimmung.' },
        { icon: '💪', title: 'Upper Pump', caption: 'Kabelrudern brennt.' },
        { icon: '🥗', title: 'Bowl', caption: 'Lachs & Avocado.' }
      ]
    },
    {
      id: 'b_finn', name: 'Finn', age: 22, handle: '@finn.pushpull', gym: 'FitX MG', distanceKm: 2.0, distance: '2,0 km',
      schedule: 'Mo / Di / Do / Fr · 17:00', goal: 'Muskelaufbau', split: 'Push/Pull/Legs', prHighlight: '85 kg Bankdrücken',
      mbti: 'ENFP', gymVibe: 'push_hard', verified: true, online: true, workoutsCount: 112, streakDays: 12,
      palette: ['#3B82F6', '#6366F1', '#22D3EE'], avatarStyle: 'barbell',
      interests: ['Musik', 'Kaffee', 'Reisen', 'Fotografie'],
      exercises: [
        { name: 'Bankdrücken', weightKg: 72.5, reps: 8 },
        { name: 'Schrägbankdrücken', weightKg: 26, reps: 10 },
        { name: 'Kniebeugen', weightKg: 95, reps: 8 },
        { name: 'Bizeps Curls', weightKg: 14, reps: 12 }
      ],
      bio: 'Trainiere seit 1,5 Jahren & suche einen Buddy der mich beim Bankdrücken auf 100 kg pusht!',
      posts: [
        { icon: '🚀', title: 'Road to 100', caption: 'Bankdrücken läuft mega!' },
        { icon: '💪', title: 'Arm Day', caption: 'Dropset Bizeps Curls.' },
        { icon: '☕', title: 'Flat White', caption: 'Lieblingscafé in der City.' },
        { icon: '📸', title: 'Street View', caption: 'Unterwegs mit der Kamera.' },
        { icon: '✈️', title: 'Roadtrip', caption: 'Nächstes Ziel: Alpen.' },
        { icon: '🎵', title: 'Beats', caption: 'Immer neue Gym-Tracks.' }
      ]
    },
    {
      id: 'b_daniel', name: 'Daniel', age: 29, handle: '@daniel.calis', gym: 'John Reed', distanceKm: 3.7, distance: '3,7 km',
      schedule: 'Mo / Mi / Fr · 19:00', goal: 'Kraft & Calisthenics', split: 'Push/Pull/Legs', prHighlight: '+40 kg Dip',
      mbti: 'ISTP', gymVibe: 'aesthetic_flow', verified: true, online: false, workoutsCount: 310, streakDays: 42,
      palette: ['#8B5CF6', '#EC4899', '#6366F1'], avatarStyle: 'pullup',
      interests: ['Wandern', 'Strand / Surfen', 'Musik', 'Kochen'],
      exercises: [
        { name: 'Klimmzüge', weightKg: 25, reps: 6 },
        { name: 'Dips', weightKg: 30, reps: 8 },
        { name: 'Bankdrücken', weightKg: 87.5, reps: 8 },
        { name: 'Rudern am Kabel', weightKg: 75, reps: 10 }
      ],
      bio: 'Weighted Calisthenics trifft Grundübungen. Ruhig im Satz, stark im Abschluss.',
      posts: [
        { icon: '🔥', title: '+40kg Dip', caption: 'Stabile Tiefe & Kontrolle.' },
        { icon: '🏄', title: 'Portugal', caption: 'Wellen & Klimmzüge.' },
        { icon: '🥾', title: 'Alpen', caption: 'Gipfelblick auf 2.400m.' },
        { icon: '🍳', title: 'High Protein', caption: 'Tacos selbst gemacht.' },
        { icon: '⚡', title: 'Pull Focus', caption: 'Weighted Pullups.' },
        { icon: '🏆', title: '42d Streak', caption: 'Dranbleiben zahlt sich aus.' }
      ]
    },
    {
      id: 'b_leon', name: 'Leon', age: 23, handle: '@leon.squats', gym: 'McFIT', distanceKm: 5.0, distance: '5,0 km',
      schedule: 'Di / Do / Sa / So · 15:00', goal: 'Powerbuilding', split: 'Upper/Lower', prHighlight: '150 kg Kniebeuge',
      mbti: 'ESFP', gymVibe: 'push_hard', verified: false, online: true, workoutsCount: 140, streakDays: 11,
      palette: ['#F59E0B', '#F43F5E', '#A855F7'], avatarStyle: 'squat',
      interests: ['Festivals', 'Gaming', 'Filme & Serien', 'Autos / Bikes'],
      exercises: [
        { name: 'Kniebeugen', weightKg: 140, reps: 6 },
        { name: 'Beinpresse', weightKg: 240, reps: 10 },
        { name: 'Bankdrücken', weightKg: 92.5, reps: 6 },
        { name: 'Kreuzheben', weightKg: 160, reps: 4 }
      ],
      bio: 'Beintag ist mein Lieblings-Tag. Suche Leute mit guter Energie für harte Grundübungen!',
      posts: [
        { icon: '🦵', title: '240kg Press', caption: 'Beine komplett durch.' },
        { icon: '🎉', title: 'Festival', caption: 'Beste Cardio-Einheit.' },
        { icon: '🏎️', title: 'Car Meet', caption: 'Sonntags-Vibes.' },
        { icon: '🔥', title: 'Squad', caption: 'Mit Buddy geht +10 kg.' },
        { icon: '🎮', title: 'Co-Op', caption: 'Zocken zum Abschalten.' },
        { icon: '🍔', title: 'Cheat Meal', caption: 'Verdient nach Leg Day.' }
      ]
    },
    {
      id: 'b_sami', name: 'Sami', age: 27, handle: '@sami.shred', gym: 'FitX', distanceKm: 2.5, distance: '2,5 km',
      schedule: 'Mo–Sa · 18:30', goal: 'Definition & Muskelaufbau', split: 'Push/Pull/Legs', prHighlight: '100 kg Schrägbank',
      mbti: 'ENTJ', gymVibe: 'push_hard', verified: true, online: true, workoutsCount: 280, streakDays: 55,
      palette: ['#14B8A6', '#06B6D4', '#6366F1'], avatarStyle: 'barbell',
      interests: ['Reisen', 'Kaffee', 'Lesen', 'Wellness / Sauna'],
      exercises: [
        { name: 'Schrägbankdrücken', weightKg: 36, reps: 10 },
        { name: 'Bankdrücken', weightKg: 100, reps: 5 },
        { name: 'Rudern am Kabel', weightKg: 82.5, reps: 10 },
        { name: 'Schulterdrücken', weightKg: 57.5, reps: 8 }
      ],
      bio: 'Diszipliniert im Training, entspannt daneben. Liebe harte PPL-Splits und ehrliches Push-Feedback.',
      posts: [
        { icon: '💎', title: 'Cut läuft', caption: 'Form wird immer schärfer.' },
        { icon: '📈', title: '55d Streak', caption: 'Kein einziger Skip.' },
        { icon: '✈️', title: 'Dubai Gym', caption: 'Trainieren im Urlaub.' },
        { icon: '☕', title: 'Iced Latte', caption: 'Immer danach.' },
        { icon: '🧖', title: 'Ice Bath', caption: 'Regeneration next level.' },
        { icon: '📚', title: 'Mindset', caption: 'Atomic Habits.' }
      ]
    }
  ],
  date: [
    {
      id: 'd_mia', name: 'Mia', age: 22, handle: '@mia.fitvibes', gym: 'FitX MG', distanceKm: 1.9, distance: '1,9 km',
      schedule: 'Di / Do / So · 17:30', goal: 'Kraft & Cardio', split: 'Upper/Lower', prHighlight: '100 kg Hip Thrust',
      mbti: 'ENFP', gymVibe: 'aesthetic_flow', verified: true, online: true, workoutsCount: 148, streakDays: 19,
      palette: ['#EC4899', '#8B5CF6', '#F43F5E'], avatarStyle: 'glutes',
      interests: ['Kaffee', 'Reisen', 'Musik', 'Fotografie', 'Hunde'],
      exercises: [
        { name: 'Hip Thrusts', weightKg: 95, reps: 10 },
        { name: 'Kniebeugen', weightKg: 60, reps: 10 },
        { name: 'Bankdrücken', weightKg: 40, reps: 8 },
        { name: 'Rudern am Kabel', weightKg: 35, reps: 12 }
      ],
      bio: 'Erst zusammen Beintag, danach auf einen Iced Coffee und über nächste Reiseziele quatschen?',
      posts: [
        { icon: '☕', title: 'Iced Coffee', caption: 'Bester Post-Workout-Ritual.' },
        { icon: '🐶', title: 'Milo', caption: 'Spaziergang als Cardio.' },
        { icon: '✈️', title: 'Mallorca', caption: 'Sonne & Gym.' },
        { icon: '🍑', title: '100kg PR', caption: 'Hip Thrust endlich dreistellig!' },
        { icon: '📸', title: 'Sunset', caption: 'Lieblings-Vibe.' },
        { icon: '🎵', title: 'Playlist', caption: 'Ohne Beats kein Pump.' }
      ]
    },
    {
      id: 'd_sofia', name: 'Sofia', age: 23, handle: '@sofia.strong', gym: 'John Reed', distanceKm: 2.3, distance: '2,3 km',
      schedule: 'Mo / Mi / Sa · 18:30', goal: 'Glutes & Core', split: 'Push/Pull/Legs', prHighlight: '5× sauber Klimmzüge',
      mbti: 'INFJ', gymVibe: 'aesthetic_flow', verified: true, online: true, workoutsCount: 186, streakDays: 27,
      palette: ['#F43F5E', '#FB7185', '#A855F7'], avatarStyle: 'core',
      interests: ['Musik', 'Kochen', 'Lesen', 'Wellness / Sauna', 'Reisen'],
      exercises: [
        { name: 'Klimmzüge', weightKg: 0, reps: 5 },
        { name: 'Hip Thrusts', weightKg: 85, reps: 12 },
        { name: 'Rumänisches Kreuzheben (RDL)', weightKg: 65, reps: 10 }
      ],
      bio: 'Tiefe Gespräche, gute Playlist & ehrliche Energie — im Gym und außerhalb.',
      posts: [
        { icon: '🔥', title: '5 Pull-Ups', caption: 'Endlich geschafft!' },
        { icon: '🍳', title: 'Pasta Night', caption: 'Selbst gemacht schmeckt besser.' },
        { icon: '📚', title: 'Lesen', caption: 'Entspannte Sonntage.' },
        { icon: '🧖', title: 'Spa Day', caption: 'Sauna & Tee.' },
        { icon: '🎶', title: 'Konzert', caption: 'Live-Musik > alles.' },
        { icon: '✈️', title: 'Florenz', caption: 'Espresso & Kunst.' }
      ]
    },
    {
      id: 'd_lena', name: 'Lena', age: 24, handle: '@lena.runs', gym: 'McFIT', distanceKm: 3.5, distance: '3,5 km',
      schedule: 'Mo / Do / Sa · 09:00', goal: 'Oberkörper & Running', split: 'Upper/Lower', prHighlight: '120 kg Hip Thrust',
      mbti: 'ESFJ', gymVibe: 'push_hard', verified: true, online: false, workoutsCount: 204, streakDays: 31,
      palette: ['#14B8A6', '#06B6D4', '#6366F1'], avatarStyle: 'runner',
      interests: ['Wandern', 'Kaffee', 'Hunde', 'Reisen', 'Kochen'],
      exercises: [
        { name: 'Hip Thrusts', weightKg: 115, reps: 8 },
        { name: 'Kniebeugen', weightKg: 70, reps: 8 },
        { name: 'Schulterdrücken', weightKg: 28, reps: 10 }
      ],
      bio: 'Morning Crew, schnelle 5-km-Runden & Matcha danach. Humor ist ein Muss!',
      posts: [
        { icon: '🏃', title: '5K Tempo', caption: 'Neue Bestzeit am Morgen.' },
        { icon: '🍵', title: 'Matcha', caption: 'Besser als Kaffee? Vielleicht!' },
        { icon: '🥾', title: 'Berge', caption: 'Frische Luft tanken.' },
        { icon: '🐶', title: 'Luna', caption: 'Beste Laufpartnerin.' },
        { icon: '💪', title: '120kg HT', caption: 'Sauber gehalten.' },
        { icon: '🥗', title: 'Brunch', caption: 'Nach dem Samstag-Run.' }
      ]
    },
    {
      id: 'd_hannah', name: 'Hannah', age: 25, handle: '@hannah.flow', gym: 'Clever Fit', distanceKm: 2.1, distance: '2,1 km',
      schedule: 'Di / Fr / So · 16:30', goal: 'Kraft & Pilates', split: 'Upper/Lower', prHighlight: '85 kg RDL',
      mbti: 'INFP', gymVibe: 'aesthetic_flow', verified: false, online: true, workoutsCount: 132, streakDays: 14,
      palette: ['#8B5CF6', '#EC4899', '#F59E0B'], avatarStyle: 'pilates',
      interests: ['Fotografie', 'Kochen', 'Filme & Serien', 'Wellness / Sauna', 'Musik'],
      exercises: [
        { name: 'Rumänisches Kreuzheben (RDL)', weightKg: 75, reps: 10 },
        { name: 'Hip Thrusts', weightKg: 80, reps: 12 },
        { name: 'Bankdrücken', weightKg: 35, reps: 10 }
      ],
      bio: 'Mag die Kombi aus schwerem Krafttraining, Pilates-Flow und gemütlichen Filmabenden.',
      posts: [
        { icon: '🧘', title: 'Pilates', caption: 'Core brennt anders.' },
        { icon: '🎬', title: 'Kino', caption: 'Immer für einen Film zu haben.' },
        { icon: '📸', title: 'Analog', caption: '35mm Erinnerungen.' },
        { icon: '🍳', title: 'Meal Prep', caption: 'Curry & Reis.' },
        { icon: '🧖', title: 'Relax', caption: 'Sonntag = Selfcare.' },
        { icon: '🌸', title: 'Vibes', caption: 'Ruhige gute Energie.' }
      ]
    },
    {
      id: 'd_clara', name: 'Clara', age: 26, handle: '@clara.athletics', gym: 'John Reed', distanceKm: 3.1, distance: '3,1 km',
      schedule: 'Mo / Mi / Fr · 17:30', goal: 'Hypertrophie', split: 'Push/Pull/Legs', prHighlight: '80 kg Kniebeuge',
      mbti: 'ENTP', gymVibe: 'push_hard', verified: true, online: true, workoutsCount: 175, streakDays: 22,
      palette: ['#6366F1', '#0EA5E9', '#EC4899'], avatarStyle: 'squat',
      interests: ['Reisen', 'Festivals', 'Strand / Surfen', 'Kaffee', 'Musik'],
      exercises: [
        { name: 'Kniebeugen', weightKg: 75, reps: 8 },
        { name: 'Bankdrücken', weightKg: 45, reps: 8 },
        { name: 'Klimmzüge', weightKg: 5, reps: 6 }
      ],
      bio: 'Spontan, neugierig & immer für eine Challenge zu haben — ob im Rack oder beim Surfen.',
      posts: [
        { icon: '🏄', title: 'Surf Trip', caption: 'Bali-Vibes.' },
        { icon: '🎉', title: 'Festival', caption: 'Tanzen bis früh.' },
        { icon: '🦵', title: '80kg Squat', caption: 'Endlich!' },
        { icon: '☕', title: 'Espresso', caption: 'Immer dabei.' },
        { icon: '✈️', title: 'Next Stop', caption: 'Barcelona.' },
        { icon: '🎵', title: 'Techno/Pop', caption: 'Wilde Mischung.' }
      ]
    },
    {
      id: 'd_emily', name: 'Emily', age: 24, handle: '@emily.zen', gym: 'FitX', distanceKm: 4.4, distance: '4,4 km',
      schedule: 'Di / Do / Sa · 18:00', goal: 'Fitness & Balance', split: 'Upper/Lower', prHighlight: '60 kg RDL',
      mbti: 'ISFJ', gymVibe: 'aesthetic_flow', verified: true, online: false, workoutsCount: 158, streakDays: 25,
      palette: ['#10B981', '#2DD4BF', '#6366F1'], avatarStyle: 'hybrid',
      interests: ['Kochen', 'Wandern', 'Hunde', 'Lesen', 'Filme & Serien'],
      exercises: [
        { name: 'Rumänisches Kreuzheben (RDL)', weightKg: 55, reps: 12 },
        { name: 'Beinpresse', weightKg: 130, reps: 12 },
        { name: 'Rudern am Kabel', weightKg: 40, reps: 12 }
      ],
      bio: 'Loyal, humorvoll und zuverlässig — freue mich auf ein entspanntes Gym-Date ohne Stress.',
      posts: [
        { icon: '🥾', title: 'Waldrunde', caption: 'Sonne & frische Luft.' },
        { icon: '🍳', title: 'Backen', caption: 'Protein-Bananenbrot.' },
        { icon: '🐶', title: 'Dog Mom', caption: 'Immer spazieren.' },
        { icon: '📚', title: 'Krimi', caption: 'Spannendes Buch.' },
        { icon: '🎬', title: 'Serien', caption: 'Abends abschalten.' },
        { icon: '💪', title: 'Consistency', caption: '25 Tage stark.' }
      ]
    },
    {
      id: 'd_lara', name: 'Lara', age: 27, handle: '@lara.lifts', gym: 'McFIT MG', distanceKm: 1.6, distance: '1,6 km',
      schedule: 'Mo / Di / Do / Fr · 18:15', goal: 'Powerbuilding', split: 'Push/Pull/Legs', prHighlight: '110 kg Kreuzheben',
      mbti: 'INTJ', gymVibe: 'push_hard', verified: true, online: true, workoutsCount: 230, streakDays: 39,
      palette: ['#A855F7', '#EC4899', '#F43F5E'], avatarStyle: 'barbell',
      interests: ['Gaming', 'Kaffee', 'Musik', 'Reisen', 'Fotografie'],
      exercises: [
        { name: 'Kreuzheben', weightKg: 105, reps: 5 },
        { name: 'Bankdrücken', weightKg: 52.5, reps: 6 },
        { name: 'Kniebeugen', weightKg: 82.5, reps: 6 }
      ],
      bio: 'Schwere Grundübungen, schwarzer Kaffee & tiefgründige Abende — kein Smalltalk nötig.',
      posts: [
        { icon: '⚡', title: '110kg Pull', caption: 'Rücken gerade, Kopf hoch.' },
        { icon: '🎮', title: 'RPG Fan', caption: 'Beste Entspannung.' },
        { icon: '☕', title: 'Black Coffee', caption: 'Pur & stark.' },
        { icon: '📸', title: 'Night City', caption: 'Neon-Shots.' },
        { icon: '✈️', title: 'Tokio', caption: 'Traumziel Nr. 1.' },
        { icon: '🏆', title: '39d Streak', caption: 'Focused.' }
      ]
    },
    {
      id: 'd_nina', name: 'Nina', age: 22, handle: '@nina.vibe', gym: 'Clever Fit', distanceKm: 2.9, distance: '2,9 km',
      schedule: 'Mi / Fr / So · 15:30', goal: 'Glutes & Mobility', split: 'Upper/Lower', prHighlight: '90 kg Hip Thrust',
      mbti: 'ISFP', gymVibe: 'aesthetic_flow', verified: false, online: true, workoutsCount: 118, streakDays: 15,
      palette: ['#FB923C', '#F43F5E', '#A855F7'], avatarStyle: 'pilates',
      interests: ['Musik', 'Strand / Surfen', 'Festivals', 'Fotografie', 'Kochen'],
      exercises: [
        { name: 'Hip Thrusts', weightKg: 85, reps: 10 },
        { name: 'Beinpresse', weightKg: 140, reps: 12 },
        { name: 'Schulterdrücken', weightKg: 24, reps: 10 }
      ],
      bio: 'Kreative Seele mit guter Gym-Routine. Liebe spontane Sonnenuntergänge & Musik.',
      posts: [
        { icon: '🌅', title: 'Sunset', caption: 'Goldene Stunde.' },
        { icon: '🎉', title: 'Open Air', caption: 'Sommer-Energie.' },
        { icon: '🏄', title: 'Sommer', caption: 'Ab ans Meer.' },
        { icon: '🍳', title: 'Bowls', caption: 'Bunt & gesund.' },
        { icon: '📸', title: 'Vibes', caption: 'Kleine Momente.' },
        { icon: '💪', title: 'Pump', caption: 'Fokus auf Technik.' }
      ]
    }
  ]
};

function baseExStem(name = '') {
  return String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-zäöüß]/g, '')
    .slice(0, 8);
}

export function getUserMatchingContext(stateObj = {}) {
  const sp = stateObj.socialProfile || {};
  const exMap = new Map();

  // 1) Extract from PRs
  Object.values(stateObj.exercisePRs || {}).forEach((pr) => {
    if (!pr?.name) return;
    exMap.set(baseExStem(pr.name), { name: pr.name, weightKg: Number(pr.bestWeight) || 60 });
  });

  // 2) Extract from templates
  (stateObj.templates || []).forEach((tpl) => {
    (tpl.exercises || []).forEach((ex) => {
      if (!ex?.name) return;
      const stem = baseExStem(ex.name);
      const bestSetW = Math.max(0, ...(ex.sets || []).map((s) => Number(s.w) || 0));
      if (!exMap.has(stem) || bestSetW > (exMap.get(stem).weightKg || 0)) {
        exMap.set(stem, { name: ex.name, weightKg: bestSetW || 40 });
      }
    });
  });

  // 3) Fallback to socialProfile.topExercises if user has no templates yet
  if (exMap.size === 0) {
    (sp.topExercises || ['Bankdrücken', 'Kniebeugen', 'Klimmzüge']).forEach((n) => {
      exMap.set(baseExStem(n), { name: n, weightKg: 60 });
    });
  }

  return {
    mbti: sp.mbti || 'ENFP',
    interests: Array.isArray(sp.interests) ? sp.interests : ['Musik', 'Kaffee', 'Reisen'],
    split: sp.split || 'Push/Pull/Legs',
    gymVibe: sp.gymVibe || 'push_hard',
    exercises: [...exMap.values()]
  };
}

export function computeSmartMatch(candidate, userCtx, mode = 'buddy') {
  const cEx = Array.isArray(candidate?.exercises) ? candidate.exercises : [];
  const uEx = Array.isArray(userCtx?.exercises) ? userCtx.exercises : [];

  // Shared exercises + weight-class push comparison
  const commonExercises = [];
  const exerciseComparisons = [];
  cEx.forEach((ce) => {
    const cStem = baseExStem(ce.name);
    const hit = uEx.find((ue) => {
      const uStem = baseExStem(ue.name);
      return uStem && cStem && (uStem === cStem || uStem.includes(cStem.slice(0, 6)) || cStem.includes(uStem.slice(0, 6)));
    });
    if (hit) {
      commonExercises.push(ce.name);
      const myKg = Number(hit.weightKg) || 0;
      const partnerKg = Number(ce.weightKg) || 0;
      const diffKg = partnerKg - myKg;
      const pctDiff = myKg > 0 ? Math.abs(diffKg) / myKg : 0;
      let pushLabel = 'Gleiche Stärke';
      if (diffKg >= 5) pushLabel = `🔥 Pusht dich (+${Math.round(diffKg)} kg)`;
      else if (diffKg <= -5) pushLabel = `🤝 Du ziehst mit (+${Math.round(Math.abs(diffKg))} kg)`;
      exerciseComparisons.push({ name: ce.name, myKg, partnerKg, diffKg: Math.round(diffKg), pctDiff, pushLabel });
    }
  });

  // Shared lifestyle/hobby interests
  const userIntSet = new Set((userCtx?.interests || []).map((x) => String(x).toLowerCase()));
  const commonInterests = (candidate?.interests || []).filter((x) => userIntSet.has(String(x).toLowerCase()));

  // MBTI compatibility
  const mbtiScore = computeMbtiCompatibility(userCtx?.mbti || 'ENFP', candidate?.mbti || 'ENFJ');

  // Distance score (closer is nice bonus, NOT the only factor!)
  const km = Number(candidate?.distanceKm) || 3;
  const distScore = Math.max(35, Math.min(100, Math.round(105 - km * 10)));

  // Goal / split / vibe score
  const splitHit = candidate?.split && userCtx?.split && candidate.split === userCtx.split ? 100 : 68;
  const vibeHit = candidate?.gymVibe && userCtx?.gymVibe && candidate.gymVibe === userCtx.gymVibe ? 100 : 72;

  let totalScore = 75;
  const reasonChips = [];
  let shortReason = '';

  if (mode === 'buddy') {
    const exRatio = Math.min(1, commonExercises.length / Math.max(1, Math.min(3, cEx.length)));
    const exScore = 45 + exRatio * 55;
    // Differences in weight class (5-40%) score HIGHEST as mutual push factor!
    const avgPctDiff = exerciseComparisons.length
      ? exerciseComparisons.reduce((a, b) => a + b.pctDiff, 0) / exerciseComparisons.length
      : 0.15;
    const weightPushScore = avgPctDiff >= 0.05 && avgPctDiff <= 0.45 ? 98 : 80;
    totalScore = Math.round(exScore * 0.55 + weightPushScore * 0.20 + splitHit * 0.15 + distScore * 0.10);

    if (commonExercises.length > 0) {
      reasonChips.push(`🏋️ ${commonExercises.length} gleiche Übungen`);
      const pusher = exerciseComparisons.find((x) => x.diffKg >= 5);
      if (pusher) reasonChips.push(`🔥 Push: +${pusher.diffKg} kg`);
      else if (exerciseComparisons.some((x) => x.diffKg <= -5)) reasonChips.push('🤝 Du pusht ihn/sie');
      shortReason = `${commonExercises.length} gleiche Übungen`;
    } else {
      reasonChips.push(`📋 ${candidate.split || 'Gym'}`);
      shortReason = candidate.split || 'Passendes Ziel';
    }
  } else {
    const intRatio = Math.min(1, commonInterests.length / 3);
    const intScore = 42 + intRatio * 58;
    totalScore = Math.round(mbtiScore * 0.40 + intScore * 0.35 + vibeHit * 0.15 + distScore * 0.10);

    reasonChips.push(`🧠 ${candidate.mbti} • ${mbtiScore}%`);
    if (commonInterests.length > 0) {
      reasonChips.push(`✨ ${commonInterests.length} Hobbys`);
      shortReason = `${candidate.mbti} • ${commonInterests.length} Hobbys`;
    } else {
      shortReason = `${candidate.mbti} Synergy`;
    }
  }

  return {
    score: Math.max(55, Math.min(99, totalScore)),
    commonExercises,
    exerciseComparisons,
    commonInterests,
    mbtiScore,
    reasonChips,
    shortReason
  };
}

export function rankProfilesForMode(mode = 'buddy', sortBy = 'smart', filterTag = '', stateObj = {}) {
  const pool = SOCIAL_PROFILES_DB[mode === 'date' ? 'date' : 'buddy'] || SOCIAL_PROFILES_DB.buddy;
  const userCtx = getUserMatchingContext(stateObj);
  const fLow = String(filterTag || '').trim().toLowerCase();

  let enriched = pool.map((p) => {
    const match = computeSmartMatch(p, userCtx, mode);
    return { ...p, matchPct: match.score, smartMatch: match };
  });

  if (fLow) {
    const filtered = enriched.filter((p) => {
      const hitInt = (p.interests || []).some((i) => i.toLowerCase().includes(fLow));
      const hitEx = (p.exercises || []).some((e) => e.name.toLowerCase().includes(fLow));
      const hitGoal = String(p.goal || '').toLowerCase().includes(fLow) || String(p.mbti || '').toLowerCase() === fLow;
      return hitInt || hitEx || hitGoal;
    });
    if (filtered.length > 0) enriched = filtered;
  }

  const sorter = (a, b) => {
    if (sortBy === 'exercises') return b.smartMatch.commonExercises.length - a.smartMatch.commonExercises.length || b.matchPct - a.matchPct;
    if (sortBy === 'mbti') return b.smartMatch.mbtiScore - a.smartMatch.mbtiScore || b.matchPct - a.matchPct;
    if (sortBy === 'interests') return b.smartMatch.commonInterests.length - a.smartMatch.commonInterests.length || b.matchPct - a.matchPct;
    if (sortBy === 'distance') return (a.distanceKm || 99) - (b.distanceKm || 99);
    return b.matchPct - a.matchPct;
  };
  enriched.sort(sorter);

  // Alternative suggestions: strong profiles outside the immediate top 2 Tinder cards
  const altSource = enriched.length > 2 ? enriched.slice(2) : enriched;
  const alternativeSuggestions = altSource.slice(0, 6);

  return { primaryDeck: enriched, alternativeSuggestions, userCtx };
}
