import { expect, test } from '@playwright/test';

const ROUTES = [
  '/',
  '/campaign',
  '/basics',
  '/blackjack',
  '/blackjack/strategy',
  '/poker',
  '/baccarat',
  '/roulette',
  '/craps',
  '/explorer',
  '/bankroll',
  '/progress',
  '/glossary',
  '/responsible-gambling',
  '/about',
];

test('age gate appears on first visit to every page, and the footer is always present', async ({
  browser,
}) => {
  for (const route of ROUTES) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(route);
    await expect(page.getByRole('dialog', { name: /welcome to odds lab/i })).toBeVisible();
    await expect(page.getByTestId('site-footer')).toContainText('No real money is involved');
    await ctx.close();
  }
});

test('confirming age is remembered across reloads', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /18 or older/i }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Learn the math');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('responsible gambling page lists the US helpline', async ({ page }) => {
  await page.goto('/responsible-gambling');
  await page.getByRole('button', { name: /18 or older/i }).click();
  await expect(page.getByText('1-800-GAMBLER')).toBeVisible();
  await expect(page.getByRole('link', { name: 'ncpgambling.org' })).toBeVisible();
});

test('unknown paths show the in-app 404 page with the footer', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('oddslab:v1', JSON.stringify({ version: 1, state: { ageGate: 'adult' } })),
  );
  await page.goto('/this/does/not/exist');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByTestId('site-footer')).toBeVisible();
  await page.getByRole('link', { name: /Back to the lobby/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Learn the math');
});
