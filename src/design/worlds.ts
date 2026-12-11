/** World ids (campaign worlds) and the player's rank, which is computed from stars, never stored. */
// Metadata only: the header's rank must not pull every level's content into the app shell.
import { tierLevels, WORLD_META as WORLDS, worldStars } from '../features/campaign/levels/rules';
import type { ProgressState } from '../store/appStore';

export type WorldId = 'basics' | 'baccarat' | 'blackjack' | 'poker' | 'roulette' | 'craps' | 'casino-night';

export const RANKS = ['Rookie', 'Regular', 'Sharp', 'Odds Master'] as const;
/**
 * Share of the Beginner stars needed for each rank. Stars from every tier count toward it, but the
 * thresholds are fixed to the Beginner levels, so adding tiers can only raise a rank, never lower it.
 */
const RANK_AT = [0, 0.1, 0.35, 0.7];

const beginnerMax = () => WORLDS.reduce((s, w) => s + tierLevels(w, 'beginner').length * 3, 0);

export function totalStars(progress: ProgressState): { stars: number; max: number } {
  const stars = WORLDS.reduce((s, w) => s + worldStars(progress, w), 0);
  const max = WORLDS.reduce((s, w) => s + w.levels.length * 3, 0);
  return { stars, max };
}

export function rankOf(progress: ProgressState): {
  title: (typeof RANKS)[number];
  stars: number;
  max: number;
  /** Stars still needed for the next rank (null at the top). */
  toNext: number | null;
} {
  const { stars, max } = totalStars(progress);
  const base = beginnerMax();
  let i = 0;
  while (i + 1 < RANKS.length && stars >= Math.ceil(RANK_AT[i + 1] * base)) i++;
  const toNext = i + 1 < RANKS.length ? Math.ceil(RANK_AT[i + 1] * base) - stars : null;
  return { title: RANKS[i], stars, max, toNext };
}
