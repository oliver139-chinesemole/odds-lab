import { expect, test, type Page } from '@playwright/test';

type Lv = { stars: number; bestAccuracy: number; completions: number; lastPlayed: number };
const lv = (stars: number): Lv => ({ stars, bestAccuracy: 1, completions: 1, lastPlayed: 0 });

async function seed(page: Page, levels: Record<string, Lv> = {}) {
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

test('A7: a deep link to a locked level says why and links to the level that opens it', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('oddslab:v1', JSON.stringify({ version: 1, state: { ageGate: 'adult' } })),
  );
  await page.goto('/campaign/craps/cr-06');
  await expect(page).toHaveURL(/\/campaign\/craps\/cr-06$/);
  const locked = page.getByTestId('level-locked');
  await expect(locked).toBeVisible();
  await expect(locked.getByRole('heading', { name: 'Locked' })).toBeVisible();
  await expect(locked).toContainText(/Finish “.+” first\./);
  const go = locked.getByRole('link', { name: /^Go to “.+”$/ });
  await expect(go).toHaveAttribute('href', /\/campaign\/craps\/cr-05$/);
  await go.click();
  await expect(page).toHaveURL(/\/campaign\/craps\/cr-05$/);
});

/** Every level id per world (for "all done" and "boss is next" states). */
const WORLD_LEVELS: Record<string, string[]> = {
  basics: ['basics-01', 'basics-02', 'basics-03', 'basics-04', 'basics-05', 'basics-06'],
  baccarat: ['bac-01', 'bac-02', 'bac-03', 'bac-04', 'bac-05', 'bac-06'],
  blackjack: Array.from({ length: 15 }, (_, i) => `bj-${String(i + 1).padStart(2, '0')}`),
  poker: [
    ...Array.from({ length: 12 }, (_, i) => `pk-${String(i + 1).padStart(2, '0')}`),
    'pk-ranges',
    'pk-13',
    'pk-14',
    'pk-15',
  ],
  roulette: ['rl-01', 'rl-02', 'rl-03', 'rl-04', 'rl-05'],
  craps: ['cr-01', 'cr-02', 'cr-03', 'cr-04', 'cr-05', 'cr-06'],
  'casino-night': ['cn-01'],
};

const STATES: Record<string, () => Record<string, Lv>> = {
  fresh: () => ({}),
  'all done': () =>
    Object.fromEntries(
      Object.values(WORLD_LEVELS)
        .flat()
        .map((id) => [id, lv(3)]),
    ),
  // The boss is the current node: its label becomes the wider-padded ribbon and can wrap to 3 lines.
  'boss next': () =>
    Object.fromEntries(
      Object.entries(WORLD_LEVELS).flatMap(([w, ids]) =>
        (w === 'casino-night' ? [] : ids.slice(0, -1)).map((id) => [id, lv(3)] as const),
      ),
    ),
};

test.describe('A2: at 360px the last level label clears the badge caption', () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  for (const [state, levels] of Object.entries(STATES)) {
    test(state, async ({ page }) => {
      await seed(page, levels());
      for (const world of Object.keys(WORLD_LEVELS)) {
        await page.goto(`/campaign/${world}`);
        const caption = page.locator('p', { hasText: /^Badge:/ });
        await expect(caption).toBeVisible();
        const last = page.locator('ol[aria-label="Levels"] > li').last();
        const label = last.locator('[class*="text-[13px]"]');
        await expect(label).toBeVisible();
        const cap = (await caption.boundingBox())!;
        for (const [name, box] of [
          ['label', (await label.boundingBox())!],
          ['node', (await last.boundingBox())!],
        ] as const) {
          const overlaps =
            box.x < cap.x + cap.width &&
            cap.x < box.x + box.width &&
            box.y < cap.y + cap.height &&
            cap.y < box.y + box.height;
          expect(overlaps, `${world}: last ${name} overlaps the badge caption`).toBe(false);
          expect(box.y + box.height, `${world}: last ${name} ends above the caption`).toBeLessThanOrEqual(
            cap.y,
          );
        }
      }
    });
  }
});

test('A3: a lesson answered wrong is not passed and does not unlock the next level', async ({ page }) => {
  await seed(page);
  await page.goto('/campaign/basics/basics-01');
  await page.getByRole('button', { name: 'Start level' }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('button', { name: /25%/ }).click(); // right: 50%
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('textbox').fill('50'); // right: 16.67
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('button', { name: /rigged/ }).click(); // right: "fairly often"
  await page.getByRole('button', { name: 'Continue →' }).click();

  const results = page.getByTestId('level-results');
  await expect(results).toBeVisible();
  await expect(results.getByText('Not passed yet: retry')).toBeVisible();
  await expect(results.getByText('Level complete')).toHaveCount(0);
  await expect(page.getByRole('img', { name: '0 of 3 stars' }).first()).toBeVisible();
  const review = page.getByTestId('results-review');
  await expect(review).toContainText('0 of 3 decisions right');
  await expect(review).toContainText('You chose: 25%');
  await expect(review).toContainText('Best choice: 50%');
  await expect(review).toContainText('Best choice: That happens fairly often by chance');
  await expect(results.getByRole('link', { name: /Next level/ })).toHaveCount(0);

  await results.getByRole('link', { name: 'World map' }).click();
  await expect(page.getByRole('link', { name: /Coin flips and the long run/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Dice sums/ })).toHaveCount(0);
  await page.goto('/campaign/basics/basics-02');
  await expect(page.getByTestId('level-locked')).toContainText('Finish “Coin flips and the long run” first.');
});
