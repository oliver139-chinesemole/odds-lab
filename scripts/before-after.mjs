// Before/after screenshots for the README (redesign spec §7, step C). Same pages, same saved progress.
//   node scripts/before-after.mjs <baseUrl> <outDir>
// e.g. the live site before the redesign ships, then a local preview after.
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const base = (process.argv[2] ?? 'http://localhost:4173/').replace(/\/?$/, '/');
const out = new URL(`../${process.argv[3] ?? 'docs/img/after'}/`, import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const lv = (stars) => ({ stars, bestAccuracy: 0.95, completions: 1, lastPlayed: 1765400000000 });
const levels = {
  'basics-01': lv(3),
  'basics-02': lv(3),
  'basics-03': lv(2),
  'bj-01': lv(3),
  'bj-02': lv(3),
  'bj-03': lv(2),
  'bj-04': lv(3),
};

const browser = await chromium.launch();
const ctx = await browser.newContext({
  serviceWorkers: 'block', // no "ready to work offline" toast in the shots
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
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
const shot = async (name) => {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}${name}.png` });
  console.log('wrote', `${out}${name}.png`);
};
await page.goto(`${base}`);
await shot('home');
await page.goto(`${base}campaign/blackjack`);
await shot('map');
await page.goto(`${base}blackjack/train`);
await page.getByTestId('drill').waitFor({ timeout: 30_000 });
await page.keyboard.press('h');
await page.getByTestId('drill-feedback').waitFor();
await page.getByTestId('drill-feedback').scrollIntoViewIfNeeded();
await shot('feedback');
await page.goto(`${base}bankroll`);
await shot('bankroll');
await browser.close();
