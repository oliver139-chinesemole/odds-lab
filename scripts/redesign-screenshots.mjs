// Screenshots of the redesign style tile and mocks (redesign spec §7, step A).
// Start the dev server first (npx vite --port 5199), then:
//   node scripts/redesign-screenshots.mjs [baseUrl] [--only=page] [--quick]
// Writes docs/img/redesign/<page>-<phone|desktop>-<dark|cream>.jpg (JPEG: the gradients make PNGs huge)
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const base = args.find((a) => a.startsWith('http')) ?? 'http://localhost:5199';
const only = args.find((a) => a.startsWith('--only='))?.slice(7);
const quick = args.includes('--quick');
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

const browser = await chromium.launch();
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
