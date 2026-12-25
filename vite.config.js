import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'models/muscles.glb', 'models/ATTRIBUTION.md'],
      manifest: {
        name: 'APEX GYM — Complete Master Edition',
        short_name: 'APEX GYM',
        description: 'All-in-One Fitness-, Trainings-, Ernährungs- & 3D-Muskel-Heatmap-App',
        theme_color: '#0F0B1E',
        background_color: '#09090B',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'de',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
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
