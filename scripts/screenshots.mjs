// Regenerate the README screenshots. Start a preview server first (npm run build && npm run preview), then:
//   node scripts/screenshots.mjs http://localhost:4173
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:4173';
const out = new URL('../docs/img/', import.meta.url).pathname;
const lv = (stars) => ({ stars, bestAccuracy: 0.95, completions: 1, lastPlayed: 1765400000000 });
const levels = {
  'bj-01': lv(3),
  'bj-02': lv(3),
  'bj-03': lv(3),
  'bj-04': lv(2),
  'bj-05': lv(3),
  'bj-06': lv(2),
  'bj-07': lv(1),
};

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1200, height: 820 },
  deviceScaleFactor: 1,
  serviceWorkers: 'block', // no "ready to work offline" toast in the shots
});
await ctx.addInitScript((levels) => {
  localStorage.setItem(
    'oddslab:v1',
    JSON.stringify({
      version: 1,
      state: {
        ageGate: 'adult',
        settings: { reducedMotion: 'on' },
        progress: { campaign: { levels, badges: [] } },
      },
    }),
  );
}, levels);
const page = await ctx.newPage();

await page.goto(`${base}/campaign/blackjack`);
await page.getByText('Splitting pairs').waitFor();
await page.screenshot({ path: `${out}campaign.png` });

await page.goto(`${base}/blackjack/train`);
await page.getByTestId('drill').waitFor({ timeout: 30_000 });
await page.keyboard.press('s');
await page.getByTestId('drill-feedback').waitFor();
await page.getByTestId('drill').screenshot({ path: `${out}blackjack-feedback.png` });

await page.goto(`${base}/bankroll?game=baccarat`);
await page.getByRole('button', { name: 'Simulate 1,000 evenings' }).click();
await page.getByText('Chance of ending ahead').waitFor({ timeout: 30_000 });
await page.waitForTimeout(500);
await page.locator('main').screenshot({ path: `${out}bankroll.png` });

await browser.close();
console.log('Saved screenshots to', out);
