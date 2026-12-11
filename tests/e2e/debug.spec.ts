import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('oddslab:v1', JSON.stringify({ version: 1, state: { ageGate: 'adult' } })),
  );
});

test('the debug panel is hidden unless ?debug=1 is used', async ({ page }) => {
  await page.goto('/blackjack/train');
  await expect(page.getByTestId('drill')).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('h');
  await expect(page.getByTestId('drill-feedback')).toBeVisible();
  await expect(page.getByTestId('debug-panel')).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
});

test('?debug=1 logs every graded decision across pages and reloads; ?debug=0 erases it', async ({ page }) => {
  await page.goto('/blackjack/train?debug=1');
  const panel = page.getByTestId('debug-panel');
  await expect(panel).toContainText('decision log (0)');
  await expect(page.getByTestId('drill')).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('h');
  await expect(page.getByTestId('drill-feedback')).toBeVisible();
  await expect(panel).toContainText('decision log (1');

  // A campaign lesson question, on another page, after a reload.
  await page.goto('/campaign/basics/basics-01');
  await page.reload();
  await expect(panel).toContainText('decision log (1');
  await page.getByRole('button', { name: 'Start level' }).click();
  const player = page.getByTestId('steps-player');
  for (let i = 0; i < 10 && (await panel.textContent())!.includes('log (1'); i++) {
    const option = player.getByRole('button').first();
    const next = player.getByRole('button', { name: /^(Next|Continue)/ });
    if (await next.isVisible()) await next.click();
    else await option.click();
  }
  await expect(panel).toContainText('decision log (2');
  await panel.locator('summary').click();
  await expect(panel.getByRole('row')).toHaveCount(3); // header + 2
  await expect(panel.getByRole('cell', { name: '/campaign/basics/basics-01' })).toBeVisible();

  await page.goto('/?debug=0');
  await expect(panel).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem('oddslab:debug-log'))).toBeNull();
});
