/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // GitHub Pages serves the site from /odds-lab/; local dev and other hosts use /.
  base: process.env.BASE_PATH ?? '/',
  define: {
    // Shown on the About page so an installed copy can be checked against the latest deploy.
    __BUILD_ID__: JSON.stringify(process.env.BUILD_ID ?? 'dev'),
  },
  plugins: [
    react(),
    VitePWA({
      // Ask before reloading: an automatic reload could interrupt a drill or a boss table.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Odds Lab',
        short_name: 'Odds Lab',
        description:
          'Learn the probability behind blackjack, poker, baccarat, roulette and craps. Free, no real money.',
        display: 'standalone',
        background_color: '#101214',
        theme_color: '#0c3325',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Everything the app needs offline: all JS chunks (lazy tabs, the compute worker), CSS,
        // icons and KaTeX's woff2 fonts. The per-route HTML copies are written after this step,
        // so offline navigation falls back to the cached index.html.
        globPatterns: ['**/*.{js,css,svg,png,woff2}', 'index.html'],
        globIgnores: ['**/og-image.png'],
        navigateFallback: 'index.html',
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  worker: { format: 'es' },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    environment: 'node',
    testTimeout: 60_000,
  },
});
