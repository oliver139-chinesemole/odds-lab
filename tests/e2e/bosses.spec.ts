/**
 * Every Intermediate and Advanced boss on a 360px phone, keyboard only (review Part E): it starts
 * with Enter, nothing scrolls sideways, and it can be played. Step and drill bosses are played to the
 * results; table bosses (and Casino Night's floor) for a few rounds with the game's own keys. Bosses
 * come from the generated level metadata, so new worlds are covered as they land.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { lv, META, seed, tabTo } from './helpers';

const BOSSES = META.flatMap((w) =>
  w.levels
    .filter((l) => l.type === 'boss' && l.tier)
    .map((l) => ({
      world: w.id,
      level: l,
      // Everything before it in its world, plus what it requires elsewhere (Casino Night).
      done: [...w.levels.slice(0, w.levels.indexOf(l)).map((x) => x.id), ...l.unlock.requires],
    })),
);

const noOverflow = async (page: Page, where: string) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    `${where}: no sideways scrolling`,
  ).toBeLessThanOrEqual(1);

/** One keyboard action at whatever is on screen. Returns false once the results are showing. */
async function act(page: Page): Promise<boolean> {
  const results = page.getByTestId('level-results');
  if (await results.isVisible()) return false;
  const limit = page.getByRole('alertdialog');
  if (await limit.isVisible()) {
    await page.keyboard.press('Enter'); // "Stick to my limit and leave" has focus
    return true;
  }
  const steps = page.getByTestId('steps-player');
  if (await steps.isVisible()) {
    const cont = steps.getByRole('button', { name: /^Continue/ });
    if (await cont.isVisible()) {
      await tabTo(page, cont);
      await page.keyboard.press('Enter');
      return true;
    }
    const box = steps.getByRole('textbox');
    if (await box.isVisible()) {
      await tabTo(page, box);
      await page.keyboard.type('1');
      await tabTo(page, steps.getByRole('button', { name: 'Check' }));
      await page.keyboard.press('Enter');
      return true;
    }
    await tabTo(page, steps.getByRole('button').first());
    await page.keyboard.press('Enter');
    return true;
  }
  const drill = page.getByTestId('drill');
  if (await drill.isVisible()) {
    const next = drill.getByRole('button', { name: /^Next|^See results/ });
    if (await next.isVisible()) {
      await page.keyboard.press('Enter');
      return true;
    }
    const box = drill.getByRole('textbox');
    if (await box.isVisible()) {
      await box.focus(); // autofocused by the drill; re-assert after any earlier Tab
      await page.keyboard.type('1');
      await page.keyboard.press('Enter');
      return true;
    }
    await tabTo(page, drill.getByRole('group', { name: 'Your decision' }).getByRole('button').first());
    await page.keyboard.press('Enter');
    return true;
  }
  // Table bosses: the same keys the Beginner boss tests use.
  if (await page.getByTestId('baccarat-table').isVisible()) {
    const nextHand = page.getByRole('button', { name: /Next hand/ });
    if (await nextHand.isVisible()) await page.keyboard.press('n');
    else {
      await page.keyboard.press('b');
      await page.keyboard.press('d');
    }
    return true;
  }
  if (await page.getByTestId('roulette-table').isVisible()) {
    await page.keyboard.press('b');
    await page.keyboard.press('Enter');
    return true;
  }
  if (await page.getByTestId('craps-table').isVisible()) {
    if (await page.getByText('OFF', { exact: true }).isVisible()) await page.keyboard.press('p');
    await page.keyboard.press('Enter');
    return true;
  }
  const actions = page.getByRole('group', { name: 'Your action' });
  if (await actions.isVisible()) {
    const stand = actions.getByRole('button', { name: /Stand/ });
    if (await stand.isVisible()) await page.keyboard.press((await stand.isEnabled()) ? 's' : 'h');
    else await page.keyboard.press('c'); // poker: check or call
    return true;
  }
  // Casino Night's floor: pick the first table.
  const floor = page.getByRole('list', { name: 'Tables' });
  if (await floor.isVisible()) {
    await tabTo(page, floor.getByRole('button').first());
    await page.keyboard.press('Enter');
    return true;
  }
  const insurance = page.getByRole('button', { name: /No insurance/ });
  if (await insurance.isVisible()) {
    await page.keyboard.press('n');
    return true;
  }
  const deal = page.getByRole('button', { name: /^(Deal|Next round|Next hand)/ });
  if (await deal.isVisible()) {
    await tabTo(page, deal);
    await page.keyboard.press('Enter');
    return true;
  }
  await page.waitForTimeout(150); // between rounds: let the table settle
  return true;
}

test.describe('new bosses on a phone, keyboard only', () => {
  test.use({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });

  for (const { world, level, done } of BOSSES) {
    test(`${level.id}: ${level.title}`, async ({ page }) => {
      test.setTimeout(240_000);
      await seed(page, Object.fromEntries(done.map((id) => [id, lv(3)])));
      await page.goto(`/campaign/${world}/${level.id}`);
      await expect(page.getByRole('button', { name: 'Start level' })).toBeFocused();
      await noOverflow(page, 'intro');
      await page.keyboard.press('Enter');
      // Tables with a budget ask you to sit down first; poker tables open straight away.
      const sit = page.getByRole('button', { name: 'Sit down at the table' });
      const tableNow = page.locator('[data-testid$="-table"]');
      await expect(
        sit.or(tableNow).or(page.getByTestId('steps-player')).or(page.getByTestId('drill')).first(),
      ).toBeVisible();
      const table = (await sit.isVisible()) || (await tableNow.first().isVisible());
      if (await sit.isVisible()) {
        await tabTo(page, sit);
        await page.keyboard.press('Enter');
      }
      await noOverflow(page, 'first screen');
      // A few moves in (a question, a drill spot or a dealt round), check the screen with axe.
      for (let i = 0; i < 3 && (await act(page)); i++);
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(
        axe.violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
      ).toEqual([]);
      // Steps and drills run to the results; tables are checked over a few rounds.
      const budget = table ? 30 : 400;
      for (let i = 0; i < budget && (await act(page)); i++);
      await noOverflow(page, 'after playing');
      if (!table) await expect(page.getByTestId('level-results')).toBeVisible();
    });
  }
});
