/**
 * Campaign tiers on the map (review Part C, Phase 1): a finished tier folds into a summary row that
 * opens with the keyboard, a signpost marks where the next tier starts without covering any level,
 * tier bosses say what they need, and "Continue" goes tier by tier. Level ids and tiers come from the
 * generated metadata, so this covers whatever tiers a world has.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { lv, mapItem, META, seed, tabTo, tierOf, type MetaLevel } from './helpers';

const basics = META.find((w) => w.id === 'basics')!;
const beginner = basics.levels.filter((l) => tierOf(l) === 'beginner');
const intermediate = basics.levels.filter((l) => tierOf(l) === 'intermediate');

const box = async (l: Locator) => (await l.boundingBox())!;
const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const sign = (page: Page, tier: string) =>
  page.getByTestId('tier-sign').filter({ hasText: new RegExp(`^${tier}$`, 'i') });
/** Everything a level needs to open: the levels before it in its world, plus what it requires. */
const doneBefore = (world: { levels: MetaLevel[] }, level: MetaLevel) =>
  Object.fromEntries(
    [...world.levels.slice(0, world.levels.indexOf(level)).map((l) => l.id), ...level.unlock.requires].map(
      (id) => [id, lv(3)],
    ),
  );

test.skip(intermediate.length === 0, 'Basics has no Intermediate tier yet');

for (const width of [360, 1280]) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('a cleared Beginner tier folds; the Intermediate signpost and levels show; keyboard opens the fold', async ({
      page,
    }) => {
      await seed(page, Object.fromEntries(beginner.map((l) => [l.id, lv(2)])));
      await page.goto('/campaign/basics');
      const first = intermediate[0];

      // Folded: the Beginner levels are gone from the map; the first Intermediate level is next.
      const fold = page.getByTestId('tier-summary-beginner');
      await expect(fold).toHaveAttribute('aria-expanded', 'false');
      await expect(fold).toContainText('Beginner cleared');
      await expect(fold).toContainText(`${beginner.length} levels`);
      await expect(mapItem(page, beginner[0].title)).toHaveCount(0);
      await expect(mapItem(page, first.title).getByRole('link')).toHaveAccessibleName(
        /first Intermediate level.*next up/,
      );

      // The Intermediate signpost sits above the first Intermediate chip and covers nothing.
      const s = await box(sign(page, 'Intermediate'));
      const n = await box(mapItem(page, first.title));
      expect(s.y + s.height).toBeLessThanOrEqual(n.y + 2);

      // Ace waits at the first Intermediate level.
      const ace = await box(page.getByTestId('map-ace'));
      expect(Math.abs(ace.y - n.y)).toBeLessThan(70);

      // Keyboard: Tab to the fold and open it; the Beginner levels come back, with the sign between.
      await tabTo(page, fold);
      await page.keyboard.press('Enter');
      await expect(fold).toHaveAttribute('aria-expanded', 'true');
      await expect(fold).toContainText('Hide levels');
      await expect(mapItem(page, beginner[0].title)).toBeVisible();
      const b = await box(mapItem(page, beginner.at(-1)!.title));
      const s2 = await box(sign(page, 'Intermediate'));
      const n2 = await box(mapItem(page, first.title));
      expect(overlaps(s2, b)).toBe(false);
      expect(overlaps(s2, n2)).toBe(false);
      expect(s2.y).toBeGreaterThan(b.y);
      expect(s2.y).toBeLessThan(n2.y);
      await page.keyboard.press('Enter');
      await expect(fold).toHaveAttribute('aria-expanded', 'false');

      // No sideways scrolling.
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scroll).toBeLessThanOrEqual(width + 1);
    });
  });
}

test.describe('at 360px, a tier boss that is next up (wide ribbon label) clears the signpost below it', () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  for (const w of META.filter((x) => x.levels.some((l) => l.tier))) {
    for (const [tier, nextTier] of [
      ['beginner', 'Intermediate'],
      ['intermediate', 'Advanced'],
    ]) {
      const boss = w.levels.filter((l) => tierOf(l) === tier).at(-1);
      if (!boss || !w.levels.some((l) => tierOf(l) === nextTier.toLowerCase())) continue;
      test(`${w.id}: ${tier} boss`, async ({ page }) => {
        // Everything before the boss (and anything it requires) at ★★★: the boss is next up.
        await seed(page, doneBefore(w, boss));
        await page.goto(`/campaign/${w.id}`);
        const item = mapItem(page, boss.title);
        await expect(item.getByRole('link')).toHaveAccessibleName(/next up/);
        const b = await box(item);
        const s = await box(sign(page, nextTier));
        expect(overlaps(b, s), `${w.id} ${tier}: boss label vs signpost`).toBe(false);
        expect(s.y).toBeGreaterThanOrEqual(b.y + b.height - 1);
      });
    }
  }
});

test('the Intermediate checkpoint says how many tier stars it needs', async ({ page }) => {
  const boss = intermediate.at(-1)!;
  const need = boss.unlock.minTierStars;
  test.skip(need === undefined, 'no minTierStars on the checkpoint');
  // Every Intermediate level before the boss cleared with one star: required levels done, tier stars short.
  const have = intermediate.length - 1;
  test.skip(have >= need!, 'one star per level already meets the requirement');
  await seed(page, Object.fromEntries([...beginner, ...intermediate.slice(0, -1)].map((l) => [l.id, lv(1)])));
  await page.goto('/campaign/basics');
  const node = mapItem(page, boss.title);
  await expect(node).toContainText(`★ ${need} needed`);
  await expect(node).toContainText(
    `locked. Needs ${need} stars in this world’s Intermediate levels (you have ${have}).`,
  );
});

test('Continue campaign finishes every Beginner level first, then goes to the first Intermediate level', async ({
  page,
}) => {
  const allBeginner = META.flatMap((w) => w.levels.filter((l) => tierOf(l) === 'beginner'));
  const continueLink = page.getByRole('link', { name: /Continue campaign/ });

  // Everything Beginner done but one Baccarat level: Continue points there, not to basics-07.
  const bacLeft = META.find((w) => w.id === 'baccarat')!.levels[2];
  await seed(
    page,
    Object.fromEntries(allBeginner.filter((l) => l.id !== bacLeft.id).map((l) => [l.id, lv(1)])),
  );
  await page.goto('/');
  await expect(continueLink).toHaveAttribute('href', new RegExp(`/campaign/baccarat/${bacLeft.id}$`));

  // Every Beginner level done: Continue moves on to the first Intermediate level, in world order.
  const firstIntermediate = META.flatMap((w) => w.levels).find((l) => tierOf(l) === 'intermediate')!;
  await page.evaluate((id) => {
    const s = JSON.parse(localStorage.getItem('oddslab:v1')!);
    s.state.progress.campaign.levels[id] = { stars: 1, bestAccuracy: 1, completions: 1, lastPlayed: 0 };
    localStorage.setItem('oddslab:v1', JSON.stringify(s));
  }, bacLeft.id);
  await page.reload();
  await expect(continueLink).toHaveAttribute('href', new RegExp(`/${firstIntermediate.id}$`));
});
