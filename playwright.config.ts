import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  // Service workers are blocked so cached builds can't leak between tests; pwa.spec.ts allows them.
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure', serviceWorkers: 'block' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173',
    port: 4173,
    reuseExistingServer: !process.env.CI,
    // A loaded laptop can take a while to build; a server you started yourself is reused locally.
    timeout: 300_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Safari's engine, for the flows most likely to differ (masks, blur, WAAPI walk, offline).
    // Run with `npm run test:e2e:webkit`; the default run (and CI) stays on Chromium.
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      testMatch: ['smoke.spec.ts', 'map-walk.spec.ts', 'pwa.spec.ts', 'a11y.spec.ts'],
    },
  ],
});
