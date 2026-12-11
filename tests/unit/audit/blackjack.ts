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
  dealerTable,
  DBUST,
} from './check';

// ---- Helpers for the Intermediate and Advanced levels ---------------------------------------

/** Dealer bust chance (6 decks) under S17 or H17, before the peek or (with `peek`) after it. */
const bustRule = (up: number, h17: boolean, peek = false) =>
  pct(dealerTable(DEFAULT_RULES.decks, h17, peek)[up][DBUST]);
const H17 = { dealerHitsSoft17: true };
/** Points of house edge a rule change adds to the default 6-deck S17 DAS 3:2 game. */
const edgeCost = (r: Partial<typeof DEFAULT_RULES>) => edge(r) - edge();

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
  // ---- Intermediate ----
  'bj-19': {
    '43.9': engine(() => bustRule(6, true)),
    '42.3': engine(() => bustRule(6, false)),
    '20.1': engine(() => bustRule(1, true, true)), // ace up, after the peek
    '16.7': engine(() => bustRule(1, false, true)),
    '0.01': [
      engine(() => evGap(strategy(H17).hard[11][1], 'double', 'hit')),
      engine(() => evGap(strategy(H17).soft[19][6], 'double', 'stand')),
    ],
    '0.003': engine(() => evGap(strategy(H17).soft[18][2], 'double', 'stand')),
    '0.06': engine(() => evGap(strategy(H17).soft[18][2], 'double', 'hit')),
    '0.21': engine(() => edgeCost(H17)),
    '0.02': given('distractor option'),
    '0.41': engine(() => edge()),
    '0.62': engine(() => edge(H17)),
  },
  'bj-21': {
    '0.41': engine(() => edge()),
    '0.19': engine(() => edge({ decks: 2 })),
    '0.33': engine(() => edge({ lateSurrender: true })),
    '0.55': engine(() => edge({ doubleAfterSplit: false })),
    '0.62': engine(() => edge(H17)),
    '1.77': engine(() => edge({ blackjackPays: 1.2 })),
    '0.21': engine(() => edgeCost(H17)),
    '0.14': engine(() => edgeCost({ doubleAfterSplit: false })),
    '0.07': engine(() => edgeCost({ lateSurrender: true })),
    '0.7': given('distractor option'),
    '0.76': [
      arith(() => 0.41 + 0.21 + 0.14),
      engine(() => edge({ dealerHitsSoft17: true, doubleAfterSplit: false })),
    ],
    '1.52': engine(() => edge({ decks: 2, lateSurrender: true, blackjackPays: 1.2 })),
    '0.26': engine(() => edgeCost({ decks: 2, lateSurrender: true })), // what the two good rules save
    '1.37': engine(
      () =>
        edge({ decks: 2, lateSurrender: true, blackjackPays: 1.2 }) - edge({ decks: 2, lateSurrender: true }),
    ),
  },
};
