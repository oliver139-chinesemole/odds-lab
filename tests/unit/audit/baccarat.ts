/** Content audit, Baccarat: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import { Z95 } from '../../../src/core/stats';
import {
  BET_RULES,
  bankerRule,
  betMoments,
  pAheadAfter,
  priceBet,
} from '../../../src/games/baccarat/probability';
import { type AuditTable, PAYOUTS, bac, engine, f, given, pct } from './check';

// ---- Baccarat helpers for the Intermediate and Advanced levels ------------------------------

const memo = <T>(fn: () => T) => {
  let v: T | undefined;
  return () => (v ??= fn());
};
const price = (k: keyof typeof BET_RULES) => priceBet(BET_RULES[k]);
const bankerSd = memo(() => betMoments(price('banker').outcomes).sd);
const pAhead = (hands: number) => pct(pAheadAfter(price('banker').outcomes, hands));

export const BACCARAT_AUDIT: AuditTable = {
  'baccarat-how': { '5': engine(() => pct(1 - PAYOUTS.banker)) },
  'baccarat-bet-choice': {
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '5': engine(() => pct(1 - PAYOUTS.banker)),
    '1.24': engine(() => pct(bac().houseEdge.player)),
    '9.5': engine(() => pct(bac().probs.tie)),
    '14.4': engine(() => pct(bac().houseEdge.tie)),
    '10.4': engine(() => pct(bac().houseEdge.playerPair)),
    '0.458597': engine(() => bac().probs.banker),
    '0.95': engine(() => PAYOUTS.banker),
    '0.446247': engine(() => bac().probs.player),
    '0.010579': engine(() => bac().houseEdge.banker),
    '0.095156': engine(() => bac().probs.tie),
    '0.904844': engine(() => 1 - bac().probs.tie),
    '0.143596': engine(() => bac().houseEdge.tie),
    '7.47': engine(() => pct(f(bac().pairProb))),
    '10.36': engine(() => pct(bac().houseEdge.playerPair)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
    '0.1436': engine(() => bac().houseEdge.tie),
    '143.60': engine(() => 100 * 10 * bac().houseEdge.tie),
  },
  'baccarat-scoreboard': { '10,000': given('number of simulated shoes') },
  'bac-04': {
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '1.24': engine(() => pct(bac().houseEdge.player)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
    '10.36': engine(() => pct(bac().houseEdge.playerPair)),
    '9.5': engine(() => pct(bac().probs.tie)),
    '7.5': engine(() => pct(f(bac().pairProb))),
    '12.4': engine(() => (1 - f(bac().pairProb)) / f(bac().pairProb)), // fair payout, to 1
    '1.0579': engine(() => pct(bac().houseEdge.banker)),
    '6.35': engine(() => 60 * 10 * bac().houseEdge.banker),
    // C5 top-up
    '1.2351': engine(() => pct(bac().houseEdge.player)),
    '1.77': engine(() => 100 * 10 * (bac().houseEdge.player - bac().houseEdge.banker)),
  },
  'bac-05': { '10,000': given('number of simulated shoes') },

  // ---- Intermediate ----
  'bac-09': {
    '45.86': engine(() => pct(bac().probs.banker)),
    '44.62': engine(() => pct(bac().probs.player)),
    '9.52': engine(() => pct(bac().probs.tie)),
    '1.24': engine(() => pct(priceBet(bankerRule(0)).ev)), // even-money Banker = Player's edge
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '5': engine(() => pct(1 - PAYOUTS.banker)),
    '0.95': engine(() => PAYOUTS.banker),
    '45.8597': engine(() => pct(bac().probs.banker)),
    '44.6247': engine(() => pct(bac().probs.player)),
    '1.0579': engine(() => pct(bac().houseEdge.banker)),
    '4': given('the commission this table charges (a rule input)'),
    '0.60': engine(() => pct(priceBet(bankerRule(0.04)).houseEdge)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
    '2.7': engine(() => pct(1 - bac().probs.player / bac().probs.banker)),
    '2.69': engine(() => pct(1 - bac().probs.player / bac().probs.banker)),
    '1': given('wrong answer option'),
    '10': given('wrong answer option'),
    '0.5993': engine(() => pct(priceBet(bankerRule(0.04)).houseEdge)),
    '5.99': engine(() => 100 * 10 * priceBet(bankerRule(0.04)).houseEdge),
    '10.58': engine(() => 100 * 10 * bac().houseEdge.banker),
  },
  'bac-10': {
    '0.95': engine(() => PAYOUTS.banker),
    '0.93': engine(bankerSd),
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '1.0579': engine(() => pct(bac().houseEdge.banker)),
    '10.58': engine(() => 100 * 10 * bac().houseEdge.banker),
    '9.3': given('wrong answer option (a tenth of the right one)'),
    '95': given('coverage of the ±1.96 standard deviation range'),
    '1.96': engine(() => Z95),
    '92.74': engine(() => 10 * Math.sqrt(100) * bankerSd()),
    '45': engine(() => pAhead(100)),
    '5': given('wrong answer option'),
    '50': given('wrong answer option'),
    '90': given('wrong answer option'),
    '44.74': engine(() => pAhead(100)),
    '10,000': given('number of hands in the question'),
    '13': engine(() => pAhead(10_000)),
    '0': given('wrong answer option'),
    '12.69': engine(() => pAhead(10_000)),
  },
};
