/** Content audit, Probability Basics: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import {
  type AuditTable,
  arith,
  bac,
  betEV,
  bust,
  DBUST,
  dealerTable,
  engine,
  f,
  given,
  handCount,
  headsAtLeast,
  nCrNumber,
  pAA,
  pSum,
  pct,
  rouletteEdge,
  rouletteMoments,
  winFraction,
} from './check';
import { frac, type Fraction } from '../../../src/core/combinatorics';
import { gamblersRuin } from '../../../src/core/ruin';
import { confidenceInterval95, Z95 } from '../../../src/core/stats';
import {
  atLeastOnce,
  binomialAtLeast,
  moments,
  posterior,
  redSpins,
  sessionSpread,
  simpleBet,
} from '../../../src/content/basicsMath';
import { DBJ } from '../../../src/games/blackjack/probability';

// ---- Helpers for the Intermediate and Advanced levels ---------------------------------------

const RED = () => simpleBet(frac(18, 37), 1);
const STRAIGHT = () => simpleBet(frac(1, 37), 35);
const COIN = () => simpleBet(frac(1, 2), 2);
/** P(at least one success in n tries at a/b), as a percentage. */
const once = (a: number, b: number, n: number) => pct(f(atLeastOnce(frac(a, b), n)));
/** P(still ahead after n one-unit bets on red, European): more than half of them won. */
const redAhead = (n: number) => binomialAtLeast(n, 18 / 37, Math.floor(n / 2) + 1);
const red = (n: number) => sessionSpread(RED(), n);
/** The 50/50 bag of basics-14: P(loaded) after rolls with these chances under loaded and fair. */
const bag = (rolls: [Fraction, Fraction][], prior = frac(1, 2)) =>
  pct(f(rolls.reduce((p, [ifLoaded, ifFair]) => posterior(p, ifLoaded, ifFair), prior)));
const SIX: [Fraction, Fraction] = [frac(1, 2), frac(1, 6)];
const TWO: [Fraction, Fraction] = [frac(1, 10), frac(1, 6)];
/** P(reaching target before 0) with 1-unit even-money bets, as a percentage. */
const ruin = (p: number, start: number, target: number) => pct(gamblersRuin(p, start, target));
/** basics-17's seeded run: 10,000 spins, seed 23. */
const RUN = () => redSpins(10_000, 23);

export const BASICS_AUDIT: AuditTable = {
  'basics-probability': {
    '0.25': given('example of a probability written as a decimal'),
    '25': arith(() => pct(13 / 52)),
    '16.67': arith(() => pct(1 / 6)),
    '0.1667': arith(() => 1 / 6),
    '10,000': given('number of flips in the coin demo'),
    '50': given('a fair coin'),
    '1 in 4': arith(() => 1 / (13 / 52)),
    '17.2': engine(() => pct(headsAtLeast(7, 10))),
    '17': engine(() => pct(headsAtLeast(7, 10))),
  },
  'basics-independence': {
    '0.452': engine(() => pct(pAA())),
    '9.5': arith(() => pct(4 / 42)),
    '7.7': arith(() => pct(4 / 52)),
  },
  'basics-combinations': {
    '0.0240': engine(() => pct(handCount('Four of a kind') / nCrNumber(52, 5))),
    '1 in 4,165': engine(() => nCrNumber(52, 5) / handCount('Four of a kind')),
    '2,598,960': engine(() => nCrNumber(52, 5)),
    '1,326': engine(() => nCrNumber(52, 2)),
  },
  'basics-ev': {
    '0.027': engine(() => -f(betEV('straight', 'european'))),
    '0.0270': engine(() => -f(betEV('straight', 'european'))),
    '0.5': arith(() => 2 * 0.5 - 1 * 0.5),
    '0.05': given('answer-format hint in the prompt'),
    '0.0526': engine(() => -f(betEV('straight', 'american'))),
    '0.01': given('hypothetical EV in the question'),
    '1': given('answer option'),
    '99': given('answer option'),
  },
  'basics-house-edge': {
    '1': given('example edge'),
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '0.010579': engine(() => bac().houseEdge.banker),
    '10.58': engine(() => 10 * 100 * bac().houseEdge.banker),
    '14.4': engine(() => pct(bac().houseEdge.tie)),
    '2.70': engine(() => rouletteEdge('red', 'european')),
    '0.027': engine(() => rouletteEdge('red', 'european') / 100),
    '27.03': engine(() => 200 * 5 * (rouletteEdge('red', 'european') / 100)),
    '1.24': engine(() => pct(bac().houseEdge.player)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
    '10.36': engine(() => pct(bac().houseEdge.playerPair)),
  },
  'basics-variance': {
    '5.84': engine(() => rouletteMoments('straight', 'european').sd),
    '34.08': engine(() => rouletteMoments('straight', 'european').m2),
    '1.00': engine(() => rouletteMoments('red', 'european').sd),
  },
  'basics-lln': {
    '3.5': arith(() => (1 + 2 + 3 + 4 + 5 + 6) / 6),
    '4.2': given('hypothetical average after 20 rolls'),
  },
  'basics-gamblers-fallacy': {
    '48.65': engine(() => pct(f(winFraction('black', 'european')))),
    '0.0743': engine(() => pct(f(winFraction('red', 'european')) ** 10)),
  },
  'basics-01': {
    '25': given('answer option'),
    '50': given('answer option (a fair coin)'),
    '75': given('answer option'),
    '16.67': arith(() => pct(1 / 6)),
    '17': engine(() => pct(headsAtLeast(7, 10))),
  },
  'basics-02': {
    '16.67': engine(() => pct(f(pSum(7)))),
    '2.78': engine(() => pct(f(pSum(2)))),
    '27.78': engine(() => pct(f(pSum(6)) + f(pSum(8)))),
  },
  'basics-03': {
    '7.69': arith(() => pct(4 / 52)),
    '0.452': engine(() => pct(pAA())),
    '1,326': engine(() => nCrNumber(52, 2)),
  },
  'basics-06': {
    '50': given('answer options about a fair coin'),
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '1.24': engine(() => pct(bac().houseEdge.player)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
  },
  'basics-07': {
    '2.78': arith(() => pct(1 / 36)),
    '5.88': arith(() => pct((13 / 52) * (12 / 51))),
    '6.25': arith(() => pct(1 / 16)),
    '12.5': arith(() => pct(1 / 8)),
    '25': arith(() => pct(1 / 4)),
  },
  'basics-08': {
    '1,000': given('sessions per bet in the variance demo'),
    '0.5': engine(() => f(moments(COIN()).ev)),
    '2.5': engine(() => f(moments(COIN()).ex2)),
    '0.25': arith(() => 0.5 ** 2),
    '2.25': engine(() => f(moments(COIN()).variance)),
    '1.5': engine(() => moments(COIN()).sd),
    '34.08': [engine(() => f(moments(STRAIGHT()).ex2)), engine(() => f(moments(STRAIGHT()).variance))],
    '5.84': engine(() => moments(STRAIGHT()).sd),
    '1.00': engine(() => moments(RED()).sd),
    '0.03': given('wrong option: the edge per unit, not the SD'),
    '0.50': given('wrong option'),
    '58.4': engine(() => sessionSpread(STRAIGHT(), 100).sd),
    '2.70': engine(() => -sessionSpread(STRAIGHT(), 100).mean),
  },
  'basics-09': {
    '95': given(
      'coverage of mean ± 2 SD (normal approximation); exact binomial coverage of every drill range is tested',
    ),
  },
  'basics-10': {
    '3.5': arith(() => 21 / 6),
    '10,000': given('number of rolls or spins'),
    '2.70': engine(() => rouletteEdge('red', 'european')),
    '270.27': engine(() => -red(10_000).mean),
    '0.9996': engine(() => moments(RED()).sd),
    '99.96': engine(() => red(10_000).sd),
    '35.5': engine(() => pct(redAhead(100))),
    '0.33': engine(() => pct(redAhead(10_000))),
    '50': given('wrong option'),
    '2.7': engine(() => -red(10_000).mean / red(10_000).sd),
    '0.027': engine(() => f(moments(RED()).ev)),
    '0.0270': engine(() => f(moments(RED()).ev)),
  },
  'basics-11': {
    '100': given('a probability cannot pass 100%'),
    '66.7': arith(() => pct(4 / 6)),
    '51.8': engine(() => once(1, 6, 4)),
    '48.2': engine(() => 100 - once(1, 6, 4)),
    '0.08': arith(() => pct((1 / 6) ** 4)),
    '50.9': engine(() => 100 - once(1, 36, 24)),
    '49.1': engine(() => once(1, 36, 24)),
    '0.035': engine(() => 2 * f(atLeastOnce(frac(1, 6), 4)) - 1),
    '0.017': engine(() => 2 * f(atLeastOnce(frac(1, 36), 24)) - 1),
    '39.8': engine(() => once(1, 36, 18)),
    '50.6': engine(() => once(1, 36, 25)),
    '50': given('the break-even chance at even money'),
    '63.7': [engine(() => once(1, 36, 36)), engine(() => once(1, 37, 37))],
    '36.3': engine(() => 100 - once(1, 37, 37)),
    '75': arith(() => pct(3 / 4)),
    '57.8': arith(() => pct(1 - (3 / 4) ** 3)),
    '58.6': arith(() => pct(1 - (39 / 52) * (38 / 51) * (37 / 50))),
  },
  'basics-12': {
    '51.8': engine(() => once(1, 6, 4)),
    '7.69': arith(() => pct(4 / 52)),
    '4': arith(() => pct(2 / 50)),
    '0.05': arith(() => pct((4 / 52) ** 3)),
    '49.1': engine(() => once(1, 36, 24)),
    '50.9': engine(() => 100 - once(1, 36, 24)),
    '2.70': engine(() => -red(100).mean),
    '58.4': engine(() => sessionSpread(STRAIGHT(), 100).sd),
    '10.0': engine(() => red(100).sd),
    '10.8': engine(() => -red(400).mean),
    '20.0': engine(() => red(400).sd),
    '95': given('coverage of mean ± 2 SD (normal approximation, exact coverage tested)'),
    '30.8': engine(() => red(400).mean - red(400).sd),
    '9.2': engine(() => red(400).mean + red(400).sd),
    '50.8': engine(() => red(400).low),
    '29.2': engine(() => red(400).high),
    '40.0': engine(() => 2 * red(400).sd),
    '50': arith(() => pct(3 / 6)),
    '42.1': engine(() => once(1, 6, 3)),
    '57.9': engine(() => 100 - once(1, 6, 3)),
    '0.46': arith(() => pct((1 / 6) ** 3)),
  },
  'basics-13': {
    '33.33': arith(() => pct(4 / 12)),
    '31.4': arith(() => pct(16 / 51)),
    '30.8': arith(() => pct(16 / 52)),
    '7.8': arith(() => pct(4 / 51)),
    '31.91': arith(() => pct(15 / 47)),
    '29.41': arith(() => pct(15 / 51)),
    '21.2': engine(() => bust(10, 6)),
    '23.0': [
      engine(() => bust(10, 6, true)),
      // P(bust | no blackjack) = P(bust) ÷ P(no blackjack), from the pre-peek table.
      arith(() => pct(dealerTable(6, false)[10][DBUST] / (1 - dealerTable(6, false)[10][DBJ]))),
    ],
    '1,326': engine(() => nCrNumber(52, 2)),
    '3.03': engine(() => pct(nCrNumber(4, 2) / (nCrNumber(52, 2) - nCrNumber(48, 2)))),
    '5.88': arith(() => pct(3 / 51)),
  },
  'basics-14': {
    '33.33': arith(() => pct((1 / 2) * (1 / 2) + (1 / 2) * (1 / 6))),
    '75': engine(() => bag([SIX])),
    '90': engine(() => bag([SIX, SIX])),
    '87.5': given('wrong option (halving the remaining doubt)'),
    '100': given('wrong option'),
    '64.3': engine(() => bag([SIX, TWO])),
    '50': given('wrong option (the prior)'),
    '2.9': engine(() => bag([SIX], frac(1, 100))),
    '1': given('wrong option (the 1-in-100 prior)'),
    '99': given('the threshold in the question'),
    '98.8': engine(() => bag([SIX, SIX, SIX, SIX])),
    '99.6': engine(() => bag([SIX, SIX, SIX, SIX, SIX])),
  },
  'basics-15': {
    '50': [engine(() => ruin(0.5, 10, 20)), given('wrong options (a fair race)')],
    '48.65': engine(() => pct(f(winFraction('red', 'european')))),
    '2.70': engine(() => rouletteEdge('red', 'european')),
    '36.8': engine(() => ruin(18 / 37, 10, 20)),
    '48.6': engine(() => pct(f(winFraction('red', 'european')))),
    '46': given('wrong option'),
    '0.45': engine(() => ruin(18 / 37, 100, 200)),
    '6.3': engine(() => ruin(18 / 37, 50, 100)),
    '51.35': arith(() => pct(19 / 37)),
    '25.9': engine(() => ruin(18 / 38, 10, 20)),
    '47.4': engine(() => pct(f(winFraction('red', 'american')))),
    '1,000': arith(() => 10 + 990),
    '1': engine(() => ruin(0.5, 10, 1000)),
    '10': given('wrong option'),
    '0.1': given('wrong option'),
    '99': engine(() => 100 - ruin(0.5, 10, 1000)),
  },
  'basics-17': {
    '95': given('the confidence level'),
    '1.96': engine(() => Z95),
    '10,000': given('spins in the seeded run'),
    '4,909': engine(() => RUN().reds),
    '49.09': engine(() => pct(RUN().share)),
    '0.98': engine(() => pct(RUN().ci.halfWidth)),
    '48.11': arith(() => pct(RUN().share - RUN().ci.halfWidth)),
    '50.07': arith(() => pct(RUN().share + RUN().ci.halfWidth)),
    '48.65': engine(() => pct(f(winFraction('red', 'european')))),
    '1,000,000': given('spins in the larger run'),
    '0.098': engine(() => pct(confidenceInterval95(RUN().share, 1_000_000).halfWidth)),
  },
};
