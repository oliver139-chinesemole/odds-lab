import { expect, test, type Page } from '@playwright/test';

const lv = (stars: number) => ({ stars, bestAccuracy: 1, completions: 1, lastPlayed: 0 });

async function seed(page: Page, levels: Record<string, ReturnType<typeof lv>> = {}) {
  await page.addInitScript((levels) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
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
}

async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe('phone, keyboard only', () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test('baccarat boss can be finished with the keyboard at 360px', async ({ page }) => {
    await seed(page, { 'bac-01': lv(2), 'bac-02': lv(2), 'bac-03': lv(1), 'bac-04': lv(1), 'bac-05': lv(1) });
    await page.goto('/campaign/baccarat/bac-06');
    await expect(page.getByRole('heading', { name: /Mini-baccarat/ })).toBeVisible();
    await noHorizontalScroll(page);
    await expect(page.getByRole('button', { name: 'Start level' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('My loss limit (chips)')).toBeVisible();
    await page.getByRole('button', { name: 'Sit down at the table' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('baccarat-table')).toBeVisible();
    await noHorizontalScroll(page);

    for (let hand = 0; hand < 60; hand++) {
      if (await page.getByTestId('level-results').isVisible()) break;
      const limit = page.getByRole('alertdialog');
      if (await limit.isVisible()) {
        await page.keyboard.press('Enter'); // "Stick to my limit and leave" is focused
        break;
      }
      await page.keyboard.press('b');
      await page.keyboard.press('d');
      await expect(
        page
          .getByRole('button', { name: /Next hand/ })
          .or(page.getByTestId('level-results'))
          .or(limit),
      ).toBeVisible();
      if (await page.getByRole('button', { name: /Next hand/ }).isVisible()) await page.keyboard.press('n');
    }
    await expect(page.getByTestId('level-results')).toBeVisible();
    await expect(page.getByTestId('result-line')).toContainText('Decision quality: 100%');
    await expect(page.getByRole('img', { name: '3 of 3 stars' }).first()).toBeVisible();
    await noHorizontalScroll(page);
  });

  test('a drill level can be played with hotkeys', async ({ page }) => {
    await seed(page, { 'bac-01': lv(1) });
    await page.goto('/campaign/baccarat/bac-02');
    await expect(page.getByRole('button', { name: 'Start level' })).toBeFocused();
    await page.keyboard.press('Enter');
    for (let i = 0; i < 10; i++) {
      await expect(page.getByTestId('drill')).toBeVisible();
      await page.keyboard.press('d');
      await expect(page.getByTestId('drill-feedback')).toBeVisible();
      await page.keyboard.press('Enter');
    }
    await expect(page.getByTestId('level-results')).toBeVisible();
    await noHorizontalScroll(page);
  });
});

test('campaign progress persists and shows on /progress', async ({ page }) => {
  await seed(page);
  await page.goto('/campaign/basics/basics-01');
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
  await expect(page.getByRole('img', { name: '3 of 3 stars' }).first()).toBeVisible();
  await page.reload();
  await page.goto('/progress');
  await expect(page.getByText('Coin flips and the long run')).toBeVisible();
  await expect(page.getByRole('img', { name: '3 of 3 stars' }).first()).toBeVisible();
});

test('bankroll simulator runs in a worker', async ({ page }) => {
  await seed(page);
  await page.goto('/bankroll?game=baccarat');
  await page.getByRole('button', { name: 'Simulate 1,000 evenings' }).click();
  await expect(page.getByText('Chance of ending ahead')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Expected loss', { exact: true })).toBeVisible();
});

test('baccarat odds simulation runs 1M hands in a worker', async ({ page }) => {
  await seed(page);
  await page.goto('/baccarat/odds');
  await expect(page.getByText('Banker wins').first()).toBeVisible();
  await page.getByRole('button', { name: 'Deal 1,000,000 hands' }).click();
  await expect(page.getByText(/1,000,000 hands in/)).toBeVisible({ timeout: 20_000 });
});
