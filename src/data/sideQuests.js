// APEX LIFE — Kuratierte Side Quests, Lebenszeit-Äquivalente, Tipps & Tagesvorlagen
// Wird ausschließlich lazy über src/modules/lifeQuality.js geladen (0 Bytes im Main-Bundle).

export const QUEST_CATS = [
  { id: 'kreativ', label: 'Kreativ', emoji: '🎨', color: '#EC4899' },
  { id: 'wissen', label: 'Wissen', emoji: '📚', color: '#6366F1' },
  { id: 'sport', label: 'Sport', emoji: '🏃', color: '#10B981' },
  { id: 'kochen', label: 'Kochen', emoji: '🍳', color: '#F59E0B' },
  { id: 'sozial', label: 'Sozial', emoji: '💬', color: '#38BDF8' },
  { id: 'neu', label: 'Neues', emoji: '🧭', color: '#A855F7' },
  { id: 'achtsam', label: 'Achtsam', emoji: '🧘', color: '#14B8A6' },
  { id: 'ordnung', label: 'Ordnung', emoji: '🧹', color: '#64748B' }
];

export const QUEST_CAT_MAP = Object.fromEntries(QUEST_CATS.map((c) => [c.id, c]));

export const SIDE_QUESTS = [
  // KREATIV (16)
  { id: 'kr01', cat: 'kreativ', title: '3 Dinge skizzieren', desc: 'Skizziere 3 Gegenstände auf deinem Schreibtisch mit Stift – ohne Perfektionsdruck.', min: 15, emoji: '✏️', place: 'indoor', energy: 'low' },
  { id: 'kr02', cat: 'kreativ', title: 'Blau-Foto-Walk', desc: 'Geh kurz raus und fotografiere 5 Dinge, die dir in der Farbe Blau auffallen.', min: 30, emoji: '📸', place: 'outdoor', energy: 'mid' },
  { id: 'kr03', cat: 'kreativ', title: 'Einseitige Kurzgeschichte', desc: 'Schreib eine kurze Szene über einen ungewöhnlichen Montagmorgen.', min: 20, emoji: '📝', place: 'indoor', energy: 'low' },
  { id: 'kr04', cat: 'kreativ', title: 'Farbpalette malen', desc: 'Mal ein abstraktes Bild nur mit 3 Farben, die gerade zu deiner Stimmung passen.', min: 45, emoji: '🎨', place: 'indoor', energy: 'low' },
  { id: 'kr05', cat: 'kreativ', title: 'Playlist kuratieren', desc: 'Bau eine 10-Song-Playlist für einen perfekten Spaziergang oder eine Trainingssession.', min: 15, emoji: '🎧', place: 'any', energy: 'low' },
  { id: 'kr06', cat: 'kreativ', title: 'Origami lernen', desc: 'Falte einen Kranich oder eine Schachtel aus einem Blatt Papier.', min: 15, emoji: '🦢', place: 'indoor', energy: 'low' },
  { id: 'kr07', cat: 'kreativ', title: 'Vision-Board skizzieren', desc: 'Zeichne oder schreib 6 Dinge auf, die du in den nächsten 6 Monaten erleben willst.', min: 30, emoji: '🗂️', place: 'indoor', energy: 'low' },
  { id: 'kr08', cat: 'kreativ', title: 'Selbstporträt blind zeichnen', desc: 'Zeichne dich im Spiegel, ohne auf das Papier zu schauen – sorgt garantiert für Lacher.', min: 10, emoji: '🪞', place: 'indoor', energy: 'low' },
  { id: 'kr09', cat: 'kreativ', title: 'Song-Melodie summen', desc: 'Nimm eine kleine Melodie oder einen Beat per Sprachmemo auf und bau eine Idee aus.', min: 20, emoji: '🎵', place: 'indoor', energy: 'mid' },
  { id: 'kr10', cat: 'kreativ', title: 'Kalligrafie-Übung', desc: 'Schreib deinen Lieblingsquote in 5 verschiedenen Handschriften auf ein leeres Blatt.', min: 15, emoji: '✒️', place: 'indoor', energy: 'low' },
  { id: 'kr11', cat: 'kreativ', title: 'Kleine Fotoreihe', desc: 'Fotografiere Schatten, Muster oder Spiegelungen in deiner Umgebung – 10 starke Shots.', min: 45, emoji: '🌇', place: 'outdoor', energy: 'mid' },
  { id: 'kr12', cat: 'kreativ', title: 'Zimmer-Ecke umgestalten', desc: 'Ordne eine Ecke mit Büchern, Pflanzen oder Licht so an, dass sie dir mehr Ruhe gibt.', min: 30, emoji: '🪴', place: 'indoor', energy: 'mid' },
  { id: 'kr13', cat: 'kreativ', title: 'Brief an Zukunfts-Ich', desc: 'Schreib dir einen ehrlichen Brief, den du genau in einem Jahr wieder öffnest.', min: 30, emoji: '💌', place: 'indoor', energy: 'low' },
  { id: 'kr14', cat: 'kreativ', title: 'Aquarell- oder Sketch-Session', desc: 'Nimm dir eine volle Stunde für dein Kreativ-Projekt, Skizzenbuch oder Instrument.', min: 60, emoji: '🖌️', place: 'indoor', energy: 'low' },
  { id: 'kr15', cat: 'kreativ', title: 'Postkarte gestalten', desc: 'Mal oder kleb eine Postkarte selbst und schick sie bald an jemanden, der sich freut.', min: 45, emoji: '📮', place: 'indoor', energy: 'low' },
  { id: 'kr16', cat: 'kreativ', title: 'Kreativ-Deep-Dive', desc: 'Eine lange, ungestörte Session für Zeichnen, Schnitt, Musik oder Design.', min: 90, emoji: '✨', place: 'indoor', energy: 'mid' },

  // WISSEN (16)
  { id: 'wi01', cat: 'wissen', title: '10 Seiten lesen', desc: 'Nimm ein Buch zur Hand und lies 10 Seiten am Stück ohne Handy in Reichweite.', min: 15, emoji: '📖', place: 'any', energy: 'low' },
  { id: 'wi02', cat: 'wissen', title: '20 Seiten im Park', desc: 'Such dir eine Bank oder ein Café und lies 20 Seiten ganz in Ruhe.', min: 30, emoji: '🌳', place: 'outdoor', energy: 'low' },
  { id: 'wi03', cat: 'wissen', title: '15 neue Vokabeln', desc: 'Lerne 15 nützliche Wörter einer Sprache, die du irgendwann sprechen willst.', min: 15, emoji: '🗣️', place: 'any', energy: 'low' },
  { id: 'wi04', cat: 'wissen', title: 'Mini-Doku schauen', desc: 'Schau eine hochwertige Doku über Natur, Geschichte, Technik oder Architektur.', min: 45, emoji: '🎬', place: 'indoor', energy: 'low' },
  { id: 'wi05', cat: 'wissen', title: 'Wikipedia-Rabbithole bewusst', desc: 'Such dir ein Thema, von dem du wenig weißt, und fasse 5 spannende Fakten in Notizen zusammen.', min: 20, emoji: '🧠', place: 'indoor', energy: 'low' },
  { id: 'wi06', cat: 'wissen', title: 'Podcast ohne Multitasking', desc: 'Hör eine Folge eines klugen Podcasts und mach dir 3 Takeaway-Notizen.', min: 30, emoji: '🎙️', place: 'any', energy: 'low' },
  { id: 'wi07', cat: 'wissen', title: 'Buchkapitel + Notizen', desc: 'Lies ein ganzes Kapitel und schreib in 3 Sätzen auf, was hängen bleibt.', min: 45, emoji: '📚', place: 'any', energy: 'low' },
  { id: 'wi08', cat: 'wissen', title: 'Gedächtnis-Mini-Game', desc: 'Lerne die Hauptstädte eines Kontinents oder ein kurzes Gedicht auswendig.', min: 15, emoji: '🗺️', place: 'any', energy: 'low' },
  { id: 'wi09', cat: 'wissen', title: 'Finanz-Checkup', desc: 'Prüf deine letzten 30 Tage Ausgaben und entdecke 1 unnötiges Abo oder Sparpotenzial.', min: 30, emoji: '💶', place: 'indoor', energy: 'low' },
  { id: 'wi10', cat: 'wissen', title: 'Lese-Stunde', desc: '60 Minuten komplett ins Buch abtauchen – Tee oder Kaffee dazu, Flugmodus an.', min: 60, emoji: '☕', place: 'any', energy: 'low' },
  { id: 'wi11', cat: 'wissen', title: 'Online-Lektion abschließen', desc: 'Mach eine komplette Lektion in einem Kurs (Design, Code, Sprache, Ernährung).', min: 45, emoji: '💻', place: 'indoor', energy: 'mid' },
  { id: 'wi12', cat: 'wissen', title: 'Weltkarte erkunden', desc: 'Picke 3 Länder heraus, in denen du noch nie warst, und schau dir Kultur & Essen an.', min: 20, emoji: '🌍', place: 'indoor', energy: 'low' },
  { id: 'wi13', cat: 'wissen', title: '5-Minuten-Feynman', desc: 'Erklär dir ein kompliziertes Thema so einfach laut, als wäre es für einen 10-Jährigen.', min: 10, emoji: '💡', place: 'indoor', energy: 'low' },
  { id: 'wi14', cat: 'wissen', title: 'Artikel in Tiefe lesen', desc: 'Lies einen langen Essay oder Fachartikel komplett bis zum Ende – statt nur Headlines.', min: 15, emoji: '📰', place: 'any', energy: 'low' },
  { id: 'wi15', cat: 'wissen', title: 'Study-Sprint (Pomodoro)', desc: '60 Minuten konzentriert an einem Lernprojekt arbeiten – danach echte Pause.', min: 60, emoji: '🎯', place: 'indoor', energy: 'mid' },
  { id: 'wi16', cat: 'wissen', title: 'Deep-Reading-Session', desc: '90 Minuten für ein Buch, ein Seminar oder ein eigenes Wissensprojekt.', min: 90, emoji: '🦉', place: 'any', energy: 'low' },

  // SPORT (16)
  { id: 'sp01', cat: 'sport', title: '45-Min-Workout', desc: 'Starte dein nächstes Training direkt im Plan – Fokus, Musik, durchziehen.', min: 45, emoji: '🏋️', place: 'any', energy: 'high', link: 'workout' },
  { id: 'sp02', cat: 'sport', title: 'Mobility-Flow', desc: 'Schau dir 2–3 Mobilisations-Übungen an und lockere Hüfte, Schultern & Rücken.', min: 15, emoji: '🤸', place: 'indoor', energy: 'low', link: 'mobility' },
  { id: 'sp03', cat: 'sport', title: 'Zügiger Spaziergang', desc: 'Raus an die frische Luft, zügiges Tempo – Handy bleibt in der Tasche.', min: 30, emoji: '🚶', place: 'outdoor', energy: 'mid' },
  { id: 'sp04', cat: 'sport', title: '10 Min Dehnen', desc: 'Nacken, Brust, Hüftbeuger und Waden sanft öffnen – tut sofort gut.', min: 10, emoji: '🧘', place: 'indoor', energy: 'low', link: 'mobility' },
  { id: 'sp05', cat: 'sport', title: 'Mini-Home-Zirkel', desc: '3 Runden: Liegestütze, Kniebeugen, Plank & Hampelmänner nach eigenem Tempo.', min: 15, emoji: '🔥', place: 'indoor', energy: 'high' },
  { id: 'sp06', cat: 'sport', title: 'Lauf- oder Walk-Runde', desc: 'Eine lockere Runde draußen drehen – ob Joggen oder Power-Walk, Hauptsache Bewegung.', min: 30, emoji: '🏃', place: 'outdoor', energy: 'high' },
  { id: 'sp07', cat: 'sport', title: 'Treppen-Challenge', desc: '5 Minuten Treppen steigen in sauberem Tempo – kurzer, wacher Energie-Boost.', min: 5, emoji: '🪜', place: 'any', energy: 'high' },
  { id: 'sp08', cat: 'sport', title: 'Radtour durchs Viertel', desc: 'Fahr eine neue Strecke ab und entdecke eine Straße, die du noch nicht kennst.', min: 60, emoji: '🚴', place: 'outdoor', energy: 'high' },
  { id: 'sp09', cat: 'sport', title: 'Core & Haltung', desc: '15 Minuten Fokus auf Bauch, unteren Rücken und aufrechte Haltung.', min: 15, emoji: '💪', place: 'indoor', energy: 'mid' },
  { id: 'sp10', cat: 'sport', title: 'Full-Session im Gym', desc: '60 Minuten Training mit Aufwärmen, Hauptübungen & Cooldown.', min: 60, emoji: '⚡', place: 'any', energy: 'high', link: 'workout' },
  { id: 'sp11', cat: 'sport', title: 'Sonnenuntergangs-Walk', desc: 'Plane deinen Abendspaziergang genau zur goldenen Stunde.', min: 45, emoji: '🌅', place: 'outdoor', energy: 'mid' },
  { id: 'sp12', cat: 'sport', title: 'Handstand- oder Balance-Übung', desc: 'Spielerisch Gleichgewicht, Körperspannung und Fußgelenke trainieren.', min: 15, emoji: '⚖️', place: 'indoor', energy: 'mid' },
  { id: 'sp13', cat: 'sport', title: 'Seilspringen / Cardio-Pop', desc: '20 Minuten lockeres Cardio zu deiner Lieblingsmusik.', min: 20, emoji: '🎶', place: 'any', energy: 'high' },
  { id: 'sp14', cat: 'sport', title: 'Langer Natur-Walk', desc: 'Eine ausgiebige Runde im Wald, Park oder am Wasser zum Kopf-Freikriegen.', min: 60, emoji: '🌲', place: 'outdoor', energy: 'mid' },
  { id: 'sp15', cat: 'sport', title: 'Kleine Tanz-Pause', desc: 'Mach 2 Lieblingssongs laut an und beweg dich einfach frei – null Ernst, 100 % Laune.', min: 10, emoji: '🕺', place: 'indoor', energy: 'mid' },
  { id: 'sp16', cat: 'sport', title: 'Sport- & Outdoor-Session', desc: '90 Minuten für langes Training, Schwimmen, Bouldern oder eine Radtour.', min: 90, emoji: '🏔️', place: 'outdoor', energy: 'high', link: 'workout' },

  // KOCHEN (16)
  { id: 'ko01', cat: 'kochen', title: 'Neues Macro-Rezept kochen', desc: 'Such dir im Macro-Chef eine neue Idee passend zu deinen heutigen Zielen aus.', min: 45, emoji: '👨‍🍳', place: 'indoor', energy: 'mid', link: 'chef' },
  { id: 'ko02', cat: 'kochen', title: 'Frischer Smoothie / Bowl', desc: 'Mix dir eine proteinreiche Bowl oder einen Smoothie mit Obst & Nüssen.', min: 10, emoji: '🫐', place: 'indoor', energy: 'low' },
  { id: 'ko03', cat: 'kochen', title: 'Overnight Oats vorbereiten', desc: 'Bereite 2–3 Portionen fürs Frühstück vor – morgen früh sofort entspannt.', min: 15, emoji: '🥣', place: 'indoor', energy: 'low' },
  { id: 'ko04', cat: 'kochen', title: 'Meal-Prep für 2 Tage', desc: 'Koch Protein, Beilage und Gemüse auf Vorrat und teile alles sauber in Boxen auf.', min: 60, emoji: '🥡', place: 'indoor', energy: 'mid', link: 'chef' },
  { id: 'ko05', cat: 'kochen', title: 'Tee- oder Kaffee-Ritual', desc: 'Brüh dir ganz bewusst einen guten Kaffee oder losen Tee – ohne nebenbei zu scrollen.', min: 10, emoji: '🍵', place: 'indoor', energy: 'low' },
  { id: 'ko06', cat: 'kochen', title: 'Buntes Gemüse-Blech', desc: 'Schnippel buntes Saisongemüse mit Gewürzen & Olivenöl und röst es im Ofen.', min: 30, emoji: '🥕', place: 'indoor', energy: 'mid' },
  { id: 'ko07', cat: 'kochen', title: 'Selbstgemachtes Dressing', desc: 'Teste ein neues Dressing oder einen frischen Dip aus Joghurt, Zitrone & Kräutern.', min: 15, emoji: '🍋', place: 'indoor', energy: 'low' },
  { id: 'ko08', cat: 'kochen', title: 'Weltreise in der Küche', desc: 'Koch ein Gericht aus einer Landesküche, die du selten selbst machst (z. B. Thai, Levante).', min: 60, emoji: '🍜', place: 'indoor', energy: 'mid', link: 'chef' },
  { id: 'ko09', cat: 'kochen', title: 'Kleine Back-Session', desc: 'Back gesunde Bananen-Muffins, Haferkekse oder ein schnelles Dinkelbrot.', min: 45, emoji: '🧁', place: 'indoor', energy: 'mid' },
  { id: 'ko10', cat: 'kochen', title: 'Gewürz-Check & Einkauf', desc: 'Check Vorratskammer & Kühlschrank und stell eine clevere Liste zusammen.', min: 15, emoji: '🧂', place: 'indoor', energy: 'low' },
  { id: 'ko11', cat: 'kochen', title: 'Proteinsnack bauen', desc: 'Bastel dir selbst Energiebällchen, Joghurt-Crunch oder einen herzhaften Snack.', min: 20, emoji: '🥜', place: 'indoor', energy: 'low' },
  { id: 'ko12', cat: 'kochen', title: 'Ohne Rezept kochen', desc: 'Nimm 4 Zutaten aus dem Kühlschrank und kreiere daraus spontan etwas Leckeres.', min: 30, emoji: '🍳', place: 'indoor', energy: 'mid' },
  { id: 'ko13', cat: 'kochen', title: 'Große Suppe oder Curry', desc: 'Ein großer Topf voller Geschmack – wärmt heute und rettet dir zwei weitere Tage.', min: 60, emoji: '🍲', place: 'indoor', energy: 'mid' },
  { id: 'ko14', cat: 'kochen', title: 'Wasser-Infusion ansetzen', desc: 'Bereite eine Karaffe Wasser mit Zitrone, Gurke, Minze oder Beeren vor.', min: 5, emoji: '💧', place: 'indoor', energy: 'low' },
  { id: 'ko15', cat: 'kochen', title: 'Markt- oder Supermarkt-Tour', desc: 'Geh in Ruhe frische Zutaten einkaufen und nimm 1 Obst/Gemüse mit, das du noch nie hattest.', min: 45, emoji: '🧺', place: 'outdoor', energy: 'mid' },
  { id: 'ko16', cat: 'kochen', title: 'Koch-Event zu Hause', desc: 'Mach Musik an und koch ein komplettes 2-Gänge-Menü ganz für dich oder Gäste.', min: 90, emoji: '🍽️', place: 'indoor', energy: 'mid', link: 'chef' },

  // SOZIAL (16)
  { id: 'so01', cat: 'sozial', title: 'Ehrlicher Anruf', desc: 'Ruf jemanden an, mit dem du lange nicht gesprochen hast – echte Stimme statt Text.', min: 20, emoji: '📞', place: 'any', energy: 'mid' },
  { id: 'so02', cat: 'sozial', title: 'Kaffee-Date planen', desc: 'Schlag jemandem konkret einen Tag & Uhrzeit für Kaffee oder einen Spaziergang vor.', min: 10, emoji: '☕', place: 'any', energy: 'low' },
  { id: 'so03', cat: 'sozial', title: 'Sprachnachricht mit Herz', desc: 'Schick einem guten Freund eine ehrliche Nachricht, wofür du ihn schätzt.', min: 5, emoji: '💛', place: 'any', energy: 'low' },
  { id: 'so04', cat: 'sozial', title: 'Spaziergang zu zweit', desc: 'Verabrede dich auf eine gemeinsame Runde draußen – Handy auf lautlos.', min: 45, emoji: '🚶‍♂️', place: 'outdoor', energy: 'mid' },
  { id: 'so05', cat: 'sozial', title: 'Familien-Check-in', desc: 'Frag Eltern, Geschwister oder Großeltern, wie ihre Woche wirklich war.', min: 15, emoji: '🏡', place: 'any', energy: 'low' },
  { id: 'so06', cat: 'sozial', title: 'Kompliment verschenken', desc: 'Mach heute jemandem (online oder offline) ein konkretes, ernst gemeintes Kompliment.', min: 5, emoji: '🌟', place: 'any', energy: 'low' },
  { id: 'so07', cat: 'sozial', title: 'Spieleabend vorbereiten', desc: 'Schnapp dir Karten oder ein Brettspiel und trommle 1–3 Leute zusammen.', min: 60, emoji: '🎲', place: 'indoor', energy: 'mid' },
  { id: 'so08', cat: 'sozial', title: 'Zusammen kochen', desc: 'Lad jemanden ein und probiert gemeinsam ein neues Gericht aus.', min: 60, emoji: '🍝', place: 'indoor', energy: 'mid', link: 'chef' },
  { id: 'so09', cat: 'sozial', title: 'Längere Nachricht beantworten', desc: 'Nimm dir Zeit für eine Unterhaltung, die du seit Tagen vor dir herschiebst.', min: 15, emoji: '💬', place: 'any', energy: 'low' },
  { id: 'so10', cat: 'sozial', title: 'Trainingspartner einladen', desc: 'Frag jemanden, ob er beim nächsten Workout oder Lauf mitkommt.', min: 10, emoji: '🤝', place: 'any', energy: 'low', link: 'workout' },
  { id: 'so11', cat: 'sozial', title: 'Altes Foto teilen', desc: 'Such ein schönes gemeinsames Foto raus und schick es der Person dazu.', min: 10, emoji: '📷', place: 'any', energy: 'low' },
  { id: 'so12', cat: 'sozial', title: 'Kleine Freude besorgen', desc: 'Bring jemandem spontan einen Kaffee, ein Gebäck oder eine Blume vorbei.', min: 30, emoji: '🌻', place: 'outdoor', energy: 'mid' },
  { id: 'so13', cat: 'sozial', title: 'Treffen im Café / Park', desc: 'Eine entspannte Stunde offline reden, lachen und zuhören.', min: 60, emoji: '🪑', place: 'outdoor', energy: 'mid' },
  { id: 'so14', cat: 'sozial', title: 'Gute Empfehlung schicken', desc: 'Teile ein Buch, einen Song oder ein Rezept mit jemandem, zu dem es perfekt passt.', min: 10, emoji: '🎁', place: 'any', energy: 'low' },
  { id: 'so15', cat: 'sozial', title: 'Aktives Zuhör-Gespräch', desc: 'Führ ein 30-Minuten-Gespräch ohne einmal aufs Handy zu schauen.', min: 30, emoji: '👂', place: 'any', energy: 'low' },
  { id: 'so16', cat: 'sozial', title: 'Mini-Ausflug mit Freunden', desc: 'Unternehmt etwas Neues: Museum, Café in einem anderen Viertel oder Aussichtspunkt.', min: 90, emoji: '🚆', place: 'outdoor', energy: 'mid' },

  // NEUES (16)
  { id: 'ne01', cat: 'neu', title: 'Fremdes Café testen', desc: 'Geh in ein Café oder zu einer Bäckerei, in der du noch nie warst.', min: 45, emoji: '🥐', place: 'outdoor', energy: 'mid' },
  { id: 'ne02', cat: 'neu', title: 'Neue Route gehen', desc: 'Nimm heute einen Weg, den du sonst nie nimmst, und halte nach Details Ausschau.', min: 30, emoji: '🧭', place: 'outdoor', energy: 'mid' },
  { id: 'ne03', cat: 'neu', title: 'Mikro-Abenteuer: Aussicht', desc: 'Such dir den höchsten Punkt oder besten Blick in deiner Nähe und schau kurz über die Stadt.', min: 45, emoji: '🔭', place: 'outdoor', energy: 'mid' },
  { id: 'ne04', cat: 'neu', title: 'Neues Musik-Genre', desc: 'Hör 20 Minuten lang ein Genre, das du normalerweise nie anmachst (Jazz, Bossa, Klassik…).', min: 20, emoji: '🎷', place: 'any', energy: 'low' },
  { id: 'ne05', cat: 'neu', title: 'Buchhandlung / Bibliothek', desc: 'Schlender durch die Regale und lass dich von einem Buch abseits deiner Komfortzone finden.', min: 45, emoji: '📕', place: 'outdoor', energy: 'low' },
  { id: 'ne06', cat: 'neu', title: 'Linke-Hand-Challenge', desc: 'Erledige 10 Minuten Alltagsdinge (Zähneputzen, Schreiben, Trinken) mit der anderen Hand.', min: 10, emoji: '✋', place: 'indoor', energy: 'low' },
  { id: 'ne07', cat: 'neu', title: 'Wochenend-Highlight planen', desc: 'Such ein Event, Konzert, Flohmarkt oder eine Ausstellung für die nächsten 14 Tage raus.', min: 15, emoji: '🎟️', place: 'any', energy: 'low' },
  { id: 'ne08', cat: 'neu', title: 'Neue App-freie Gewohnheit', desc: 'Teste heute eine kleine neue Routine (z. B. erst Wasser, dann Handy).', min: 15, emoji: '🔄', place: 'any', energy: 'low' },
  { id: 'ne09', cat: 'neu', title: 'Solo-Ausflug', desc: 'Geh allein in ein Museum, Kino oder zum Essen – überraschend befreiend.', min: 60, emoji: '🏛️', place: 'outdoor', energy: 'mid' },
  { id: 'ne10', cat: 'neu', title: 'Neuen Skill antesten', desc: 'Probier die ersten 30 Minuten von etwas völlig Neuem (Jonglieren, Schach, Häkeln, Code).', min: 30, emoji: '🧩', place: 'indoor', energy: 'mid' },
  { id: 'ne11', cat: 'neu', title: 'Sonnenauf- oder -untergang', desc: 'Beobachte den Himmel für 15 Minuten einfach ganz ohne Kamera.', min: 15, emoji: '🌤️', place: 'outdoor', energy: 'low' },
  { id: 'ne12', cat: 'neu', title: 'Bucket-List aktualisieren', desc: 'Schreib 10 Dinge auf, die du in deinem Leben unbedingt einmal ausprobieren willst.', min: 20, emoji: '🗒️', place: 'any', energy: 'low' },
  { id: 'ne13', cat: 'neu', title: 'Street-Food oder Laden neu', desc: 'Probier ein Gericht oder einen kleinen Laden in einem Nachbarviertel.', min: 45, emoji: '🌮', place: 'outdoor', energy: 'mid' },
  { id: 'ne14', cat: 'neu', title: 'Flohmarkt- / Vintage-Stöbern', desc: 'Schau dich nach Schätzen oder Inspirationen um – einfach nur bummeln.', min: 60, emoji: '🕰️', place: 'outdoor', energy: 'mid' },
  { id: 'ne15', cat: 'neu', title: 'Sterne oder Wolken schauen', desc: 'Leg dich für 10 Minuten hin und schau einfach hoch – null Ziel, pure Pause.', min: 10, emoji: '✨', place: 'outdoor', energy: 'low' },
  { id: 'ne16', cat: 'neu', title: 'Halbtags-Entdeckung', desc: 'Nimm dir 90 Minuten für einen Stadtteil, einen Park oder ein Hobby, das du schon lange aufschiebst.', min: 90, emoji: '🚀', place: 'outdoor', energy: 'mid' },

  // ACHTSAM (16)
  { id: 'ac01', cat: 'achtsam', title: '10 Min Atemübung', desc: 'Box Breathing: 4 Sek. einatmen, 4 halten, 4 ausatmen, 4 halten – ruhiger Kopf sofort.', min: 10, emoji: '🌬️', place: 'any', energy: 'low' },
  { id: 'ac02', cat: 'achtsam', title: '5-Minuten-Reset', desc: 'Schließ die Augen, locker Schultern & Kiefer und atme 10 tiefe Züge.', min: 5, emoji: '😌', place: 'any', energy: 'low' },
  { id: 'ac03', cat: 'achtsam', title: 'Dankbarkeits-Notiz', desc: 'Schreib 3 kleine Dinge auf, die heute oder gestern gut gelaufen sind.', min: 10, emoji: '📓', place: 'indoor', energy: 'low' },
  { id: 'ac04', cat: 'achtsam', title: 'Geführte Meditation', desc: '15 Minuten ruhig sitzen und Gedanken einfach vorbeiziehen lassen.', min: 15, emoji: '🧘', place: 'indoor', energy: 'low' },
  { id: 'ac05', cat: 'achtsam', title: 'Brain Dump auf Papier', desc: 'Alles, was im Kopf herumschwirrt, ungefiltert auf ein Blatt schreiben.', min: 15, emoji: '📝', place: 'indoor', energy: 'low' },
  { id: 'ac06', cat: 'achtsam', title: 'Digital-Sunset-Stunde', desc: 'Eine Stunde vor dem Schlafen: Handy in den Flugmodus, warmes Licht & Ruhe.', min: 60, emoji: '🌙', place: 'indoor', energy: 'low' },
  { id: 'ac07', cat: 'achtsam', title: 'Power-Nap', desc: '20 Minuten Augen zu (mit Wecker) – danach startest du spürbar frischer.', min: 20, emoji: '😴', place: 'indoor', energy: 'low' },
  { id: 'ac08', cat: 'achtsam', title: 'Body-Scan im Liegen', desc: 'Geh gedanklich von den Zehen bis zur Stirn und lass jede Spannung los.', min: 15, emoji: '🫧', place: 'indoor', energy: 'low' },
  { id: 'ac09', cat: 'achtsam', title: 'Warmes Bad / Wechseldusche', desc: 'Bewusstes Reset-Ritual für Körper und Nervensystem.', min: 30, emoji: '🚿', place: 'indoor', energy: 'low' },
  { id: 'ac10', cat: 'achtsam', title: 'Journaling-Check-in', desc: 'Was gibt mir gerade Energie? Was zieht sie mir? 20 Minuten ehrlich reflektieren.', min: 20, emoji: '🪞', place: 'indoor', energy: 'low' },
  { id: 'ac11', cat: 'achtsam', title: 'Ohne-Input-Spaziergang', desc: '30 Minuten raus ohne Podcast, Musik oder Handy – nur deine eigenen Gedanken.', min: 30, emoji: '🍃', place: 'outdoor', energy: 'low' },
  { id: 'ac12', cat: 'achtsam', title: 'Abend-Wind-down', desc: '30 Minuten aufräumen, Tee trinken, morgen planen – sanft in die Nacht.', min: 30, emoji: '🕯️', place: 'indoor', energy: 'low' },
  { id: 'ac13', cat: 'achtsam', title: 'Progressive Muskelentspannung', desc: 'Muskelgruppen kurz anspannen und bewusst wieder fallen lassen.', min: 15, emoji: '🌿', place: 'indoor', energy: 'low' },
  { id: 'ac14', cat: 'achtsam', title: 'Bewusst essen', desc: 'Eine Mahlzeit komplett ohne Bildschirm genießen – schmecken, langsam kauen.', min: 20, emoji: '🥗', place: 'indoor', energy: 'low' },
  { id: 'ac15', cat: 'achtsam', title: 'Analog-Stunde', desc: '60 Minuten ganz ohne Display: lesen, zeichnen, Musik hören oder auf dem Balkon sitzen.', min: 60, emoji: '☀️', place: 'any', energy: 'low' },
  { id: 'ac16', cat: 'achtsam', title: 'Wochen-Rückblick in Ruhe', desc: 'Schau dir an, was dich diese Woche stolz gemacht hat und worauf du nächste Lust hast.', min: 45, emoji: '🌅', place: 'indoor', energy: 'low' },

  // ORDNUNG (16)
  { id: 'or01', cat: 'ordnung', title: 'Eine Schublade entrümpeln', desc: 'Alles raus, kurz abwischen, nur behalten, was du wirklich brauchst.', min: 15, emoji: '🗄️', place: 'indoor', energy: 'mid' },
  { id: 'or02', cat: 'ordnung', title: 'Schreibtisch-Reset', desc: 'Leerräumen, abwischen, Kabel ordnen – klarer Tisch, klarer Kopf.', min: 15, emoji: '🖥️', place: 'indoor', energy: 'mid' },
  { id: 'or03', cat: 'ordnung', title: '5-Minuten-Blitz-Ordnen', desc: 'Timer an und 5 Minuten alles wegräumen, was nicht an seinem Platz liegt.', min: 5, emoji: '⚡', place: 'indoor', energy: 'mid' },
  { id: 'or04', cat: 'ordnung', title: 'Inbox auf Zero', desc: '30 Minuten E-Mails abarbeiten, Newsletter abbestellen, Kopf frei machen.', min: 30, emoji: '📧', place: 'indoor', energy: 'low' },
  { id: 'or05', cat: 'ordnung', title: 'Wäsche komplett fertig', desc: 'Waschen starten oder alles Zusammengelegte direkt in den Schrank räumen.', min: 30, emoji: '👕', place: 'indoor', energy: 'mid' },
  { id: 'or06', cat: 'ordnung', title: 'Kleiderschrank ausmisten', desc: 'Sortier 5–10 Teile aus, die du ein Jahr nicht getragen hast – zum Spenden oder Verkaufen.', min: 45, emoji: '🧥', place: 'indoor', energy: 'mid' },
  { id: 'or07', cat: 'ordnung', title: 'Kühlschrank auffrischen', desc: 'Check Ablaufdaten, wisch 2 Fächer aus und ordne alles übersichtlich an.', min: 20, emoji: '🧊', place: 'indoor', energy: 'mid' },
  { id: 'or08', cat: 'ordnung', title: 'Sporttasche packen', desc: 'Richte Kleidung, Schuhe & Flasche für dein nächstes Training schon fertig her.', min: 10, emoji: '🎒', place: 'indoor', energy: 'low' },
  { id: 'or09', cat: 'ordnung', title: 'Fotos ausmisten', desc: 'Lösch Screenshots und doppelte Bilder der letzten Monate – schafft Luft & Speicher.', min: 15, emoji: '🗂️', place: 'indoor', energy: 'low' },
  { id: 'or10', cat: 'ordnung', title: 'Pflanzen pflegen', desc: 'Gießen, trockene Blätter abzupfen und ihnen vielleicht etwas mehr Licht geben.', min: 15, emoji: '🌿', place: 'indoor', energy: 'low' },
  { id: 'or11', cat: 'ordnung', title: 'Wochenplan schreiben', desc: 'Schreib deine 3 wichtigsten Prioritäten für die Woche auf – entspannt sofort.', min: 15, emoji: '📅', place: 'indoor', energy: 'low' },
  { id: 'or12', cat: 'ordnung', title: 'Küche strahlen lassen', desc: 'Spüle frei, Arbeitsplatte abwischen, Müll raus – startet morgen wie ein Hotel.', min: 20, emoji: '✨', place: 'indoor', energy: 'mid' },
  { id: 'or13', cat: 'ordnung', title: 'Wohnungs-Reset (1 Raum)', desc: 'Saugen, wischen, Oberflächen frei – 45 Minuten, riesiger Effekt.', min: 45, emoji: '🧹', place: 'indoor', energy: 'mid' },
  { id: 'or14', cat: 'ordnung', title: 'Digitales Aufräumen', desc: 'Home-Screen entschlacken, unnötige Mitteilungen stumm schalten, Desktop ordnen.', min: 30, emoji: '📱', place: 'indoor', energy: 'low' },
  { id: 'or15', cat: 'ordnung', title: 'Papierkram erledigen', desc: 'Offene Briefe, Rechnungen oder Überweisungen endlich abhaken.', min: 45, emoji: '📄', place: 'indoor', energy: 'low' },
  { id: 'or16', cat: 'ordnung', title: 'Großes Zuhause-Upgrade', desc: '60 Minuten für einen Bereich, der dich schon lange nervt – danach pure Zufriedenheit.', min: 60, emoji: '🏠', place: 'indoor', energy: 'mid' }
];

export const LIFE_TIPS = [
  'Tipp: Vielleicht hilft es, das Handy beim Essen in einen anderen Raum zu legen.',
  'Tipp: Social Media macht mehr Spaß, wenn du dir vor dem Öffnen kurz überlegst, warum du gerade reinschaust.',
  'Tipp: Ein kleiner Graustufen-Filter abends kann den Bildschirm spürbar weniger reizend machen.',
  'Tipp: Probier mal, die ersten 15 Minuten nach dem Aufwachen erst Licht und Wasser zu gönnen.',
  'Tipp: Wenn du merkst, dass du aus Langeweile scrollst, starte einfach eine 10-Minuten-Side-Quest.',
  'Tipp: Push-Mitteilungen von Entertainment-Apps auszuschalten, spart oft mehr Ruhe als jedes strikte Verbot.',
  'Tipp: Chats und News sind wertvoll – du kannst sie bewusst bündeln, statt sie über den Tag zu verteilen.',
  'Tipp: Ein Buch auf dem Nachttisch statt des Handys macht das Einschlafen häufig entspannter.',
  'Tipp: Kurze Wartezeiten im Zug oder in der Schlange eignen sich super zum einfach nur Beobachten oder Atmen.',
  'Tipp: Vielleicht tut es gut, Apps, die du nur ab und zu brauchst, in einen zweiten Ordner zu legen.',
  'Tipp: Ein geplantes Freizeit-Fenster am Abend nimmt den Druck, dir zwischendurch schnell Ablenkung zu holen.',
  'Tipp: Nach einem anstrengenden Tag ist Scrollen völlig menschlich – ein kleiner Spaziergang lädt aber oft besser auf.',
  'Tipp: Wenn du ein Reel oder Video wirklich feierst, speicher es und schau dir später nur deine Favoriten an.',
  'Tipp: Probier mal, den Sonntagmorgen eine Stunde länger handyfrei zu lassen.',
  'Tipp: Ein analoger Wecker im Schlafzimmer macht es leichter, das Handy draußen zu laden.',
  'Tipp: Setz dir lieber ein freundliches Tagesziel als ein starres Verbot – Beständigkeit schlägt Perfektion.',
  'Tipp: Eine kurze Notiz am Abend („Was hat mir heute gutgetan?“) verschiebt den Fokus auf das Echte.',
  'Tipp: Wenn dich ein Thema interessiert, lies lieber einen guten Artikel oder hör eine Podcast-Folge statt 20 Clips.',
  'Tipp: Gemeinsame Zeit wirkt doppelt so stark, wenn das Handy einfach umgedreht in der Tasche bleibt.',
  'Tipp: Jeder bewusste Check-in ist schon ein Gewinn – egal, wie hoch die Zahl heute war.'
];

export const EQUIVALENTS = [
  { id: 'books', label: 'Bücher', emoji: '📖', hoursPerUnit: 6, mode: 'count' },
  { id: 'workouts', label: 'Workouts', emoji: '🏋️', hoursPerUnit: 1, mode: 'count' },
  { id: 'meals', label: 'neue Gerichte', emoji: '🍳', hoursPerUnit: 0.75, mode: 'count' },
  { id: 'language', label: 'Sprache bis B1', emoji: '🗣️', hoursPerUnit: 400, mode: 'pct' },
  { id: 'walk', label: 'km spazieren', emoji: '🚶', hoursPerUnit: 0.2, mode: 'count' },
  { id: 'instrument', label: 'Instrument-Basics', emoji: '🎸', hoursPerUnit: 100, mode: 'pct' },
  { id: 'days', label: 'wache Tage', emoji: '☀️', hoursPerUnit: 16, mode: 'count' }
];

export const DAY_TEMPLATES = {
  workday: {
    id: 'workday',
    label: 'Arbeit + Gym',
    emoji: '💼',
    blocks: [
      { start: '07:00', dur: 30, title: 'Morgenroutine', emoji: '☀️', kind: 'routine' },
      { start: '08:00', dur: 240, title: 'Arbeit / Uni', emoji: '💻', kind: 'focus' },
      { start: '12:00', dur: 45, title: 'Mittagspause', emoji: '🥗', kind: 'routine' },
      { start: '12:45', dur: 225, title: 'Fokus-Block', emoji: '🎯', kind: 'focus' },
      { start: '17:30', dur: 75, title: 'Training', emoji: '🏋️', kind: 'sport' },
      { start: '19:00', dur: 45, title: 'Abendessen', emoji: '🍳', kind: 'routine' },
      { start: '21:30', dur: 60, title: 'Wind-down handyfrei', emoji: '🌙', kind: 'evening' }
    ]
  },
  uni: {
    id: 'uni',
    label: 'Uni-Tag',
    emoji: '🎓',
    blocks: [
      { start: '07:30', dur: 30, title: 'Start & Frühstück', emoji: '☕', kind: 'routine' },
      { start: '09:00', dur: 120, title: 'Vorlesung / Seminar', emoji: '📚', kind: 'focus' },
      { start: '12:00', dur: 60, title: 'Mensa & frische Luft', emoji: '🌿', kind: 'routine' },
      { start: '14:00', dur: 120, title: 'Lernblock', emoji: '🧠', kind: 'focus' },
      { start: '17:00', dur: 60, title: 'Sport / Walk', emoji: '🏃', kind: 'sport' },
      { start: '19:00', dur: 45, title: 'Kochen', emoji: '🍳', kind: 'routine' },
      { start: '22:00', dur: 45, title: 'Lesen & Runterfahren', emoji: '📖', kind: 'evening' }
    ]
  },
  free: {
    id: 'free',
    label: 'Freier Tag',
    emoji: '🌿',
    blocks: [
      { start: '08:30', dur: 45, title: 'Langsamer Morgen', emoji: '☀️', kind: 'routine' },
      { start: '10:30', dur: 60, title: 'Bewegung draußen', emoji: '🌳', kind: 'sport' },
      { start: '13:00', dur: 60, title: 'Schön kochen & essen', emoji: '🍳', kind: 'routine' },
      { start: '16:00', dur: 90, title: 'Hobby / Kreativzeit', emoji: '🎨', kind: 'free' },
      { start: '21:30', dur: 60, title: 'Analog-Abend', emoji: '🌙', kind: 'evening' }
    ]
  },
  sprint: {
    id: 'sprint',
    label: 'Produktiv-Sprint',
    emoji: '⚡',
    blocks: [
      { start: '07:00', dur: 30, title: 'Reset & Kaffee', emoji: '☕', kind: 'routine' },
      { start: '07:45', dur: 120, title: 'Deep Work 1', emoji: '🔥', kind: 'focus' },
      { start: '10:15', dur: 120, title: 'Deep Work 2', emoji: '🎯', kind: 'focus' },
      { start: '12:30', dur: 60, title: 'Mittag & Walk', emoji: '🚶', kind: 'routine' },
      { start: '14:00', dur: 90, title: 'Admin & Mails', emoji: '📧', kind: 'focus' },
      { start: '16:30', dur: 60, title: 'Training', emoji: '🏋️', kind: 'sport' },
      { start: '21:30', dur: 60, title: 'Wind-down handyfrei', emoji: '🌙', kind: 'evening' }
    ]
  }
};
