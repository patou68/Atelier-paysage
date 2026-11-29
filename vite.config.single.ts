import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import paquet from './package.json' with { type: 'json' }

// Variante « fichier unique » : tout le code, les styles et les polices dans un seul fichier HTML, sans service worker.
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(paquet.version) },
  resolve: { alias: { 'virtual:pwa-register': fileURLToPath(new URL('./src/pwa-absent.ts', import.meta.url)) } },
  plugins: [react(), viteSingleFile()],
  build: { outDir: 'dist-single', chunkSizeWarningLimit: 8000, assetsInlineLimit: 100000000 },
})
