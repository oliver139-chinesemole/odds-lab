import { expect, test, type Page } from '@playwright/test';

/** Accept the age gate on a fresh visit. */
async function acceptAge(page: Page) {
  await expect(page.getByRole('dialog', { name: /welcome to odds lab/i })).toBeVisible();
  await page.getByRole('button', { name: /18 or older/i }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

/** Fail on any asset request (not the document itself) that returns 4xx/5xx. */
function watchAssets(page: Page) {
  const bad: string[] = [];
  page.on('response', (r) => {
    if (r.request().resourceType() !== 'document' && r.status() >= 400) bad.push(`${r.status()} ${r.url()}`);
  });
  page.on('pageerror', (e) => bad.push(`pageerror: ${e.message}`));
  return bad;
}

test('home loads and the age gate can be accepted; it is remembered', async ({ page }) => {
  const bad = watchAssets(page);
  await page.goto('./');
  await acceptAge(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Learn the math');
  await page.reload();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(bad).toEqual([]);
});

test('deep link to blackjack strategy works when opened directly and reloaded', async ({ page }) => {
  const bad = watchAssets(page);
  await page.goto('blackjack/strategy');
  await acceptAge(page);
  const cell = page.getByRole('button', { name: 'H: hard 16 versus 10, hit' });
  await expect(cell).toBeVisible({ timeout: 30_000 }); // computed in the worker: proves the worker URL resolves
  await page.reload();
  await expect(cell).toBeVisible({ timeout: 30_000 });
  expect(bad).toEqual([]);
});

test('an Explorer link with query parameters reproduces its calculation', async ({ page }) => {
  const bad = watchAssets(page);
  await page.goto('explorer?tool=bust&total=15&decks=infinite');
  await acceptAge(page);
  await expect(page.getByText('Hard 15: the next card busts you')).toBeVisible();
  await expect(page.getByText('53.85%').first()).toBeVisible();
  expect(bad).toEqual([]);
});

test('the poker grid loads (grid.json resolves under the base path)', async ({ page }) => {
  const bad = watchAssets(page);
  await page.goto('poker/odds');
  await acceptAge(page);
  await expect(page.getByRole('button', { name: /^AA: 8\d\.\d%/ })).toBeVisible();
  expect(bad).toEqual([]);
});

test('a worker-based simulation finishes', async ({ page }) => {
  const bad = watchAssets(page);
  await page.goto('baccarat/odds');
  await acceptAge(page);
  await page.getByRole('button', { name: 'Deal 1,000,000 hands' }).click();
  await expect(page.getByText(/1,000,000 hands in/)).toBeVisible({ timeout: 30_000 });
  expect(bad).toEqual([]);
});

test('progress survives a reload', async ({ page }) => {
  await page.goto('campaign/basics/basics-01');
  await acceptAge(page);
  await page.getByRole('button', { name: 'Start level' }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('button', { name: /50%/ }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('textbox').fill('16.67');
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('button', { name: /fairly often/ }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.getByTestId('level-results')).toBeVisible();
  await page.goto('progress');
  await page.reload();
  await expect(page.getByText('Coin flips and the long run')).toBeVisible();
  await expect(page.getByRole('img', { name: '3 of 3 stars' }).first()).toBeVisible();
});

test('link previews: each route serves its own tags to crawlers, and the image loads', async ({
  request,
}) => {
  const meta = (html: string, key: string) =>
    new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`).exec(html)?.[1];
  for (const [path, title] of [
    ['./', 'Odds Lab: learn the math behind casino games'],
    ['blackjack/strategy/', 'Blackjack strategy · Odds Lab'],
    ['privacy/', 'Privacy · Odds Lab'],
  ]) {
    const res = await request.get(path, { headers: { 'user-agent': 'facebookexternalhit/1.1' } });
    expect(res.status(), path).toBe(200);
    const html = await res.text();
    expect(meta(html, 'og:title'), path).toBe(title);
    expect(meta(html, 'twitter:card')).toBe('summary_large_image');
    expect(meta(html, 'og:url'), path).toBe(res.url());
    const img = await request.get(meta(html, 'og:image')!);
    expect(img.status()).toBe(200);
    expect(img.headers()['content-type']).toBe('image/png');
  }
});

test('privacy page and Report-a-problem link', async ({ page }) => {
  const bad = watchAssets(page);
  await page.goto('privacy');
  await acceptAge(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
  const href = await page.getByRole('link', { name: 'Report a problem' }).getAttribute('href');
  expect(href).toMatch(/^https:\/\/github\.com\/oliver139-chinesemole\/odds-lab\/issues\/new\?/);
  expect(bad).toEqual([]);
});

test.describe('installed app on a phone', () => {
  test.use({
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'allow',
  });
  test('has a valid manifest and works offline after the first visit', async ({ page, context }) => {
    await page.goto('./');
    await acceptAge(page);
    const manifest = await (
      await page.request.get(
        new URL((await page.locator('link[rel="manifest"]').getAttribute('href'))!, page.url()).href,
      )
    ).json();
    expect(manifest).toMatchObject({ name: 'Odds Lab', display: 'standalone', scope: '/odds-lab/' });
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      if (reg.active?.state !== 'activated')
        await new Promise((r) => reg.active!.addEventListener('statechange', r));
    });
    await context.setOffline(true);
    await page.goto('blackjack/train');
    await expect(page.getByTestId('drill')).toBeVisible({ timeout: 30_000 });
    await page.goto('campaign/basics/basics-01');
    await page.getByRole('button', { name: 'Start level' }).click();
    await expect(page.getByTestId('steps-player')).toBeVisible();
    await context.setOffline(false);
  });
});
