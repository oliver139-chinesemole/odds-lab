// Checks that a new deploy reaches someone who already installed the app:
//   1. build the Pages site as version v1, serve it at /odds-lab/ and install the service worker;
//   2. rebuild as v2 on the same server (a new deploy);
//   3. reopen the app: the update notice must appear, and after "Reload" the About page shows v2.
// Run: npm run verify:pwa-update   (takes about a minute; overwrites dist/)
import { execSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { chromium } from '@playwright/test';

const root = new URL('..', import.meta.url).pathname;
const dist = join(root, 'dist');
const PORT = 4179;
const base = `http://localhost:${PORT}/odds-lab/`;
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

const build = (id) => {
  console.log(`Building ${id}...`);
  execSync('npm run build:pages', { cwd: root, stdio: 'ignore', env: { ...process.env, BUILD_ID: id } });
};

// Serves dist/ the way GitHub Pages does: /odds-lab/ prefix, folder -> index.html, 404.html otherwise.
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, base).pathname);
  if (!path.startsWith('/odds-lab/')) return res.writeHead(404).end();
  let file = join(dist, path.slice('/odds-lab/'.length));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  const found = existsSync(file);
  res.writeHead(found ? 200 : 404, {
    'content-type': types[extname(found ? file : '.html')] ?? 'application/octet-stream',
    'cache-control': 'max-age=0', // like Pages' short cache, so the browser rechecks sw.js
  });
  createReadStream(found ? file : join(dist, '404.html')).pipe(res);
});

const check = (ok, msg) => {
  if (!ok) throw new Error(`FAILED: ${msg}`);
  console.log(`ok - ${msg}`);
};

build('v1');
await new Promise((r) => server.listen(PORT, r));
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'allow' });
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('oddslab:v1'))
      localStorage.setItem('oddslab:v1', JSON.stringify({ version: 1, state: { ageGate: 'adult' } }));
  });
  const page = await ctx.newPage();
  await page.goto(`${base}about/`);
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (reg.active?.state !== 'activated')
      await new Promise((r) => reg.active.addEventListener('statechange', r));
  });
  check((await page.getByText('Build v1').count()) === 1, 'v1 installed and showing "Build v1"');

  build('v2');
  await page.reload(); // reopening the app makes the browser fetch the new sw.js
  const prompt = page.getByTestId('update-prompt');
  await prompt.getByText('A new version of Odds Lab is available.').waitFor({ timeout: 30_000 });
  check(true, 'update notice appeared');
  check((await page.getByText('Build v1').count()) === 1, 'still on v1 until the user chooses to reload');

  await prompt.getByRole('button', { name: 'Reload' }).click();
  await page.getByText('Build v2').waitFor({ timeout: 30_000 });
  check(true, 'after Reload the About page shows "Build v2"');
} finally {
  await browser.close();
  server.close();
}
