/** Content audit, Roulette: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import {
  atLeastOnce,
  betMoments,
  lossStreak,
  martingaleSeries,
  sessionOutcome,
} from '../../../src/games/roulette/sessions';
import { evenMoneyEV } from '../../../src/games/roulette/engine';
import { frac } from '../../../src/core/combinatorics';
import { gamblersRuin } from '../../../src/core/ruin';
import {
  BIAS_LESSON as L,
  chiSquare,
  chiSquareCritical,
  chiSquareSurvival,
  detectionRate,
  spinCounts,
  WHEEL_DF,
  type WheelBias,
} from '../../../src/games/roulette/bias';
import { boldPlay } from '../../../src/games/roulette/bold';
import { bundleEV, CALL_BETS, coverFraction } from '../../../src/games/roulette/callBets';
import { type AuditTable, arith, engine, f, given, pct, rouletteEdge, winFraction } from './check';

// Red on a European wheel, for the bold-vs-timid lesson.
const RED = frac(18, 37);
const P_RED = 18 / 37;
/** Expected chips lost by timid play (1-unit bets) from `start` until `target` or broke: start − target·P. */
const timidLoss = (start: number, target: number) => start - target * gamblersRuin(P_RED, start, target);

// The seeded chi-square examples (rl-13). Each simulation runs once, however many numbers use it.
const fairCounts = () => spinCounts(L.fairSeed, L.spins);
const biasedCounts = () => spinCounts(L.biasedSeed, L.spins, L.bias);
const rates = new Map<string, ReturnType<typeof detectionRate>>();
function rate(spins: number, bias?: WheelBias) {
  const key = `${spins}:${bias ? bias.factor : 1}`;
  if (!rates.has(key)) rates.set(key, detectionRate({ spins, bias, trials: L.trials, seed: L.seed }));
  return rates.get(key)!;
}

export const ROULETTE_AUDIT: AuditTable = {
  'roulette-rules': {
    '2.70': engine(() => rouletteEdge('straight', 'european')),
    '5.26': engine(() => rouletteEdge('straight', 'american')),
    '7.89': engine(() => rouletteEdge('fiveNumber', 'american')),
  },
  'roulette-wheels': {
    '5.26': engine(() => rouletteEdge('red', 'american')),
    '2.70': engine(() => rouletteEdge('red', 'european')),
    '52.63': engine(() => 100 * 10 * (rouletteEdge('red', 'american') / 100)),
  },
  'roulette-systems': { '1,024': arith(() => 2 ** 10) },
  'roulette-fallacy': { '48.65': engine(() => pct(f(winFraction('black', 'european')))) },
  'rl-01': { '2.70': engine(() => rouletteEdge('red', 'european')) },
  'rl-02': {
    '2.70': engine(() => rouletteEdge('straight', 'european')),
    '5.26': engine(() => rouletteEdge('straight', 'american')),
    '7.89': engine(() => rouletteEdge('fiveNumber', 'american')),
    '52.63': engine(() => 200 * 5 * (rouletteEdge('red', 'american') / 100)),
  },
  'rl-03': {
    '1 in 319': engine(() => 1 / f(winFraction('red', 'european')) ** 8),
    '1 in 256': arith(() => 2 ** 8),
    '1 in 37': given('a wrong answer option'),
  },
  'rl-04': { '10,000': given('number of simulated sessions') },
  'rl-05': { '5': arith(() => pct(15 / 300)) },

  // ---- Intermediate and Advanced ------------------------------------------------------------
  'rl-07': {
    '1.00': engine(() => betMoments('red', 'european').sd),
    '5.84': engine(() => betMoments('straight', 'european').sd),
    '58.4': engine(() => 10 * betMoments('straight', 'european').sd),
    '10.0': engine(() => 10 * betMoments('red', 'european').sd),
    '36': engine(() => pct(f(sessionOutcome('red', 'european', 100).ahead))),
    '49': engine(() => pct(f(winFraction('red', 'european')))),
    '50': given('a wrong answer option'),
    '35.53': engine(() => pct(f(sessionOutcome('red', 'european', 100).ahead))),
    '7.67': engine(() => pct(f(sessionOutcome('red', 'european', 100).even))),
    '50.94': engine(() => pct(f(sessionOutcome('straight', 'european', 100).ahead))),
    '1,000': given('number of spins'),
    '27.03': engine(() => 1000 * (rouletteEdge('red', 'european') / 100)),
    '18.76': engine(() => pct(f(sessionOutcome('red', 'european', 1000).ahead))),
    '45.11': engine(() => pct(f(sessionOutcome('straight', 'european', 1000).ahead))),
  },
  'rl-09': {
    '1 in 106': engine(() => 1 / f(lossStreak(7, 'european'))),
    '1 in 128': arith(() => 2 ** 7),
    '1 in 500': given('a wrong answer option'),
    '0.94': engine(() => pct(f(martingaleSeries(5, 500, 'european').bust))),
    '1.03': engine(() => f(martingaleSeries(5, 500, 'european').ev)),
    '37.97': engine(() => f(martingaleSeries(5, 500, 'european').wagered)),
    '2.70': engine(() => rouletteEdge('red', 'european')),
    '61': engine(() => pct(f(atLeastOnce(martingaleSeries(5, 500, 'european').bust, 100)))),
    '94': arith(() => 100 * 0.94),
  },
  'rl-08': {
    '81.08': engine(() => pct(30 * f(winFraction('straight', 'european')))),
    '0.81': engine(() => 30 * (rouletteEdge('straight', 'european') / 100)),
    '2.70': engine(() => rouletteEdge('straight', 'european')),
  },
  'rl-10': {
    '4': arith(() => pct(16 / 400)),
    '7.89': engine(() => rouletteEdge('fiveNumber', 'american')),
    '5.26': engine(() => rouletteEdge('red', 'american')),
  },
  'rl-11': {
    '1.35': engine(() => -pct(f(evenMoneyEV('european', 'laPartage')))),
    '2.70': engine(() => rouletteEdge('straight', 'european')),
    '1.39': engine(() => -pct(f(evenMoneyEV('european', 'enPrisonOnce')))),
    '5.26': engine(() => rouletteEdge('red', 'american')),
    '2.63': engine(() => -pct(f(evenMoneyEV('american', 'laPartage')))),
  },
  'rl-12': {
    '48.65': engine(() => pct(f(boldPlay(RED, 100, 200)))),
    '0.45': engine(() => pct(gamblersRuin(P_RED, 100, 200))),
    '50': given('a wrong answer option'),
    '36.80': engine(() => pct(gamblersRuin(P_RED, 10, 20))),
    '3,667': engine(() => timidLoss(100, 200) / (rouletteEdge('red', 'european') / 100)),
    '99.11': engine(() => timidLoss(100, 200)),
    '2.70': [
      engine(() => rouletteEdge('red', 'european')),
      engine(() => 100 - 200 * f(boldPlay(RED, 100, 200))),
    ],
    '28.31': engine(() => pct(f(boldPlay(RED, 30, 100)))),
    '30': arith(() => pct(30 / 100)),
    '1.83': engine(() => pct(gamblersRuin(P_RED, 30, 100))),
  },
  'rl-13': {
    '3,700': given('number of spins'),
    '32.88': engine(() => chiSquare(fairCounts())),
    '51.00': engine(() => chiSquareCritical(0.05, WHEEL_DF)),
    '5': given('the test level'),
    '0.62': engine(() => chiSquareSurvival(chiSquare(fairCounts()), WHEEL_DF)),
    '2,000': given('number of simulated tests'),
    '5.10': engine(() => pct(rate(L.spins).estimate)),
    '0.96': engine(() => pct(rate(L.spins).halfWidth)),
    '1.5': given('the bias in the example'),
    '64.32': engine(() => chiSquare(biasedCounts())),
    '0.0026': engine(() => chiSquareSurvival(chiSquare(biasedCounts()), WHEEL_DF)),
    '1 in 391': engine(() => 1 / chiSquareSurvival(chiSquare(biasedCounts()), WHEEL_DF)),
    '1,000': given('number of spins'),
    '18.50': engine(() => pct(rate(1000, L.bias).estimate)),
    '1.70': engine(() => pct(rate(1000, L.bias).halfWidth)),
    '5,000': given('a session length tested'),
    '50,000': given('a wrong answer option'),
    '69.30': engine(() => pct(rate(L.spins, L.bias).estimate)),
    '85.70': engine(() => pct(rate(5000, L.bias).estimate)),
    '97.45': engine(() => pct(rate(7400, L.bias).estimate)),
    '7,400': given('a session length tested'),
  },
  'rl-14': {
    '2.70': engine(() => -pct(f(bundleEV(CALL_BETS.tiers.bets))) / 6),
    '0.16': engine(() => -f(bundleEV(CALL_BETS.tiers.bets))),
    '0.24': engine(() => -f(bundleEV(CALL_BETS.voisins.bets))),
    '45.95': engine(() => pct(f(coverFraction(CALL_BETS.voisins)))),
    '24.32': arith(() => pct(9 / 37)),
    '1.35': engine(() => -pct(f(evenMoneyEV('european', 'laPartage')))),
  },
  'rl-16': {
    '1,000': given('the starting budget'),
    '3': arith(() => pct(30 / 1000)),
    '2.70': engine(() => rouletteEdge('red', 'european')),
  },
};
