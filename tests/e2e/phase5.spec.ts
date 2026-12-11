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

test('roulette: bet red and spin with the keyboard', async ({ page }) => {
  await seed(page);
  await page.goto('/roulette/play');
  await expect(page.getByTestId('roulette-table')).toBeVisible();
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('b');
    await page.keyboard.press('Enter');
    await expect(page.getByText(/Expected result of those bets/)).toBeVisible();
  }
  await expect(page.getByText('Spins').first()).toBeVisible();
});

test('craps: pass line and roll with the keyboard', async ({ page }) => {
  await seed(page);
  await page.goto('/craps/play');
  await expect(page.getByTestId('craps-table')).toBeVisible();
  await page.keyboard.press('p');
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Enter');
    await expect(page.getByRole('img', { name: /total \d+/ })).toBeVisible();
    if (await page.getByText('OFF', { exact: true }).isVisible()) await page.keyboard.press('p');
  }
});

test('explorer state lives in the URL', async ({ page }) => {
  await seed(page);
  await page.goto('/explorer?tool=outs&hero=AhKh&board=7h2h9c');
  await page.getByRole('radio', { name: 'Flush+' }).click();
  await expect(page.getByText(/^9 outs: hit on the next card/)).toBeVisible();
  await page.getByRole('button', { name: 'Remove Ace of hearts' }).click();
  await expect(page).toHaveURL(/hero=Kh(&|$)/);
  await page.goto('/explorer?tool=bust&total=15&decks=infinite');
  await expect(page.getByText('Hard 15: the next card busts you')).toBeVisible();
  await expect(page.getByText('53.85%').first()).toBeVisible();
});

test('progress persists across reloads and survives cleared storage', async ({ page }) => {
  await seed(page, { 'basics-01': lv(3), 'bac-01': lv(2) });
  await page.goto('/progress');
  await expect(page.getByText('Campaign stars')).toBeVisible();
  await expect(page.locator('text=5').first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('img', { name: '3 of 3 stars' }).first()).toBeVisible();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('dialog', { name: /welcome to odds lab/i })).toBeVisible();
  await page.getByRole('button', { name: /18 or older/i }).click();
  await expect(page.getByRole('heading', { name: 'Your progress' })).toBeVisible();
  await page.evaluate(() => localStorage.setItem('oddslab:v1', '{broken json'));
  await page.reload();
  await expect(page.getByTestId('site-footer')).toBeVisible();
});

test('Casino Night: two sessions, then the certificate', async ({ page }) => {
  test.setTimeout(180_000);
  await seed(page, { 'bac-06': lv(1), 'bj-15': lv(1), 'pk-15': lv(1), 'rl-05': lv(1), 'cr-06': lv(1) });
  await page.goto('/campaign/casino-night/cn-01');
  await page.getByRole('button', { name: 'Start level' }).click();
  await page.getByRole('button', { name: 'Sit down at the table' }).click();
  for (let session = 0; session < 2; session++) {
    await page.getByRole('button', { name: /Mini-baccarat/ }).click();
    await expect(page.getByTestId('baccarat-table')).toBeVisible();
    for (let i = 0; i < 20; i++) {
      if (!(await page.getByTestId('baccarat-table').isVisible())) break;
      await page.keyboard.press('b');
      await page.keyboard.press('d');
      const next = page.getByRole('button', { name: /Next hand/ });
      await expect(
        next.or(page.getByTestId('casino-night')).or(page.getByRole('alertdialog')).first(),
      ).toBeVisible();
      if (await page.getByRole('alertdialog').isVisible()) {
        await page.getByRole('button', { name: 'Stick to my limit and leave' }).click();
        break;
      }
      if (await next.isVisible()) await page.keyboard.press('n');
    }
    if (await page.getByTestId('level-results').isVisible()) break;
  }
  if (!(await page.getByTestId('level-results').isVisible()))
    await page.getByRole('button', { name: 'Call it a night' }).click();
  await expect(page.getByTestId('level-results')).toBeVisible();
  await page.getByRole('link', { name: /View your certificate/ }).click();
  await expect(page.getByRole('heading', { name: 'Graduate Certificate' })).toBeVisible();
});

test.describe('phone, keyboard only: roulette, craps and Casino Night bosses', () => {
  test.use({ viewport: { width: 360, height: 780 } });
  const noOverflow = async (page: Page) =>
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBeLessThanOrEqual(1);
  const start = async (page: Page) => {
    await expect(page.getByRole('button', { name: 'Start level' })).toBeFocused();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Sit down at the table' }).focus();
    await page.keyboard.press('Enter');
  };

  test('roulette boss', async ({ page }) => {
    await seed(page, { 'rl-01': lv(2), 'rl-02': lv(2), 'rl-03': lv(1), 'rl-04': lv(1) });
    await page.goto('/campaign/roulette/rl-05');
    await start(page);
    await expect(page.getByTestId('roulette-table')).toBeVisible();
    await noOverflow(page);
    for (let i = 0; i < 40 && !(await page.getByTestId('level-results').isVisible()); i++) {
      if (await page.getByRole('alertdialog').isVisible()) {
        await page.keyboard.press('Enter');
        break;
      }
      await page.keyboard.press('b');
      await page.keyboard.press('Enter');
      await expect(
        page
          .getByText(/Expected result of those bets/)
          .or(page.getByTestId('level-results'))
          .or(page.getByRole('alertdialog'))
          .first(),
      ).toBeVisible();
    }
    await expect(page.getByTestId('level-results')).toBeVisible();
  });

  test('craps boss', async ({ page }) => {
    await seed(page, { 'cr-01': lv(2), 'cr-02': lv(2), 'cr-03': lv(2), 'cr-04': lv(1), 'cr-05': lv(1) });
    await page.goto('/campaign/craps/cr-06');
    await start(page);
    await expect(page.getByTestId('craps-table')).toBeVisible();
    await noOverflow(page);
    for (let i = 0; i < 40 && !(await page.getByTestId('level-results').isVisible()); i++) {
      if (await page.getByRole('alertdialog').isVisible()) {
        await page.keyboard.press('Enter');
        break;
      }
      if (await page.getByText('OFF', { exact: true }).isVisible()) await page.keyboard.press('p');
      await page.keyboard.press('Enter');
      await expect(
        page
          .getByRole('img', { name: /total \d+/ })
          .or(page.getByTestId('level-results'))
          .first(),
      ).toBeVisible();
    }
    await expect(page.getByTestId('level-results')).toBeVisible();
  });

  test('Casino Night lobby works with the keyboard', async ({ page }) => {
    await seed(page, { 'bac-06': lv(1), 'bj-15': lv(1), 'pk-15': lv(1), 'rl-05': lv(1), 'cr-06': lv(1) });
    await page.goto('/campaign/casino-night/cn-01');
    await start(page);
    await expect(page.getByTestId('casino-night')).toBeVisible();
    await noOverflow(page);
    await page.getByRole('button', { name: /Roulette \(single zero\)/ }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('roulette-table')).toBeVisible();
    for (let i = 0; i < 14 && (await page.getByTestId('roulette-table').isVisible()); i++) {
      await page.keyboard.press('b');
      await page.keyboard.press('Enter');
    }
    await expect(
      page.getByTestId('casino-night').or(page.getByTestId('level-results')).first(),
    ).toBeVisible();
  });
});

test.describe('phone, keyboard only: Basics boss', () => {
  test.use({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  test('Spot the gambler’s fallacy can be finished with Tab and Enter at 360px', async ({ page }) => {
    await seed(page, {
      'basics-01': lv(2),
      'basics-02': lv(2),
      'basics-03': lv(1),
      'basics-04': lv(1),
      'basics-05': lv(1),
    });
    await page.goto('/campaign/basics/basics-06');
    await expect(page.getByRole('button', { name: 'Start level' })).toBeFocused();
    await page.keyboard.press('Enter');
    for (let step = 0; step < 6; step++) {
      await expect(page.getByTestId('steps-player')).toBeFocused();
      await page.keyboard.press('Tab'); // first option of the new step
      const focused = await page.evaluate(() => document.activeElement?.textContent ?? '');
      expect(focused.length).toBeGreaterThan(0);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('button', { name: 'Continue →' })).toBeFocused();
      await page.keyboard.press('Enter');
    }
    await expect(page.getByTestId('level-results')).toBeVisible();
    const m = await page.evaluate(() => ({
      inner: window.innerWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    expect(m.inner).toBeLessThanOrEqual(361);
    expect(m.scroll).toBeLessThanOrEqual(361);
  });
});
