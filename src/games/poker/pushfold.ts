/**
 * Short-stack push or fold: everyone folds to you in the small blind (blinds 0.5 and 1 big blind,
 * no antes, no ICM: chips are worth their face value). You move all-in for `stack` big blinds
 * (the effective stack) or fold. EVs are your stack change over the hand, in big blinds:
 *
 *   fold:  −0.5 (the small blind you posted)
 *   shove: P(fold) × 1 + P(call) × (equity × 2·stack − stack)
 *
 * P(call) = his calling combos your cards don't block ÷ the C(50,2) = 1,225 hands he can hold.
 * Equity when called is against that calling range. Hand vs range before the flop would be
 * 1,712,304 boards per combo, so it's a seeded Monte Carlo with a 95% half-width.
 */
import { equity } from './equity';
import { parseRange, rangeCombos } from './ranges';

export const SB_HANDS_AGAINST = (50 * 49) / 2;

export interface PushFoldResult {
  /** His calling combos that your cards don't block. */
  callCombos: number;
  pCall: number;
  /** Your equity when he calls (0 if he never can). */
  equity: number;
  /** 95% half-width on that equity, and the deals it's based on. */
  halfWidth: number;
  samples: number;
  evShove: number;
  evFold: number;
  /** 95% half-width on evShove, carried over from the equity. */
  evHalfWidth: number;
}

export function pushFoldEV(p: {
  hero: [number, number];
  /** Effective stack in big blinds (including the small blind you posted). */
  stack: number;
  /** His calling range in range notation, e.g. "22+, A2+, K8s+". */
  callRange: string;
  samples?: number;
  seed?: number;
}): PushFoldResult {
  const labels = parseRange(p.callRange);
  const callCombos = rangeCombos(labels, p.hero).length;
  const pCall = callCombos / SB_HANDS_AGAINST;
  const evFold = -0.5;
  if (!callCombos)
    return { callCombos, pCall, equity: 0, halfWidth: 0, samples: 0, evShove: 1, evFold, evHalfWidth: 0 };
  const r = equity({
    hero: p.hero,
    villains: [{ kind: 'range', labels }],
    board: [],
    samples: p.samples ?? 200_000,
    seed: p.seed ?? 1,
  });
  const evShove = (1 - pCall) * 1 + pCall * (r.equity * 2 * p.stack - p.stack);
  return {
    callCombos,
    pCall,
    equity: r.equity,
    halfWidth: r.halfWidth,
    samples: r.n,
    evShove,
    evFold,
    evHalfWidth: pCall * 2 * p.stack * r.halfWidth,
  };
}
