# APEX LIFE — Modular Offline-First Life-Quality PWA (v18)

All-in-One Life-Quality-, Fitness-, Trainings-, Ernährungs-, Social- & **echte medizinische 3D-Muskel-Heatmap-App** mit **Social-Media-Bewusstsein, Side-Quest-Engine & Smart-Tagesplaner**, gebaut mit **Vite**, **Tailwind CSS v4**, **Three.js**, **BodyParts3D GLB**, **Lucide**, **html5-qrcode**, **Supabase** (optional) und **vite-plugin-pwa**.

## Schnellstart

```bash
npm install
npm run dev
```

Produktions-Build & lokale Vorschau (inkl. Service Worker & Offline-Precache):

```bash
npm run build
npm run preview
```

## Highlights in v6

- **60-Sekunden-Onboarding:** Persönlicher 3-Schritte-Assistent für Name, `♂`/`♀` (synchronisiert 3D-Modell), Ziel, Körperdaten, Trainingstage und automatisches Starter-Workout + Makroziele.
- **Trainings-Analytics & Spezial-Modi:** Umschaltbarer Modus pro Übung (`🏋️ Gewicht`, `🤸 Bodyweight`, `⏱️ Zeit/Sek.`), **1-Klick Warmup-Generator** (`50% / 70% / 85%`), **Pausenzeit pro Übung** mit **3-2-1 Countdown-Beep**, **12-Wochen-Trainingskalender-Heatmap** und **Push/Pull-Muskelbalance**.
- **Ernährung auf Yazio-Niveau:** **Natürliche Portionen** (*1 Banane, 1 Scoop Whey, 1 EL Öl, 1 Ei, 1 Scheibe Brot*), **Lieblings-Mahlzeiten** (1-Klick-Re-Log), KI-Foto-Scanner, Carb Cycling und nach Supermarkt-Gängen gruppierte Einkaufsliste.
- **Share-Cards, Quests & Exports:** **PNG-Workout-Share-Card (1080×1350)** zum Teilen auf WhatsApp/Instagram, **Tages- & Wochen-Quests + XP/Level-System** (belohnt mit `🥤` Shakes für IRON RUSH), sowie **CSV-** & **PDF-Druckexport**.
- **Erinnerungen & App-Store-Prep:** Browser-Benachrichtigungen für Wasser, Kreatin, Fasten-Ende & Streak-Schutz sowie fertige **Capacitor**-Config (`capacitor.config.json`).
- **Echte medizinische 3D-Anatomie:** Offline gebündeltes **BodyParts3D**-GLB (177 Muskeln & Sehnen, `♂`/`♀`, `CC BY-SA 2.1 JP`).

## Native iOS-/Android-App (Capacitor)

```bash
npm install @capacitor/core @capacitor/cli
npx cap add android
npx cap add ios
npm run build
npx cap sync
npx cap open android   # oder ios
```

Über Capacitor lassen sich anschließend native Plugins wie `@capacitor/local-notifications` oder Health-Connect-/Apple-Health-Brücken anbinden.

## HTTPS-Deployment

- **GitHub Pages:** `.github/workflows/deploy.yml`
- **Vercel:** `vercel.json`
- **Netlify:** `netlify.toml`

## 3D-Modell-Lizenz

`public/models/muscles.glb` basiert auf **BodyParts3D, © The Database Center for Life Science**, lizenziert unter **CC BY-SA 2.1 JP** (Details in `public/models/ATTRIBUTION.md`).
