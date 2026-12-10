/**
 * Simple spaced repetition: each spot has a weight (default 1). A miss doubles it (max 8),
 * a correct answer shrinks it back toward 1. Spots are drawn in proportion to weight.
 */
import type { Rng } from '../../core/rng';
import { EMPTY_DRILL, type DrillStats, type ProgressState } from '../../store/appStore';
import type { DrillContext, DrillPool, DrillSpot } from './types';

export const MAX_WEIGHT = 8;

export function nextWeight(w: number | undefined, correct: boolean): number {
  const cur = w ?? 1;
  return correct ? Math.max(1, cur * 0.6) : Math.min(MAX_WEIGHT, cur * 2 + 1);
}

export function pickWeighted(
  ids: readonly string[],
  weights: Record<string, number>,
  rng: Rng,
  avoid?: string,
): string {
  const pool = ids.length > 1 && avoid ? ids.filter((i) => i !== avoid) : ids;
  let total = 0;
  for (const id of pool) total += weights[id] ?? 1;
  let u = rng() * total;
  for (const id of pool) {
    u -= weights[id] ?? 1;
    if (u < 0) return id;
  }
  return pool[pool.length - 1];
}

/** Spots the player struggles with, weakest first. */
export function weakSpots(stats: DrillStats | undefined, limit = 20): string[] {
  if (!stats) return [];
  return Object.entries(stats.weights)
    .filter(([, w]) => w > 1.05)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id);
}

export function nextSpot(
  pool: DrillPool,
  rng: Rng,
  weights: Record<string, number>,
  opts: { filter?: string; ids?: string[]; avoid?: string; context?: DrillContext },
): DrillSpot {
  const ids = opts.ids?.length ? opts.ids : pool.ids?.(opts.filter, opts.context);
  if (ids?.length && pool.fromId)
    return pool.fromId(pickWeighted(ids, weights, rng, opts.avoid), rng, opts.context);
  if (pool.generate) return pool.generate(rng, opts.filter, opts.context);
  throw new Error(`Drill pool ${pool.id} cannot produce spots`);
}

const dayStart = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Record one answer: update the spot weight, lifetime misses and the per-day accuracy history. */
export function recordAnswer(
  p: ProgressState,
  drillKey: string,
  spotId: string,
  correct: boolean,
  now = Date.now(),
): ProgressState {
  const d = p.drills[drillKey] ?? EMPTY_DRILL;
  const history = d.history.slice();
  const today = dayStart(now);
  const last = history[history.length - 1];
  if (last && dayStart(last.t) === today)
    history[history.length - 1] = {
      t: last.t,
      correct: last.correct + (correct ? 1 : 0),
      total: last.total + 1,
    };
  else history.push({ t: now, correct: correct ? 1 : 0, total: 1 });
  return {
    ...p,
    drills: {
      ...p.drills,
      [drillKey]: {
        history: history.slice(-365),
        weights: { ...d.weights, [spotId]: nextWeight(d.weights[spotId], correct) },
        misses: correct ? d.misses : { ...d.misses, [spotId]: (d.misses[spotId] ?? 0) + 1 },
        seen: { ...d.seen, [spotId]: (d.seen[spotId] ?? 0) + 1 },
      },
    },
  };
}
