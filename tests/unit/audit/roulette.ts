/** Content audit, Roulette: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import {
  atLeastOnce,
  betMoments,
  lossStreak,
  martingaleSeries,
  sessionOutcome,
} from '../../../src/games/roulette/sessions';
import { evenMoneyEV } from '../../../src/games/roulette/engine';
import { type AuditTable, arith, engine, f, given, pct, rouletteEdge, winFraction } from './check';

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
  'rl-16': {
    '1,000': given('the starting budget'),
    '3': arith(() => pct(30 / 1000)),
    '2.70': engine(() => rouletteEdge('red', 'european')),
  },
};
