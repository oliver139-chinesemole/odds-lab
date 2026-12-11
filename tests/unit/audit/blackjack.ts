/** Content audit, Blackjack: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import {
  type AuditTable,
  DEFAULT_RULES,
  arith,
  bust,
  edge,
  engine,
  evGap,
  given,
  insuranceEV,
  pct,
  strategy,
} from './check';

export const BLACKJACK_AUDIT: AuditTable = {
  'bj-round': { '1.5': engine(() => DEFAULT_RULES.blackjackPays) },
  'bj-upcard': {
    '42': [engine(() => bust(6)), engine(() => bust(5))],
    '23': engine(() => bust(10, DEFAULT_RULES.decks, DEFAULT_RULES.dealerPeeks)), // after the peek
  },
  'bj-insurance': {
    '30.8': engine(() => pct(insuranceEV('infinite').pTen)),
    '7.7': engine(() => pct(-insuranceEV('infinite').ev)),
    '7.69': engine(() => pct(-insuranceEV('infinite').ev)),
  },
  'bj-04': {
    '40': engine(() => bust(4)),
    '42': [engine(() => bust(5)), engine(() => bust(6))],
    '21': engine(() => bust(10)), // before the peek, as the upcard chart shows
    '21.2': engine(() => bust(10, 'infinite')),
    '23': engine(() => bust(10, DEFAULT_RULES.decks, DEFAULT_RULES.dealerPeeks)), // after the peek
    '50': given('distractor option'),
    '5': given('distractor option'),
  },
  'bj-09': {
    // Half-bet insurance in a 6-deck shoe with the known cards removed (as the level's EV test does).
    '4.4': engine(() => pct(-insuranceEV(6, [1, 10, 10]).ev / 2)),
    '8.7': engine(() => pct(-insuranceEV(6, [1, 10, 10]).ev)),
    '3.9': engine(() => pct(-insuranceEV(6, [1, 1, 10]).ev / 2)),
  },
  'bj-10': {
    '0.41': engine(() => edge()),
    '1.23': engine(() => edge({ decks: 1, blackjackPays: 1.2, doubleAfterSplit: true })), // placard says DAS
    '0.65': engine(() => edge({ decks: 8, dealerHitsSoft17: true })),
    '1.2': arith(() => 6 / 5),
  },
  'bj-13': {
    '0.04': engine(() => evGap(strategy({}).hard[12][2], 'hit', 'stand')),
    '0.06': [
      engine(() => evGap(strategy({}).hard[11][10], 'double', 'hit')),
      engine(() => evGap(strategy({}).pair[8][10], 'split', 'hit')),
      engine(() => evGap(strategy({}).pair[8][10], 'split', 'stand')),
    ],
    '0.08': engine(() => evGap(strategy({}).soft[18][9], 'hit', 'stand')),
  },
  'bj-14': {
    '0.4': engine(() => edge()),
    '0.004': arith(() => 0.4 / 100),
    '4.80': arith(() => 80 * 15 * 0.004),
  },
};
