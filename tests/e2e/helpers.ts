/** Shared e2e helpers: the generated level metadata, seeded progress, and keyboard-only focus. */
import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page } from '@playwright/test';

export interface MetaLevel {
  id: string;
  title: string;
  type: string;
  tier?: string;
  unlock: { requires: string[]; minTierStars?: number };
}
/** Every world's levels (no content), as the app shell sees them. */
export const META: { id: string; levels: MetaLevel[] }[] = JSON.parse(
  readFileSync(new URL('../../src/features/campaign/levels/meta.generated.json', import.meta.url), 'utf8'),
);
export const tierOf = (l: { tier?: string }) => l.tier ?? 'beginner';

export type Lv = { stars: number; bestAccuracy: number; completions: number; lastPlayed: number };
export const lv = (stars: number): Lv => ({ stars, bestAccuracy: 1, completions: 1, lastPlayed: 0 });

/** An adult visitor with reduced motion on and these levels played; applied once per tab. */
export async function seed(page: Page, levels: Record<string, Lv> = {}) {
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

/** Presses Tab until `target` has focus (fails if it never does), so every step is keyboard only. */
export async function tabTo(page: Page, target: Locator, max = 80) {
  await expect(target).toBeVisible();
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached ${target}`);
}

/**
 * A level's item on the world map, matched by its visible label. (Its title also appears in the
 * next level's hidden lock reason, "Finish “…” first.", so a plain text filter finds two items.)
 */
export const mapItem = (page: Page, title: string) =>
  page.locator('ol[aria-label="Levels"] > li').filter({ has: page.getByText(title, { exact: true }) });
