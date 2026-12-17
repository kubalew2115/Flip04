import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'
const base = '/Flip04/'
export default defineConfig(({ mode, command }) => {
  const profile = mode === 'private' ? 'private' : 'pages'
  if (
    command === 'build' &&
    JSON.parse(readFileSync('.generated/bank.json', 'utf8')).profile !== profile
  )
    throw Error('Nieprawidłowy profil bazy')
  return {
    base,
    publicDir: '.generated/' + profile + '/public',
    build: {
      license: { fileName: 'licenses.md' },
      outDir: profile === 'private' ? 'dist-private' : 'dist',
      rollupOptions: {
        output: {
          manualChunks: {
            bank: ['./.generated/bank.json'],
            motion: ['motion/react'],
            dexie: ['dexie'],
          },
        },
      },
    },
    plugins: [
      react(),
      tailwind(),
      VitePWA({
        base,
        scope: base,
        registerType: 'prompt',
        injectRegister: 'script',
        workbox: {
          navigateFallback: base + 'index.html',
          navigateFallbackAllowlist: [/^\/Flip04\/(?:index\.html)?(?:\?.*)?$/],
          globPatterns: [
            '**/*.{html,js,css,woff2,svg,png,jpg,webp,json,webmanifest}',
          ],
          cleanupOutdatedCaches: true,
        },
        manifest: {
          name: 'Flip04 • Nauka INF.04',
          description: 'Nauka teorii INF.04, powtórki i egzamin próbny.',
          short_name: 'Flip04',
          lang: 'pl',
          display: 'standalone',
          theme_color: '#0c2964',
          background_color: '#0c2964',
          start_url: base,
          scope: base,
          id: base,
          icons: [192, 512].map((size) => ({
            src: base + 'icon' + size + '.png',
            sizes: size + 'x' + size,
            type: 'image/png',
          })),
        },
      }),
    ],
  }
})
