/**
 * Named Monte Carlo trials. A factory takes plain params and returns a trial function.
 * Workers can't receive functions, so the UI refers to trials by id.
 */
import type { Outcome } from '../core/simulate';
import { randInt, type Rng } from '../core/rng';
import { baccaratTrialFactory } from '../games/baccarat/probability';

export const trialFactories = {
  /** Fair coin: key "H" or "T". */
  coin:
    () =>
    (rng: Rng): Outcome => ({ key: rng() < 0.5 ? 'H' : 'T' }),

  /** Sum of two dice: key "2".."12". */
  diceSum:
    () =>
    (rng: Rng): Outcome => ({ key: String(randInt(rng, 6) + randInt(rng, 6) + 2) }),

  /** One baccarat round from a continuously dealt shoe. */
  baccarat: (p?: { decks?: number; bet?: 'player' | 'banker' | 'tie' }) => baccaratTrialFactory(p),
};

export type TrialId = keyof typeof trialFactories;
