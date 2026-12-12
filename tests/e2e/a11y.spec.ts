import AxeBuilder from '@axe-core/playwright';
import { META, tierOf } from './helpers';
import { expect, test } from '@playwright/test';

const ROUTES = [
  '/',
  '/campaign',
  '/campaign/basics',
  '/campaign/baccarat',
  '/campaign/blackjack',
  '/campaign/poker',
  '/campaign/roulette',
  '/campaign/craps',
  '/campaign/casino-night',
  '/campaign/basics/basics-01',
  '/basics',
  '/blackjack',
  '/blackjack/odds',
  '/blackjack/strategy',
  '/blackjack/train',
  '/blackjack/play',
  '/poker',
  '/poker/odds',
  '/poker/play',
  '/baccarat',
  '/baccarat/odds',
  '/baccarat/play',
  '/roulette/play',
  '/craps/odds',
  '/craps/play',
  '/explorer',
  '/bankroll',
  '/progress',
  '/glossary',
  '/responsible-gambling',
  '/about',
  '/privacy',
  '/certificate',
  '/certificate/advanced',
  '/placement',
  '/practice',
];

// Both themes, with reduced motion on and off (redesign spec §7, step C).
for (const theme of ['dark', 'light'] as const) {
  for (const motion of ['on', 'off'] as const)
    test(`no serious accessibility violations (${theme} theme, reduced motion ${motion})`, async ({
      page,
    }) => {
      test.setTimeout(300_000);
      await page.addInitScript(
        ([theme, motion]) => {
          localStorage.setItem(
            'oddslab:v1',
            JSON.stringify({
              version: 1,
              state: { ageGate: 'adult', settings: { theme, reducedMotion: motion } },
            }),
          );
        },
        [theme, motion],
      );
      const problems: string[] = [];
      for (const route of ROUTES) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(400);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        for (const v of results.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical')) {
          problems.push(
            `${route} [${v.impact}] ${v.id}: ${v.nodes
              .slice(0, 3)
              .map((n) => n.target.join(' '))
              .join(' | ')}`,
          );
        }
      }
      expect(problems, problems.join('\n')).toEqual([]);
    });
}

test('no horizontal scrolling at 360px on any page (real phone emulation)', async ({ browser }) => {
  test.setTimeout(240_000);
  // isMobile matters: a phone widens its layout viewport to fit overflowing content, which hides
  // overflow from scrollWidth − clientWidth. innerWidth > 360 catches that case.
  const ctx = await browser.newContext({
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  await ctx.addInitScript(() =>
    localStorage.setItem(
      'oddslab:v1',
      JSON.stringify({ version: 1, state: { ageGate: 'adult', settings: { reducedMotion: 'on' } } }),
    ),
  );
  const page = await ctx.newPage();
  const wide: string[] = [];
  for (const route of ROUTES) {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => ({
      inner: window.innerWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    if (m.inner > 361 || m.scroll > 361) wide.push(`${route}: layout ${m.inner}px, content ${m.scroll}px`);
  }
  expect(wide, wide.join('\n')).toEqual([]);
  await ctx.close();
});

test('interactive states have no serious violations', async ({ page }) => {
  test.setTimeout(180_000);
  const problems: string[] = [];
  const check = async (label: string) => {
    // Let one-off animations (a feedback card fading in) finish: mid-fade text isn't a real contrast
    // failure. Endless ones (Ace bobbing) are skipped, since they never finish.
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect?.getTiming().iterations !== Infinity)
          .map((a) => a.finished.catch(() => undefined)),
      ),
    );
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    for (const v of r.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical'))
      problems.push(
        `${label} [${v.impact}] ${v.id}: ${v.nodes
          .slice(0, 2)
          .map((n) => n.target.join(' '))
          .join(' | ')}`,
      );
  };
  await page.goto('/');
  await expect(page.getByRole('dialog')).toBeVisible();
  await check('age gate');
  await page.getByRole('button', { name: /18 or older/i }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await check('settings dialog');
  await page.keyboard.press('Escape');
  await page.goto('/blackjack/train');
  await expect(page.getByTestId('drill')).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('h');
  await expect(page.getByTestId('drill-feedback')).toBeVisible();
  await check('drill feedback');
  await page.goto('/blackjack/play');
  await expect(page.getByTestId('blackjack-table')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: /^Deal/ }).click();
  await page.waitForTimeout(500);
  await check('blackjack mid-hand');
  await page.goto('/poker/play');
  await page.getByRole('button', { name: 'Deal' }).click();
  await page.waitForTimeout(1500);
  await check('poker mid-hand');
  await page.goto('/campaign/basics/basics-01');
  await page.getByRole('button', { name: 'Start level' }).click();
  await check('lesson level');
  expect(problems, problems.join('\n')).toEqual([]);
});

/**
 * The expansion's levels with everything unlocked (every level at ★★★, so each map also shows its
 * folded tiers): per world, the tier bosses, each tier's first level and one level of each type.
 */
const TIER_ROUTES = [
  ...new Set(
    META.flatMap((w) => {
      const added = w.levels.filter((l) => l.tier);
      const picks = [
        ...added.filter((l) => l.type === 'boss'),
        ...added.filter((l, i) => i === 0 || tierOf(added[i - 1]) !== tierOf(l)),
        ...['lesson', 'drill', 'scenario'].flatMap((t) => added.filter((l) => l.type === t).slice(0, 1)),
      ];
      return [`/campaign/${w.id}`, ...picks.map((l) => `/campaign/${w.id}/${l.id}`)];
    }),
  ),
];

for (const theme of ['dark', 'light'] as const) {
  for (const motion of ['on', 'off'] as const)
    test(`expansion levels unlocked: no serious violations (${theme} theme, reduced motion ${motion})`, async ({
      page,
    }) => {
      test.setTimeout(600_000);
      const levels = Object.fromEntries(
        META.flatMap((w) => w.levels).map((l) => [
          l.id,
          { stars: 3, bestAccuracy: 1, completions: 1, lastPlayed: 0 },
        ]),
      );
      await page.addInitScript(
        ([theme, motion, levels]) => {
          localStorage.setItem(
            'oddslab:v1',
            JSON.stringify({
              version: 1,
              state: {
                ageGate: 'adult',
                settings: { theme, reducedMotion: motion },
                progress: { campaign: { levels, badges: [] } },
              },
            }),
          );
        },
        [theme, motion, levels] as const,
      );
      const problems: string[] = [];
      for (const route of TIER_ROUTES) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(400);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        for (const v of results.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical'))
          problems.push(
            `${route} [${v.impact}] ${v.id}: ${v.nodes
              .slice(0, 3)
              .map((n) => n.target.join(' '))
              .join(' | ')}`,
          );
      }
      expect(problems, problems.join('\n')).toEqual([]);
    });
}
