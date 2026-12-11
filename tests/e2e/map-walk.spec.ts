import { expect, test, type Page } from '@playwright/test';

async function seed(page: Page, reducedMotion: 'on' | 'off') {
  await page.addInitScript((reducedMotion) => {
    localStorage.setItem(
      'oddslab:v1',
      JSON.stringify({ version: 1, state: { ageGate: 'adult', settings: { reducedMotion } } }),
    );
  }, reducedMotion);
}

/** Running WAAPI animations on Ace's map wrapper (not the CSS ones inside his SVG). */
const aceAnimations = (page: Page) =>
  page.evaluate(() => {
    const ace = document.querySelector('[data-testid="map-ace"]');
    return document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.target === ace).length;
  });

/** Opens the Basics map, plays its first level through the UI, and goes back with the results' link. */
async function clearFirstLevelAndReturn(page: Page) {
  await page.goto('/campaign/basics');
  await expect(page.getByTestId('map-ace')).toBeVisible();
  await page.getByRole('link', { name: /Coin flips and the long run/ }).click();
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
  // A client-side navigation, so the map remembers where Ace stood.
  await page.getByRole('link', { name: 'World map' }).click();
  await expect(page.getByRole('link', { name: /Dice sums.*next up/ })).toBeVisible();
}

test('Ace walks the road to the next level after a clear', async ({ page }) => {
  await seed(page, 'off');
  await clearFirstLevelAndReturn(page);
  await expect.poll(() => aceAnimations(page), { intervals: [20] }).toBeGreaterThan(0);
  await expect.poll(() => aceAnimations(page)).toBe(0);

  const { ace, node } = await page.evaluate(() => {
    const box = (el: Element | null) => el!.getBoundingClientRect().toJSON() as DOMRect;
    const item = [...document.querySelectorAll('ol[aria-label="Levels"] > li')].find((li) =>
      li.textContent?.includes('Dice sums'),
    );
    return { ace: box(document.querySelector('[data-testid="map-ace"]')), node: box(item!) };
  });
  // He stands beside the Dice sums chip: level with it, and within a chip's width of its centre.
  expect(Math.abs(ace.top - node.top)).toBeLessThan(60);
  expect(Math.abs(ace.x + ace.width / 2 - (node.x + node.width / 2))).toBeLessThan(120);
});

test('with reduced motion Ace never animates on the map', async ({ page }) => {
  await seed(page, 'on');
  await clearFirstLevelAndReturn(page);
  await expect(page.getByTestId('map-ace')).toBeVisible();
  // Give a walk (if there were one) time to start.
  await page.waitForTimeout(500);
  expect(await aceAnimations(page)).toBe(0);
});
