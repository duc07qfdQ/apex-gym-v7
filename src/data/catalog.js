export const EXERCISE_CATALOG = [
  // Kraft: Brust
  { name: 'Bankdrücken (Langhantel)', group: 'Brust' },
  { name: 'Bankdrücken (Kurzhantel)', group: 'Brust' },
  { name: 'Schrägbankdrücken (Langhantel)', group: 'Brust' },
  { name: 'Schrägbankdrücken (Kurzhantel)', group: 'Brust' },
  { name: 'Brustpresse (Maschine)', group: 'Brust' },
  { name: 'Butterfly / Pec Deck', group: 'Brust' },
  { name: 'Fliegende (Kurzhantel)', group: 'Brust' },
  { name: 'Kabelzug-Flyes (Cable Crossover)', group: 'Brust' },
  { name: 'Liegestütze', group: 'Brust' },
  { name: 'Dips (Brust-Fokus)', group: 'Brust' },
  // Kraft: Rücken
  { name: 'Klimmzüge', group: 'Lat / Rücken' },
  { name: 'Latziehen (weit)', group: 'Lat / Rücken' },
  { name: 'Latziehen (eng)', group: 'Lat / Rücken' },
  { name: 'Rudern am Kabel (sitzend)', group: 'Lat / Rücken' },
  { name: 'Langhantel-Rudern (vorgebeugt)', group: 'Lat / Rücken' },
  { name: 'Kurzhantel-Rudern (einarmig)', group: 'Lat / Rücken' },
  { name: 'T-Bar Rudern', group: 'Lat / Rücken' },
  { name: 'Kreuzheben (Deadlift)', group: 'Unterer Rücken' },
  { name: 'Rumänisches Kreuzheben (RDL)', group: 'Hamstrings' },
  { name: 'Hyperextensions', group: 'Unterer Rücken' },
  { name: 'Face Pulls', group: 'Hintere Schulter' },
  { name: 'Shrugs (Kurzhantel)', group: 'Trapez' },
  // Kraft: Schultern
  { name: 'Schulterdrücken (Langhantel / OHP)', group: 'Vordere Schulter' },
  { name: 'Schulterdrücken (Kurzhantel)', group: 'Vordere Schulter' },
  { name: 'Schulterpresse (Maschine)', group: 'Vordere Schulter' },
  { name: 'Arnold Press', group: 'Vordere Schulter' },
  { name: 'Seitheben (Kurzhantel)', group: 'Vordere Schulter' },
  { name: 'Seitheben am Kabel', group: 'Vordere Schulter' },
  { name: 'Frontheben', group: 'Vordere Schulter' },
  { name: 'Reverse Butterfly', group: 'Hintere Schulter' },
  // Kraft: Arme
  { name: 'Bizeps Curls (Kurzhantel)', group: 'Bizeps' },
  { name: 'SZ-Curls', group: 'Bizeps' },
  { name: 'Hammer Curls', group: 'Bizeps' },
  { name: 'Kabel-Curls', group: 'Bizeps' },
  { name: 'Scott Curls (Preacher)', group: 'Bizeps' },
  { name: 'Konzentrationscurls', group: 'Bizeps' },
  { name: 'Trizepsdrücken am Kabel (Seil)', group: 'Trizeps' },
  { name: 'Trizepsdrücken über Kopf', group: 'Trizeps' },
  { name: 'Skull Crusher (Stirndrücken)', group: 'Trizeps' },
  { name: 'Enges Bankdrücken', group: 'Trizeps' },
  { name: 'Unterarm-Curls', group: 'Unterarme' },
  // Kraft: Beine & Po
  { name: 'Kniebeugen (Squats)', group: 'Quadrizeps' },
  { name: 'Frontkniebeugen', group: 'Quadrizeps' },
  { name: 'Beinpresse', group: 'Quadrizeps' },
  { name: 'Hackenschmidt-Kniebeuge', group: 'Quadrizeps' },
  { name: 'Bulgarian Split Squats', group: 'Quadrizeps' },
  { name: 'Ausfallschritte (Lunges)', group: 'Quadrizeps' },
  { name: 'Beinstrecker', group: 'Quadrizeps' },
  { name: 'Beinbeuger (liegend / sitzend)', group: 'Hamstrings' },
  { name: 'Hip Thrusts', group: 'Glutes / Po' },
  { name: 'Glute Bridge', group: 'Glutes / Po' },
  { name: 'Abduktoren-Maschine', group: 'Glutes / Po' },
  { name: 'Adduktoren-Maschine', group: 'Quadrizeps' },
  { name: 'Wadenheben (stehend)', group: 'Waden' },
  { name: 'Wadenheben (sitzend)', group: 'Waden' },
  // Kraft: Core / Bauch
  { name: 'Plank (Unterarmstütz)', group: 'Core / Bauch' },
  { name: 'Seitplank (Side Plank)', group: 'Obliques' },
  { name: 'Crunches', group: 'Core / Bauch' },
  { name: 'Kabel-Crunches', group: 'Core / Bauch' },
  { name: 'Beinheben hängend', group: 'Core / Bauch' },
  { name: 'Russian Twists', group: 'Obliques' },
  { name: 'Ab-Wheel Rollout', group: 'Core / Bauch' },
  { name: 'Mountain Climbers', group: 'Core / Bauch' },
  // Cardio & Ausdauer
  { name: 'Laufband (Joggen)', group: 'Quadrizeps' },
  { name: 'Laufband (Incline Walk)', group: 'Glutes / Po' },
  { name: 'Stairmaster / Treppensteiger', group: 'Glutes / Po' },
  { name: 'Crosstrainer / Elliptical', group: 'Quadrizeps' },
  { name: 'Rudergerät (Rowing)', group: 'Lat / Rücken' },
  { name: 'Spinning / Fahrrad-Ergometer', group: 'Quadrizeps' },
  { name: 'Assault Bike / AirBike', group: 'Quadrizeps' },
  { name: 'Seilspringen (Jump Rope)', group: 'Waden' },
  { name: 'Burpees', group: 'Core / Bauch' },
  { name: 'Battle Ropes', group: 'Vordere Schulter' },
  { name: 'SkiErg', group: 'Lat / Rücken' },
  { name: 'HIIT-Sprints', group: 'Hamstrings' },
  { name: 'Schwimmen', group: 'Lat / Rücken' },
  // Yoga & Mobility
  { name: 'Yoga: Sonnengruß (Sun Salutation)', group: 'Core / Bauch' },
  { name: 'Yoga: Herabschauender Hund', group: 'Hamstrings' },
  { name: 'Yoga: Krieger I (Warrior I)', group: 'Quadrizeps' },
  { name: 'Yoga: Krieger II (Warrior II)', group: 'Quadrizeps' },
  { name: 'Yoga: Kobra (Cobra Pose)', group: 'Unterer Rücken' },
  { name: 'Yoga: Kindeshaltung (Child’s Pose)', group: 'Unterer Rücken' },
  { name: 'Yoga: Katze-Kuh (Cat-Cow)', group: 'Unterer Rücken' },
  { name: 'Yoga: Taube (Pigeon Pose)', group: 'Glutes / Po' },
  { name: 'Yoga: Brücke (Bridge Pose)', group: 'Glutes / Po' },
  { name: 'Yoga: Baum (Tree Pose)', group: 'Core / Bauch' },
  { name: 'Yoga: Vinyasa Flow', group: 'Core / Bauch' },
  // Pilates
  { name: 'Pilates: The Hundred', group: 'Core / Bauch' },
  { name: 'Pilates: Roll-Up', group: 'Core / Bauch' },
  { name: 'Pilates: Single Leg Stretch', group: 'Core / Bauch' },
  { name: 'Pilates: Double Leg Stretch', group: 'Core / Bauch' },
  { name: 'Pilates: Teaser', group: 'Core / Bauch' },
  { name: 'Pilates: Swan Dive', group: 'Unterer Rücken' },
  { name: 'Pilates: Side Kick Series', group: 'Glutes / Po' },
  { name: 'Pilates: Criss-Cross', group: 'Obliques' },
  { name: 'Pilates: Spine Stretch', group: 'Unterer Rücken' },
  { name: 'Pilates: Swimming', group: 'Unterer Rücken' },
  // Stretching / Mobility
  { name: 'Hüftbeuger-Dehnung', group: 'Quadrizeps' },
  { name: 'Brust-Dehnung', group: 'Brust' },
  { name: 'Schulter-Mobility', group: 'Vordere Schulter' },
  { name: 'Foam Rolling (Faszienrolle)', group: 'Hamstrings' }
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

export const FOODS_DB = [
  // =========================================================
  // MILCH, MILCHALTERNATIVEN & MILCHPRODUKTE (43 Einträge)
  // =========================================================
  { id: 'm1', cat: 'Milch', name: 'Vollmilch (3,5%)', kcal: 64, p: 3.3, c: 4.8, fat: 3.5, f: 0 },
  { id: 'm2', cat: 'Milch', name: 'Fettarme Milch (1,5%)', kcal: 47, p: 3.4, c: 4.9, fat: 1.5, f: 0 },
  { id: 'm3', cat: 'Milch', name: 'Magermilch (0,3%)', kcal: 34, p: 3.5, c: 4.9, fat: 0.3, f: 0 },
  { id: 'm4', cat: 'Milch', name: 'Laktosefreie Milch (1,5%)', kcal: 46, p: 3.4, c: 4.8, fat: 1.5, f: 0 },
  { id: 'm5', cat: 'Milch', name: 'Hafermilch / Haferdrink', kcal: 45, p: 1.0, c: 6.8, fat: 1.5, f: 0.8 },
  { id: 'm6', cat: 'Milch', name: 'Mandelmilch ungesüßt', kcal: 13, p: 0.4, c: 0.2, fat: 1.1, f: 0.3 },
  { id: 'm7', cat: 'Milch', name: 'Sojamilch', kcal: 39, p: 3.3, c: 2.5, fat: 1.8, f: 0.6 },
  { id: 'm8', cat: 'Milch', name: 'Buttermilch', kcal: 38, p: 3.5, c: 4.0, fat: 0.5, f: 0 },
  { id: 'm9', cat: 'Milch', name: 'Joghurt Natur (3,5%)', kcal: 69, p: 3.5, c: 4.7, fat: 3.5, f: 0 },
  { id: 'm10', cat: 'Milch', name: 'Joghurt Natur (1,5%)', kcal: 51, p: 3.9, c: 4.9, fat: 1.5, f: 0 },
  { id: 'm11', cat: 'Milch', name: 'Griechischer Joghurt (10%)', kcal: 133, p: 4.8, c: 3.6, fat: 10.0, f: 0 },
  { id: 'm12', cat: 'Milch', name: 'Griechischer Joghurt (2%)', kcal: 73, p: 9.0, c: 4.0, fat: 2.0, f: 0 },
  { id: 'm13', cat: 'Milch', name: 'Magerquark', kcal: 67, p: 12.0, c: 4.0, fat: 0.2, f: 0 },
  { id: 'm14', cat: 'Milch', name: 'Speisequark (20%)', kcal: 102, p: 12.0, c: 3.6, fat: 4.4, f: 0 },
  { id: 'm15', cat: 'Milch', name: 'Skyr Natur', kcal: 63, p: 11.0, c: 4.0, fat: 0.2, f: 0 },
  { id: 'm16', cat: 'Milch', name: 'Körniger Frischkäse', kcal: 98, p: 11.0, c: 3.4, fat: 4.3, f: 0 },
  { id: 'm17', cat: 'Milch', name: 'Frischkäse Natur (Doppelrahm)', kcal: 250, p: 5.5, c: 3.0, fat: 24.0, f: 0 },
  { id: 'm18', cat: 'Milch', name: 'Gouda Käse (48%)', kcal: 356, p: 25.0, c: 0, fat: 28.0, f: 0 },
  { id: 'm19', cat: 'Milch', name: 'Mozzarella', kcal: 280, p: 22.0, c: 1.0, fat: 20.0, f: 0 },
  { id: 'm20', cat: 'Milch', name: 'Parmesan', kcal: 392, p: 35.0, c: 0, fat: 28.0, f: 0 },
  { id: 'm21', cat: 'Milch', name: 'Feta / Schafskäse', kcal: 264, p: 14.0, c: 1.0, fat: 21.0, f: 0 },
  { id: 'm22', cat: 'Milch', name: 'Butter', kcal: 741, p: 0.7, c: 0.6, fat: 82.0, f: 0 },
  { id: 'm23', cat: 'Milch', name: 'Schlagsahne (30%)', kcal: 292, p: 2.4, c: 3.2, fat: 30.0, f: 0 },
  { id: 'm24', cat: 'Milch', name: 'Kakao / Schokomilch', kcal: 76, p: 3.4, c: 11.2, fat: 1.8, f: 0.5 },
  { id: 'm25', cat: 'Milch', name: 'Protein Pudding (Schoko/Vanille)', kcal: 76, p: 10.0, c: 5.5, fat: 1.5, f: 0.5 },
  { id: 'm26', cat: 'Milch', name: 'Harzer Käse (Handkäse)', kcal: 127, p: 30.0, c: 0.1, fat: 0.5, f: 0 },
  { id: 'm27', cat: 'Milch', name: 'Kefir (1,5%)', kcal: 48, p: 3.3, c: 4.5, fat: 1.5, f: 0 },
  { id: 'm28', cat: 'Milch', name: 'Ayran', kcal: 38, p: 2.2, c: 2.8, fat: 2.0, f: 0 },
  { id: 'm29', cat: 'Milch', name: 'Kokosmilch (Dose, cremig)', kcal: 197, p: 2.0, c: 2.8, fat: 21.0, f: 0 },
  { id: 'm30', cat: 'Milch', name: 'Haferdrink Barista', kcal: 59, p: 1.0, c: 6.5, fat: 3.0, f: 0.8 },
  { id: 'm31', cat: 'Milch', name: 'Mandeldrink Barista', kcal: 24, p: 0.5, c: 2.6, fat: 1.2, f: 0.4 },
  { id: 'm32', cat: 'Milch', name: 'Ricotta', kcal: 174, p: 11.0, c: 3.0, fat: 13.0, f: 0 },
  { id: 'm33', cat: 'Milch', name: 'Mascarpone', kcal: 429, p: 4.6, c: 3.6, fat: 44.0, f: 0 },
  { id: 'm34', cat: 'Milch', name: 'Crème fraîche', kcal: 292, p: 2.4, c: 2.8, fat: 30.0, f: 0 },
  { id: 'm35', cat: 'Milch', name: 'Schmand (24%)', kcal: 240, p: 2.5, c: 3.2, fat: 24.0, f: 0 },
  { id: 'm36', cat: 'Milch', name: 'Sahnequark (40%)', kcal: 158, p: 9.5, c: 3.4, fat: 11.5, f: 0 },
  { id: 'm37', cat: 'Milch', name: 'Camembert', kcal: 300, p: 20.0, c: 0.5, fat: 24.0, f: 0 },
  { id: 'm38', cat: 'Milch', name: 'Emmentaler', kcal: 382, p: 29.0, c: 0, fat: 29.5, f: 0 },
  { id: 'm39', cat: 'Milch', name: 'Cheddar', kcal: 403, p: 25.0, c: 1.3, fat: 33.0, f: 0 },
  { id: 'm40', cat: 'Milch', name: 'Halloumi (Grillkäse)', kcal: 321, p: 21.0, c: 1.8, fat: 25.0, f: 0 },
  { id: 'm41', cat: 'Milch', name: 'Bergkäse', kcal: 396, p: 29.0, c: 0, fat: 31.0, f: 0 },
  { id: 'm42', cat: 'Milch', name: 'Burrata', kcal: 255, p: 15.0, c: 1.5, fat: 21.0, f: 0 },
  { id: 'm43', cat: 'Milch', name: 'Skyr / High-Protein-Quark Vanille', kcal: 82, p: 10.2, c: 9.4, fat: 0.2, f: 0 },

  // =========================================================
  // FLEISCH, FISCH, EIER & PROTEINE (42 Einträge)
  // =========================================================
  { id: 'p1', cat: 'Protein', name: 'Hähnchenbrust', kcal: 165, p: 31.0, c: 0, fat: 3.6, f: 0 },
  { id: 'p2', cat: 'Protein', name: 'Putenbrust', kcal: 135, p: 24.0, c: 0, fat: 2.0, f: 0 },
  { id: 'p3', cat: 'Protein', name: 'Rindfleisch (mager) / Rindertatar', kcal: 140, p: 21.0, c: 0, fat: 5.0, f: 0 },
  { id: 'p4', cat: 'Protein', name: 'Rindfleisch (Hackfleisch / Steak)', kcal: 215, p: 20.0, c: 0, fat: 15.0, f: 0 },
  { id: 'p5', cat: 'Protein', name: 'Schweinefleisch (mager / Filet)', kcal: 143, p: 22.0, c: 0, fat: 5.5, f: 0 },
  { id: 'p6', cat: 'Protein', name: 'Schweinefleisch (Schnitzel / Kotelett)', kcal: 195, p: 20.0, c: 0, fat: 12.0, f: 0 },
  { id: 'p7', cat: 'Protein', name: 'Kochschinken', kcal: 105, p: 19.0, c: 1.0, fat: 3.0, f: 0 },
  { id: 'p8', cat: 'Protein', name: 'Salami', kcal: 380, p: 21.0, c: 1.0, fat: 32.0, f: 0 },
  { id: 'p9', cat: 'Protein', name: 'Lachsfilet', kcal: 208, p: 20.0, c: 0, fat: 13.5, f: 0 },
  { id: 'p10', cat: 'Protein', name: 'Thunfisch im eigenen Saft', kcal: 116, p: 26.0, c: 0, fat: 1.0, f: 0 },
  { id: 'p11', cat: 'Protein', name: 'Garnelen', kcal: 99, p: 24.0, c: 0, fat: 0.3, f: 0 },
  { id: 'p12', cat: 'Protein', name: 'Kabeljau / Seelachs', kcal: 82, p: 18.0, c: 0, fat: 0.7, f: 0 },
  { id: 'p13', cat: 'Protein', name: 'Forelle / Makrele', kcal: 190, p: 19.5, c: 0, fat: 12.0, f: 0 },
  { id: 'p14', cat: 'Protein', name: 'Eier (Vollei)', kcal: 155, p: 13.0, c: 1.1, fat: 11.0, f: 0 },
  { id: 'p15', cat: 'Protein', name: 'Eiklar (flüssig)', kcal: 52, p: 11.0, c: 0.7, fat: 0.2, f: 0 },
  { id: 'p16', cat: 'Protein', name: 'Tofu Natur / Räuchertofu', kcal: 135, p: 14.0, c: 2.0, fat: 7.5, f: 1.5 },
  { id: 'p17', cat: 'Protein', name: 'Tempeh', kcal: 193, p: 19.0, c: 9.4, fat: 10.8, f: 5.0 },
  { id: 'p18', cat: 'Protein', name: 'Seitan', kcal: 148, p: 25.0, c: 5.0, fat: 2.0, f: 1.0 },
  { id: 'p19', cat: 'Protein', name: 'Whey Protein Pulver', kcal: 380, p: 78.0, c: 6.0, fat: 4.5, f: 0 },
  { id: 'p20', cat: 'Protein', name: 'Proteinriegel (Standard)', kcal: 365, p: 33.0, c: 34.0, fat: 12.0, f: 4.5 },
  { id: 'p21', cat: 'Protein', name: 'Hähnchenschenkel (ohne Haut)', kcal: 177, p: 24.0, c: 0, fat: 8.5, f: 0 },
  { id: 'p22', cat: 'Protein', name: 'Hähnchenbrust-Aufschnitt', kcal: 104, p: 21.0, c: 1.0, fat: 1.8, f: 0 },
  { id: 'p23', cat: 'Protein', name: 'Putenhack (mager)', kcal: 129, p: 22.0, c: 0, fat: 4.5, f: 0 },
  { id: 'p24', cat: 'Protein', name: 'Rinderfilet', kcal: 158, p: 21.5, c: 0, fat: 7.8, f: 0 },
  { id: 'p25', cat: 'Protein', name: 'Entrecôte / Ribeye', kcal: 251, p: 19.5, c: 0, fat: 19.0, f: 0 },
  { id: 'p26', cat: 'Protein', name: 'Kalbfleisch (mager)', kcal: 121, p: 21.0, c: 0, fat: 4.0, f: 0 },
  { id: 'p27', cat: 'Protein', name: 'Lammfilet', kcal: 162, p: 21.0, c: 0, fat: 8.5, f: 0 },
  { id: 'p28', cat: 'Protein', name: 'Entenbrust (ohne Haut)', kcal: 135, p: 20.0, c: 0, fat: 6.0, f: 0 },
  { id: 'p29', cat: 'Protein', name: 'Bacon / Frühstücksspeck', kcal: 390, p: 13.0, c: 1.0, fat: 37.0, f: 0 },
  { id: 'p30', cat: 'Protein', name: 'Bratwurst', kcal: 295, p: 13.5, c: 1.0, fat: 26.0, f: 0 },
  { id: 'p31', cat: 'Protein', name: 'Wiener / Bockwurst', kcal: 268, p: 12.5, c: 1.0, fat: 24.0, f: 0 },
  { id: 'p32', cat: 'Protein', name: 'Leberkäse', kcal: 274, p: 12.0, c: 1.5, fat: 24.5, f: 0 },
  { id: 'p33', cat: 'Protein', name: 'Beef Jerky', kcal: 295, p: 50.0, c: 11.0, fat: 5.5, f: 1.5 },
  { id: 'p34', cat: 'Protein', name: 'Räucherlachs', kcal: 175, p: 21.5, c: 0, fat: 9.8, f: 0 },
  { id: 'p35', cat: 'Protein', name: 'Hering / Matjes', kcal: 230, p: 17.5, c: 0.5, fat: 17.5, f: 0 },
  { id: 'p36', cat: 'Protein', name: 'Dorade / Wolfsbarsch', kcal: 115, p: 20.0, c: 0, fat: 3.5, f: 0 },
  { id: 'p37', cat: 'Protein', name: 'Calamari / Tintenfisch', kcal: 92, p: 16.0, c: 3.1, fat: 1.4, f: 0 },
  { id: 'p38', cat: 'Protein', name: 'Casein Protein Pulver', kcal: 360, p: 76.0, c: 5.0, fat: 2.5, f: 0 },
  { id: 'p39', cat: 'Protein', name: 'Veganes Proteinpulver', kcal: 382, p: 72.0, c: 7.5, fat: 6.0, f: 5.0 },
  { id: 'p40', cat: 'Protein', name: 'Sojagranulat / TVP (trocken)', kcal: 330, p: 50.0, c: 22.0, fat: 1.5, f: 14.0 },
  { id: 'p41', cat: 'Protein', name: 'Falafel', kcal: 333, p: 13.3, c: 31.8, fat: 17.8, f: 5.0 },
  { id: 'p42', cat: 'Protein', name: 'Veganes Hack', kcal: 176, p: 16.5, c: 8.5, fat: 7.8, f: 4.5 },

  // =========================================================
  // HÜLSENFRÜCHTE (19 Einträge)
  // =========================================================
  { id: 'h1', cat: 'Hülsenfrüchte', name: 'Rote Linsen (gekocht)', kcal: 116, p: 9.0, c: 20.0, fat: 0.4, f: 7.9 },
  { id: 'h2', cat: 'Hülsenfrüchte', name: 'Braune / Berglinsen (gekocht)', kcal: 118, p: 9.2, c: 19.5, fat: 0.5, f: 8.1 },
  { id: 'h3', cat: 'Hülsenfrüchte', name: 'Kichererbsen (gekocht)', kcal: 164, p: 8.9, c: 27.4, fat: 2.6, f: 7.6 },
  { id: 'h4', cat: 'Hülsenfrüchte', name: 'Hummus', kcal: 235, p: 7.5, c: 14.0, fat: 16.5, f: 5.5 },
  { id: 'h5', cat: 'Hülsenfrüchte', name: 'Kidneybohnen (gekocht)', kcal: 127, p: 8.7, c: 22.8, fat: 0.5, f: 6.4 },
  { id: 'h6', cat: 'Hülsenfrüchte', name: 'Schwarze Bohnen (gekocht)', kcal: 132, p: 8.9, c: 23.7, fat: 0.5, f: 8.7 },
  { id: 'h7', cat: 'Hülsenfrüchte', name: 'Weiße Bohnen (gekocht)', kcal: 139, p: 9.7, c: 25.1, fat: 0.4, f: 6.3 },
  { id: 'h8', cat: 'Hülsenfrüchte', name: 'Edamame / Sojabohnen', kcal: 122, p: 11.9, c: 8.9, fat: 5.2, f: 5.2 },
  { id: 'h9', cat: 'Hülsenfrüchte', name: 'Erbsen (grün, gegart)', kcal: 81, p: 5.4, c: 14.5, fat: 0.4, f: 5.1 },
  { id: 'h10', cat: 'Hülsenfrüchte', name: 'Grüne Bohnen / Buschbohnen', kcal: 31, p: 1.8, c: 7.0, fat: 0.2, f: 2.7 },
  { id: 'h11', cat: 'Hülsenfrüchte', name: 'Lupinen-Geschnetzeltes', kcal: 145, p: 16.0, c: 6.0, fat: 5.5, f: 6.0 },
  { id: 'h12', cat: 'Hülsenfrüchte', name: 'Belugalinsen (gekocht)', kcal: 119, p: 9.6, c: 19.2, fat: 0.6, f: 7.8 },
  { id: 'h13', cat: 'Hülsenfrüchte', name: 'Gelbe Erbsen (gekocht)', kcal: 118, p: 8.3, c: 21.1, fat: 0.4, f: 8.3 },
  { id: 'h14', cat: 'Hülsenfrüchte', name: 'Kichererbsen (geröstet)', kcal: 412, p: 19.0, c: 52.0, fat: 11.5, f: 12.0 },
  { id: 'h15', cat: 'Hülsenfrüchte', name: 'Mungbohnen (gekocht)', kcal: 105, p: 7.0, c: 19.1, fat: 0.4, f: 7.6 },
  { id: 'h16', cat: 'Hülsenfrüchte', name: 'Baked Beans (Tomatensauce)', kcal: 87, p: 4.8, c: 14.5, fat: 0.5, f: 4.2 },
  { id: 'h17', cat: 'Hülsenfrüchte', name: 'Linsennudeln (gekocht)', kcal: 148, p: 11.5, c: 22.0, fat: 0.8, f: 4.2 },
  { id: 'h18', cat: 'Hülsenfrüchte', name: 'Kichererbsennudeln (gekocht)', kcal: 152, p: 9.0, c: 23.0, fat: 2.2, f: 4.8 },
  { id: 'h19', cat: 'Hülsenfrüchte', name: 'Sojasprossen / Mungbohnensprossen', kcal: 30, p: 3.0, c: 5.9, fat: 0.2, f: 1.8 },

  // =========================================================
  // BROT, GETREIDE & BEILAGEN (35 Einträge)
  // =========================================================
  { id: 'c1', cat: 'Beilagen', name: 'Haferflocken', kcal: 372, p: 13.5, c: 58.7, fat: 7.0, f: 10.0 },
  { id: 'c2', cat: 'Beilagen', name: 'Müsli (Knusper / Basis)', kcal: 365, p: 9.5, c: 62.0, fat: 8.0, f: 7.5 },
  { id: 'c3', cat: 'Beilagen', name: 'Cornflakes', kcal: 378, p: 7.0, c: 84.0, fat: 0.9, f: 3.0 },
  { id: 'c4', cat: 'Beilagen', name: 'Vollkornbrot / Dinkelbrot', kcal: 247, p: 10.0, c: 41.0, fat: 2.5, f: 6.5 },
  { id: 'c5', cat: 'Beilagen', name: 'Brötchen (Weizen)', kcal: 274, p: 8.5, c: 53.0, fat: 2.2, f: 2.8 },
  { id: 'c6', cat: 'Beilagen', name: 'Laugenbrezel', kcal: 285, p: 8.5, c: 56.0, fat: 3.0, f: 2.5 },
  { id: 'c7', cat: 'Beilagen', name: 'Toastbrot (Weizen)', kcal: 265, p: 8.5, c: 49.0, fat: 3.5, f: 2.5 },
  { id: 'c8', cat: 'Beilagen', name: 'Vollkorn-Toastbrot', kcal: 248, p: 9.5, c: 42.0, fat: 3.8, f: 5.5 },
  { id: 'c9', cat: 'Beilagen', name: 'Reis (Basmati / Jasmin, gekocht)', kcal: 130, p: 2.7, c: 28.0, fat: 0.3, f: 0.4 },
  { id: 'c10', cat: 'Beilagen', name: 'Nudeln / Pasta (gekocht)', kcal: 158, p: 5.8, c: 31.0, fat: 0.9, f: 1.8 },
  { id: 'c11', cat: 'Beilagen', name: 'Vollkornnudeln (gekocht)', kcal: 148, p: 5.5, c: 29.0, fat: 1.1, f: 3.8 },
  { id: 'c12', cat: 'Beilagen', name: 'Kartoffeln (gekocht)', kcal: 77, p: 2.0, c: 17.0, fat: 0.1, f: 2.2 },
  { id: 'c13', cat: 'Beilagen', name: 'Süßkartoffeln (gekocht)', kcal: 86, p: 1.6, c: 20.0, fat: 0.1, f: 3.0 },
  { id: 'c14', cat: 'Beilagen', name: 'Quinoa (gekocht)', kcal: 120, p: 4.4, c: 21.0, fat: 1.9, f: 2.8 },
  { id: 'c15', cat: 'Beilagen', name: 'Couscous / Bulgur (gekocht)', kcal: 112, p: 3.8, c: 23.2, fat: 0.2, f: 1.4 },
  { id: 'c16', cat: 'Beilagen', name: 'Wraps / Tortilla', kcal: 295, p: 8.0, c: 49.0, fat: 7.0, f: 3.0 },
  { id: 'c17', cat: 'Beilagen', name: 'Reiswaffeln', kcal: 387, p: 7.5, c: 82.0, fat: 2.8, f: 2.8 },
  { id: 'c18', cat: 'Beilagen', name: 'Eiweißbrot (Low-Carb)', kcal: 265, p: 22.0, c: 7.5, fat: 13.5, f: 11.0 },
  { id: 'c19', cat: 'Beilagen', name: 'Dinkelflocken', kcal: 348, p: 13.0, c: 63.0, fat: 2.8, f: 9.0 },
  { id: 'c20', cat: 'Beilagen', name: 'Buchweizen (gekocht)', kcal: 92, p: 3.4, c: 19.9, fat: 0.6, f: 2.7 },
  { id: 'c21', cat: 'Beilagen', name: 'Hirse (gekocht)', kcal: 119, p: 3.5, c: 23.7, fat: 1.0, f: 1.3 },
  { id: 'c22', cat: 'Beilagen', name: 'Polenta / Maisgrieß (gekocht)', kcal: 70, p: 1.7, c: 15.0, fat: 0.4, f: 1.0 },
  { id: 'c23', cat: 'Beilagen', name: 'Weizengrieß (trocken)', kcal: 360, p: 11.5, c: 72.0, fat: 1.1, f: 3.9 },
  { id: 'c24', cat: 'Beilagen', name: 'Vollkornreis / Naturreis (gekocht)', kcal: 112, p: 2.6, c: 23.5, fat: 0.9, f: 1.8 },
  { id: 'c25', cat: 'Beilagen', name: 'Milchreis (fertig)', kcal: 118, p: 3.2, c: 20.5, fat: 2.5, f: 0.2 },
  { id: 'c26', cat: 'Beilagen', name: 'Gnocchi (gekocht)', kcal: 165, p: 4.5, c: 34.0, fat: 0.8, f: 1.8 },
  { id: 'c27', cat: 'Beilagen', name: 'Spätzle (gekocht)', kcal: 170, p: 5.8, c: 32.0, fat: 2.0, f: 1.5 },
  { id: 'c28', cat: 'Beilagen', name: 'Schupfnudeln', kcal: 185, p: 4.2, c: 35.0, fat: 2.8, f: 2.0 },
  { id: 'c29', cat: 'Beilagen', name: 'Knäckebrot (Vollkorn)', kcal: 345, p: 10.0, c: 63.0, fat: 2.0, f: 14.5 },
  { id: 'c30', cat: 'Beilagen', name: 'Pumpernickel', kcal: 215, p: 6.0, c: 41.0, fat: 1.0, f: 9.5 },
  { id: 'c31', cat: 'Beilagen', name: 'Roggenbrot / Mischbrot', kcal: 228, p: 7.2, c: 44.0, fat: 1.3, f: 6.2 },
  { id: 'c32', cat: 'Beilagen', name: 'Baguette / Ciabatta', kcal: 274, p: 9.0, c: 53.0, fat: 2.4, f: 2.5 },
  { id: 'c33', cat: 'Beilagen', name: 'Bagel (Natur)', kcal: 275, p: 10.0, c: 54.0, fat: 1.8, f: 2.4 },
  { id: 'c34', cat: 'Beilagen', name: 'Maiswaffeln', kcal: 382, p: 7.2, c: 81.0, fat: 2.5, f: 4.0 },
  { id: 'c35', cat: 'Beilagen', name: 'Kartoffelpüree', kcal: 88, p: 2.0, c: 14.5, fat: 2.4, f: 1.6 },

  // =========================================================
  // OBST (30 Einträge)
  // =========================================================
  { id: 'o1', cat: 'Obst', name: 'Banane', kcal: 89, p: 1.1, c: 22.8, fat: 0.3, f: 2.6 },
  { id: 'o2', cat: 'Obst', name: 'Apfel', kcal: 52, p: 0.3, c: 14.0, fat: 0.2, f: 2.4 },
  { id: 'o3', cat: 'Obst', name: 'Birne', kcal: 57, p: 0.4, c: 15.0, fat: 0.1, f: 3.1 },
  { id: 'o4', cat: 'Obst', name: 'Orange / Mandarine', kcal: 47, p: 0.9, c: 12.0, fat: 0.1, f: 2.4 },
  { id: 'o5', cat: 'Obst', name: 'Trauben', kcal: 69, p: 0.7, c: 18.0, fat: 0.2, f: 0.9 },
  { id: 'o6', cat: 'Obst', name: 'Erdbeeren', kcal: 32, p: 0.7, c: 7.7, fat: 0.3, f: 2.0 },
  { id: 'o7', cat: 'Obst', name: 'Blaubeeren / Heidelbeeren', kcal: 57, p: 0.7, c: 14.5, fat: 0.3, f: 2.4 },
  { id: 'o8', cat: 'Obst', name: 'Himbeeren', kcal: 52, p: 1.2, c: 12.0, fat: 0.7, f: 6.5 },
  { id: 'o9', cat: 'Obst', name: 'Mango', kcal: 60, p: 0.8, c: 15.0, fat: 0.4, f: 1.6 },
  { id: 'o10', cat: 'Obst', name: 'Kiwi', kcal: 61, p: 1.1, c: 14.7, fat: 0.5, f: 3.0 },
  { id: 'o11', cat: 'Obst', name: 'Wassermelone', kcal: 30, p: 0.6, c: 7.6, fat: 0.2, f: 0.4 },
  { id: 'o12', cat: 'Obst', name: 'Ananas', kcal: 50, p: 0.5, c: 13.1, fat: 0.1, f: 1.4 },
  { id: 'o13', cat: 'Obst', name: 'Pfirsich / Nektarine', kcal: 39, p: 0.9, c: 9.5, fat: 0.3, f: 1.5 },
  { id: 'o14', cat: 'Obst', name: 'Kirschen', kcal: 63, p: 1.1, c: 16.0, fat: 0.2, f: 2.1 },
  { id: 'o15', cat: 'Obst', name: 'Datteln (getrocknet)', kcal: 282, p: 2.5, c: 75.0, fat: 0.4, f: 8.0 },
  { id: 'o16', cat: 'Obst', name: 'Grapefruit', kcal: 42, p: 0.8, c: 10.7, fat: 0.1, f: 1.6 },
  { id: 'o17', cat: 'Obst', name: 'Zitrone / Limette', kcal: 29, p: 1.1, c: 9.3, fat: 0.3, f: 2.8 },
  { id: 'o18', cat: 'Obst', name: 'Granatapfel', kcal: 83, p: 1.7, c: 18.7, fat: 1.2, f: 4.0 },
  { id: 'o19', cat: 'Obst', name: 'Maracuja / Passionsfrucht', kcal: 97, p: 2.2, c: 23.4, fat: 0.7, f: 10.4 },
  { id: 'o20', cat: 'Obst', name: 'Papaya', kcal: 43, p: 0.5, c: 10.8, fat: 0.3, f: 1.7 },
  { id: 'o21', cat: 'Obst', name: 'Honigmelone', kcal: 36, p: 0.5, c: 9.1, fat: 0.1, f: 0.8 },
  { id: 'o22', cat: 'Obst', name: 'Pflaume / Zwetschge', kcal: 46, p: 0.7, c: 11.4, fat: 0.3, f: 1.4 },
  { id: 'o23', cat: 'Obst', name: 'Aprikose (frisch)', kcal: 48, p: 1.4, c: 11.1, fat: 0.4, f: 2.0 },
  { id: 'o24', cat: 'Obst', name: 'Feige (frisch)', kcal: 74, p: 0.8, c: 19.2, fat: 0.3, f: 2.9 },
  { id: 'o25', cat: 'Obst', name: 'Kaki / Sharon', kcal: 70, p: 0.6, c: 18.6, fat: 0.2, f: 3.6 },
  { id: 'o26', cat: 'Obst', name: 'Brombeeren', kcal: 43, p: 1.4, c: 9.6, fat: 0.5, f: 5.3 },
  { id: 'o27', cat: 'Obst', name: 'Johannisbeeren', kcal: 56, p: 1.4, c: 13.8, fat: 0.2, f: 4.3 },
  { id: 'o28', cat: 'Obst', name: 'Rosinen / Sultaninen', kcal: 299, p: 3.1, c: 79.2, fat: 0.5, f: 3.7 },
  { id: 'o29', cat: 'Obst', name: 'Getrocknete Aprikosen', kcal: 241, p: 3.4, c: 62.6, fat: 0.5, f: 7.3 },
  { id: 'o30', cat: 'Obst', name: 'Apfelmus (ungesüßt)', kcal: 42, p: 0.2, c: 10.5, fat: 0.1, f: 1.5 },

  // =========================================================
  // GEMÜSE (35 Einträge)
  // =========================================================
  { id: 'v1', cat: 'Gemüse', name: 'Brokkoli', kcal: 34, p: 2.8, c: 7.0, fat: 0.4, f: 2.6 },
  { id: 'v2', cat: 'Gemüse', name: 'Blumenkohl', kcal: 25, p: 1.9, c: 5.0, fat: 0.3, f: 2.0 },
  { id: 'v3', cat: 'Gemüse', name: 'Gurke', kcal: 15, p: 0.7, c: 3.6, fat: 0.1, f: 0.5 },
  { id: 'v4', cat: 'Gemüse', name: 'Tomate', kcal: 18, p: 0.9, c: 3.9, fat: 0.2, f: 1.2 },
  { id: 'v5', cat: 'Gemüse', name: 'Paprika (rot/gelb/grün)', kcal: 31, p: 1.0, c: 6.0, fat: 0.3, f: 2.1 },
  { id: 'v6', cat: 'Gemüse', name: 'Spinat', kcal: 23, p: 2.9, c: 3.6, fat: 0.4, f: 2.2 },
  { id: 'v7', cat: 'Gemüse', name: 'Karotte / Möhre', kcal: 41, p: 0.9, c: 9.6, fat: 0.2, f: 2.8 },
  { id: 'v8', cat: 'Gemüse', name: 'Zucchini', kcal: 17, p: 1.2, c: 3.1, fat: 0.3, f: 1.0 },
  { id: 'v9', cat: 'Gemüse', name: 'Aubergine', kcal: 25, p: 1.0, c: 5.9, fat: 0.2, f: 3.0 },
  { id: 'v10', cat: 'Gemüse', name: 'Zwiebel', kcal: 40, p: 1.1, c: 9.3, fat: 0.1, f: 1.7 },
  { id: 'v11', cat: 'Gemüse', name: 'Eisbergsalat / Rucola', kcal: 16, p: 1.3, c: 3.0, fat: 0.3, f: 1.4 },
  { id: 'v12', cat: 'Gemüse', name: 'Champignons / Pilze', kcal: 22, p: 3.1, c: 3.3, fat: 0.3, f: 1.0 },
  { id: 'v13', cat: 'Gemüse', name: 'Avocado', kcal: 160, p: 2.0, c: 8.5, fat: 14.7, f: 6.7 },
  { id: 'v14', cat: 'Gemüse', name: 'Mais (Dose/gegart)', kcal: 86, p: 3.2, c: 19.0, fat: 1.2, f: 2.7 },
  { id: 'v15', cat: 'Gemüse', name: 'Kürbis (Hokkaido)', kcal: 45, p: 1.5, c: 9.5, fat: 0.5, f: 2.5 },
  { id: 'v16', cat: 'Gemüse', name: 'Spargel (grün/weiß)', kcal: 20, p: 2.2, c: 3.9, fat: 0.1, f: 2.1 },
  { id: 'v17', cat: 'Gemüse', name: 'Rotkohl / Weißkohl', kcal: 28, p: 1.4, c: 6.5, fat: 0.2, f: 2.5 },
  { id: 'v18', cat: 'Gemüse', name: 'Kohlrabi', kcal: 27, p: 1.7, c: 6.2, fat: 0.1, f: 3.6 },
  { id: 'v19', cat: 'Gemüse', name: 'Staudensellerie', kcal: 16, p: 0.7, c: 3.0, fat: 0.2, f: 1.6 },
  { id: 'v20', cat: 'Gemüse', name: 'Fenchel', kcal: 31, p: 1.2, c: 7.3, fat: 0.2, f: 3.1 },
  { id: 'v21', cat: 'Gemüse', name: 'Lauch / Porree', kcal: 31, p: 1.5, c: 6.0, fat: 0.3, f: 1.8 },
  { id: 'v22', cat: 'Gemüse', name: 'Frühlingszwiebel', kcal: 32, p: 1.8, c: 7.3, fat: 0.2, f: 2.6 },
  { id: 'v23', cat: 'Gemüse', name: 'Knoblauch', kcal: 149, p: 6.4, c: 33.1, fat: 0.5, f: 2.1 },
  { id: 'v24', cat: 'Gemüse', name: 'Ingwer (frisch)', kcal: 80, p: 1.8, c: 17.8, fat: 0.8, f: 2.0 },
  { id: 'v25', cat: 'Gemüse', name: 'Rote Bete', kcal: 43, p: 1.6, c: 9.6, fat: 0.2, f: 2.8 },
  { id: 'v26', cat: 'Gemüse', name: 'Radieschen', kcal: 16, p: 0.7, c: 3.4, fat: 0.1, f: 1.6 },
  { id: 'v27', cat: 'Gemüse', name: 'Rosenkohl', kcal: 43, p: 3.4, c: 8.9, fat: 0.3, f: 3.8 },
  { id: 'v28', cat: 'Gemüse', name: 'Grünkohl', kcal: 49, p: 4.3, c: 8.8, fat: 0.9, f: 3.6 },
  { id: 'v29', cat: 'Gemüse', name: 'Wirsing', kcal: 27, p: 2.0, c: 6.1, fat: 0.1, f: 3.1 },
  { id: 'v30', cat: 'Gemüse', name: 'Pak Choi', kcal: 13, p: 1.5, c: 2.2, fat: 0.2, f: 1.0 },
  { id: 'v31', cat: 'Gemüse', name: 'Feldsalat', kcal: 21, p: 2.0, c: 3.6, fat: 0.4, f: 1.5 },
  { id: 'v32', cat: 'Gemüse', name: 'Sauerkraut', kcal: 19, p: 0.9, c: 4.3, fat: 0.1, f: 2.9 },
  { id: 'v33', cat: 'Gemüse', name: 'Gewürzgurken / Essiggurken', kcal: 14, p: 0.5, c: 2.6, fat: 0.1, f: 1.1 },
  { id: 'v34', cat: 'Gemüse', name: 'Oliven (grün/schwarz)', kcal: 145, p: 1.0, c: 3.8, fat: 15.0, f: 3.2 },
  { id: 'v35', cat: 'Gemüse', name: 'Passierte Tomaten / Tomatenmark', kcal: 34, p: 1.7, c: 5.8, fat: 0.2, f: 1.4 },

  // =========================================================
  // SÜSSES, SCHOKOLADE, KUCHEN & SNACKS (30 Einträge)
  // =========================================================
  { id: 's1', cat: 'Süßes', name: 'Vollmilchschokolade', kcal: 535, p: 7.6, c: 59.0, fat: 30.0, f: 3.4 },
  { id: 's2', cat: 'Süßes', name: 'Zartbitterschokolade (70%)', kcal: 598, p: 7.8, c: 46.0, fat: 42.6, f: 10.9 },
  { id: 's3', cat: 'Süßes', name: 'Weiße Schokolade', kcal: 539, p: 5.9, c: 59.0, fat: 32.0, f: 0.2 },
  { id: 's4', cat: 'Süßes', name: 'Nutella / Nuss-Nougat-Creme', kcal: 539, p: 6.3, c: 57.5, fat: 30.9, f: 3.4 },
  { id: 's5', cat: 'Süßes', name: 'Schokokuchen / Brownie', kcal: 405, p: 5.5, c: 52.0, fat: 20.0, f: 2.8 },
  { id: 's6', cat: 'Süßes', name: 'Käsekuchen (Cheesecake)', kcal: 321, p: 6.5, c: 28.0, fat: 21.0, f: 0.5 },
  { id: 's7', cat: 'Süßes', name: 'Apfelkuchen / Obstkuchen', kcal: 237, p: 2.4, c: 34.0, fat: 11.0, f: 1.6 },
  { id: 's8', cat: 'Süßes', name: 'Marmorkuchen / Rührkuchen', kcal: 385, p: 5.8, c: 48.0, fat: 19.0, f: 1.5 },
  { id: 's9', cat: 'Süßes', name: 'Croissant (Buttercroissant)', kcal: 406, p: 8.2, c: 45.8, fat: 21.0, f: 2.6 },
  { id: 's10', cat: 'Süßes', name: 'Donut / Berliner', kcal: 412, p: 5.5, c: 49.0, fat: 22.0, f: 1.5 },
  { id: 's11', cat: 'Süßes', name: 'Muffin (Schoko / Blaubeer)', kcal: 377, p: 5.5, c: 51.0, fat: 17.0, f: 2.0 },
  { id: 's12', cat: 'Süßes', name: 'Butterkekse / Schokokekse', kcal: 480, p: 6.8, c: 68.0, fat: 20.0, f: 2.5 },
  { id: 's13', cat: 'Süßes', name: 'Gummibärchen / Fruchtgummi', kcal: 343, p: 6.9, c: 77.0, fat: 0.1, f: 0 },
  { id: 's14', cat: 'Süßes', name: 'Eiscreme (Vanille / Schoko)', kcal: 207, p: 3.5, c: 24.0, fat: 11.0, f: 0.7 },
  { id: 's15', cat: 'Süßes', name: 'Kartoffelchips', kcal: 536, p: 6.5, c: 53.0, fat: 34.0, f: 4.4 },
  { id: 's16', cat: 'Süßes', name: 'Popcorn (süß/salzig)', kcal: 387, p: 11.0, c: 74.0, fat: 4.5, f: 10.0 },
  { id: 's17', cat: 'Süßes', name: 'Zartbitterschokolade (85%)', kcal: 585, p: 9.0, c: 24.0, fat: 46.0, f: 13.0 },
  { id: 's18', cat: 'Süßes', name: 'Schokoriegel (Erdnuss-Karamell)', kcal: 488, p: 8.6, c: 60.5, fat: 23.8, f: 2.2 },
  { id: 's19', cat: 'Süßes', name: 'Keks-Karamell-Riegel', kcal: 494, p: 5.0, c: 65.0, fat: 23.9, f: 1.5 },
  { id: 's20', cat: 'Süßes', name: 'Waffelschnitte / Haselnuss-Waffel', kcal: 534, p: 6.4, c: 58.0, fat: 30.0, f: 2.8 },
  { id: 's21', cat: 'Süßes', name: 'Müsliriegel', kcal: 415, p: 6.5, c: 67.0, fat: 13.0, f: 5.5 },
  { id: 's22', cat: 'Süßes', name: 'Haferkekse', kcal: 465, p: 7.5, c: 63.0, fat: 19.5, f: 6.0 },
  { id: 's23', cat: 'Süßes', name: 'Zimtschnecke', kcal: 365, p: 6.8, c: 54.0, fat: 13.5, f: 2.2 },
  { id: 's24', cat: 'Süßes', name: 'Tiramisu', kcal: 283, p: 5.6, c: 28.0, fat: 16.5, f: 0.6 },
  { id: 's25', cat: 'Süßes', name: 'Vanillepudding', kcal: 109, p: 2.8, c: 17.5, fat: 3.1, f: 0.1 },
  { id: 's26', cat: 'Süßes', name: 'Salzstangen', kcal: 382, p: 11.0, c: 76.0, fat: 2.8, f: 3.2 },
  { id: 's27', cat: 'Süßes', name: 'Tortilla-Chips / Nachos', kcal: 492, p: 6.6, c: 62.0, fat: 24.0, f: 5.0 },
  { id: 's28', cat: 'Süßes', name: 'Studentenfutter', kcal: 462, p: 13.0, c: 42.0, fat: 28.0, f: 6.5 },
  { id: 's29', cat: 'Süßes', name: 'Protein-Cookie', kcal: 390, p: 24.0, c: 38.0, fat: 14.0, f: 5.0 },
  { id: 's30', cat: 'Süßes', name: 'Milchschnitte / Milch-Riegel', kcal: 421, p: 7.9, c: 34.0, fat: 28.0, f: 0.6 },

  // =========================================================
  // FAST FOOD & ALLTAGSGERICHTE (27 Einträge)
  // =========================================================
  { id: 'ff1', cat: 'Gerichte', name: 'Pizza Margherita / Salami', kcal: 266, p: 11.0, c: 33.0, fat: 10.0, f: 2.3 },
  { id: 'ff2', cat: 'Gerichte', name: 'Döner Kebab (im Brot)', kcal: 215, p: 13.5, c: 20.0, fat: 9.0, f: 2.0 },
  { id: 'ff3', cat: 'Gerichte', name: 'Burger (Cheeseburger)', kcal: 263, p: 13.0, c: 27.0, fat: 11.5, f: 1.5 },
  { id: 'ff4', cat: 'Gerichte', name: 'Pommes Frites', kcal: 312, p: 3.4, c: 41.0, fat: 15.0, f: 3.8 },
  { id: 'ff5', cat: 'Gerichte', name: 'Spaghetti Bolognese', kcal: 132, p: 6.8, c: 16.5, fat: 4.2, f: 1.5 },
  { id: 'ff6', cat: 'Gerichte', name: 'Sushi (Lachs Maki / Nigiri)', kcal: 145, p: 6.2, c: 26.0, fat: 1.8, f: 0.8 },
  { id: 'ff7', cat: 'Gerichte', name: 'Fitness-Kombi: Hähnchen + Reis + Brokkoli', kcal: 142, p: 16.0, c: 14.0, fat: 2.2, f: 1.8 },
  { id: 'ff8', cat: 'Gerichte', name: 'Fitness-Kombi: Nudeln + Pute + Tomatensauce', kcal: 145, p: 13.0, c: 19.0, fat: 1.8, f: 1.5 },
  { id: 'ff9', cat: 'Gerichte', name: 'Fitness-Kombi: Kartoffeln + Magerquark', kcal: 82, p: 7.5, c: 11.0, fat: 0.5, f: 1.2 },
  { id: 'ff10', cat: 'Gerichte', name: 'Fitness-Kombi: Porridge (Hafer + Banane + Whey)', kcal: 168, p: 12.0, c: 24.0, fat: 2.8, f: 3.1 },
  { id: 'ff11', cat: 'Gerichte', name: 'Currywurst mit Pommes', kcal: 238, p: 8.5, c: 24.0, fat: 12.5, f: 2.2 },
  { id: 'ff12', cat: 'Gerichte', name: 'Schnitzel Wiener Art (paniert)', kcal: 235, p: 17.5, c: 12.0, fat: 13.0, f: 0.8 },
  { id: 'ff13', cat: 'Gerichte', name: 'Lasagne Bolognese', kcal: 155, p: 8.5, c: 14.5, fat: 6.8, f: 1.2 },
  { id: 'ff14', cat: 'Gerichte', name: 'Spaghetti Carbonara', kcal: 195, p: 8.2, c: 21.0, fat: 8.5, f: 1.1 },
  { id: 'ff15', cat: 'Gerichte', name: 'Chili con Carne', kcal: 128, p: 9.0, c: 12.0, fat: 4.5, f: 3.6 },
  { id: 'ff16', cat: 'Gerichte', name: 'Chili sin Carne', kcal: 105, p: 5.8, c: 15.0, fat: 2.2, f: 4.5 },
  { id: 'ff17', cat: 'Gerichte', name: 'Poke Bowl (Lachs/Reis/Avocado)', kcal: 158, p: 8.8, c: 18.0, fat: 5.6, f: 2.0 },
  { id: 'ff18', cat: 'Gerichte', name: 'Caesar Salad mit Hähnchen', kcal: 134, p: 12.5, c: 5.5, fat: 7.0, f: 1.5 },
  { id: 'ff19', cat: 'Gerichte', name: 'Griechischer Bauernsalat', kcal: 96, p: 4.0, c: 4.2, fat: 7.0, f: 1.4 },
  { id: 'ff20', cat: 'Gerichte', name: 'Rührei mit Vollkornbrot', kcal: 198, p: 11.8, c: 19.0, fat: 8.2, f: 3.0 },
  { id: 'ff21', cat: 'Gerichte', name: 'Protein-Pancakes', kcal: 182, p: 18.0, c: 20.0, fat: 3.2, f: 2.0 },
  { id: 'ff22', cat: 'Gerichte', name: 'Pfannkuchen / Eierkuchen', kcal: 212, p: 6.5, c: 28.0, fat: 8.0, f: 1.0 },
  { id: 'ff23', cat: 'Gerichte', name: 'Flammkuchen (Elsässer Art)', kcal: 238, p: 8.0, c: 29.0, fat: 10.0, f: 1.5 },
  { id: 'ff24', cat: 'Gerichte', name: 'Maultaschen (gegart)', kcal: 188, p: 8.8, c: 23.0, fat: 6.8, f: 1.8 },
  { id: 'ff25', cat: 'Gerichte', name: 'Ramen Nudelsuppe', kcal: 92, p: 4.8, c: 12.5, fat: 2.5, f: 1.0 },
  { id: 'ff26', cat: 'Gerichte', name: 'Chicken Tikka Masala mit Reis', kcal: 152, p: 11.5, c: 18.0, fat: 3.8, f: 1.2 },
  { id: 'ff27', cat: 'Gerichte', name: 'Döner-Teller (Fleisch + Salat + Reis)', kcal: 168, p: 14.0, c: 14.5, fat: 6.0, f: 1.6 },

  // =========================================================
  // NÜSSE, ÖLE, SAATEN, AUFSTRICHE & SAUCEN (31 Einträge)
  // =========================================================
  { id: 'n1', cat: 'Nüsse & Öle', name: 'Olivenöl', kcal: 884, p: 0, c: 0, fat: 100.0, f: 0 },
  { id: 'n2', cat: 'Nüsse & Öle', name: 'Erdnussbutter / Erdnussmus', kcal: 588, p: 25.0, c: 20.0, fat: 50.0, f: 6.0 },
  { id: 'n3', cat: 'Nüsse & Öle', name: 'Mandeln', kcal: 579, p: 21.0, c: 21.6, fat: 49.9, f: 12.5 },
  { id: 'n4', cat: 'Nüsse & Öle', name: 'Walnüsse', kcal: 654, p: 15.0, c: 14.0, fat: 65.2, f: 6.7 },
  { id: 'n5', cat: 'Nüsse & Öle', name: 'Cashewkerne', kcal: 553, p: 18.0, c: 30.0, fat: 43.8, f: 3.3 },
  { id: 'n6', cat: 'Nüsse & Öle', name: 'Chiasamen / Leinsamen', kcal: 486, p: 17.0, c: 42.0, fat: 31.0, f: 34.0 },
  { id: 'n7', cat: 'Nüsse & Öle', name: 'Honig', kcal: 304, p: 0.3, c: 82.0, fat: 0, f: 0.2 },
  { id: 'n8', cat: 'Nüsse & Öle', name: 'Marmelade / Konfitüre', kcal: 250, p: 0.5, c: 60.0, fat: 0.1, f: 1.2 },
  { id: 'n15', cat: 'Nüsse & Öle', name: 'Rapsöl', kcal: 884, p: 0, c: 0, fat: 100.0, f: 0 },
  { id: 'n16', cat: 'Nüsse & Öle', name: 'Sonnenblumenöl', kcal: 884, p: 0, c: 0, fat: 100.0, f: 0 },
  { id: 'n17', cat: 'Nüsse & Öle', name: 'Kokosöl', kcal: 862, p: 0, c: 0, fat: 99.0, f: 0 },
  { id: 'n18', cat: 'Nüsse & Öle', name: 'Leinöl', kcal: 884, p: 0, c: 0, fat: 100.0, f: 0 },
  { id: 'n19', cat: 'Nüsse & Öle', name: 'Sesamöl', kcal: 884, p: 0, c: 0, fat: 100.0, f: 0 },
  { id: 'n20', cat: 'Nüsse & Öle', name: 'Kürbiskernöl', kcal: 884, p: 0, c: 0, fat: 100.0, f: 0 },
  { id: 'n21', cat: 'Nüsse & Öle', name: 'Haselnüsse', kcal: 628, p: 15.0, c: 16.7, fat: 60.8, f: 9.7 },
  { id: 'n22', cat: 'Nüsse & Öle', name: 'Erdnüsse (geröstet)', kcal: 585, p: 24.4, c: 21.0, fat: 49.7, f: 8.4 },
  { id: 'n23', cat: 'Nüsse & Öle', name: 'Pistazien', kcal: 562, p: 20.2, c: 27.2, fat: 45.3, f: 10.6 },
  { id: 'n24', cat: 'Nüsse & Öle', name: 'Pekannüsse', kcal: 691, p: 9.2, c: 13.9, fat: 72.0, f: 9.6 },
  { id: 'n25', cat: 'Nüsse & Öle', name: 'Macadamia', kcal: 718, p: 7.9, c: 13.8, fat: 75.8, f: 8.6 },
  { id: 'n26', cat: 'Nüsse & Öle', name: 'Paranüsse', kcal: 659, p: 14.3, c: 11.7, fat: 67.1, f: 7.5 },
  { id: 'n27', cat: 'Nüsse & Öle', name: 'Pinienkerne', kcal: 673, p: 13.7, c: 13.1, fat: 68.4, f: 3.7 },
  { id: 'n28', cat: 'Nüsse & Öle', name: 'Kürbiskerne', kcal: 559, p: 30.2, c: 10.7, fat: 49.1, f: 6.0 },
  { id: 'n29', cat: 'Nüsse & Öle', name: 'Sonnenblumenkerne', kcal: 584, p: 20.8, c: 20.0, fat: 51.5, f: 8.6 },
  { id: 'n30', cat: 'Nüsse & Öle', name: 'Tahini / Sesammus', kcal: 595, p: 17.0, c: 21.2, fat: 53.8, f: 9.3 },
  { id: 'n31', cat: 'Nüsse & Öle', name: 'Mandelmus', kcal: 614, p: 21.0, c: 18.8, fat: 55.5, f: 10.4 },
  { id: 'n32', cat: 'Nüsse & Öle', name: 'Ketchup', kcal: 101, p: 1.2, c: 24.0, fat: 0.2, f: 0.5 },
  { id: 'n33', cat: 'Nüsse & Öle', name: 'Mayonnaise (80%)', kcal: 680, p: 1.0, c: 1.5, fat: 75.0, f: 0 },
  { id: 'n34', cat: 'Nüsse & Öle', name: 'Senf (mittelscharf)', kcal: 84, p: 4.4, c: 6.0, fat: 4.5, f: 3.5 },
  { id: 'n35', cat: 'Nüsse & Öle', name: 'Pesto Genovese', kcal: 420, p: 4.5, c: 6.0, fat: 42.0, f: 2.0 },
  { id: 'n36', cat: 'Nüsse & Öle', name: 'Sojasauce', kcal: 53, p: 8.1, c: 4.9, fat: 0.6, f: 0.8 },
  { id: 'n37', cat: 'Nüsse & Öle', name: 'Ahornsirup', kcal: 260, p: 0, c: 67.0, fat: 0.1, f: 0 },

  // =========================================================
  // GETRÄNKE (21 Einträge)
  // =========================================================
  { id: 'n9', cat: 'Getränke', name: 'Kaffee mit Milch (1,5%)', kcal: 18, p: 1.2, c: 1.8, fat: 0.5, f: 0 },
  { id: 'n10', cat: 'Getränke', name: 'Cappuccino / Latte Macchiato', kcal: 42, p: 2.3, c: 3.6, fat: 2.0, f: 0 },
  { id: 'n11', cat: 'Getränke', name: 'Orangensaft / Apfelsaft', kcal: 45, p: 0.7, c: 10.4, fat: 0.1, f: 0.2 },
  { id: 'n12', cat: 'Getränke', name: 'Cola / Limonade', kcal: 42, p: 0, c: 10.6, fat: 0, f: 0 },
  { id: 'n13', cat: 'Getränke', name: 'Cola Zero / Wasser', kcal: 0, p: 0, c: 0, fat: 0, f: 0 },
  { id: 'n14', cat: 'Getränke', name: 'Bier (Pils / Weizen)', kcal: 43, p: 0.5, c: 3.5, fat: 0, f: 0 },
  { id: 'g1', cat: 'Getränke', name: 'Espresso / Schwarzer Kaffee', kcal: 2, p: 0.1, c: 0, fat: 0, f: 0 },
  { id: 'g2', cat: 'Getränke', name: 'Grüner / Schwarzer Tee', kcal: 1, p: 0, c: 0.2, fat: 0, f: 0 },
  { id: 'g3', cat: 'Getränke', name: 'Matcha Latte (Haferdrink)', kcal: 48, p: 1.1, c: 6.8, fat: 1.6, f: 0.7 },
  { id: 'g4', cat: 'Getränke', name: 'Eistee (gezuckert)', kcal: 29, p: 0, c: 7.0, fat: 0, f: 0 },
  { id: 'g5', cat: 'Getränke', name: 'Eistee Zero', kcal: 1, p: 0, c: 0.2, fat: 0, f: 0 },
  { id: 'g6', cat: 'Getränke', name: 'Apfelschorle', kcal: 26, p: 0.1, c: 6.2, fat: 0, f: 0 },
  { id: 'g7', cat: 'Getränke', name: 'Spezi / Cola-Mix', kcal: 39, p: 0, c: 9.7, fat: 0, f: 0 },
  { id: 'g8', cat: 'Getränke', name: 'Energy Drink', kcal: 45, p: 0, c: 11.0, fat: 0, f: 0 },
  { id: 'g9', cat: 'Getränke', name: 'Energy Drink Zero', kcal: 3, p: 0, c: 0.8, fat: 0, f: 0 },
  { id: 'g10', cat: 'Getränke', name: 'Iso-Sportgetränk', kcal: 24, p: 0, c: 5.8, fat: 0, f: 0 },
  { id: 'g11', cat: 'Getränke', name: 'Protein-Shake (fertig, Drink)', kcal: 62, p: 10.0, c: 4.5, fat: 0.4, f: 0.2 },
  { id: 'g12', cat: 'Getränke', name: 'Frucht-Smoothie', kcal: 54, p: 0.6, c: 12.5, fat: 0.2, f: 1.2 },
  { id: 'g13', cat: 'Getränke', name: 'Alkoholfreies Weizen', kcal: 25, p: 0.4, c: 5.6, fat: 0, f: 0 },
  { id: 'g14', cat: 'Getränke', name: 'Rotwein / Weißwein', kcal: 78, p: 0.1, c: 2.6, fat: 0, f: 0 },
  { id: 'g15', cat: 'Getränke', name: 'Kokoswasser', kcal: 19, p: 0.7, c: 3.7, fat: 0.2, f: 1.1 }
];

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

/**
 * Erkennt den Standard-Tracking-Modus einer Übung:
 * 'time' (Sekunden), 'bodyweight' (+Zusatzgewicht × Wdh), 'weight' (kg × Wdh).
 */
export function inferExerciseTrackingMode(exName = '') {
  const s = String(exName || '').toLowerCase();
  if (/plank|seitplank|laufband|stairmaster|treppensteiger|crosstrainer|elliptical|rudergerät|rowing|spinning|ergometer|assault bike|airbike|seilspringen|jump rope|skierg|hiit|sprint|schwimmen|yoga|pilates|dehnung|mobility|foam rolling|faszienrolle/.test(s)) {
    return 'time';
  }
  if (/klimmz|liegestütz|dips|crunch|beinheben|burpee|mountain climber|russian twist/.test(s)) {
    return 'bodyweight';
  }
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
