/**
 * Ace's visor wardrobe (redesign §2.3): each world's mastery badge unlocks that world's visor colors.
 * No currency, nothing random: it's derived from badges the player already earned. The badge ids are
 * listed here (not imported from the level data) so the store can validate without loading levels;
 * tests/unit/visors.test.ts checks they match the worlds.
 */
export const VISOR_BADGES = {
  basics: 'badge-basics',
  baccarat: 'badge-baccarat',
  blackjack: 'badge-blackjack',
  poker: 'badge-poker',
  roulette: 'badge-roulette',
  craps: 'badge-craps',
  'casino-night': 'badge-graduate',
} as const;
export type VisorStyle = keyof typeof VISOR_BADGES;

export const isVisorStyle = (x: unknown): x is VisorStyle =>
  typeof x === 'string' && Object.prototype.hasOwnProperty.call(VISOR_BADGES, x);

/** Visors this player can wear: one per earned mastery badge. */
export const unlockedVisors = (badges: readonly string[]): VisorStyle[] =>
  (Object.keys(VISOR_BADGES) as VisorStyle[]).filter((w) => badges.includes(VISOR_BADGES[w]));
