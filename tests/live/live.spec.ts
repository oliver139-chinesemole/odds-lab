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
