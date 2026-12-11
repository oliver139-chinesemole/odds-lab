import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });

test('placement check: suggests a start per world and opens levels only when asked', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('oddslab:v1', JSON.stringify({ version: 1, state: { ageGate: 'adult' } })),
  );
  await page.goto('/');
  await page.getByRole('link', { name: 'Take the 2-minute placement check' }).click();
  await page.getByRole('button', { name: 'Start the check' }).click();

  // Right on everything except roulette (Not sure).
  const right = [
    '1 in 3',
    '−$2',
    '5',
    'Banker',
    'Stand',
    'About 42%',
    '25%',
    'About 35%',
    null,
    'The odds bet behind the pass line',
  ];
  const q = page.getByTestId('placement-question');
  for (const [i, a] of right.entries()) {
    await expect(q).toContainText(`Question ${i + 1} of 10`);
    await q.getByRole('button', { name: a ?? 'Not sure', exact: true }).click();
  }

  const results = page.getByTestId('placement-results');
  await expect(results).toContainText('Start at level 5: Doubling down');
  await expect(results.getByRole('listitem').filter({ hasText: 'Roulette' })).toContainText(
    'Start at level 1',
  );
  await expect(page.getByText('You got 9 of 10.')).toBeVisible();

  // Nothing is opened until the learner chooses to.
  await page.goto('/campaign/blackjack/bj-05');
  await expect(page.getByTestId('level-locked')).toBeVisible();
  await page.goBack();
  await page.goto('/placement');
  await page.getByRole('button', { name: 'Start the check' }).click();
  for (const a of right) await q.getByRole('button', { name: a ?? 'Not sure', exact: true }).click();
  await page.getByRole('button', { name: 'Open the suggested levels' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done:' })).toBeVisible();

  await results
    .getByRole('listitem')
    .filter({ hasText: 'Blackjack' })
    .getByRole('link', { name: 'Go →' })
    .click();
  await expect(page).toHaveURL(/\/campaign\/blackjack\/bj-05$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Doubling down');
  const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(noOverflow).toBe(true);
});
