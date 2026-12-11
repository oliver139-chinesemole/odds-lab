/**
 * A beginner's first visit, keyboard only (review Part B, items 3 and 4): age gate → Home →
 * "Start the campaign" → basics-01 answered right → 3 stars → basics-02 opens → back on the map
 * Ace stands at the next node → a reload keeps all of it.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';

/** Presses Tab until `target` has focus (fails if it never does), so every step is keyboard only. */
async function tabTo(page: Page, target: Locator, max = 80) {
  await expect(target).toBeVisible();
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached ${target}`);
}

async function activate(page: Page, target: Locator) {
  await tabTo(page, target);
  await page.keyboard.press('Enter');
}

/** Running WAAPI animations on Ace's map wrapper (his walk). */
const aceAnimations = (page: Page) =>
  page.evaluate(() => {
    const ace = document.querySelector('[data-testid="map-ace"]');
    return document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.target === ace).length;
  });

async function firstRun(page: Page, { reducedMotion }: { reducedMotion: boolean }) {
  // A true first visit: nothing stored.
  await page.goto('/');
  const gate = page.getByRole('dialog');
  await expect(gate).toBeVisible();
  await activate(page, gate.getByRole('button', { name: /I am 18 or older/ }));
  await expect(gate).toBeHidden();

  // Home: the hero's one big button starts the campaign at basics-01.
  await activate(page, page.getByRole('link', { name: /Start the campaign/ }));
  await expect(page).toHaveURL(/\/campaign\/basics\/basics-01$/);

  await expect(page.getByRole('button', { name: 'Start level' })).toBeFocused();
  await page.keyboard.press('Enter');
  const cont = page.getByRole('button', { name: 'Continue →' });
  await activate(page, cont); // the coin-flip demo
  await activate(page, page.getByRole('button', { name: /50%/ }));
  await activate(page, cont);
  await tabTo(page, page.getByRole('textbox'));
  await page.keyboard.type('16.67');
  await activate(page, page.getByRole('button', { name: 'Check' }));
  await activate(page, cont);
  await activate(page, page.getByRole('button', { name: /fairly often/ }));
  await activate(page, cont);

  const results = page.getByTestId('level-results');
  await expect(results).toBeVisible();
  await expect(results.getByRole('img', { name: '3 of 3 stars' })).toBeVisible();
  await expect(results).toContainText('Level complete');

  // Back to the map with the results' own link: basics-02 is open and next, and Ace stands there.
  await activate(page, results.getByRole('link', { name: 'World map' }));
  await expect(page).toHaveURL(/\/campaign\/basics$/);
  const levels = page.getByRole('list', { name: 'Levels' });
  await expect(levels.getByRole('link', { name: /Coin flips.*3 of 3 stars/ })).toBeVisible();
  await expect(levels.getByRole('link', { name: /Dice sums.*next up/ })).toBeVisible();
  if (reducedMotion) {
    // No walk under reduced motion: he is simply there.
    expect(await aceAnimations(page)).toBe(0);
  } else {
    await expect.poll(() => aceAnimations(page), { timeout: 10_000 }).toBe(0);
  }
  await expectAceAt(page, 'Dice sums');

  // A reload keeps everything (progress lives in localStorage).
  await page.reload();
  await expect(levels.getByRole('link', { name: /Coin flips.*3 of 3 stars/ })).toBeVisible();
  await expect(levels.getByRole('link', { name: /Dice sums.*next up/ })).toBeVisible();
  await expectAceAt(page, 'Dice sums');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Home now offers to continue, straight to basics-02.
  await page.goto('/');
  const again = page.getByRole('link', { name: /Continue campaign/ });
  await expect(again).toHaveAttribute('href', /\/campaign\/basics\/basics-02$/);
  await activate(page, again);
  await expect(page).toHaveURL(/\/campaign\/basics\/basics-02$/);
  await expect(page.getByRole('button', { name: 'Start level' })).toBeVisible();
}

/** Ace stands beside the named node: level with it, and within a chip's width of its centre. */
async function expectAceAt(page: Page, title: string) {
  const { ace, node } = await page.evaluate((title) => {
    const box = (el: Element | null) => el!.getBoundingClientRect().toJSON() as DOMRect;
    const item = [...document.querySelectorAll('ol[aria-label="Levels"] > li')].find((li) =>
      li.textContent?.includes(title),
    );
    return { ace: box(document.querySelector('[data-testid="map-ace"]')), node: box(item!) };
  }, title);
  expect(Math.abs(ace.top - node.top)).toBeLessThan(60);
  expect(Math.abs(ace.x + ace.width / 2 - (node.x + node.width / 2))).toBeLessThan(120);
}

test.describe('first run on a phone (375×667), keyboard only', () => {
  test.use({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  test('age gate → basics-01 at 3 stars → basics-02 opens → reload keeps it', async ({ page }) => {
    await firstRun(page, { reducedMotion: false });
  });
});

test.describe('first run on a laptop (1280×800), reduced motion, keyboard only', () => {
  test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  test('age gate → basics-01 at 3 stars → basics-02 opens → reload keeps it', async ({ page }) => {
    await firstRun(page, { reducedMotion: true });
  });
});
