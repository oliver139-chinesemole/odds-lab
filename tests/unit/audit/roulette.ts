/** Content audit, Roulette: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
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
};
