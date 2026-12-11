import { defineConfig, devices } from '@playwright/test';

/**
 * Smoke tests against a deployed site. Usage:
 *   E2E_BASE_URL=https://oliver139-chinesemole.github.io/odds-lab/ npx playwright test -c playwright.live.config.ts
 * Tests use relative URLs so they work under the /odds-lab/ sub-path.
 */
const base = process.env.E2E_BASE_URL ?? 'https://oliver139-chinesemole.github.io/odds-lab/';

export default defineConfig({
  testDir: 'tests/live',
  timeout: 90_000,
  retries: 1,
  use: { baseURL: base.endsWith('/') ? base : `${base}/`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
