import { expect, test, type Locator, type Page } from '@playwright/test';

// iPhone SE size, the tightest common phone: the dealer's card and the answer buttons must both be
// on screen for every spot, including after "Next" (the page used to stay scrolled down).
test.use({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

/** What's not under the sticky header or the phone tab bar, in viewport coordinates. */
async function visibleBand(page: Page) {
  const header = (await page.locator('header').first().boundingBox())!;
  const tabs = await page.getByRole('navigation', { name: 'Tabs' }).boundingBox();
  return { top: header.y + header.height, bottom: tabs?.y ?? page.viewportSize()!.height };
}

/** Elements (by name) that are not fully inside the visible band; [] when all are. */
async function offScreen(page: Page, items: Record<string, Locator>) {
  const band = await visibleBand(page);
  const out: string[] = [];
  for (const [name, loc] of Object.entries(items)) {
    const box = await loc.boundingBox();
    if (!box) out.push(`${name}: not rendered`);
    else if (box.y < band.top - 1 || box.y + box.height > band.bottom + 1)
      out.push(
        `${name}: ${Math.round(box.y)}–${Math.round(box.y + box.height)} (visible ${band.top}–${band.bottom})`,
      );
  }
  return out;
}

for (const reducedMotion of [false, true]) {
  test(`phone drill keeps the dealer card and the buttons in view${reducedMotion ? ' (reduced motion)' : ''}`, async ({
    page,
  }) => {
    await page.addInitScript(
      (reduced) =>
        localStorage.setItem(
          'oddslab:v1',
          JSON.stringify({
            version: 1,
            state: { ageGate: 'adult', ...(reduced ? { settings: { reducedMotion: 'on' } } : {}) },
          }),
        ),
      reducedMotion,
    );
    await page.goto('/blackjack/train');
    const drill = page.getByTestId('drill');
    await expect(drill).toBeVisible({ timeout: 20_000 });

    for (let i = 0; i < 5; i++) {
      const label = drill.getByText(/^Dealer shows /);
      // The dealer's hand: face-down hole card first, then the upcard.
      const upcard = label.locator('xpath=..').getByRole('img').nth(1);
      await expect(upcard).not.toHaveAccessibleName('Face-down card');
      const buttons = drill.getByRole('group', { name: 'Your decision' });
      await expect
        .poll(() => offScreen(page, { 'dealer label': label, 'dealer upcard': upcard, buttons }), {
          message: `spot ${i + 1}`,
        })
        .toEqual([]);

      await page.keyboard.press(i % 2 ? 's' : 'h');
      await expect(page.getByTestId('drill-feedback')).toBeVisible();
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('drill-feedback')).toHaveCount(0);
    }
  });
}
