/** World ids (campaign worlds) and the player's rank, which is computed from stars, never stored. */
import { worldStars, WORLDS } from '../features/campaign/levels';
import type { ProgressState } from '../store/appStore';

export type WorldId = 'basics' | 'baccarat' | 'blackjack' | 'poker' | 'roulette' | 'craps' | 'casino-night';

export const RANKS = ['Rookie', 'Regular', 'Sharp', 'Odds Master'] as const;
/** Share of all campaign stars needed for each rank. */
const RANK_AT = [0, 0.1, 0.35, 0.7];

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
  let i = 0;
  while (i + 1 < RANKS.length && stars >= Math.ceil(RANK_AT[i + 1] * max)) i++;
  const toNext = i + 1 < RANKS.length ? Math.ceil(RANK_AT[i + 1] * max) - stars : null;
  return { title: RANKS[i], stars, max, toNext };
}
