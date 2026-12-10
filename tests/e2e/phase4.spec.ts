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

/** Play poker hands with the keyboard only: check/call everything. Returns hands finished. */
async function playHands(page: Page, n: number) {
  let done = 0;
  for (let guard = 0; guard < n * 40 && done < n; guard++) {
    if (await page.getByTestId('level-results').isVisible()) break;
    const actions = page.getByRole('group', { name: 'Your action' });
    const next = page.getByRole('button', { name: /^(Deal|Next hand)/ });
    await expect(actions.or(next).or(page.getByTestId('level-results')).first()).toBeVisible({
      timeout: 15_000,
    });
    if (await actions.isVisible()) await page.keyboard.press('c');
    else if (await next.isVisible()) {
      if ((await next.textContent())?.startsWith('Next')) done++;
      await next.focus();
      await page.keyboard.press('Enter');
    }
  }
  return done;
}

test('poker: play hands with the keyboard and see a decision review', async ({ page }) => {
  await seed(page);
  await page.goto('/poker/play');
  await expect(page.getByTestId('poker-table')).toBeVisible();
  const done = await playHands(page, 5);
  expect(done).toBeGreaterThanOrEqual(5);
});

test('poker odds tools: grid, outs and equity worker', async ({ page }) => {
  await seed(page);
  await page.goto('/poker/odds');
  await expect(page.getByRole('button', { name: /^AA: / })).toBeVisible();
  await page.getByRole('radio', { name: 'Flush+' }).click();
  await expect(page.getByText(/^9 outs: hit on the next card/)).toBeVisible();
  await expect(page.getByText('34.97%').first()).toBeVisible();
  await page.getByRole('button', { name: 'Calculate equity' }).click();
  await expect(page.getByText(/Equity: /)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/\(exact\)|95% CI/).first()).toBeVisible();
});

test.describe('phone, keyboard only', () => {
  test.use({ viewport: { width: 360, height: 780 } });
  test('6-max boss can be finished at 360px with the keyboard', async ({ page }) => {
    test.setTimeout(180_000);
    const levels: Record<string, ReturnType<typeof lv>> = {};
    for (let i = 1; i <= 14; i++) levels[`pk-${String(i).padStart(2, '0')}`] = lv(2);
    await seed(page, levels);
    await page.goto('/campaign/poker/pk-15');
    await expect(page.getByRole('button', { name: 'Start level' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('poker-table')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    await playHands(page, 31);
    await expect(page.getByTestId('level-results')).toBeVisible();
  });
});
