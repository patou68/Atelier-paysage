import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import paquet from './package.json' with { type: 'json' }

export default defineConfig({
  // Chemins relatifs : l'application fonctionne à la racine d'un domaine comme dans un sous-dossier.
  base: './',
  define: { __VERSION__: JSON.stringify(paquet.version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icones/icone.svg', 'icones/apple-touch-icon.png'],
      manifest: {
        name: 'Atelier Paysage',
        short_name: 'Atelier Paysage',
        description: 'Conception d’aménagements de jardin pour paysagistes : plan 2D, vue 3D, base végétale, métré, devis et documents PDF.',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#1f7a5a',
        background_color: '#f3f4ef',
        icons: [
          { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icones/icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Tout est mis en cache, y compris la 3D et les PDF chargés à la demande, pour un usage hors connexion complet.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        // Modules facultatifs de jsPDF (rendu HTML et SVG), jamais utilisés par l'application.
        globIgnores: ['**/html2canvas-*.js', '**/purify.es-*.js', '**/index.es-*.js'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: { chunkSizeWarningLimit: 1200 },
})
