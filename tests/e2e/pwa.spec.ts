import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow', viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });

test('installable: manifest, icons and an active service worker', async ({ page }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await page.request.get(href!)).json();
  expect(manifest.name).toBe('Odds Lab');
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true);
  for (const i of manifest.icons) expect((await page.request.get(i.src)).ok()).toBe(true);
  const active = await page.evaluate(async () => !!(await navigator.serviceWorker.ready).active);
  expect(active).toBe(true);
});

test('Train mode and the campaign work offline after the first visit', async ({ page, context }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('oddslab:v1'))
      localStorage.setItem(
        'oddslab:v1',
        JSON.stringify({ version: 1, state: { ageGate: 'adult', settings: { reducedMotion: 'on' } } }),
      );
  });
  await page.goto('/');
  // Wait until the service worker has installed (precached everything) and is active.
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (reg.active?.state !== 'activated')
      await new Promise((r) => reg.active!.addEventListener('statechange', r));
  });

  await context.setOffline(true);

  await page.goto('/blackjack/train');
  await expect(page.getByTestId('drill')).toBeVisible({ timeout: 20_000 }); // strategy computed by the cached worker
  await page.keyboard.press('h');
  await expect(page.getByTestId('drill-feedback')).toBeVisible();

  await page.goto('/campaign/basics/basics-01');
  await page.getByRole('button', { name: 'Start level' }).click();
  await expect(page.getByTestId('steps-player')).toBeVisible();

  await page.goto('/poker/odds');
  await expect(page.getByRole('button', { name: /^AA: / })).toBeVisible();

  await context.setOffline(false);
});
