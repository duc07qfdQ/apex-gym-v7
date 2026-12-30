import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'models/muscles.glb', 'models/ATTRIBUTION.md'],
      manifest: {
        id: './',
        start_url: './',
        scope: './',
        name: 'APEX LIFE — Fitness, Fokus & Lebenszeit',
        short_name: 'APEX LIFE',
        description: 'Life-Quality-App: Training, Ernährung, 3D-Muskelanalyse, Social-Media-Bewusstsein, Side Quests & Tagesplaner',
        theme_color: '#0F0B1E',
        background_color: '#09090B',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'de',
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          },
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any'
          }
        ],
        shortcuts: [
          {
            name: 'Workout starten',
            short_name: 'Workout',
            url: './?shortcut=workout',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
          },
          {
            name: 'Mahlzeit loggen',
            short_name: 'Food',
            url: './?shortcut=food',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
          },
          {
            name: 'Essensideen (Macro-Chef)',
            short_name: 'Rezepte',
            url: './?shortcut=chef',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
          },
          {
            name: '3D Muskel-Heatmap',
            short_name: '3D Scan',
            url: './?shortcut=3d',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
          },
          {
            name: 'Side Quest',
            short_name: 'Quest',
            url: './?shortcut=life',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
          },
          {
            name: 'Mir ist langweilig',
            short_name: 'Langeweile',
            url: './?shortcut=bored',
            icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,glb}'],
        runtimeCaching: [],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024
      }
    })
  ],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          'html5-qrcode': ['html5-qrcode'],
          supabase: ['@supabase/supabase-js']
        }
      }
    }
  }
});
