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

/** Play rounds at a blackjack table with the keyboard only. Returns rounds completed. */
async function playRounds(page: Page, n: number, opts: { untilResults?: boolean } = {}) {
  let done = 0;
  for (let guard = 0; guard < n * 12 && done < n; guard++) {
    if (opts.untilResults && (await page.getByTestId('level-results').isVisible())) break;
    const limit = page.getByRole('alertdialog');
    if (await limit.isVisible()) {
      await page.keyboard.press('Enter');
      break;
    }
    const deal = page.getByRole('button', { name: /^Deal/ });
    const insuranceBtn = page.getByRole('button', { name: /No insurance/ });
    const actions = page.getByRole('group', { name: 'Your action' });
    const next = page.getByRole('button', { name: /Next round/ });
    await expect(
      deal.or(insuranceBtn).or(actions).or(next).or(page.getByTestId('level-results')).or(limit).first(),
    ).toBeVisible();
    if (await insuranceBtn.isVisible()) await page.keyboard.press('n');
    else if (await actions.isVisible()) {
      const stand = actions.getByRole('button', { name: /Stand/ });
      await page.keyboard.press((await stand.isEnabled()) ? 's' : 'h');
    } else if (await next.isVisible()) {
      await page.keyboard.press('n');
      done++;
    } else if (await deal.isVisible()) {
      await deal.focus();
      await page.keyboard.press('Enter');
    }
  }
  return done;
}

test('blackjack: play 10 hands using only the keyboard', async ({ page }) => {
  await seed(page);
  await page.goto('/blackjack/play');
  await expect(page.getByTestId('blackjack-table')).toBeVisible({ timeout: 20_000 });
  const done = await playRounds(page, 10);
  expect(done).toBe(10);
  await expect(page.getByText(/Decision accuracy/).first()).toBeVisible();
});

test('blackjack strategy chart is computed and explains a cell', async ({ page }) => {
  await seed(page);
  await page.goto('/blackjack/strategy');
  const cell = page.getByRole('button', { name: 'H: hard 16 versus 10, hit' });
  await expect(cell).toBeVisible({ timeout: 20_000 });
  await cell.click();
  await expect(page.getByRole('heading', { name: /Hard 16 vs 10: Hit/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ph: pair 8,8 versus 10, split' })).toBeVisible();
});

test.describe('phone, keyboard only', () => {
  test.use({ viewport: { width: 360, height: 780 } });
  test('Friday Night Table boss can be finished at 360px with the keyboard', async ({ page }) => {
    const levels: Record<string, ReturnType<typeof lv>> = {};
    for (let i = 1; i <= 14; i++) levels[`bj-${String(i).padStart(2, '0')}`] = lv(2);
    await seed(page, levels);
    await page.goto('/campaign/blackjack/bj-15');
    await expect(page.getByRole('button', { name: 'Start level' })).toBeFocused();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Sit down at the table' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('blackjack-table')).toBeVisible({ timeout: 20_000 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    await playRounds(page, 30, { untilResults: true });
    await expect(page.getByTestId('level-results')).toBeVisible();
  });
});
