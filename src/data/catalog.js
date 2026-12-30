export const EXERCISE_CATEGORIES = {
  weights: {
    id: 'weights',
    label: 'Gewichte & Geräte',
    short: 'Gewichte',
    icon: '🏋️',
    order: 0,
    badgeCls: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/35'
  },
  bodyweight: {
    id: 'bodyweight',
    label: 'Bodyweight / Ohne Gewicht',
    short: 'Bodyweight',
    icon: '🤸',
    order: 1,
    badgeCls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
  },
  cardio: {
    id: 'cardio',
    label: 'Cardio & Ausdauer',
    short: 'Cardio',
    icon: '🚴',
    order: 2,
    badgeCls: 'bg-amber-500/20 text-amber-300 border-amber-400/35'
  },
  mindbody: {
    id: 'mindbody',
    label: 'Yoga, Pilates & Mobility',
    short: 'Yoga & Pilates',
    icon: '🧘',
    order: 3,
    badgeCls: 'bg-violet-500/20 text-violet-300 border-violet-400/35'
  }
};

export const EXERCISE_CATALOG = [
  // =========================================================
  // 1. GEWICHTE & GERÄTE (weights)
  // =========================================================
  // Brust
  { name: 'Bankdrücken (Langhantel)', group: 'Brust', category: 'weights', rig: 'bench_press', secondary: ['Trizeps', 'Vordere Schulter'] },
  { name: 'Bankdrücken (Kurzhantel)', group: 'Brust', category: 'weights', rig: 'bench_press', secondary: ['Trizeps', 'Vordere Schulter'] },
  { name: 'Bankdrücken (Multipresse)', group: 'Brust', category: 'weights', rig: 'bench_press', secondary: ['Trizeps', 'Vordere Schulter'] },
  { name: 'Schrägbankdrücken (Langhantel)', group: 'Brust', category: 'weights', rig: 'incline_press', secondary: ['Vordere Schulter', 'Trizeps'] },
  { name: 'Schrägbankdrücken (Kurzhantel)', group: 'Brust', category: 'weights', rig: 'incline_press', secondary: ['Vordere Schulter', 'Trizeps'] },
  { name: 'Schrägbankdrücken (Multipresse)', group: 'Brust', category: 'weights', rig: 'incline_press', secondary: ['Vordere Schulter', 'Trizeps'] },
  { name: 'Negativ-Bankdrücken (Langhantel)', group: 'Brust', category: 'weights', rig: 'bench_press', secondary: ['Trizeps', 'Vordere Schulter'] },
  { name: 'Brustpresse (Maschine)', group: 'Brust', category: 'weights', rig: 'chest_press_machine', secondary: ['Trizeps', 'Vordere Schulter'] },
  { name: 'Hammer-Strength Brustpresse', group: 'Brust', category: 'weights', rig: 'chest_press_machine', secondary: ['Trizeps', 'Vordere Schulter'] },
  { name: 'Butterfly / Pec Deck', group: 'Brust', category: 'weights', rig: 'dumbbell_fly', secondary: ['Vordere Schulter'] },
  { name: 'Fliegende (Kurzhantel)', group: 'Brust', category: 'weights', rig: 'dumbbell_fly', secondary: ['Vordere Schulter'] },
  { name: 'Schrägbank-Fliegende (Kurzhantel)', group: 'Brust', category: 'weights', rig: 'dumbbell_fly', secondary: ['Vordere Schulter'] },
  { name: 'Kabelzug-Flyes (hoch nach tief)', group: 'Brust', category: 'weights', rig: 'cable_fly', secondary: ['Vordere Schulter', 'Core / Bauch'] },
  { name: 'Kabelzug-Flyes (Mitte / Cable Crossover)', group: 'Brust', category: 'weights', rig: 'cable_fly', secondary: ['Vordere Schulter'] },
  { name: 'Kabelzug-Flyes (tief nach hoch)', group: 'Brust', category: 'weights', rig: 'cable_fly', secondary: ['Vordere Schulter'] },
  { name: 'Überzüge / Pullover (Kurzhantel)', group: 'Brust', category: 'weights', rig: 'skullcrusher', secondary: ['Lat / Rücken', 'Trizeps'] },
  { name: 'Floor Press (Kurzhantel)', group: 'Brust', category: 'weights', rig: 'bench_press', secondary: ['Trizeps', 'Vordere Schulter'] },

  // Rücken / Lat / Trapez / Unterer Rücken
  { name: 'Latziehen (weit)', group: 'Lat / Rücken', category: 'weights', rig: 'lat_pulldown', secondary: ['Bizeps', 'Hintere Schulter', 'Unterarme'] },
  { name: 'Latziehen (eng / Parallelgriff)', group: 'Lat / Rücken', category: 'weights', rig: 'lat_pulldown', secondary: ['Bizeps', 'Unterarme'] },
  { name: 'Latziehen (Untergriff)', group: 'Lat / Rücken', category: 'weights', rig: 'lat_pulldown', secondary: ['Bizeps', 'Unterarme'] },
  { name: 'Latziehen (einarmig am Kabel)', group: 'Lat / Rücken', category: 'weights', rig: 'lat_pulldown', secondary: ['Bizeps', 'Obliques'] },
  { name: 'Rudern am Kabel (sitzend, eng)', group: 'Lat / Rücken', category: 'weights', rig: 'seated_row', secondary: ['Bizeps', 'Hintere Schulter', 'Trapez'] },
  { name: 'Rudern am Kabel (weit)', group: 'Lat / Rücken', category: 'weights', rig: 'seated_row', secondary: ['Hintere Schulter', 'Trapez', 'Bizeps'] },
  { name: 'Langhantel-Rudern (vorgebeugt)', group: 'Lat / Rücken', category: 'weights', rig: 'bent_row', secondary: ['Unterer Rücken', 'Bizeps', 'Trapez'] },
  { name: 'Pendlay Row', group: 'Lat / Rücken', category: 'weights', rig: 'bent_row', secondary: ['Unterer Rücken', 'Hintere Schulter', 'Bizeps'] },
  { name: 'Kurzhantel-Rudern (einarmig)', group: 'Lat / Rücken', category: 'weights', rig: 'bent_row', secondary: ['Bizeps', 'Hintere Schulter', 'Core / Bauch'] },
  { name: 'T-Bar Rudern', group: 'Lat / Rücken', category: 'weights', rig: 'bent_row', secondary: ['Trapez', 'Unterer Rücken', 'Bizeps'] },
  { name: 'Brustgestütztes Rudern (Kurzhantel)', group: 'Lat / Rücken', category: 'weights', rig: 'seated_row', secondary: ['Trapez', 'Hintere Schulter', 'Bizeps'] },
  { name: 'Maschinen-Rudern (Hammer Strength)', group: 'Lat / Rücken', category: 'weights', rig: 'seated_row', secondary: ['Bizeps', 'Trapez', 'Hintere Schulter'] },
  { name: 'Meadows Row', group: 'Lat / Rücken', category: 'weights', rig: 'bent_row', secondary: ['Hintere Schulter', 'Unterarme', 'Obliques'] },
  { name: 'Überzüge am Kabel (Straight-Arm Pulldown)', group: 'Lat / Rücken', category: 'weights', rig: 'tricep_pushdown', secondary: ['Core / Bauch', 'Trizeps'] },
  { name: 'Kreuzheben (konventionell)', group: 'Unterer Rücken', category: 'weights', rig: 'deadlift', secondary: ['Glutes / Po', 'Hamstrings', 'Lat / Rücken', 'Trapez'] },
  { name: 'Sumo-Kreuzheben', group: 'Unterer Rücken', category: 'weights', rig: 'deadlift', secondary: ['Glutes / Po', 'Quadrizeps', 'Hamstrings'] },
  { name: 'Trap-Bar Deadlift', group: 'Unterer Rücken', category: 'weights', rig: 'deadlift', secondary: ['Quadrizeps', 'Glutes / Po', 'Trapez'] },
  { name: 'Rack Pulls', group: 'Unterer Rücken', category: 'weights', rig: 'deadlift', secondary: ['Trapez', 'Lat / Rücken', 'Glutes / Po'] },
  { name: 'Good Mornings', group: 'Unterer Rücken', category: 'weights', rig: 'rdl', secondary: ['Hamstrings', 'Glutes / Po'] },
  { name: 'Hyperextensions (mit Zusatzgewicht)', group: 'Unterer Rücken', category: 'weights', rig: 'rdl', secondary: ['Glutes / Po', 'Hamstrings'] },
  { name: 'Face Pulls', group: 'Hintere Schulter', category: 'weights', rig: 'face_pull', secondary: ['Trapez', 'Lat / Rücken'] },
  { name: 'Shrugs (Langhantel)', group: 'Trapez', category: 'weights', rig: 'shrug', secondary: ['Unterarme'] },
  { name: 'Shrugs (Kurzhantel)', group: 'Trapez', category: 'weights', rig: 'shrug', secondary: ['Unterarme'] },
  { name: 'Shrugs (Multipresse)', group: 'Trapez', category: 'weights', rig: 'shrug', secondary: ['Unterarme'] },

  // Schultern
  { name: 'Schulterdrücken (Langhantel / OHP)', group: 'Vordere Schulter', category: 'weights', rig: 'overhead_press', secondary: ['Trizeps', 'Trapez', 'Core / Bauch'] },
  { name: 'Schulterdrücken (Kurzhantel)', group: 'Vordere Schulter', category: 'weights', rig: 'overhead_press', secondary: ['Trizeps', 'Trapez'] },
  { name: 'Schulterpresse (Maschine)', group: 'Vordere Schulter', category: 'weights', rig: 'overhead_press', secondary: ['Trizeps'] },
  { name: 'Schulterdrücken (Multipresse)', group: 'Vordere Schulter', category: 'weights', rig: 'overhead_press', secondary: ['Trizeps', 'Trapez'] },
  { name: 'Arnold Press', group: 'Vordere Schulter', category: 'weights', rig: 'overhead_press', secondary: ['Trizeps', 'Hintere Schulter'] },
  { name: 'Landmine Press', group: 'Vordere Schulter', category: 'weights', rig: 'incline_press', secondary: ['Brust', 'Trizeps', 'Core / Bauch'] },
  { name: 'Seitheben (Kurzhantel)', group: 'Vordere Schulter', category: 'weights', rig: 'lateral_raise', secondary: ['Trapez'] },
  { name: 'Seitheben am Kabel', group: 'Vordere Schulter', category: 'weights', rig: 'lateral_raise', secondary: ['Trapez'] },
  { name: 'Seitheben (Maschine)', group: 'Vordere Schulter', category: 'weights', rig: 'lateral_raise', secondary: ['Trapez'] },
  { name: 'Frontheben (Kurzhantel)', group: 'Vordere Schulter', category: 'weights', rig: 'front_raise', secondary: ['Brust', 'Trapez'] },
  { name: 'Frontheben (Scheibe / Kabel)', group: 'Vordere Schulter', category: 'weights', rig: 'front_raise', secondary: ['Brust'] },
  { name: 'Reverse Butterfly (Maschine)', group: 'Hintere Schulter', category: 'weights', rig: 'face_pull', secondary: ['Trapez', 'Lat / Rücken'] },
  { name: 'Vorgebeugtes Seitheben (Kurzhantel)', group: 'Hintere Schulter', category: 'weights', rig: 'bent_row', secondary: ['Trapez'] },
  { name: 'Aufrechtes Rudern (SZ / Kabel)', group: 'Trapez', category: 'weights', rig: 'shrug', secondary: ['Vordere Schulter', 'Bizeps'] },
  { name: 'Kubanische Rotation', group: 'Hintere Schulter', category: 'weights', rig: 'face_pull', secondary: ['Vordere Schulter', 'Trapez'] },

  // Bizeps
  { name: 'Bizeps Curls (Langhantel)', group: 'Bizeps', category: 'weights', rig: 'bicep_curl', secondary: ['Unterarme'] },
  { name: 'Bizeps Curls (Kurzhantel)', group: 'Bizeps', category: 'weights', rig: 'bicep_curl', secondary: ['Unterarme'] },
  { name: 'SZ-Curls', group: 'Bizeps', category: 'weights', rig: 'bicep_curl', secondary: ['Unterarme'] },
  { name: 'Hammer Curls (Kurzhantel)', group: 'Bizeps', category: 'weights', rig: 'bicep_curl', secondary: ['Unterarme'] },
  { name: 'Kabel-Curls (Stange / Seil)', group: 'Bizeps', category: 'weights', rig: 'bicep_curl', secondary: ['Unterarme'] },
  { name: 'Scott Curls (Preacher Maschine)', group: 'Bizeps', category: 'weights', rig: 'preacher_curl', secondary: ['Unterarme'] },
  { name: 'Scott Curls (SZ / Kurzhantel)', group: 'Bizeps', category: 'weights', rig: 'preacher_curl', secondary: ['Unterarme'] },
  { name: 'Schrägbank-Curls (Kurzhantel)', group: 'Bizeps', category: 'weights', rig: 'bicep_curl', secondary: ['Unterarme'] },
  { name: 'Spider Curls', group: 'Bizeps', category: 'weights', rig: 'preacher_curl', secondary: ['Unterarme'] },
  { name: 'Konzentrationscurls', group: 'Bizeps', category: 'weights', rig: 'preacher_curl', secondary: ['Unterarme'] },
  { name: 'Bayesian Cable Curls', group: 'Bizeps', category: 'weights', rig: 'bicep_curl', secondary: ['Unterarme'] },
  { name: 'Reverse Curls (SZ / Langhantel)', group: 'Unterarme', category: 'weights', rig: 'bicep_curl', secondary: ['Bizeps'] },

  // Trizeps
  { name: 'Trizepsdrücken am Kabel (Seil)', group: 'Trizeps', category: 'weights', rig: 'tricep_pushdown', secondary: ['Unterarme'] },
  { name: 'Trizepsdrücken am Kabel (Stange)', group: 'Trizeps', category: 'weights', rig: 'tricep_pushdown', secondary: ['Unterarme'] },
  { name: 'Trizepsdrücken (einarmig Kabel)', group: 'Trizeps', category: 'weights', rig: 'tricep_pushdown', secondary: ['Unterarme'] },
  { name: 'Trizepsdrücken über Kopf (Kabel)', group: 'Trizeps', category: 'weights', rig: 'overhead_tricep', secondary: ['Core / Bauch'] },
  { name: 'Trizepsdrücken über Kopf (Kurzhantel)', group: 'Trizeps', category: 'weights', rig: 'overhead_tricep', secondary: ['Core / Bauch'] },
  { name: 'Skull Crusher (Stirndrücken)', group: 'Trizeps', category: 'weights', rig: 'skullcrusher', secondary: ['Unterarme'] },
  { name: 'Enges Bankdrücken', group: 'Trizeps', category: 'weights', rig: 'bench_press', secondary: ['Brust', 'Vordere Schulter'] },
  { name: 'Trizeps-Kickbacks (Kurzhantel)', group: 'Trizeps', category: 'weights', rig: 'tricep_pushdown', secondary: ['Hintere Schulter'] },
  { name: 'Trizeps-Maschine (Dips sitzend)', group: 'Trizeps', category: 'weights', rig: 'dip', secondary: ['Brust', 'Vordere Schulter'] },
  { name: 'JM Press', group: 'Trizeps', category: 'weights', rig: 'bench_press', secondary: ['Brust', 'Vordere Schulter'] },

  // Unterarme
  { name: 'Unterarm-Curls (Handgelenkbeugen)', group: 'Unterarme', category: 'weights', rig: 'preacher_curl', secondary: ['Bizeps'] },
  { name: 'Reverse Handgelenk-Curls', group: 'Unterarme', category: 'weights', rig: 'preacher_curl', secondary: ['Bizeps'] },
  { name: 'Farmers Walk (Kurzhantel / Kettlebell)', group: 'Unterarme', category: 'weights', rig: 'shrug', secondary: ['Trapez', 'Core / Bauch'] },

  // Beine & Po
  { name: 'Kniebeugen (High-Bar Squat)', group: 'Quadrizeps', category: 'weights', rig: 'squat', secondary: ['Glutes / Po', 'Hamstrings', 'Unterer Rücken', 'Core / Bauch'] },
  { name: 'Kniebeugen (Low-Bar Squat)', group: 'Quadrizeps', category: 'weights', rig: 'squat', secondary: ['Glutes / Po', 'Hamstrings', 'Unterer Rücken'] },
  { name: 'Kniebeugen (Multipresse)', group: 'Quadrizeps', category: 'weights', rig: 'squat', secondary: ['Glutes / Po', 'Hamstrings'] },
  { name: 'Frontkniebeugen', group: 'Quadrizeps', category: 'weights', rig: 'squat', secondary: ['Glutes / Po', 'Core / Bauch', 'Unterer Rücken'] },
  { name: 'Goblet Squats (Kurzhantel / Kettlebell)', group: 'Quadrizeps', category: 'weights', rig: 'squat', secondary: ['Glutes / Po', 'Core / Bauch'] },
  { name: 'Beinpresse (45°)', group: 'Quadrizeps', category: 'weights', rig: 'leg_press', secondary: ['Glutes / Po', 'Hamstrings'] },
  { name: 'Beinpresse (horizontal)', group: 'Quadrizeps', category: 'weights', rig: 'leg_press', secondary: ['Glutes / Po', 'Hamstrings'] },
  { name: 'Hackenschmidt-Kniebeuge', group: 'Quadrizeps', category: 'weights', rig: 'leg_press', secondary: ['Glutes / Po'] },
  { name: 'Pendulum Squat', group: 'Quadrizeps', category: 'weights', rig: 'squat', secondary: ['Glutes / Po'] },
  { name: 'Bulgarian Split Squats', group: 'Quadrizeps', category: 'weights', rig: 'lunge', secondary: ['Glutes / Po', 'Hamstrings', 'Core / Bauch'] },
  { name: 'Ausfallschritte (Kurzhantel)', group: 'Quadrizeps', category: 'weights', rig: 'lunge', secondary: ['Glutes / Po', 'Hamstrings'] },
  { name: 'Ausfallschritte (Langhantel)', group: 'Quadrizeps', category: 'weights', rig: 'lunge', secondary: ['Glutes / Po', 'Hamstrings'] },
  { name: 'Step-Ups (Kurzhantel)', group: 'Quadrizeps', category: 'weights', rig: 'lunge', secondary: ['Glutes / Po', 'Waden'] },
  { name: 'Beinstrecker (Leg Extension)', group: 'Quadrizeps', category: 'weights', rig: 'leg_extension', secondary: [] },
  { name: 'Beinbeuger (liegend)', group: 'Hamstrings', category: 'weights', rig: 'leg_curl', secondary: ['Glutes / Po', 'Waden'] },
  { name: 'Beinbeuger (sitzend)', group: 'Hamstrings', category: 'weights', rig: 'leg_curl', secondary: ['Glutes / Po', 'Waden'] },
  { name: 'Rumänisches Kreuzheben (RDL, Langhantel)', group: 'Hamstrings', category: 'weights', rig: 'rdl', secondary: ['Glutes / Po', 'Unterer Rücken'] },
  { name: 'Rumänisches Kreuzheben (RDL, Kurzhantel)', group: 'Hamstrings', category: 'weights', rig: 'rdl', secondary: ['Glutes / Po', 'Unterer Rücken'] },
  { name: 'Stiff-Legged Deadlift', group: 'Hamstrings', category: 'weights', rig: 'rdl', secondary: ['Glutes / Po', 'Unterer Rücken'] },
  { name: 'Nordic Hamstring Curl', group: 'Hamstrings', category: 'weights', rig: 'leg_curl', secondary: ['Glutes / Po', 'Waden'] },
  { name: 'Hip Thrusts (Langhantel)', group: 'Glutes / Po', category: 'weights', rig: 'hip_thrust', secondary: ['Hamstrings', 'Quadrizeps', 'Core / Bauch'] },
  { name: 'Hip Thrusts (Maschine)', group: 'Glutes / Po', category: 'weights', rig: 'hip_thrust', secondary: ['Hamstrings', 'Quadrizeps'] },
  { name: 'Kabel-Kickbacks (Po)', group: 'Glutes / Po', category: 'weights', rig: 'lunge', secondary: ['Hamstrings'] },
  { name: 'Abduktoren-Maschine', group: 'Glutes / Po', category: 'weights', rig: 'leg_extension', secondary: ['Hamstrings'] },
  { name: 'Adduktoren-Maschine', group: 'Quadrizeps', category: 'weights', rig: 'leg_extension', secondary: ['Glutes / Po'] },
  { name: 'Kettlebell Swings', group: 'Glutes / Po', category: 'weights', rig: 'rdl', secondary: ['Hamstrings', 'Unterer Rücken', 'Vordere Schulter'] },
  { name: 'Wadenheben (stehend)', group: 'Waden', category: 'weights', rig: 'calf_raise', secondary: [] },
  { name: 'Wadenheben (sitzend)', group: 'Waden', category: 'weights', rig: 'calf_raise', secondary: [] },
  { name: 'Wadenheben (Beinpresse)', group: 'Waden', category: 'weights', rig: 'calf_raise', secondary: [] },

  // Core mit Gewicht
  { name: 'Kabel-Crunches', group: 'Core / Bauch', category: 'weights', rig: 'crunch_situp', secondary: ['Obliques'] },
  { name: 'Gewichtete Sit-ups (Scheibe)', group: 'Core / Bauch', category: 'weights', rig: 'crunch_situp', secondary: ['Obliques'] },
  { name: 'Bauchmaschine (Ab Crunch)', group: 'Core / Bauch', category: 'weights', rig: 'crunch_situp', secondary: ['Obliques'] },
  { name: 'Pallof Press (Kabel)', group: 'Obliques', category: 'weights', rig: 'face_pull', secondary: ['Core / Bauch'] },
  { name: 'Woodchoppers am Kabel', group: 'Obliques', category: 'weights', rig: 'russian_twist', secondary: ['Core / Bauch', 'Vordere Schulter'] },
  { name: 'Landmine Twists', group: 'Obliques', category: 'weights', rig: 'russian_twist', secondary: ['Core / Bauch', 'Vordere Schulter'] },

  // =========================================================
  // 2. BODYWEIGHT / OHNE GEWICHT (bodyweight)
  // =========================================================
  { name: 'Klimmzüge (weit)', group: 'Lat / Rücken', category: 'bodyweight', rig: 'pullup', secondary: ['Bizeps', 'Hintere Schulter', 'Unterarme'] },
  { name: 'Klimmzüge (eng / Chin-Ups)', group: 'Lat / Rücken', category: 'bodyweight', rig: 'pullup', secondary: ['Bizeps', 'Unterarme'] },
  { name: 'Inverted Rows (Australische Klimmzüge)', group: 'Lat / Rücken', category: 'bodyweight', rig: 'seated_row', secondary: ['Bizeps', 'Hintere Schulter', 'Core / Bauch'] },
  { name: 'Muscle-Ups', group: 'Lat / Rücken', category: 'bodyweight', rig: 'pullup', secondary: ['Brust', 'Trizeps', 'Core / Bauch'] },
  { name: 'Liegestütze', group: 'Brust', category: 'bodyweight', rig: 'pushup', secondary: ['Trizeps', 'Vordere Schulter', 'Core / Bauch'] },
  { name: 'Diamant-Liegestütze', group: 'Trizeps', category: 'bodyweight', rig: 'pushup', secondary: ['Brust', 'Vordere Schulter'] },
  { name: 'Schräge Liegestütze (Incline)', group: 'Brust', category: 'bodyweight', rig: 'pushup', secondary: ['Trizeps', 'Vordere Schulter'] },
  { name: 'Pike Push-Ups', group: 'Vordere Schulter', category: 'bodyweight', rig: 'pushup', secondary: ['Trizeps', 'Trapez'] },
  { name: 'Dips (Barren / Brust-Fokus)', group: 'Brust', category: 'bodyweight', rig: 'dip', secondary: ['Trizeps', 'Vordere Schulter'] },
  { name: 'Dips (Trizeps-Fokus)', group: 'Trizeps', category: 'bodyweight', rig: 'dip', secondary: ['Brust', 'Vordere Schulter'] },
  { name: 'Sit-ups', group: 'Core / Bauch', category: 'bodyweight', rig: 'crunch_situp', secondary: ['Obliques'] },
  { name: 'Crunches', group: 'Core / Bauch', category: 'bodyweight', rig: 'crunch_situp', secondary: ['Obliques'] },
  { name: 'Fahrrad-Crunches (Bicycle)', group: 'Obliques', category: 'bodyweight', rig: 'crunch_situp', secondary: ['Core / Bauch'] },
  { name: 'Beinheben hängend', group: 'Core / Bauch', category: 'bodyweight', rig: 'leg_raise', secondary: ['Obliques', 'Unterarme'] },
  { name: 'Beinheben liegend', group: 'Core / Bauch', category: 'bodyweight', rig: 'crunch_situp', secondary: ['Obliques'] },
  { name: 'Plank (Unterarmstütz)', group: 'Core / Bauch', category: 'bodyweight', rig: 'plank', secondary: ['Obliques', 'Vordere Schulter', 'Glutes / Po'] },
  { name: 'Seitplank (Side Plank)', group: 'Obliques', category: 'bodyweight', rig: 'side_plank', secondary: ['Core / Bauch', 'Vordere Schulter'] },
  { name: 'Ab-Wheel Rollout', group: 'Core / Bauch', category: 'bodyweight', rig: 'plank', secondary: ['Lat / Rücken', 'Vordere Schulter'] },
  { name: 'Hollow Body Hold', group: 'Core / Bauch', category: 'bodyweight', rig: 'plank', secondary: ['Obliques'] },
  { name: 'Dragon Flag', group: 'Core / Bauch', category: 'bodyweight', rig: 'leg_raise', secondary: ['Obliques', 'Lat / Rücken'] },
  { name: 'Mountain Climbers', group: 'Core / Bauch', category: 'bodyweight', rig: 'mountain_climber', secondary: ['Vordere Schulter', 'Quadrizeps'] },
  { name: 'Russian Twists', group: 'Obliques', category: 'bodyweight', rig: 'russian_twist', secondary: ['Core / Bauch'] },
  { name: 'Burpees', group: 'Core / Bauch', category: 'bodyweight', rig: 'burpee', secondary: ['Quadrizeps', 'Brust', 'Vordere Schulter'] },
  { name: 'Bodyweight Squats (Kniebeugen)', group: 'Quadrizeps', category: 'bodyweight', rig: 'squat', secondary: ['Glutes / Po', 'Hamstrings'] },
  { name: 'Pistol Squats', group: 'Quadrizeps', category: 'bodyweight', rig: 'lunge', secondary: ['Glutes / Po', 'Core / Bauch'] },
  { name: 'Ausfallschritte (Bodyweight)', group: 'Quadrizeps', category: 'bodyweight', rig: 'lunge', secondary: ['Glutes / Po', 'Hamstrings'] },
  { name: 'Glute Bridge (Bodyweight)', group: 'Glutes / Po', category: 'bodyweight', rig: 'hip_thrust', secondary: ['Hamstrings', 'Core / Bauch'] },
  { name: 'Wall Sit (Wandsitzen)', group: 'Quadrizeps', category: 'bodyweight', rig: 'squat', secondary: ['Glutes / Po', 'Waden'] },
  { name: 'Superman Hold', group: 'Unterer Rücken', category: 'bodyweight', rig: 'plank', secondary: ['Glutes / Po', 'Hintere Schulter'] },

  // =========================================================
  // 3. CARDIO & AUSDAUER (cardio)
  // =========================================================
  { name: 'Fahrrad-Ergometer / Spinning', group: 'Quadrizeps', category: 'cardio', rig: 'cycling', secondary: ['Waden', 'Glutes / Po', 'Hamstrings'] },
  { name: 'Radfahren (Outdoor)', group: 'Quadrizeps', category: 'cardio', rig: 'cycling', secondary: ['Glutes / Po', 'Waden'] },
  { name: 'Ausdauerrudern (Concept2 / Rowing)', group: 'Lat / Rücken', category: 'cardio', rig: 'rowing', secondary: ['Quadrizeps', 'Hamstrings', 'Bizeps', 'Core / Bauch'] },
  { name: 'Laufband (Joggen)', group: 'Quadrizeps', category: 'cardio', rig: 'running', secondary: ['Hamstrings', 'Waden', 'Glutes / Po'] },
  { name: 'Laufband (Incline Walk)', group: 'Glutes / Po', category: 'cardio', rig: 'running', secondary: ['Waden', 'Hamstrings', 'Quadrizeps'] },
  { name: 'Laufband (HIIT-Sprints)', group: 'Hamstrings', category: 'cardio', rig: 'running', secondary: ['Quadrizeps', 'Glutes / Po', 'Waden'] },
  { name: 'Stairmaster / Treppensteiger', group: 'Glutes / Po', category: 'cardio', rig: 'running', secondary: ['Quadrizeps', 'Waden', 'Hamstrings'] },
  { name: 'Crosstrainer / Elliptical', group: 'Quadrizeps', category: 'cardio', rig: 'running', secondary: ['Glutes / Po', 'Vordere Schulter', 'Core / Bauch'] },
  { name: 'Assault Bike / AirBike', group: 'Quadrizeps', category: 'cardio', rig: 'cycling', secondary: ['Vordere Schulter', 'Brust', 'Lat / Rücken'] },
  { name: 'SkiErg', group: 'Lat / Rücken', category: 'cardio', rig: 'tricep_pushdown', secondary: ['Core / Bauch', 'Trizeps', 'Glutes / Po'] },
  { name: 'Seilspringen (Jump Rope)', group: 'Waden', category: 'cardio', rig: 'jump_rope', secondary: ['Quadrizeps', 'Vordere Schulter', 'Core / Bauch'] },
  { name: 'Schwimmen', group: 'Lat / Rücken', category: 'cardio', rig: 'rowing', secondary: ['Vordere Schulter', 'Core / Bauch', 'Quadrizeps'] },
  { name: 'Boxsack / Heavy Bag HIIT', group: 'Vordere Schulter', category: 'cardio', rig: 'battle_ropes', secondary: ['Core / Bauch', 'Obliques', 'Trizeps'] },
  { name: 'Battle Ropes', group: 'Vordere Schulter', category: 'cardio', rig: 'battle_ropes', secondary: ['Core / Bauch', 'Unterarme', 'Quadrizeps'] },
  { name: 'Sled Push / Schlitten schieben', group: 'Quadrizeps', category: 'cardio', rig: 'lunge', secondary: ['Glutes / Po', 'Waden', 'Core / Bauch'] },
  { name: 'Wandern / Power Walk', group: 'Glutes / Po', category: 'cardio', rig: 'running', secondary: ['Waden', 'Quadrizeps'] },

  // =========================================================
  // 4. YOGA, PILATES & MOBILITY (mindbody)
  // =========================================================
  { name: 'Yoga: Sonnengruß (Sun Salutation)', group: 'Core / Bauch', category: 'mindbody', rig: 'yoga_flow', secondary: ['Hamstrings', 'Vordere Schulter', 'Unterer Rücken'] },
  { name: 'Yoga: Herabschauender Hund', group: 'Hamstrings', category: 'mindbody', rig: 'yoga_dog', secondary: ['Waden', 'Vordere Schulter', 'Lat / Rücken'] },
  { name: 'Yoga: Krieger I (Warrior I)', group: 'Quadrizeps', category: 'mindbody', rig: 'lunge', secondary: ['Glutes / Po', 'Core / Bauch', 'Vordere Schulter'] },
  { name: 'Yoga: Krieger II (Warrior II)', group: 'Quadrizeps', category: 'mindbody', rig: 'lunge', secondary: ['Glutes / Po', 'Vordere Schulter', 'Core / Bauch'] },
  { name: 'Yoga: Kobra (Cobra Pose)', group: 'Unterer Rücken', category: 'mindbody', rig: 'yoga_cobra', secondary: ['Core / Bauch', 'Glutes / Po'] },
  { name: 'Yoga: Kindeshaltung (Child’s Pose)', group: 'Unterer Rücken', category: 'mindbody', rig: 'yoga_dog', secondary: ['Lat / Rücken', 'Glutes / Po'] },
  { name: 'Yoga: Katze-Kuh (Cat-Cow)', group: 'Unterer Rücken', category: 'mindbody', rig: 'yoga_cobra', secondary: ['Core / Bauch'] },
  { name: 'Yoga: Taube (Pigeon Pose)', group: 'Glutes / Po', category: 'mindbody', rig: 'yoga_cobra', secondary: ['Hamstrings', 'Unterer Rücken'] },
  { name: 'Yoga: Brücke (Bridge Pose)', group: 'Glutes / Po', category: 'mindbody', rig: 'hip_thrust', secondary: ['Hamstrings', 'Unterer Rücken'] },
  { name: 'Yoga: Baum (Tree Pose)', group: 'Core / Bauch', category: 'mindbody', rig: 'calf_raise', secondary: ['Glutes / Po', 'Waden'] },
  { name: 'Yoga: Vinyasa Flow', group: 'Core / Bauch', category: 'mindbody', rig: 'yoga_flow', secondary: ['Vordere Schulter', 'Hamstrings', 'Glutes / Po'] },
  { name: 'Pilates: The Hundred', group: 'Core / Bauch', category: 'mindbody', rig: 'pilates_core', secondary: ['Obliques'] },
  { name: 'Pilates: Roll-Up', group: 'Core / Bauch', category: 'mindbody', rig: 'crunch_situp', secondary: ['Hamstrings', 'Unterer Rücken'] },
  { name: 'Pilates: Single Leg Stretch', group: 'Core / Bauch', category: 'mindbody', rig: 'pilates_core', secondary: ['Obliques', 'Quadrizeps'] },
  { name: 'Pilates: Double Leg Stretch', group: 'Core / Bauch', category: 'mindbody', rig: 'pilates_core', secondary: ['Obliques'] },
  { name: 'Pilates: Teaser', group: 'Core / Bauch', category: 'mindbody', rig: 'pilates_core', secondary: ['Quadrizeps', 'Obliques'] },
  { name: 'Pilates: Swan Dive', group: 'Unterer Rücken', category: 'mindbody', rig: 'yoga_cobra', secondary: ['Glutes / Po', 'Hintere Schulter'] },
  { name: 'Pilates: Side Kick Series', group: 'Glutes / Po', category: 'mindbody', rig: 'side_plank', secondary: ['Obliques', 'Hamstrings'] },
  { name: 'Pilates: Criss-Cross', group: 'Obliques', category: 'mindbody', rig: 'crunch_situp', secondary: ['Core / Bauch'] },
  { name: 'Pilates: Swimming', group: 'Unterer Rücken', category: 'mindbody', rig: 'yoga_cobra', secondary: ['Glutes / Po', 'Hintere Schulter'] },
  { name: 'Pilates: Schulterbrücke', group: 'Glutes / Po', category: 'mindbody', rig: 'hip_thrust', secondary: ['Hamstrings', 'Core / Bauch'] },
  { name: 'Hüftbeuger-Dehnung', group: 'Quadrizeps', category: 'mindbody', rig: 'lunge', secondary: ['Glutes / Po'] },
  { name: 'Brust-Dehnung', group: 'Brust', category: 'mindbody', rig: 'cable_fly', secondary: ['Vordere Schulter'] },
  { name: 'Schulter-Mobility', group: 'Vordere Schulter', category: 'mindbody', rig: 'lateral_raise', secondary: ['Hintere Schulter', 'Trapez'] },
  { name: 'Thoracic Rotation', group: 'Unterer Rücken', category: 'mindbody', rig: 'yoga_cobra', secondary: ['Obliques', 'Hintere Schulter'] },
  { name: 'World’s Greatest Stretch', group: 'Hamstrings', category: 'mindbody', rig: 'yoga_flow', secondary: ['Glutes / Po', 'Quadrizeps', 'Obliques'] },
  { name: 'Foam Rolling (Faszienrolle)', group: 'Hamstrings', category: 'mindbody', rig: 'plank', secondary: ['Quadrizeps', 'Glutes / Po', 'Waden'] }
];

export const MUSCLE_ANATOMY = {
  'Brust': { latin: 'M. pectoralis major', area: 'Oberkörper • Push' },
  'Vordere Schulter': { latin: 'M. deltoideus (pars clavicularis & acromialis)', area: 'Schulter • Push' },
  'Hintere Schulter': { latin: 'M. deltoideus (pars spinalis)', area: 'Schulter • Pull' },
  'Trapez': { latin: 'M. trapezius', area: 'Nacken & oberer Rücken • Pull' },
  'Lat / Rücken': { latin: 'M. latissimus dorsi', area: 'Rücken • Pull' },
  'Unterer Rücken': { latin: 'M. erector spinae', area: 'Rumpf hinten • Hinge' },
  'Core / Bauch': { latin: 'M. rectus abdominis', area: 'Rumpf vorne • Core' },
  'Obliques': { latin: 'M. obliquus externus abdominis', area: 'Rumpf seitlich • Core' },
  'Bizeps': { latin: 'M. biceps brachii & brachialis', area: 'Oberarm vorne • Pull' },
  'Trizeps': { latin: 'M. triceps brachii', area: 'Oberarm hinten • Push' },
  'Unterarme': { latin: 'M. brachioradialis & Flexoren', area: 'Arm • Griffkraft' },
  'Glutes / Po': { latin: 'M. gluteus maximus & medius', area: 'Hüfte • Hinge/Squat' },
  'Quadrizeps': { latin: 'M. quadriceps femoris', area: 'Oberschenkel vorne • Legs' },
  'Hamstrings': { latin: 'M. biceps femoris & semitendinosus', area: 'Oberschenkel hinten • Legs' },
  'Waden': { latin: 'M. gastrocnemius & soleus', area: 'Unterschenkel • Legs' }
};

export const PRESET_PLANS = [
  {
    name: 'Push Day (Brust/Schulter/Trizeps)',
    exercises: [
      { name: 'Bankdrücken', group: 'Brust', sets: [{ w: 60, r: 10, type: 'W', done: false }, { w: 70, r: 8, type: 'N', done: false }, { w: 70, r: 8, type: 'F', done: false }] },
      { name: 'Schulterdrücken', group: 'Vordere Schulter', sets: [{ w: 30, r: 10, type: 'N', done: false }, { w: 30, r: 10, type: 'N', done: false }] }
    ]
  },
  {
    name: 'Pull Day (Rücken/Bizeps)',
    exercises: [
      { name: 'Klimmzüge', group: 'Lat / Rücken', sets: [{ w: 0, r: 8, type: 'N', done: false }, { w: 0, r: 8, type: 'N', done: false }] },
      { name: 'Bizeps Curls', group: 'Bizeps', sets: [{ w: 14, r: 12, type: 'N', done: false }, { w: 12, r: 12, type: 'D', done: false }] }
    ]
  },
  {
    name: 'Leg Day (Beine)',
    exercises: [
      { name: 'Kniebeugen', group: 'Quadrizeps', sets: [{ w: 60, r: 10, type: 'W', done: false }, { w: 80, r: 8, type: 'N', done: false }, { w: 80, r: 8, type: 'N', done: false }] },
      { name: 'Beinpresse', group: 'Quadrizeps', sets: [{ w: 120, r: 12, type: 'N', done: false }, { w: 120, r: 12, type: 'F', done: false }] }
    ]
  }
];

export const EXERCISE_ALTS = {
  'Bankdrücken': ['Kurzhantel-Bankdrücken', 'Brustpresse', 'Dips'],
  'Schulterdrücken': ['Seitheben', 'Arnold Press', 'Maschinen-Schulterpresse'],
  'Klimmzüge': ['Latziehen', 'Latzug eng', 'Rudern am Kabel'],
  'Kniebeugen': ['Beinpresse', 'Bulgarian Split Squats', 'Hackenschmidt'],
  'Bizeps Curls': ['Hammer Curls', 'Kabel-Curls', 'SZ-Curls']
};

export const FOOD_CATEGORIES = [
  'Alle',
  '★ Favoriten',
  '🕒 Zuletzt',
  '🥣 Eigene & Rezepte',
  'Milch',
  'Protein',
  'Hülsenfrüchte',
  'Gemüse',
  'Obst',
  'Beilagen',
  'Süßes',
  'Gerichte',
  'Nüsse & Öle',
  'Getränke'
];

export { FOODS_DB } from './foodsDb.js';

export const BUDDY_PROFILES = {
  buddy: [
    {
      id: 'b_lukas',
      name: 'Lukas',
      age: 24,
      gym: 'McFIT MG',
      distance: '1,4 km',
      schedule: 'Mo / Mi / Fr · 18:00',
      goal: 'Push / Pull / Legs',
      prHighlight: '120 kg Bankdrücken',
      tags: ['Spotter', 'Hypertrophie', 'Abends'],
      verified: true,
      online: true,
      matchPct: 94,
      palette: ['#4F46E5', '#7C3AED', '#06B6D4'],
      avatarStyle: 'barbell',
      bio: 'Suche verlässlichen Spotter für schweres Bankdrücken und saubere Progression.'
    },
    {
      id: 'b_jonas',
      name: 'Jonas',
      age: 26,
      gym: 'Clever Fit',
      distance: '2,8 km',
      schedule: '4× / Woche · Nachmittags',
      goal: 'Hypertrophie',
      prHighlight: '165 kg Kreuzheben',
      tags: ['Volumen', 'Rücken-Fokus', 'Konsistent'],
      verified: true,
      online: false,
      matchPct: 89,
      palette: ['#0EA5E9', '#2563EB', '#10B981'],
      avatarStyle: 'pullup',
      bio: '4× die Woche Krafttraining mit sauberem Logbuch. Suche Trainingspartner ohne Ego-Lifting.'
    },
    {
      id: 'b_tim',
      name: 'Tim',
      age: 25,
      gym: 'FitX',
      distance: '3,2 km',
      schedule: 'Di / Do / Sa · 06:30',
      goal: 'Powerbuilding',
      prHighlight: '145 kg Kniebeuge',
      tags: ['Frühaufsteher', 'Powerbuilding', 'PR-Jäger'],
      verified: false,
      online: true,
      matchPct: 86,
      palette: ['#F97316', '#EF4444', '#F59E0B'],
      avatarStyle: 'squat',
      bio: 'Kniebeugen & Kreuzheben stehen im Fokus – gerne frühmorgens vor der Arbeit.'
    },
    {
      id: 'b_niko',
      name: 'Niko',
      age: 28,
      gym: 'John Reed',
      distance: '4,1 km',
      schedule: 'Mo–Fr · 19:30',
      goal: 'Upper / Lower & Mobility',
      prHighlight: '10 km in 43 min',
      tags: ['Hybrid', 'Mobility', 'Shakes danach'],
      verified: true,
      online: true,
      matchPct: 91,
      palette: ['#10B981', '#059669', '#14B8A6'],
      avatarStyle: 'hybrid',
      bio: 'Mische Krafttraining mit lockerem Running und guter Mobility-Routine.'
    }
  ],
  date: [
    {
      id: 'd_mia',
      name: 'Mia',
      age: 22,
      gym: 'FitX MG',
      distance: '1,9 km',
      schedule: 'Di / Do / So · 17:30',
      goal: 'Kraft & Cardio',
      prHighlight: '100 kg Hip Thrust',
      tags: ['Beintag', 'Kaffee danach', 'Humor'],
      verified: true,
      online: true,
      matchPct: 96,
      palette: ['#EC4899', '#8B5CF6', '#F43F5E'],
      avatarStyle: 'glutes',
      bio: 'Erst zusammen Beintag, danach gemeinsam Protein-Shake oder Iced Coffee?'
    },
    {
      id: 'd_sofia',
      name: 'Sofia',
      age: 23,
      gym: 'John Reed',
      distance: '2,3 km',
      schedule: 'Mo / Mi / Sa · 18:30',
      goal: 'Glutes & Core',
      prHighlight: '5× sauber Klimmzüge',
      tags: ['Core', 'Gym-Date', 'Musik'],
      verified: true,
      online: true,
      matchPct: 92,
      palette: ['#F43F5E', '#FB7185', '#A855F7'],
      avatarStyle: 'core',
      bio: 'Fitness-Fan auf der Suche nach einem sportlichen Gym-Date mit guter Playlist!'
    },
    {
      id: 'd_lena',
      name: 'Lena',
      age: 24,
      gym: 'McFIT',
      distance: '3,5 km',
      schedule: 'Mo / Do / Sa · 09:00',
      goal: 'Oberkörper & Running',
      prHighlight: '120 kg Hip Thrust',
      tags: ['Matcha', 'Morning Crew', 'Running'],
      verified: true,
      online: false,
      matchPct: 88,
      palette: ['#14B8A6', '#06B6D4', '#6366F1'],
      avatarStyle: 'runner',
      bio: 'Liebt schwere Hip Thrusts, schnelle 5-km-Runden und Matcha nach dem Training.'
    },
    {
      id: 'd_hannah',
      name: 'Hannah',
      age: 25,
      gym: 'Clever Fit',
      distance: '2,1 km',
      schedule: 'Di / Fr / So · 16:30',
      goal: 'Kraft & Pilates',
      prHighlight: '85 kg RDL',
      tags: ['Pilates', 'Meal Prep', 'Positive Vibes'],
      verified: false,
      online: true,
      matchPct: 90,
      palette: ['#8B5CF6', '#EC4899', '#F59E0B'],
      avatarStyle: 'pilates',
      bio: 'Mag die Kombi aus schwerem Krafttraining, Pilates-Flow und gutem Meal Prep.'
    }
  ]
};

export const DEMO_LEAGUE_PLAYERS = [
  { id: 'lp1', name: 'Maxim', gym: 'McFIT MG', volume: 18450, workouts: 11, streak: 14, verified: true, palette: ['#F59E0B', '#D97706', '#FDE047'], avatarStyle: 'barbell' },
  { id: 'lp2', name: 'Elena', gym: 'John Reed', volume: 14900, workouts: 9, streak: 9, verified: true, palette: ['#EC4899', '#A855F7', '#F43F5E'], avatarStyle: 'glutes' },
  { id: 'lp3', name: 'Jonas', gym: 'Clever Fit', volume: 12100, workouts: 8, streak: 7, verified: true, palette: ['#0EA5E9', '#2563EB', '#10B981'], avatarStyle: 'pullup' },
  { id: 'lp4', name: 'Lukas', gym: 'FitX', volume: 8900, workouts: 6, streak: 5, verified: false, palette: ['#6366F1', '#8B5CF6', '#06B6D4'], avatarStyle: 'squat' },
  { id: 'lp5', name: 'Mia', gym: 'FitX MG', volume: 6200, workouts: 5, streak: 4, verified: true, palette: ['#14B8A6', '#06B6D4', '#22C55E'], avatarStyle: 'runner' },
  { id: 'lp6', name: 'Tobi', gym: 'McFIT', volume: 3400, workouts: 3, streak: 2, verified: false, palette: ['#F97316', '#EF4444', '#FB923C'], avatarStyle: 'hybrid' }
];

export const ARCADE_SKINS = [
  {
    id: 'neon',
    name: 'Apex Neon',
    cost: 0,
    desc: 'Violett-Indigo Studio-Hantel',
    preview: 'linear-gradient(135deg,#6366F1,#EC4899)',
    rim: '#A5B4FC',
    plateDark: '#1E1B4B',
    plateMid: '#4338CA',
    plateLight: '#818CF8',
    bar: '#E2E8F0',
    glow: '#818CF8',
    trail: '#6366F1'
  },
  {
    id: 'gold',
    name: '24K Champion',
    cost: 10,
    desc: 'Edles Gold mit warmem Glanz',
    preview: 'linear-gradient(135deg,#F59E0B,#FDE047)',
    rim: '#FEF08A',
    plateDark: '#78350F',
    plateMid: '#D97706',
    plateLight: '#FACC15',
    bar: '#FEF3C7',
    glow: '#FBBF24',
    trail: '#F59E0B'
  },
  {
    id: 'cyber',
    name: 'Cyber Cyan',
    cost: 20,
    desc: 'Futuristisches Laser-Cyan',
    preview: 'linear-gradient(135deg,#06B6D4,#22D3EE)',
    rim: '#A5F3FC',
    plateDark: '#083344',
    plateMid: '#0891B2',
    plateLight: '#22D3EE',
    bar: '#CFFAFE',
    glow: '#06B6D4',
    trail: '#22D3EE'
  },
  {
    id: 'obsidian',
    name: 'Obsidian Red',
    cost: 35,
    desc: 'Schwarz-Chrom & Glutkern',
    preview: 'linear-gradient(135deg,#18181B,#EF4444)',
    rim: '#FCA5A5',
    plateDark: '#09090B',
    plateMid: '#3F3F46',
    plateLight: '#EF4444',
    bar: '#D4D4D8',
    glow: '#EF4444',
    trail: '#F43F5E'
  },
  {
    id: 'diamond',
    name: 'Ice Diamond',
    cost: 50,
    desc: 'Kristall-Platin mit Aura',
    preview: 'linear-gradient(135deg,#E0F2FE,#8B5CF6)',
    rim: '#FFFFFF',
    plateDark: '#334155',
    plateMid: '#94A3B8',
    plateLight: '#E0F2FE',
    bar: '#FFFFFF',
    glow: '#BAE6FD',
    trail: '#C4B5FD'
  }
];

export const ARCADE_ARENAS = [
  {
    id: 'studio',
    name: 'Iron Studio',
    cost: 0,
    desc: 'Klassisches Dark-Gym mit LEDs',
    preview: 'linear-gradient(135deg,#0F172A,#312E81)',
    skyTop: '#0B1020',
    skyMid: '#131A35',
    skyBot: '#1E1B4B',
    accent: '#6366F1',
    accent2: '#EC4899',
    towerBody: '#1E293B',
    towerEdge: '#475569'
  },
  {
    id: 'cybergrid',
    name: 'Cyber Grid',
    cost: 15,
    desc: 'Neon-Raster & Laser-Horizont',
    preview: 'linear-gradient(135deg,#042F2E,#0891B2)',
    skyTop: '#02151C',
    skyMid: '#042A38',
    skyBot: '#0E4A5C',
    accent: '#22D3EE',
    accent2: '#E879F9',
    towerBody: '#0F2530',
    towerEdge: '#22D3EE'
  },
  {
    id: 'goldhall',
    name: 'Gold Hall',
    cost: 30,
    desc: 'Olympia-Halle mit Spotlights',
    preview: 'linear-gradient(135deg,#1C1917,#92400E)',
    skyTop: '#14100C',
    skyMid: '#261B12',
    skyBot: '#3B2814',
    accent: '#F59E0B',
    accent2: '#FDE047',
    towerBody: '#292018',
    towerEdge: '#D97706'
  }
];

export const EXERCISE_GUIDES = {
  'bankdrücken': {
    primary: 'Brust (M. pectoralis major)',
    secondary: 'Vordere Schulter, Trizeps',
    cues: [
      'Schulterblätter fest zusammen und nach unten auf die Bank ziehen.',
      'Stange kontrolliert bis auf Brusthöhe senken, Ellbogen ca. 45°–60° zum Körper.',
      'Füße stabil am Boden verankern und kraftvoll ohne Abprallen nach oben drücken.'
    ]
  },
  'schrägbank': {
    primary: 'Obere Brust',
    secondary: 'Vordere Schulter, Trizeps',
    cues: [
      'Bank auf 25°–35° einstellen, damit die obere Brust statt der Schulter übernimmt.',
      'Handgelenke neutral über den Ellbogen halten und kontrolliert ablassen.',
      'Oben bewusst die obere Brust anspannen, ohne die Schultern vorzuschieben.'
    ]
  },
  'kniebeug': {
    primary: 'Quadrizeps & Glutes',
    secondary: 'Hamstrings, Core, Unterer Rücken',
    cues: [
      'Tief in den Bauch atmen (Bracing) und Brustkorb leicht aufrecht halten.',
      'Knie kontrolliert in Richtung der Fußspitzen führen, Gewicht auf dem gesamten Fuß.',
      'Hüfte und Schultern gleichmäßig nach oben drücken, unten nicht einrunden.'
    ]
  },
  'kreuzheben': {
    primary: 'Unterer Rücken, Glutes & Hamstrings',
    secondary: 'Trapez, Lat, Unterarme',
    cues: [
      'Stange nah am Schienbein positionieren und Lat aktiv „in die Hosentaschen“ ziehen.',
      'Vor dem Anheben Spannung aus der Stange nehmen (Slack pull) und Rücken neutral halten.',
      'Kraft aus den Beinen starten, ab Kniehöhe Hüfte sauber nach vorne strecken.'
    ]
  },
  'rdl': {
    primary: 'Hamstrings & Glutes',
    secondary: 'Unterer Rücken, Griffkraft',
    cues: [
      'Knie leicht gebeugt fixieren und Hüfte weit nach hinten schieben (Hinge).',
      'Hantel eng an den Oberschenkeln entlangführen bis maximaler Dehnung in der Rückseite.',
      'Aus den Hamstrings und dem Po wieder aufrichten, Rücken bleibt durchweg gerade.'
    ]
  },
  'klimmz': {
    primary: 'Lat / Oberer Rücken',
    secondary: 'Bizeps, Hintere Schulter, Core',
    cues: [
      'Aus dem gestreckten Hang starten und erst die Schultern aktiv nach unten ziehen.',
      'Brust Richtung Stange führen statt nur mit dem Kinn hochzuziehen.',
      'Kontrolliert in 2–3 Sekunden ablassen für vollen Lat-Stretch.'
    ]
  },
  'latziehen': {
    primary: 'Latissimus (Breite)',
    secondary: 'Bizeps, Hintere Schulter, Trapez',
    cues: [
      'Oberkörper minimal zurücklehnen, aber kein Schwung aus dem unteren Rücken.',
      'Ellbogen eng nach unten Richtung Hüfte ziehen statt nur die Hände zu bewegen.',
      'Unten kurz halten, oben die Schulterblätter bewusst dehnen lassen.'
    ]
  },
  'rudern': {
    primary: 'Oberer Rücken & Lat',
    secondary: 'Hintere Schulter, Bizeps, Core',
    cues: [
      'Rumpfwinkel stabil halten und Zug immer mit den Schulterblättern einleiten.',
      'Ellbogen nah oder leicht ausgestellt bis zur Rippenhöhe ziehen.',
      '1 Sekunde Spitzenkontraktion hinten, dann kontrolliert strecken.'
    ]
  },
  'schulterdrück': {
    primary: 'Vordere & seitliche Schulter',
    secondary: 'Trizeps, Oberer Trapez, Core',
    cues: [
      'Bauch und Po fest anspannen, damit kein starkes Hohlkreuz entsteht.',
      'Ellbogen leicht vor der Stange führen und Kopf beim Drücken minimal zurücknehmen.',
      'Oben die Arme stabil über den Ohren ausrichten.'
    ]
  },
  'seitheben': {
    primary: 'Seitliche Schulter',
    secondary: 'Vordere Schulter, Trapez',
    cues: [
      'Arme leicht gebeugt seitlich leicht vor dem Körper (Scapula-Ebene) anheben.',
      'Aus den Ellbogen führen statt die Schultern zu den Ohren hochzuziehen.',
      'Langsames Ablassen ohne Schwung bringt den besten Reiz.'
    ]
  },
  'hip thrust': {
    primary: 'Glutes / Po',
    secondary: 'Hamstrings, Core',
    cues: [
      'Schulterblätter stabil auf der Bank, Schienbeine in der oberen Position senkrecht.',
      'Kinn leicht zur Brust nehmen und Hüfte oben 1 Sekunde voll anspannen.',
      'Bewegung aus dem Po starten, nicht ins Hohlkreuz überstrecken.'
    ]
  },
  'bizeps': {
    primary: 'Bizeps brachii',
    secondary: 'Brachialis, Unterarme',
    cues: [
      'Ellbogen ruhig an der Seite oder leicht vor dem Körper fixieren.',
      'Handgelenke fest lassen und Gewicht sauber bis zur vollen Kontraktion führen.',
      'Negativphase kontrolliert (2–3 Sekunden) ausführen.'
    ]
  },
  'trizeps': {
    primary: 'Trizeps brachii',
    secondary: 'Schulterstabilisatoren',
    cues: [
      'Oberarme fixiert halten – nur im Ellbogengelenk bewegen.',
      'Unten oder oben kurz voll durchstrecken für maximale Kontraktion.',
      'Kein Schwung aus dem Oberkörper oder den Schultern.'
    ]
  },
  'beinpresse': {
    primary: 'Quadrizeps & Glutes',
    secondary: 'Hamstrings',
    cues: [
      'Unterer Rücken und Po bleiben während der gesamten Wiederholung fest im Polster.',
      'Tief genug senken, solange die Fersen nicht abheben.',
      'Knie oben nicht ruckartig durchdrücken, Spannung auf den Beinen halten.'
    ]
  }
};

const GROUP_GUIDE_FALLBACKS = {
  'Brust': { primary: 'M. pectoralis major', secondary: 'Vordere Schulter, Trizeps', cues: ['Schulterblätter stabil zusammenziehen und Brustkorb öffnen.', 'Kontrolliert in den Stretch gehen ohne Schwung.', 'Kraftvoll zusammenpressen und oben 1 Sek. anspannen.'] },
  'Vordere Schulter': { primary: 'Vordere / seitliche Schulter', secondary: 'Trizeps, Trapez', cues: ['Core fest anspannen, kein Hohlkreuz.', 'Nacken entspannt lassen, Bewegung sauber aus der Schulter.', 'Kontrolliert ablassen für hohe Muskelspannung.'] },
  'Hintere Schulter': { primary: 'Hintere Schulter', secondary: 'Rhombus, Trapez', cues: ['Schultern tief halten und nach hinten-außen ziehen.', 'Keinen Schwung aus dem Rumpf nehmen.', 'Hinten 1 Sekunde sauber zusammendrücken.'] },
  'Trapez': { primary: 'M. trapezius', secondary: 'Nacken, Griffkraft', cues: ['Aufrecht stehen und Blick geradeaus halten.', 'Schultern senkrecht hochziehen und oben kurz halten.', 'Langsam und kontrolliert vollständig absenken.'] },
  'Lat / Rücken': { primary: 'M. latissimus dorsi', secondary: 'Bizeps, Hintere Schulter', cues: ['Bewegung mit den Ellbogen Richtung Hüfte führen.', 'Rücken stabil halten, nicht mit Schwung reißen.', 'In der Dehnung kurz pausieren für maximalen Reiz.'] },
  'Unterer Rücken': { primary: 'M. erector spinae', secondary: 'Glutes, Hamstrings', cues: ['Wirbelsäule durchgehend neutral halten.', 'Bewegung ruhig und kontrolliert aus der Hüfte führen.', 'Nicht überstrecken – saubere Spannung reicht.'] },
  'Core / Bauch': { primary: 'M. rectus abdominis', secondary: 'Tiefe Rumpfmuskulatur', cues: ['Becken leicht einrollen und bewusst ausatmen.', 'Kein Reißen am Nacken oder Schwung aus der Hüfte.', 'Spannung auch beim Ablassen halten.'] },
  'Obliques': { primary: 'Seitliche Bauchmuskeln', secondary: 'Core, Unterer Rücken', cues: ['Becken stabilisieren und Rotation aus dem Brustkorb starten.', 'Kontrolliertes Tempo auf beiden Seiten gleichmäßig.', 'Gleichmäßig atmen statt die Luft anzuhalten.'] },
  'Bizeps': { primary: 'M. biceps brachii', secondary: 'Brachialis, Unterarme', cues: ['Ellbogen ruhig neben dem Körper halten.', 'Voller Bewegungsumfang bis in die Dehnung.', 'Langsames Ablassen ohne Oberkörperschwung.'] },
  'Trizeps': { primary: 'M. triceps brachii', secondary: 'Unterarme, Schulter', cues: ['Oberarme fest fixieren, nur der Unterarm bewegt sich.', 'Am Ende sauber anspannen und strecken.', 'Gewicht kontrolliert zurückführen.'] },
  'Unterarme': { primary: 'Unterarmflexoren', secondary: 'Griffkraft', cues: ['Unterarme stabil abstützen.', 'Nur im Handgelenk kontrolliert bewegen.', 'Hohe Wiederholungszahl sauber ausführen.'] },
  'Glutes / Po': { primary: 'M. gluteus maximus & medius', secondary: 'Hamstrings, Core', cues: ['Gewicht über die Ferse und Mittelfuß drücken.', 'Am höchsten Punkt den Po 1 Sekunde bewusst anspannen.', 'Becken neutral halten statt ins Hohlkreuz zu gehen.'] },
  'Quadrizeps': { primary: 'M. quadriceps femoris', secondary: 'Glutes, Adduktoren', cues: ['Knie in Linie mit den Fußspitzen führen.', 'Kontrolliert tief gehen, Rumpf stabil halten.', 'Gleichmäßig ohne Durchknallen der Knie strecken.'] },
  'Hamstrings': { primary: 'Oberschenkelrückseite', secondary: 'Glutes, Waden', cues: ['Kontrollierte Dehnung spüren, bevor du zurückziehst.', 'Hüfte bleibt ruhig im Polster bzw. in neutraler Linie.', 'Langsame Exzentrik maximiert den Reiz.'] },
  'Waden': { primary: 'M. gastrocnemius & soleus', secondary: 'Fußgewölbe', cues: ['Unten 1–2 Sekunden voll dehnen ohne abzufedern.', 'Kraftvoll über den großen Zeh hochdrücken.', 'Oben kurz anspannen für saubere Kontrolle.'] }
};

export function getExerciseGuide(exName = '', group = 'Brust') {
  const low = String(exName || '').toLowerCase();
  for (const [key, guide] of Object.entries(EXERCISE_GUIDES)) {
    if (low.includes(key)) return guide;
  }
  return GROUP_GUIDE_FALLBACKS[group] || {
    primary: group || 'Zielmuskulatur',
    secondary: 'Stabilisatoren & Core',
    cues: [
      'Saubere Ausgangsposition und stabiles Core-Bracing aufbauen.',
      'Bewegung ruhig, kontrolliert und ohne Schwung ausführen.',
      'Auf volle Dehnung und bewusste Spitzenkontraktion achten.'
    ]
  };
}

export function classifyShoppingAisle(name = '', cat = '') {
  const s = `${name} ${cat}`.toLowerCase();
  if (/obst|gemüse|apfel|banan|beer|spinat|brokkoli|tomat|gurk|salat|zwiebel|knoblauch|avocado|paprika|karott|möhre|zitrone|orang|mango|traub|zucchini|pilz|champignon|blumenkohl|kohl|ingwer|petersil|basilikum/.test(s)) {
    return '🥬 Obst & Gemüse';
  }
  if (/milch|quark|skyr|joghurt|käse|kefir|mozzarella|feta|parmesan|frischkäse|butter|sahne|kühl|ei\b|eier|tofu|tempeh|harzer/.test(s)) {
    return '🥛 Kühlregal';
  }
  if (/protein|hähnchen|huhn|pute|rind|lachs|thunfisch|fisch|garnele|fleisch|hack|schinken|whey|casein|shake|riegel|seitan|edamame/.test(s)) {
    return '🍗 Protein';
  }
  if (/reis|nudel|pasta|hafer|brot|brötchen|wrap|kartoffel|süßkartoffel|quinoa|couscous|linse|bohne|kichererbse|mehl|cornflakes|müsli|nuss|mandel|walnuss|erdnuss|cashew|öl|oliven|samen|chia|leinsamen|honig|sirup|beilage|vorrat/.test(s)) {
    return '🌾 Vorrat & Beilagen';
  }
  return '🛒 Sonstiges';
}

export const MOBILITY_STEPS = [
  { name: 'Brust & Schultern öffnen', desc: 'Arme weit nach hinten führen, Brustkorb heben, tief ein- & ausatmen.' },
  { name: 'Hüftbeuger dehnen', desc: 'Tiefer Ausfallschritt (30s pro Seite), Becken sanft nach vorne schieben.' },
  { name: 'Thorakale Rotation', desc: 'Im Vierfüßlerstand Brustwirbelsäule kontrolliert nach oben aufdrehen.' },
  { name: 'Hamstrings dehnen', desc: 'Ein Bein gestreckt vor, gerader Rücken, sanft nach vorne beugen.' },
  { name: 'Schulter- & Nacken-Flow', desc: 'Langsame Schulterkreise nach hinten und Kopf sanft zur Seite neigen.' }
];

export const PLATE_COLORS = {
  25: '#DC2626',
  20: '#2563EB',
  15: '#EAB308',
  10: '#16A34A',
  5: '#CBD5E1',
  2.5: '#0F172A',
  1.25: '#64748B'
};

export const DEFAULT_REST_BY_GROUP = {
  'Quadrizeps': 150,
  'Hamstrings': 135,
  'Unterer Rücken': 150,
  'Glutes / Po': 120,
  'Brust': 120,
  'Lat / Rücken': 120,
  'Vordere Schulter': 105,
  'Hintere Schulter': 75,
  'Trapez': 90,
  'Bizeps': 75,
  'Trizeps': 75,
  'Unterarme': 60,
  'Core / Bauch': 60,
  'Obliques': 60,
  'Waden': 75
};

export function getExerciseCategory(exName = '') {
  const raw = String(exName || '').trim().toLowerCase();
  const exact = EXERCISE_CATALOG.find((e) => e.name.toLowerCase() === raw);
  if (exact?.category) return exact.category;
  const fuzzy = EXERCISE_CATALOG.find((e) => raw && (raw.includes(e.name.toLowerCase()) || e.name.toLowerCase().includes(raw)));
  if (fuzzy?.category && raw.length >= 4) return fuzzy.category;
  if (/yoga|pilates|dehn|mobility|stretch|foam.?roll|faszien|thoracic/.test(raw)) return 'mindbody';
  if (/fahrrad|radfahr|spinning|ergometer|ausdauerruder|rudergerät|rowing|laufband|joggen|incline walk|sprint|hiit|stairmaster|treppensteig|crosstrainer|elliptical|assault.?bike|airbike|skierg|seilspring|jump.?rope|schwimm|boxsack|battle.?rope|sled.?push|wandern|power.?walk|cardio/.test(raw)) return 'cardio';
  if (/klimmz|chin.?up|liegestütz|push.?up|dip(?!.*maschine)|inverted.?row|muscle.?up|sit.?up|crunch(?!.*kabel|.*maschine)|beinheb|plank|ab.?wheel|hollow|dragon.?flag|mountain.?climber|russian.?twist(?!.*kabel)|burpee|bodyweight|pistol|wall.?sit|superman|glute.?bridge/.test(raw) && !/gewicht|kabel|maschine|scheibe|kurzhantel|langhantel/.test(raw)) return 'bodyweight';
  return 'weights';
}

export function getExerciseCategoryMeta(catId = 'weights') {
  return EXERCISE_CATEGORIES[catId] || EXERCISE_CATEGORIES.weights;
}

export function getExerciseRig(exName = '', group = '') {
  const raw = String(exName || '').trim().toLowerCase();
  const exact = EXERCISE_CATALOG.find((e) => e.name.toLowerCase() === raw);
  if (exact?.rig) return exact.rig;
  if (/preacher|scott|spider|konzentration|unterarm-curl|handgelenk/.test(raw)) return 'preacher_curl';
  if (/schrägbankdrück|incline/.test(raw)) return 'incline_press';
  if (/brustpresse/.test(raw)) return 'chest_press_machine';
  if (/kabelzug-fly|cable.?cross|crossover/.test(raw)) return 'cable_fly';
  if (/fly|fliegende|butterfly|pec.?deck/.test(raw)) return 'dumbbell_fly';
  if (/bankdrück|floor.?press|jm.?press/.test(raw)) return 'bench_press';
  if (/fahrrad|spinning|ergometer|bike|radfahr/.test(raw)) return 'cycling';
  if (/rudergerät|ausdauerruder|rowing|schwimm/.test(raw)) return 'rowing';
  if (/laufband|joggen|walk|sprint|stairmaster|crosstrainer|elliptical|wandern/.test(raw)) return 'running';
  if (/seilspring|jump.?rope/.test(raw)) return 'jump_rope';
  if (/battle.?rope|boxsack/.test(raw)) return 'battle_ropes';
  if (/klimmz|chin.?up|muscle.?up/.test(raw)) return 'pullup';
  if (/latzieh/.test(raw)) return 'lat_pulldown';
  if (/rudern.*kabel|maschinen-rudern|brustgestützt|inverted.?row/.test(raw)) return 'seated_row';
  if (/rudern|pendlay|t-bar|meadows/.test(raw)) return 'bent_row';
  if (/rumän|rdl|good.?morning|hyperext|stiff|kettlebell.?swing/.test(raw)) return 'rdl';
  if (/kreuzheb|deadlift|rack.?pull/.test(raw)) return 'deadlift';
  if (/schulterdrück|ohp|arnold|schulterpresse/.test(raw)) return 'overhead_press';
  if (/frontheb/.test(raw)) return 'front_raise';
  if (/seitheb|schulter-mobility/.test(raw)) return 'lateral_raise';
  if (/face.?pull|reverse.?butterfly|pallof|kuban/.test(raw)) return 'face_pull';
  if (/shrug|aufrechtes.?ruder|farmers/.test(raw)) return 'shrug';
  if (/trizeps.*über.?kopf|overhead/.test(raw)) return 'overhead_tricep';
  if (/skull|stirndrück|überzüg|pullover/.test(raw)) return 'skullcrusher';
  if (/trizeps|skierg|straight-arm/.test(raw)) return 'tricep_pushdown';
  if (/curl/.test(raw)) return 'bicep_curl';
  if (/beinpresse|hackenschmidt/.test(raw)) return 'leg_press';
  if (/beinstreck|abdukt|addukt/.test(raw)) return 'leg_extension';
  if (/beinbeug|nordic/.test(raw)) return 'leg_curl';
  if (/hip.?thrust|glute.?bridge|brücke/.test(raw)) return 'hip_thrust';
  if (/ausfallschritt|lunge|split.?squat|step.?up|pistol|sled|krieger|hüftbeuger/.test(raw)) return 'lunge';
  if (/waden|calf|baum/.test(raw)) return 'calf_raise';
  if (/kniebeug|squat|wall.?sit/.test(raw)) return 'squat';
  if (/liegestütz|push.?up/.test(raw)) return 'pushup';
  if (/dip/.test(raw)) return 'dip';
  if (/beinheb|dragon.?flag/.test(raw)) return 'leg_raise';
  if (/seitplank|side.?plank|side.?kick/.test(raw)) return 'side_plank';
  if (/mountain.?climber/.test(raw)) return 'mountain_climber';
  if (/burpee/.test(raw)) return 'burpee';
  if (/russian|woodchop|landmine.?twist/.test(raw)) return 'russian_twist';
  if (/pilates.*(hundred|stretch|teaser)/.test(raw)) return 'pilates_core';
  if (/yoga.*(hund|kind)|child/.test(raw)) return 'yoga_dog';
  if (/yoga.*(kobra|katze|taube)|swan|thoracic/.test(raw)) return 'yoga_cobra';
  if (/yoga|greatest.?stretch/.test(raw)) return 'yoga_flow';
  if (/plank|hollow|ab-wheel|superman|foam/.test(raw)) return 'plank';
  if (/sit.?up|crunch|roll-up|criss-cross/.test(raw)) return 'crunch_situp';
  const gMap = {
    'Brust': 'bench_press',
    'Lat / Rücken': 'lat_pulldown',
    'Unterer Rücken': 'deadlift',
    'Trapez': 'shrug',
    'Vordere Schulter': 'overhead_press',
    'Hintere Schulter': 'face_pull',
    'Bizeps': 'bicep_curl',
    'Trizeps': 'tricep_pushdown',
    'Unterarme': 'preacher_curl',
    'Quadrizeps': 'squat',
    'Hamstrings': 'rdl',
    'Glutes / Po': 'hip_thrust',
    'Waden': 'calf_raise',
    'Core / Bauch': 'crunch_situp',
    'Obliques': 'russian_twist'
  };
  return gMap[group] || 'bench_press';
}

const GROUP_SECONDARY_FALLBACK = {
  'Brust': ['Trizeps', 'Vordere Schulter'],
  'Lat / Rücken': ['Bizeps', 'Hintere Schulter', 'Unterarme'],
  'Unterer Rücken': ['Glutes / Po', 'Hamstrings'],
  'Trapez': ['Hintere Schulter', 'Unterarme'],
  'Vordere Schulter': ['Trizeps', 'Trapez'],
  'Hintere Schulter': ['Trapez', 'Lat / Rücken'],
  'Bizeps': ['Unterarme'],
  'Trizeps': ['Vordere Schulter', 'Brust'],
  'Unterarme': ['Bizeps'],
  'Quadrizeps': ['Glutes / Po', 'Hamstrings'],
  'Hamstrings': ['Glutes / Po', 'Unterer Rücken'],
  'Glutes / Po': ['Hamstrings', 'Quadrizeps'],
  'Waden': ['Hamstrings'],
  'Core / Bauch': ['Obliques'],
  'Obliques': ['Core / Bauch']
};

export function getExerciseMuscleActivation(exName = '', group = 'Brust') {
  const raw = String(exName || '').trim().toLowerCase();
  const exact = EXERCISE_CATALOG.find((e) => e.name.toLowerCase() === raw);
  const primaryGroup = exact?.group || group || 'Brust';
  const secList = Array.isArray(exact?.secondary)
    ? exact.secondary
    : (GROUP_SECONDARY_FALLBACK[primaryGroup] || ['Core / Bauch']);

  const primary = [{ muscle: primaryGroup, pct: 95 }];
  const secondary = [];
  const stabilizer = [];

  secList.forEach((m, idx) => {
    if (!m || m === primaryGroup) return;
    if (idx === 0) secondary.push({ muscle: m, pct: 65 });
    else if (idx === 1) secondary.push({ muscle: m, pct: 48 });
    else stabilizer.push({ muscle: m, pct: Math.max(20, 34 - (idx - 2) * 8) });
  });

  if (!stabilizer.length && primaryGroup !== 'Core / Bauch' && !secList.includes('Core / Bauch')) {
    stabilizer.push({ muscle: 'Core / Bauch', pct: 25 });
  }
  return { primary, secondary, stabilizer };
}

/**
 * Erkennt den Standard-Tracking-Modus einer Übung:
 * 'time' (Sekunden / Minuten), 'bodyweight' (+Zusatzgewicht × Wdh), 'weight' (kg × Wdh).
 */
export function inferExerciseTrackingMode(exName = '') {
  const s = String(exName || '').toLowerCase();
  const cat = getExerciseCategory(s);
  if (cat === 'cardio') return 'time';
  if (cat === 'mindbody') return 'time';
  if (/plank|seitplank|wall.?sit|hollow|superman/.test(s)) return 'time';
  if (cat === 'bodyweight') return 'bodyweight';
  return 'weight';
}

/**
 * Liefert 4 sinnvolle, natürliche Portionen passend zum jeweiligen Lebensmittel.
 */
export function getNaturalPortions(food = {}) {
  const name = String(food?.name || '').toLowerCase();
  const cat = String(food?.cat || '').toLowerCase();
  if (/banan/.test(name)) {
    return [
      { label: '½ Stk (60g)', grams: 60 },
      { label: '1 Stk (120g)', grams: 120 },
      { label: '100g', grams: 100 },
      { label: '200g', grams: 200 }
    ];
  }
  if (/apfel|birne|orange|pfirsich|nektarine/.test(name)) {
    return [
      { label: '1 klein (120g)', grams: 120 },
      { label: '1 Stk (160g)', grams: 160 },
      { label: '100g', grams: 100 },
      { label: '250g', grams: 250 }
    ];
  }
  if (/\bei\b|eier|vollei|spiegelei|rührei/.test(name)) {
    return [
      { label: '1 Ei (60g)', grams: 60 },
      { label: '2 Eier (120g)', grams: 120 },
      { label: '3 Eier (180g)', grams: 180 },
      { label: '100g', grams: 100 }
    ];
  }
  if (/whey|casein|proteinpulver|eiweißpulver|creatin|kreatin/.test(name)) {
    return [
      { label: '1 Scoop (30g)', grams: 30 },
      { label: '2 Scoops (60g)', grams: 60 },
      { label: '50g', grams: 50 },
      { label: '100g', grams: 100 }
    ];
  }
  if (/brot|toast|brötchen|knäckebrot|bagel|wrap/.test(name)) {
    return [
      { label: '1 Sch. (45g)', grams: 45 },
      { label: '2 Sch. (90g)', grams: 90 },
      { label: '1 Bröt. (65g)', grams: 65 },
      { label: '100g', grams: 100 }
    ];
  }
  if (/öl|butter|honig|sirup|mandelmus|erdnussbutter|erdnussmus|tahini|pesto|mayo|senf|ketchup|marmelade|nutella/.test(name)) {
    return [
      { label: '1 TL (5g)', grams: 5 },
      { label: '1 EL (15g)', grams: 15 },
      { label: '30g', grams: 30 },
      { label: '100g', grams: 100 }
    ];
  }
  if (/nuss|mandel|walnuss|cashew|pistaz|kerne|chia|leinsamen|samen/.test(name)) {
    return [
      { label: 'Handvoll (25g)', grams: 25 },
      { label: '40g', grams: 40 },
      { label: '60g', grams: 60 },
      { label: '100g', grams: 100 }
    ];
  }
  if (/skyr|quark|joghurt|kefir/.test(name)) {
    return [
      { label: '100g', grams: 100 },
      { label: '150g', grams: 150 },
      { label: '250g', grams: 250 },
      { label: 'Becher (500g)', grams: 500 }
    ];
  }
  if (/milch|shake|drink|saft|cola|tee|kaffee|espresso|bier|wein|schorle|wasser|smoothie|matcha/.test(name) || cat === 'getränke') {
    return [
      { label: '100ml', grams: 100 },
      { label: '200ml', grams: 200 },
      { label: 'Glas (250ml)', grams: 250 },
      { label: '500ml', grams: 500 }
    ];
  }
  if (/hafer|müsli|cornflakes|rice/.test(name)) {
    return [
      { label: '40g', grams: 40 },
      { label: '60g', grams: 60 },
      { label: '80g', grams: 80 },
      { label: '100g', grams: 100 }
    ];
  }
  return [
    { label: '30g', grams: 30 },
    { label: '100g', grams: 100 },
    { label: '150g', grams: 150 },
    { label: '250g', grams: 250 }
  ];
}

// =========================================================
// APEX GYM v8: KRAFT-STANDARDS & SYMMETRIE (15 Muskelgruppen)
// =========================================================
export const STRENGTH_TIERS = [
  { id: 'none',   label: 'Untrainiert', minRatio: 0,    hex: '#94A3B8', num: 0x94A3B8, em: 0x1E293B, ei: 0.06, rank: 0 },
  { id: 'bronze', label: 'Bronze',      minRatio: 0.01, hex: '#CD7F32', num: 0xCD7F32, em: 0x92400E, ei: 0.24, rank: 1 },
  { id: 'silber', label: 'Silber',      minRatio: 0.45, hex: '#CBD5E1', num: 0xCBD5E1, em: 0x475569, ei: 0.26, rank: 2 },
  { id: 'gold',   label: 'Gold',        minRatio: 0.72, hex: '#FACC15', num: 0xFACC15, em: 0xCA8A04, ei: 0.36, rank: 3 },
  { id: 'platin', label: 'Platin',      minRatio: 1.00, hex: '#38BDF8', num: 0x38BDF8, em: 0x0284C7, ei: 0.44, rank: 4 },
  { id: 'elite',  label: 'Apex-Elite',  minRatio: 1.25, hex: '#A855F7', num: 0xA855F7, em: 0x7E22CE, ei: 0.54, rank: 5 }
];

export const STRENGTH_STANDARDS = {
  'Brust':            { m: 1.35, f: 0.85, refEx: 'Bankdrücken' },
  'Vordere Schulter': { m: 0.85, f: 0.55, refEx: 'Schulterdrücken' },
  'Hintere Schulter': { m: 0.40, f: 0.26, refEx: 'Face Pulls' },
  'Trapez':           { m: 1.10, f: 0.72, refEx: 'Shrugs' },
  'Lat / Rücken':     { m: 1.25, f: 0.82, refEx: 'Klimmzüge / Rudern' },
  'Unterer Rücken':   { m: 2.00, f: 1.40, refEx: 'Kreuzheben' },
  'Core / Bauch':     { m: 0.65, f: 0.45, refEx: 'Kabel-Crunches' },
  'Obliques':         { m: 0.50, f: 0.35, refEx: 'Russian Twists' },
  'Bizeps':           { m: 0.55, f: 0.36, refEx: 'Bizeps Curls' },
  'Trizeps':          { m: 0.70, f: 0.45, refEx: 'Trizepsdrücken' },
  'Unterarme':        { m: 0.45, f: 0.30, refEx: 'Unterarm-Curls' },
  'Glutes / Po':      { m: 1.85, f: 1.45, refEx: 'Hip Thrusts' },
  'Quadrizeps':       { m: 1.75, f: 1.25, refEx: 'Kniebeugen' },
  'Hamstrings':       { m: 1.50, f: 1.05, refEx: 'Rumänisches Kreuzheben' },
  'Waden':            { m: 1.30, f: 0.90, refEx: 'Wadenheben' }
};

const COMPOUND_CARRYOVER = {
  'Brust': ['Vordere Schulter', 'Trizeps'],
  'Lat / Rücken': ['Bizeps', 'Hintere Schulter', 'Unterarme'],
  'Unterer Rücken': ['Hamstrings', 'Glutes / Po', 'Trapez'],
  'Quadrizeps': ['Glutes / Po', 'Waden']
};

const MAJOR_FOCUS_ORDER = ['Quadrizeps', 'Lat / Rücken', 'Brust', 'Hamstrings', 'Vordere Schulter'];

function resolveCatalogGroup(exName = '') {
  const q = String(exName || '').trim().toLowerCase();
  const exact = EXERCISE_CATALOG.find((e) => e.name.toLowerCase() === q);
  if (exact) return exact.group;
  const sub = EXERCISE_CATALOG.find(
    (e) => e.name.toLowerCase().includes(q) || q.includes(e.name.toLowerCase().split(' (')[0])
  );
  if (sub) return sub.group;
  if (/brust|bank|dip|fly|pec|liegestütz/.test(q)) return 'Brust';
  if (/lat|klimm|ruder|pull.?up/.test(q)) return 'Lat / Rücken';
  if (/kreuzheb|deadlift|hyperext/.test(q)) return 'Unterer Rücken';
  if (/rdl|rumän|beinbeug|hamstring/.test(q)) return 'Hamstrings';
  if (/kniebeug|squat|beinpress|lunge|ausfall|beinstreck/.test(q)) return 'Quadrizeps';
  if (/face\s*pull|reverse/.test(q)) return 'Hintere Schulter';
  if (/schulter|seitheb|frontheb|ohp|arnold/.test(q)) return 'Vordere Schulter';
  if (/bizeps|curl/.test(q)) return 'Bizeps';
  if (/trizeps|skull|stirndrück/.test(q)) return 'Trizeps';
  if (/glute|hip\s*thrust|abdukt/.test(q)) return 'Glutes / Po';
  if (/wade|calf/.test(q)) return 'Waden';
  if (/trapez|shrug|nacken/.test(q)) return 'Trapez';
  if (/unterarm|forearm/.test(q)) return 'Unterarme';
  if (/oblique|twist|seitplank/.test(q)) return 'Obliques';
  return 'Core / Bauch';
}

function tierForRatio(ratio) {
  if (!Number.isFinite(ratio) || ratio <= 0) return STRENGTH_TIERS[0];
  let chosen = STRENGTH_TIERS[1];
  for (const t of STRENGTH_TIERS) {
    if (ratio >= t.minRatio && t.rank > 0) chosen = t;
  }
  return chosen;
}

export function getMuscleStrengthMap(exercisePRs = {}, bodyWeight = 78, gender = 'm') {
  const bw = Math.max(35, Number(bodyWeight) || 78);
  const gKey = gender === 'f' ? 'f' : 'm';
  const muscleKeys = Object.keys(MUSCLE_ANATOMY);

  const direct = {};
  muscleKeys.forEach((m) => {
    direct[m] = { ratio: 0, best1RM: 0, bestWeight: 0, bestExercise: '', isCarryover: false };
  });

  // 1) Direkte PRs auswerten
  for (const [key, pr] of Object.entries(exercisePRs || {})) {
    if (!pr || typeof pr !== 'object') continue;
    const exName = pr.name || key;
    const grp = resolveCatalogGroup(exName);
    const std = STRENGTH_STANDARDS[grp];
    if (!std) continue;
    const e1rm = Math.max(Number(pr.best1RM) || 0, Number(pr.bestWeight) || 0);
    if (e1rm <= 0) continue;
    const refTarget = bw * std[gKey];
    const ratio = refTarget > 0 ? e1rm / refTarget : 0;
    if (ratio > direct[grp].ratio) {
      direct[grp] = {
        ratio,
        best1RM: e1rm,
        bestWeight: Number(pr.bestWeight) || e1rm,
        bestExercise: exName,
        isCarryover: false
      };
    }
  }

  // 2) Indirekte Verbundübungs-Übertragung (gedeckelt auf 0.60×, nur falls kein höherer direkter PR)
  for (const [srcMuscle, targets] of Object.entries(COMPOUND_CARRYOVER)) {
    const src = direct[srcMuscle];
    if (!src || src.ratio <= 0 || src.isCarryover) continue;
    const carryRatio = Math.min(0.95, src.ratio * 0.6);
    for (const tgt of targets) {
      if (direct[tgt] && carryRatio > direct[tgt].ratio) {
        direct[tgt] = {
          ratio: carryRatio,
          best1RM: src.best1RM,
          bestWeight: src.bestWeight,
          bestExercise: `${src.bestExercise} (indirekt)`,
          isCarryover: true
        };
      }
    }
  }

  // 3) Tiers & Symmetrie berechnen
  const byMuscle = {};
  const trainedList = [];
  for (const m of muscleKeys) {
    const d = direct[m];
    const std = STRENGTH_STANDARDS[m];
    const ratio = Number((d.ratio || 0).toFixed(3));
    const tier = tierForRatio(ratio);
    const score = ratio > 0 ? Math.min(100, Math.round((ratio / 1.25) * 100)) : 0;
    const entry = {
      muscle: m,
      refEx: std?.refEx || '',
      platinTargetKg: Math.round(bw * (std?.[gKey] || 1)),
      ratio,
      score,
      tier,
      best1RM: d.best1RM,
      bestWeight: d.bestWeight,
      bestExercise: d.bestExercise,
      isCarryover: d.isCarryover
    };
    byMuscle[m] = entry;
    if (score > 0) trainedList.push(entry);
  }

  const trainedCount = trainedList.length;
  const untrainedCount = muscleKeys.length - trainedCount;
  const overallScore = trainedCount > 0
    ? Math.round(trainedList.reduce((sum, x) => sum + x.score, 0) / trainedCount)
    : 0;
  const overallRatio = (overallScore / 100) * 1.25;
  const overallTier = overallScore > 0 ? tierForRatio(overallRatio) : STRENGTH_TIERS[0];

  const sortedTrained = [...trainedList].sort((a, b) => b.score - a.score);
  const strongest = sortedTrained[0] || null;

  let weakest = null;
  if (trainedCount >= 2) {
    weakest = sortedTrained[sortedTrained.length - 1];
  } else {
    const untrainedMajor = MAJOR_FOCUS_ORDER.find((m) => byMuscle[m]?.score === 0);
    weakest = untrainedMajor ? byMuscle[untrainedMajor] : (sortedTrained[0] || null);
  }

  return {
    byMuscle,
    overallScore,
    overallTier,
    strongest,
    weakest,
    trainedCount,
    untrainedCount
  };
}

// =========================================================
// APEX GYM v8: SMART MACRO-CHEF (22 kuratierte Fitness-Rezepte)
// =========================================================
export const SMART_MEAL_IDEAS = [
  // Frühstück (4)
  {
    id: 'mc_f1',
    name: 'Skyr-Beeren-Hafer-Bowl',
    slot: 'Frühstück',
    prepMin: 5,
    tags: ['high-protein', 'quick', 'vegetarisch'],
    ingredients: [
      { name: 'Skyr Natur', grams: 250 },
      { name: 'Haferflocken', grams: 40 },
      { name: 'Blaubeeren', grams: 80 },
      { name: 'Chiasamen', grams: 10 }
    ],
    kcal: 370, p: 34, c: 46, fat: 5, f: 9,
    steps: 'Skyr cremig rühren, Haferflocken und Chiasamen unterheben, frische Beeren toppen.'
  },
  {
    id: 'mc_f2',
    name: 'Power-Porridge Proats',
    slot: 'Frühstück',
    prepMin: 7,
    tags: ['high-protein', 'bulk', 'vegetarisch'],
    ingredients: [
      { name: 'Haferflocken', grams: 70 },
      { name: 'Whey Protein Pulver', grams: 30 },
      { name: 'Banane', grams: 120 },
      { name: 'Fettarme Milch (1,5%)', grams: 250 }
    ],
    kcal: 575, p: 40, c: 79, fat: 10, f: 9,
    steps: 'Haferflocken in Milch 4 Min. köcheln, leicht abkühlen, Whey einrühren und mit Banane toppen.'
  },
  {
    id: 'mc_f3',
    name: 'Rührei-Avocado-Vollkorntoast',
    slot: 'Frühstück',
    prepMin: 8,
    tags: ['high-protein', 'herzhaft', 'vegetarisch'],
    ingredients: [
      { name: 'Eier (Vollei)', grams: 180 },
      { name: 'Eiklar (flüssig)', grams: 60 },
      { name: 'Vollkorn-Toastbrot', grams: 90 },
      { name: 'Avocado', grams: 60 }
    ],
    kcal: 610, p: 34, c: 44, fat: 32, f: 9,
    steps: 'Eier & Eiklar verquirlen und cremig anbraten, Avocado auf geröstetem Toast zerdrücken, würzen.'
  },
  {
    id: 'mc_f4',
    name: 'Fluffige Protein-Pancakes',
    slot: 'Frühstück',
    prepMin: 10,
    tags: ['high-protein', 'süß', 'vegetarisch'],
    ingredients: [
      { name: 'Haferflocken', grams: 60 },
      { name: 'Magerquark', grams: 150 },
      { name: 'Eier (Vollei)', grams: 60 },
      { name: 'Whey Protein Pulver', grams: 25 }
    ],
    kcal: 490, p: 49, c: 46, fat: 11, f: 6,
    steps: 'Alle Zutaten glatt pürieren und bei mittlerer Hitze 2 Min. je Seite goldbraun backen.'
  },

  // Mittag (7)
  {
    id: 'mc_m1',
    name: 'Hähnchen-Jasminreis-Pfanne',
    slot: 'Mittag',
    prepMin: 18,
    tags: ['high-protein', 'meal-prep', 'klassiker'],
    ingredients: [
      { name: 'Hähnchenbrust', grams: 220 },
      { name: 'Reis (Jasmin, gekocht)', grams: 220 },
      { name: 'Brokkoli', grams: 150 },
      { name: 'Olivenöl', grams: 5 }
    ],
    kcal: 675, p: 73, c: 70, fat: 13, f: 5,
    steps: 'Hähnchen würfeln & goldbraun braten, gedämpften Brokkoli und Reis mit Sojasauce schwenken.'
  },
  {
    id: 'mc_m2',
    name: 'Ofen-Lachs & Süßkartoffel',
    slot: 'Mittag',
    prepMin: 25,
    tags: ['high-protein', 'omega-3', 'glutenfrei'],
    ingredients: [
      { name: 'Lachsfilet', grams: 180 },
      { name: 'Süßkartoffeln', grams: 250 },
      { name: 'Brokkoli', grams: 150 },
      { name: 'Olivenöl', grams: 5 }
    ],
    kcal: 655, p: 43, c: 60, fat: 28, f: 11,
    steps: 'Süßkartoffelwürfel 15 Min. bei 200 °C backen, Lachs & Brokkoli dazu und weitere 12 Min. garen.'
  },
  {
    id: 'mc_m3',
    name: 'High-Protein Puten-Pasta',
    slot: 'Mittag',
    prepMin: 16,
    tags: ['high-protein', 'meal-prep', 'carbs'],
    ingredients: [
      { name: 'Putenbrust', grams: 200 },
      { name: 'Vollkornnudeln (gekocht)', grams: 230 },
      { name: 'Passierte Tomaten', grams: 150 },
      { name: 'Parmesan', grams: 15 }
    ],
    kcal: 680, p: 63, c: 76, fat: 11, f: 10,
    steps: 'Putenstreifen scharf anbraten, passierte Tomaten & Kräuter einköcheln, Pasta unterheben.'
  },
  {
    id: 'mc_m4',
    name: 'Cremiger Thunfisch-Frischkäse-Wrap',
    slot: 'Mittag',
    prepMin: 6,
    tags: ['high-protein', 'quick', 'to-go'],
    ingredients: [
      { name: 'Thunfisch im eigenen Saft', grams: 150 },
      { name: 'Wraps / Tortilla', grams: 65 },
      { name: 'Körniger Frischkäse', grams: 100 },
      { name: 'Gurke & Rucola', grams: 80 }
    ],
    kcal: 495, p: 56, c: 39, fat: 11, f: 3,
    steps: 'Thunfisch abtropfen, mit körnigem Frischkäse & Pfeffer mischen, auf Wrap mit Salat einrollen.'
  },
  {
    id: 'mc_m5',
    name: 'Rinderhack-Kartoffel-Pfanne',
    slot: 'Mittag',
    prepMin: 20,
    tags: ['high-protein', 'herzhaft', 'meal-prep'],
    ingredients: [
      { name: 'Rindfleisch (mager) / Tatar', grams: 200 },
      { name: 'Kartoffeln (gekocht)', grams: 250 },
      { name: 'Paprika', grams: 120 },
      { name: 'Zwiebel', grams: 50 }
    ],
    kcal: 535, p: 46, c: 55, fat: 12, f: 8,
    steps: 'Mageres Rinderhack krümelig anbraten, Zwiebel & Paprika zugeben, Kartoffeln kurz mitrösten.'
  },
  {
    id: 'mc_m6',
    name: 'Rote-Linsen-Tofu-Curry',
    slot: 'Mittag',
    prepMin: 20,
    tags: ['vegan', 'high-protein', 'ballaststoffe'],
    ingredients: [
      { name: 'Rote Linsen (gekocht)', grams: 220 },
      { name: 'Räuchertofu', grams: 150 },
      { name: 'Kokosmilch (Dose)', grams: 80 },
      { name: 'Spinat', grams: 100 }
    ],
    kcal: 660, p: 43, c: 52, fat: 29, f: 21,
    steps: 'Tofu anbraten, Currypaste & Kokosmilch aufgießen, gekochte Linsen und Spinat 5 Min. ziehen lassen.'
  },
  {
    id: 'mc_m7',
    name: 'Protein-Quinoa-Kichererbsen-Bowl',
    slot: 'Mittag',
    prepMin: 12,
    tags: ['vegan', 'bowl', 'meal-prep'],
    ingredients: [
      { name: 'Quinoa (gekocht)', grams: 200 },
      { name: 'Kichererbsen (gekocht)', grams: 150 },
      { name: 'Edamame', grams: 80 },
      { name: 'Hummus', grams: 45 }
    ],
    kcal: 685, p: 34, c: 89, fat: 19, f: 21,
    steps: 'Quinoa, Kichererbsen und Edamame in einer Bowl anrichten, mit Hummus & Zitronensaft toppen.'
  },

  // Abend (5)
  {
    id: 'mc_a1',
    name: 'Knoblauch-Garnelen & Zucchini-Pfanne',
    slot: 'Abend',
    prepMin: 12,
    tags: ['low-carb', 'high-protein', 'cut', 'quick'],
    ingredients: [
      { name: 'Garnelen', grams: 220 },
      { name: 'Zucchini', grams: 250 },
      { name: 'Tomate', grams: 120 },
      { name: 'Olivenöl', grams: 8 }
    ],
    kcal: 350, p: 54, c: 12, fat: 9, f: 4,
    steps: 'Knoblauch in Olivenöl kurz anrösten, Garnelen & Zucchinistreifen 6 Min. scharf braten.'
  },
  {
    id: 'mc_a2',
    name: 'Ofenkartoffeln mit Kräuter-Magerquark',
    slot: 'Abend',
    prepMin: 22,
    tags: ['high-protein', 'vegetarisch', 'low-fat'],
    ingredients: [
      { name: 'Kartoffeln (gekocht)', grams: 350 },
      { name: 'Magerquark', grams: 250 },
      { name: 'Schnittlauch & Petersilie', grams: 15 },
      { name: 'Olivenöl', grams: 5 }
    ],
    kcal: 505, p: 37, c: 70, fat: 6, f: 8,
    steps: 'Kartoffeln würfeln & knusprig backen, Quark mit Kräutern, Salz und Zitrone cremig rühren.'
  },
  {
    id: 'mc_a3',
    name: 'Griechischer Hähnchen-Feta-Salat',
    slot: 'Abend',
    prepMin: 12,
    tags: ['low-carb', 'high-protein', 'cut'],
    ingredients: [
      { name: 'Hähnchenbrust', grams: 180 },
      { name: 'Feta / Schafskäse', grams: 50 },
      { name: 'Gurke & Tomate', grams: 220 },
      { name: 'Olivenöl', grams: 5 }
    ],
    kcal: 495, p: 66, c: 10, fat: 22, f: 3,
    steps: 'Hähnchenstreifen braten, auf Gurke-Tomate-Salat anrichten, Feta darüberbröseln & würzen.'
  },
  {
    id: 'mc_a4',
    name: 'High-Protein Spinat-Omelette',
    slot: 'Abend',
    prepMin: 8,
    tags: ['low-carb', 'high-protein', 'quick', 'vegetarisch'],
    ingredients: [
      { name: 'Eier (Vollei)', grams: 120 },
      { name: 'Eiklar (flüssig)', grams: 150 },
      { name: 'Spinat', grams: 120 },
      { name: 'Körniger Frischkäse', grams: 100 }
    ],
    kcal: 365, p: 47, c: 10, fat: 16, f: 3,
    steps: 'Spinat kurz zusammenfallen lassen, Eimix zugeben, stocken lassen und Frischkäse einrollen.'
  },
  {
    id: 'mc_a5',
    name: 'Eiweißbrot mit Hüttenkäse & Lachs',
    slot: 'Abend',
    prepMin: 5,
    tags: ['low-carb', 'high-protein', 'quick'],
    ingredients: [
      { name: 'Eiweißbrot (Low-Carb)', grams: 90 },
      { name: 'Räucherlachs', grams: 100 },
      { name: 'Körniger Frischkäse', grams: 100 },
      { name: 'Gurke', grams: 80 }
    ],
    kcal: 505, p: 50, c: 14, fat: 26, f: 11,
    steps: 'Eiweißbrot toasten, mit Hüttenkäse bestreichen, Räucherlachs & Gurkenscheiben auflegen.'
  },

  // Snack (6)
  {
    id: 'mc_s1',
    name: 'Whey-Protein-Shake (Wasser)',
    slot: 'Snack',
    prepMin: 2,
    tags: ['high-protein', 'cut', 'quick', 'post-workout'],
    ingredients: [
      { name: 'Whey Protein Pulver', grams: 35 }
    ],
    kcal: 135, p: 27.5, c: 2, fat: 1.5, f: 0,
    steps: '35 g Whey in 350 ml kaltem Wasser 20 Sekunden kräftig shaken – sofort trinkfertig.'
  },
  {
    id: 'mc_s2',
    name: 'Skyr-Zimt-Apfel-Becher',
    slot: 'Snack',
    prepMin: 4,
    tags: ['high-protein', 'cut', 'quick', 'vegetarisch'],
    ingredients: [
      { name: 'Skyr Natur', grams: 250 },
      { name: 'Apfel', grams: 120 }
    ],
    kcal: 220, p: 28, c: 27, fat: 0.8, f: 3,
    steps: 'Apfel würfeln, mit Zimt bestreuen und auf cremigen Skyr geben.'
  },
  {
    id: 'mc_s3',
    name: 'Hausgemachter Mass-Gainer-Shake',
    slot: 'Snack',
    prepMin: 3,
    tags: ['bulk', 'high-protein', 'carbs', 'quick'],
    ingredients: [
      { name: 'Fettarme Milch (1,5%)', grams: 300 },
      { name: 'Haferflocken', grams: 60 },
      { name: 'Whey Protein Pulver', grams: 30 },
      { name: 'Banane', grams: 120 },
      { name: 'Erdnussbutter', grams: 20 }
    ],
    kcal: 730, p: 48, c: 82, fat: 21, f: 10,
    steps: 'Alle Zutaten im Mixer 45 Sekunden cremig pürieren – ideal nach harten Sessions oder im Aufbau.'
  },
  {
    id: 'mc_s4',
    name: 'Harzer-Käse-Snack mit Paprika',
    slot: 'Snack',
    prepMin: 3,
    tags: ['low-carb', 'high-protein', 'cut', 'quick'],
    ingredients: [
      { name: 'Harzer Käse', grams: 100 },
      { name: 'Paprika', grams: 150 }
    ],
    kcal: 172, p: 31.5, c: 9, fat: 0.9, f: 3,
    steps: 'Harzer in Scheiben mit frischer Paprika & Senf oder Kümmel servieren.'
  },
  {
    id: 'mc_s5',
    name: 'Reiswaffeln mit Erdnussmus & Banane',
    slot: 'Snack',
    prepMin: 3,
    tags: ['pre-workout', 'vegan', 'quick', 'carbs'],
    ingredients: [
      { name: 'Reiswaffeln', grams: 30 },
      { name: 'Erdnussbutter', grams: 20 },
      { name: 'Banane', grams: 120 }
    ],
    kcal: 340, p: 8.5, c: 56, fat: 11, f: 5,
    steps: 'Reiswaffeln mit Erdnussmus bestreichen und mit Bananenscheiben belegen.'
  },
  {
    id: 'mc_s6',
    name: 'Schoko-Quark-Protein-Creme',
    slot: 'Snack',
    prepMin: 4,
    tags: ['high-protein', 'süß', 'quick', 'vegetarisch'],
    ingredients: [
      { name: 'Magerquark', grams: 250 },
      { name: 'Whey Protein Pulver', grams: 25 },
      { name: 'Backkakao / Schoko', grams: 10 }
    ],
    kcal: 290, p: 49.5, c: 13, fat: 3, f: 2,
    steps: 'Magerquark mit einem Schuss Wasser, Schoko-Whey und Backkakao schaumig rühren.'
  }
];

// =========================================================
// APEX GYM v9: SCHMERZ- & GELENK-SCHUTZ (SMART SWAP)
// =========================================================
export const JOINT_SAFE_SWAPS = {
  shoulder: {
    id: 'shoulder',
    label: 'Schulter',
    icon: '🦾',
    tip: 'Neutraler Griff, geringere Überkopf-Last und kontrollierte Tiefe entlasten die Rotatorenmanschette.',
    match: /bankdrück|schrägbank|schulterdrück|ohp|arnold|dips|seitheb|frontheb|fliegende|butterfly|klimmz/i,
    alternatives: {
      'Brust': ['Kurzhantel-Floor-Press (neutral)', 'Brustpresse (Maschine, moderat)', 'Kabelzug-Flyes (leicht)'],
      'Vordere Schulter': ['Landmine Press', 'Kabel-Seitheben (Scapula-Ebene)', 'Face Pulls'],
      'Lat / Rücken': ['Rudern am Kabel (enger neutraler Griff)', 'Latziehen (enger neutraler Griff)'],
      'Trizeps': ['Trizepsdrücken am Kabel (Seil)', 'Enges Floor-Press']
    }
  },
  knee: {
    id: 'knee',
    label: 'Knie',
    icon: '🦵',
    tip: 'Hüftdominante Übungen (Hinge) und kontrollierte Exzentrik reduzieren Scherkräfte auf die Patellasehne.',
    match: /kniebeug|squat|beinpress|ausfallschritt|lunge|beinstreck|hackenschmidt|bulgarian|laufband|stairmaster|seilspring/i,
    alternatives: {
      'Quadrizeps': ['Glute Bridge / Hip Thrusts', 'Box Squats (kontrolliert)', 'Rückwärts-Gehen (Laufband)'],
      'Glutes / Po': ['Hip Thrusts', 'Rumänisches Kreuzheben (RDL)', 'Abduktoren-Maschine'],
      'Hamstrings': ['Rumänisches Kreuzheben (RDL)', 'Beinbeuger (liegend, leicht)'],
      'Waden': ['Wadenheben (sitzend)']
    }
  },
  lowerBack: {
    id: 'lowerBack',
    label: 'Unterer Rücken',
    icon: '🧘',
    tip: 'Brustgestützte Varianten und Maschinen nehmen axiale Last von der Lendenwirbelsäule.',
    match: /kreuzheb|deadlift|kniebeug|squat|langhantel-rudern|t-bar|hyperext|rdl|schulterdrück|good morning/i,
    alternatives: {
      'Unterer Rücken': ['Bird-Dog / Core-Stabilisation', 'Glute Bridge'],
      'Hamstrings': ['Beinbeuger (sitzend / liegend)', 'Hip Thrusts'],
      'Quadrizeps': ['Beinpresse (Rücken fest im Polster)', 'Bulgarian Split Squats (leicht)', 'Beinstrecker'],
      'Lat / Rücken': ['Brustgestütztes Rudern (Maschine)', 'Latziehen (sitzend)', 'Klimmzüge'],
      'Vordere Schulter': ['Schulterpresse (Maschine, sitzend)', 'Seitheben (sitzend)']
    }
  },
  wrist: {
    id: 'wrist',
    label: 'Handgelenk / Ellbogen',
    icon: '✋',
    tip: 'Neutrale Griffe (Hammer-Grip), SZ-Stangen oder Kabel-Schlaufen entlasten Sehnenansätze.',
    match: /bankdrück|curl|skull|stirndrück|liegestütz|dips|frontkniebeug|trizeps/i,
    alternatives: {
      'Bizeps': ['Hammer Curls (neutraler Griff)', 'Kabel-Curls mit Seil', 'SZ-Curls'],
      'Trizeps': ['Trizepsdrücken am Kabel (Seil)', 'Maschinen-Dips (neutral)'],
      'Brust': ['Butterfly / Pec Deck', 'Brustpresse (neutraler Griff)'],
      'Quadrizeps': ['Beinpresse', 'Hackenschmidt-Kniebeuge']
    }
  }
};

export function getJointSafeSuggestions(jointId, exercises = []) {
  const cfg = JOINT_SAFE_SWAPS[jointId];
  if (!cfg || !Array.isArray(exercises)) return [];
  const results = [];
  exercises.forEach((ex, eIdx) => {
    if (!ex?.name) return;
    if (cfg.match.test(ex.name)) {
      const grp = ex.group || 'Brust';
      const alts = cfg.alternatives[grp] || Object.values(cfg.alternatives)[0] || [];
      const filteredAlts = alts.filter((a) => a.toLowerCase() !== ex.name.toLowerCase());
      if (filteredAlts.length) {
        results.push({ eIdx, exerciseName: ex.name, group: grp, alternatives: filteredAlts });
      }
    }
  });
  return results;
}

// =========================================================
// APEX GYM v10: MESOZYKLUS- & PERIODISIERUNGS-BLÖCKE
// =========================================================
export const MESOCYCLE_BLOCKS = [
  {
    id: 'hypertrophy_5w',
    name: 'Hypertrophie-Block',
    goal: 'hypertrophy',
    badge: '💪 4+1 Wo.',
    totalWeeks: 5,
    desc: 'Stetiger Aufbau mit Volumen-Push in Woche 3 und Auto-Deload in Woche 5.',
    weeks: [
      { week: 1, title: 'Basis-Volumen', hint: 'Saubere Technik & Ausgangsgewichte • RPE 7,5', weightDelta: 0, setDelta: 0, rpe: 7.5, isDeload: false },
      { week: 2, title: 'Kraft-Progression', hint: '+2,5 kg auf Grundübungen • RPE 8', weightDelta: 2.5, setDelta: 0, rpe: 8, isDeload: false },
      { week: 3, title: 'Volumen-Push', hint: '+1 Arbeitssatz auf Hauptübungen • RPE 8,5', weightDelta: 0, setDelta: 1, rpe: 8.5, isDeload: false },
      { week: 4, title: 'Overreach Peak', hint: '+2,5 kg Spitzenwoche vor Deload • RPE 9', weightDelta: 2.5, setDelta: 0, rpe: 9, isDeload: false },
      { week: 5, title: 'Auto-Deload', hint: '−15 % Gewicht, −35 % Sätze • ZNS-Reset (RPE 7)', weightDelta: 0, setDelta: 0, rpe: 7, isDeload: true }
    ]
  },
  {
    id: 'strength_6w',
    name: 'Kraft-Peak-Block',
    goal: 'strength',
    badge: '🏋️ 5+1 Wo.',
    totalWeeks: 6,
    desc: 'Maximalkraft-Aufbau über 5 Wochen bis zum PR-Peak, danach Erholungs-Deload.',
    weeks: [
      { week: 1, title: 'Technik-Basis', hint: 'Explosive Wiederholungen • RPE 7,5', weightDelta: 0, setDelta: 0, rpe: 7.5, isDeload: false },
      { week: 2, title: 'Last-Steigerung I', hint: '+2,5 kg auf Arbeitssätze • RPE 8', weightDelta: 2.5, setDelta: 0, rpe: 8, isDeload: false },
      { week: 3, title: 'Last-Steigerung II', hint: '+2,5 kg weiter aufbauen • RPE 8,5', weightDelta: 2.5, setDelta: 0, rpe: 8.5, isDeload: false },
      { week: 4, title: 'Schwerer Block', hint: '+2,5 kg mit voller Pause • RPE 9', weightDelta: 2.5, setDelta: 0, rpe: 9, isDeload: false },
      { week: 5, title: 'PR-Peak Woche', hint: '+2,5 kg Spitzenbelastung • RPE 9,5', weightDelta: 2.5, setDelta: 0, rpe: 9.5, isDeload: false },
      { week: 6, title: 'Auto-Deload', hint: '−15 % Gewicht, −35 % Sätze • Regeneration (RPE 7)', weightDelta: 0, setDelta: 0, rpe: 7, isDeload: true }
    ]
  },
  {
    id: 'cut_4w',
    name: 'Diät-Muskelerhalt',
    goal: 'cut',
    badge: '🔥 3+1 Wo.',
    totalWeeks: 4,
    desc: 'Hohe Spannung bei kontrolliertem Volumen – schützt Muskelmasse im Defizit.',
    weeks: [
      { week: 1, title: 'Kraft halten', hint: 'Ausgangsgewichte sauber sichern • RPE 7,5', weightDelta: 0, setDelta: 0, rpe: 7.5, isDeload: false },
      { week: 2, title: 'Spannung halten', hint: '+2,5 kg auf starke Übungen • RPE 8', weightDelta: 2.5, setDelta: 0, rpe: 8, isDeload: false },
      { week: 3, title: 'Peak-Erhalt', hint: 'Fokus auf kontrollierte Exzentrik • RPE 8,5', weightDelta: 0, setDelta: 0, rpe: 8.5, isDeload: false },
      { week: 4, title: 'Auto-Deload', hint: '−15 % Gewicht, −35 % Sätze • Diät-Erholung (RPE 7)', weightDelta: 0, setDelta: 0, rpe: 7, isDeload: true }
    ]
  }
];
