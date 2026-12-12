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
import {
  compTotal,
  dealerDistribution,
  fullShoe,
  insuranceEVFrom,
  removeCards,
  type Comp,
} from '../../../src/games/blackjack/probability';
import { buildStrategy } from '../../../src/games/blackjack/strategy';
import { INDEX_DECKS_LEFT, insuranceAtTrueCount, indexTable } from '../../../src/games/blackjack/indices';

// ---- Helpers for the Intermediate and Advanced levels ---------------------------------------

/** Dealer bust chance (6 decks) under S17 or H17, before the peek or (with `peek`) after it. */
const bustRule = (up: number, h17: boolean, peek = false) =>
  pct(dealerTable(DEFAULT_RULES.decks, h17, peek)[up][DBUST]);
const H17 = { dealerHitsSoft17: true };
/** Points of house edge a rule change adds to the default 6-deck S17 DAS 3:2 game. */
const edgeCost = (r: Partial<typeof DEFAULT_RULES>) => edge(r) - edge();

/**
 * bj-24's shoes: 4 decks left, with `k` small cards (k/5 each of 2–6) swapped for tens and aces
 * 4:1 (k > 0, shoe B), or the reverse (k < 0, shoe C). k = 0 is shoe A.
 */
function shoe4(k: number): Comp {
  const c = fullShoe(4);
  for (let v = 2; v <= 6; v++) c[v] -= k / 5;
  c[10] += (4 * k) / 5;
  c[1] += k / 5;
  return c;
}
const shoeCache = new Map<number, number>();
/** Player EV (%) of one round from that shoe, played perfectly for it. */
const shoeEV = (k: number) => {
  if (!shoeCache.has(k)) shoeCache.set(k, pct(buildStrategy(DEFAULT_RULES, shoe4(k)).overallEV));
  return shoeCache.get(k)!;
};
/** Chance (%) of being dealt a natural from that shoe. */
const naturalPct = (k: number) => {
  const c = shoe4(k);
  const n = compTotal(c);
  return pct(2 * (c[1] / n) * (c[10] / (n - 1)));
};
/** A dealer 6's bust chance (%) from that shoe (S17). */
const bust6 = (k: number) => pct(dealerDistribution(6, removeCards(shoe4(k), [6]), { h17: false })[DBUST]);
/** Insurance at a whole true count in the index model (per unit insured). */
const insAt = (tc: number) => insuranceAtTrueCount(INDEX_DECKS_LEFT, tc);
const insIndex = () => indexTable({ rules: DEFAULT_RULES }).plays.find((p) => p.play.kind === 'insurance')!;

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
  // ---- Advanced ----
  'bj-24': {
    '0.35': engine(() => shoeEV(0)), // shoe A: house edge
    '0.93': engine(() => shoeEV(5)), // shoe B: player edge
    '1.3': engine(() => shoeEV(5) - shoeEV(0)),
    '0.01': given('distractor option'),
    '5.37': engine(() => naturalPct(5)),
    '4.76': engine(() => naturalPct(0)),
    '43.8': engine(() => bust6(5)),
    '42.3': engine(() => bust6(0)),
    '1.63': engine(() => shoeEV(-5)), // shoe C: house edge
    '4.18': engine(() => naturalPct(-5)),
  },
  'bj-28': {
    '30.8': engine(() => pct(insuranceEV('infinite').pTen)),
    '7.4': engine(() => pct(insuranceEV(6).ev)),
    '30.9': engine(() => pct(insuranceEV(6).pTen)),
    '0.309': arith(() => 96 / 311),
    '0.074': engine(() => insuranceEV(6).ev), // the exact value the rounded arithmetic approximates
    // 78 unseen cards, 30 of them tens (5 each of 2–6 and A, 6 each of 7–9).
    '15': engine(() => pct(insuranceEVFrom([0, 5, 5, 5, 5, 5, 5, 6, 6, 6, 30]).ev)),
    '38.5': [
      arith(() => (100 * 30) / 78),
      engine(() => pct(insuranceEVFrom([0, 5, 5, 5, 5, 5, 5, 6, 6, 6, 30]).pTen)),
    ],
    '0.385': arith(() => 30 / 78),
    '0.15': engine(() => insuranceEVFrom([0, 5, 5, 5, 5, 5, 5, 6, 6, 6, 30]).ev),
    '3.3': engine(() => insIndex().crossing!),
    '33.1': engine(() => pct(insAt(3).pTen)),
    '0.8': engine(() => pct(insAt(3).ev)),
    '33.8': engine(() => pct(insAt(4).pTen)),
    '1.5': engine(() => pct(insAt(4).ev)),
    '34.6': engine(() => pct(insAt(5).pTen)),
    '3.8': engine(() => pct(insAt(5).ev)),
    '0.02': engine(() => insAt(5).ev / 2), // per unit of the main bet: insurance costs half of it
    '31.5': engine(() => pct(insAt(1).pTen)),
    '5.4': engine(() => pct(insAt(1).ev)),
  },
};
