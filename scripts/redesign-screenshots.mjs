// Screenshots of the redesign style tile and mocks (redesign spec §7, step A).
// Start the dev server first (npx vite --port 5199), then:
//   node scripts/redesign-screenshots.mjs [baseUrl] [--only=page] [--quick] [--maps]
// Writes docs/img/redesign/<page>-<phone|desktop>-<dark|cream>.jpg (JPEG: the gradients make PNGs huge)
// --maps instead shoots the real campaign map of every world (/campaign/<id>) into
// docs/img/redesign/maps/<world>-<phone|desktop>-<dark|cream>.jpg (--only=<world> picks one).
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const base = args.find((a) => a.startsWith('http')) ?? 'http://localhost:5199';
const only = args.find((a) => a.startsWith('--only='))?.slice(7);
const quick = args.includes('--quick');
const maps = args.includes('--maps');
const out = new URL('../docs/img/redesign/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const PAGES = [
  ['styleguide', '/styleguide'],
  ['home', '/styleguide/home'],
  ['map', '/styleguide/map'],
  ['hand', '/styleguide/hand'],
  ['results', '/styleguide/results'],
].filter(([name]) => !only || only === name);
const VIEWPORTS = [
  ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }],
  ['desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }],
].filter(([v]) => !quick || v === 'phone');
const THEMES = quick
  ? [['dark', 'dark']]
  : [
      ['dark', 'dark'],
      ['cream', 'light'],
    ];

const WORLD_IDS = ['basics', 'baccarat', 'blackjack', 'poker', 'roulette', 'craps', 'casino-night'];

const browser = await chromium.launch();
if (maps) {
  const dir = `${out}maps/`;
  mkdirSync(dir, { recursive: true });
  for (const [vname, opts] of VIEWPORTS)
    for (const [tname, theme] of THEMES) {
      // Real routes read the theme from the saved store, not the query string.
      const ctx = await browser.newContext({ ...opts, serviceWorkers: 'block' });
      const saved = JSON.stringify({
        version: 1,
        state: { ageGate: 'adult', settings: { theme, reducedMotion: 'on' } },
      });
      await ctx.addInitScript((v) => localStorage.setItem('oddslab:v1', v), saved);
      const page = await ctx.newPage();
      for (const world of WORLD_IDS.filter((w) => !only || only === w)) {
        await page.goto(`${base}/campaign/${world}`);
        await page.waitForLoadState('networkidle');
        await page.locator('ol[aria-label="Levels"]').waitFor();
        await page.evaluate(() => document.fonts.ready);
        // The fixed phone tab bar would land mid-image on a long full-page shot; the map is the subject.
        await page.addStyleTag({ content: 'nav[aria-label="Tabs"]{display:none!important}' });
        await page.waitForTimeout(500);
        await page.evaluate(() => window.scrollTo(0, 0));
        const file = `${dir}${world}-${vname}-${tname}.jpg`;
        await page.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 80 });
        console.log('wrote', file.replace(out, 'docs/img/redesign/'));
      }
      await ctx.close();
    }
  await browser.close();
  process.exit(0);
}
for (const [vname, opts] of VIEWPORTS) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  for (const [tname, theme] of THEMES)
    for (const [name, path] of PAGES) {
      await page.goto(`${base}${path}?theme=${theme}&motion=reduce`);
      await page.waitForLoadState('networkidle');
      if (name === 'hand') await page.getByText('House edge with perfect play: 0').waitFor();
      await page.evaluate(() => document.fonts.ready);
      // Full-page shots: show the fixed phone tab bar at the bottom of the page, not mid-image.
      await page.addStyleTag({ content: 'nav[aria-label="Tabs"]{position:absolute!important}' });
      await page.waitForTimeout(400);
      if (name === 'map') await page.evaluate(() => window.scrollTo(0, 0));
      const file = `${out}${name}-${vname}-${tname}.jpg`;
      await page.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 80 });
      console.log('wrote', file.replace(out, 'docs/img/redesign/'));
    }
  await ctx.close();
}
await browser.close();
