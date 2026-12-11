/** Craps drill: which bet costs less, and dice probabilities. All answers are computed. */
import { fracToNumber, fracToString } from '../../core/combinatorics';
import { formatPercent } from '../../core/format';
import { randInt, type Rng } from '../../core/rng';
import type { DrillPool, DrillSpot } from '../../features/trainer/types';
import { allCrapsBets, pSum, WAYS } from './engine';

function compareSpot(rng: Rng): DrillSpot {
  const bets = allCrapsBets();
  const a = bets[randInt(rng, bets.length)];
  let b = bets[randInt(rng, bets.length)];
  while (b.id === a.id || fracToNumber(b.ev) === fracToNumber(a.ev)) b = bets[randInt(rng, bets.length)];
  const ea = -fracToNumber(a.ev);
  const eb = -fracToNumber(b.ev);
  return {
    id: `cmp:${a.id}-${b.id}`,
    prompt: 'Which bet has the lower house edge?',
    options: [
      { key: 'a', label: a.label, hotkey: '1' },
      { key: 'b', label: b.label, hotkey: '2' },
    ],
    best: ea < eb ? 'a' : 'b',
    explain: `${a.label}: ${formatPercent(ea)}. ${b.label}: ${formatPercent(eb)}.`,
  };
}

function sumSpot(rng: Rng): DrillSpot {
  const s = 2 + randInt(rng, 11);
  return {
    id: `ways:${s}`,
    prompt: `In how many of the 36 rolls do two dice sum to **${s}**?`,
    numeric: { answer: WAYS[s], tolerance: 0, unit: 'ways' },
    best: String(WAYS[s]),
    explain: `${WAYS[s]} ways, so P = ${fracToString(pSum(s))} ≈ ${formatPercent(fracToNumber(pSum(s)))}.`,
  };
}

export const crapsPool: DrillPool = {
  id: 'craps-bets',
  title: 'Craps bets and dice',
  drillKey: 'craps-bets',
  generate: (rng) => (rng() < 0.6 ? compareSpot(rng) : sumSpot(rng)),
};

/** Every craps drill pool (registered in features/trainer/pools.ts). */
export const CRAPS_POOLS: DrillPool[] = [crapsPool];
