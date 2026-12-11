// Lighthouse, mobile with simulated throttling (Lighthouse 13.8.0 on Playwright's Chrome for Testing).
// Each page runs `--runs` times (default 3) and the median performance run is reported.
//
//   node scripts/lighthouse.mjs <baseUrl> <route> [<route> ...] [--returning] [--runs=3]
//
// First visit (default): a fresh profile and storage reset, so there's no service worker, no
// cache and the age gate shows. --returning: a profile that has already visited every route
// (age gate answered, service worker installed) and --disable-storage-reset.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const returning = args.includes('--returning');
const runs = Number(args.find((a) => a.startsWith('--runs='))?.slice(7) ?? 3);
const [base, ...routes] = args.filter((a) => !a.startsWith('--'));
const CHROME = chromium.executablePath();
const dir = join(tmpdir(), 'odds-lab-lighthouse');
const profile = join(dir, 'profile');
mkdirSync(dir, { recursive: true });
const url = (r) => base.replace(/\/$/, '') + r;

if (returning) {
  rmSync(profile, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(profile, { executablePath: CHROME, headless: true });
  const page = await ctx.newPage();
  await page.goto(base);
  await page.evaluate(() =>
    localStorage.setItem('oddslab:v1', JSON.stringify({ version: 1, state: { ageGate: 'adult' } })),
  );
  for (const r of routes) {
    await page.goto(url(r));
    await page.waitForLoadState('networkidle');
  }
  await ctx.close();
}

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const rows = [];
for (const r of routes) {
  const results = [];
  for (let i = 0; i < runs; i++) {
    const out = join(dir, `run.json`);
    const flags = returning ? `--headless=new --user-data-dir=${profile}` : '--headless=new';
    execFileSync(
      'npx',
      [
        '-y',
        'lighthouse@13.8.0',
        url(r),
        `--chrome-path=${CHROME}`,
        `--chrome-flags=${flags}`,
        ...(returning ? ['--disable-storage-reset'] : []),
        '--only-categories=performance,accessibility',
        '--output=json',
        `--output-path=${out}`,
        '--quiet',
      ],
      { stdio: 'inherit' },
    );
    const j = JSON.parse(readFileSync(out, 'utf8'));
    results.push({
      perf: Math.round(j.categories.performance.score * 100),
      a11y: Math.round(j.categories.accessibility.score * 100),
      lcp: j.audits['largest-contentful-paint'].numericValue,
      tbt: j.audits['total-blocking-time'].numericValue,
      cls: j.audits['cumulative-layout-shift'].numericValue,
    });
  }
  const m = results.find((x) => x.perf === median(results.map((y) => y.perf)));
  rows.push({
    route: r || '/',
    perf: m.perf,
    runs: results.map((x) => x.perf).join('/'),
    a11y: median(results.map((x) => x.a11y)),
    lcp: `${(m.lcp / 1000).toFixed(1)} s`,
    tbt: `${Math.round(m.tbt)} ms`,
    cls: m.cls.toFixed(3),
  });
}
console.log(returning ? 'Returning visitor' : 'First visit');
console.table(rows);
