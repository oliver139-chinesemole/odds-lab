/** Content audit, Baccarat: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import { confidenceInterval95, Z95 } from '../../../src/core/stats';
import {
  BET_RULES,
  bankerRule,
  betMoments,
  effectOfRemoval,
  enumerateHands,
  evAfterRemoving,
  followTheShoeEdge,
  pAheadAfter,
  priceBet,
  shoeComposition,
} from '../../../src/games/baccarat/probability';
import { nextAfterWinner } from '../../../src/games/baccarat/streaks';
import { type AuditTable, PAYOUTS, bac, engine, f, given, pct } from './check';

// ---- Baccarat helpers for the Intermediate and Advanced levels ------------------------------

const memo = <T>(fn: () => T) => {
  let v: T | undefined;
  return () => (v ??= fn());
};
const price = (k: keyof typeof BET_RULES) => priceBet(BET_RULES[k]);
const edge = (k: keyof typeof BET_RULES) => pct(price(k).houseEdge);
/** Fair payout (to 1) of a bet that wins with probability p. */
const fair = (p: number) => (1 - p) / p;
const bankerSd = memo(() => betMoments(price('banker').outcomes).sd);
const pAhead = (hands: number) => pct(pAheadAfter(price('banker').outcomes, hands));
/** P(Banker wins with a final total of 6), from the exact hand table. */
const bankerWinsWith6 = memo(() => {
  const t = enumerateHands(shoeComposition(8));
  const w = t.cells.filter((c) => c.banker > c.player && c.banker === 6).reduce((s, c) => s + c.weight, 0);
  return w / t.total;
});
/** bac-15: the scoreboard-follow study, 10,000 dealt 8-deck shoes from a fixed seed. */
const FOLLOW_STUDY = { shoes: 10_000, seed: 20261211 };
const follow = memo(() => nextAfterWinner(FOLLOW_STUDY));
const afterWin = (side: 'afterBanker' | 'afterPlayer') => {
  const a = follow()[side];
  const n = a.B + a.P + a.T;
  const ci = confidenceInterval95(a.B / n, n);
  return { p: pct(a.B / n), low: pct(ci.low), high: pct(ci.high) };
};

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

  // ---- Advanced ----
  'bac-12': {
    '1.24': engine(() => pct(bac().houseEdge.player)),
    '2.25': engine(() => pct(price('dragon7').pWin)),
    '0.2': given('wrong answer option'),
    '9.5': given('wrong answer option'),
    '22': given('wrong answer option'),
    '2.2534': engine(() => pct(price('dragon7').pWin)),
    '1 in 44': engine(() => 1 / price('dragon7').pWin),
    '1.02': engine(() => edge('ezBanker')),
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '5': engine(() => pct(1 - PAYOUTS.banker)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
    '1.46': engine(() => edge('super6Banker')),
    '0.5': given('wrong answer option'),
    '5.39': engine(() => pct(bankerWinsWith6())),
    '1.4581': engine(() => edge('super6Banker')),
    '14.58': engine(() => 100 * 10 * price('super6Banker').houseEdge),
    '10.18': engine(() => 100 * 10 * price('ezBanker').houseEdge),
  },
  'bac-13': {
    '2.25': engine(() => pct(price('dragon7').pWin)),
    '43.4': engine(() => fair(price('dragon7').pWin)),
    '7.61': engine(() => edge('dragon7')),
    '1 in 44': engine(() => 1 / price('dragon7').pWin),
    '3.45': engine(() => pct(price('panda8').pWin)),
    '27.9': engine(() => fair(price('panda8').pWin)),
    '10.19': engine(() => edge('panda8')),
    '1 in 29': engine(() => 1 / price('panda8').pWin),
    '10.36': engine(() => pct(bac().houseEdge.playerPair)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '7.6113': engine(() => edge('dragon7')),
    '30.45': engine(() => 80 * 5 * price('dragon7').houseEdge),
    '4.23': engine(() => 80 * 5 * bac().houseEdge.banker),
    '7.47': engine(() => pct(f(bac().pairProb))),
  },
  'bac-14': {
    '0.01': engine(() => pct(effectOfRemoval(BET_RULES.banker)[4])),
    '0.1': given('wrong answer option'),
    '1': given('wrong answer option'),
    '1.058': engine(() => pct(bac().houseEdge.banker)),
    '1.046': engine(() => pct(-evAfterRemoving(BET_RULES.banker, { 4: 1 }))),
    '0.012': engine(() => pct(effectOfRemoval(BET_RULES.banker)[4])),
    '0.74': engine(() => pct(-evAfterRemoving(BET_RULES.banker, { 4: 32 }))),
    '1.56': engine(() => pct(-evAfterRemoving(BET_RULES.player, { 4: 32 }))),
    '0.54': engine(() => pct(effectOfRemoval(BET_RULES.dragon7)[8])),
  },
  'bac-15': {
    '10,000': given('number of simulated shoes'),
    '45.9': [engine(() => afterWin('afterBanker').p), engine(() => afterWin('afterPlayer').high)],
    '95': given('confidence level'),
    '45.7': [engine(() => afterWin('afterBanker').low), engine(() => afterWin('afterPlayer').p)],
    '46.0': engine(() => afterWin('afterBanker').high),
    '45.86': engine(() => pct(bac().probs.banker)),
    '45.6': engine(() => afterWin('afterPlayer').low),
    '1.15': engine(() => pct(followTheShoeEdge())),
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '1.24': engine(() => pct(bac().houseEdge.player)),
    '0': given('wrong answer option'),
    '14': given('wrong answer option'),
    '1.1453': engine(() => pct(followTheShoeEdge())),
    '9.16': engine(() => 80 * 10 * followTheShoeEdge()),
    '8.46': engine(() => 80 * 10 * bac().houseEdge.banker),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
  },
};
