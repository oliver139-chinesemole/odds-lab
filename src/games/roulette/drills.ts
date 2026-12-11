/** Roulette drill: payouts, chances and edges, all computed from the bet definitions. */
import { fracToNumber } from '../../core/combinatorics';
import { formatPercent } from '../../core/format';
import { randInt, shuffle, type Rng } from '../../core/rng';
import type { DrillPool, DrillSpot } from '../../features/trainer/types';
import { BET_INFO, betEV, type BetType } from './engine';
import { pocketCount, type WheelType } from './wheel';

const TYPES = Object.keys(BET_INFO) as BetType[];

function payoutSpot(t: BetType, rng: Rng): DrillSpot {
  const pays = BET_INFO[t].pays;
  const opts = shuffle(
    [...new Set([pays, 35, 17, 11, 8, 5, 2, 1].filter((x) => x !== pays))].slice(0, 3).concat(pays),
    rng,
  );
  return {
    id: `pays:${t}`,
    prompt: `What does a **${BET_INFO[t].label.toLowerCase()}** bet pay?`,
    options: opts.map((o, i) => ({ key: String(o), label: `${o} to 1`, hotkey: String(i + 1) })),
    best: String(pays),
    explain: `${pays} to 1: it covers ${BET_INFO[t].covers} number${BET_INFO[t].covers > 1 ? 's' : ''}, and payouts are set as if there were 36 pockets (36 ÷ ${BET_INFO[t].covers} − 1 = ${36 / BET_INFO[t].covers - 1 === pays ? pays : `${(36 / BET_INFO[t].covers - 1).toFixed(1)}, rounded down to ${pays}`}).`,
  };
}

function edgeSpot(wheel: WheelType, rng: Rng): DrillSpot {
  const pool = TYPES.filter((t) => wheel === 'american' || !BET_INFO[t].americanOnly);
  const a = pool[randInt(rng, pool.length)];
  let b = pool[randInt(rng, pool.length)];
  if (b === a) b = pool[(pool.indexOf(a) + 1) % pool.length];
  const ea = -fracToNumber(betEV(a, wheel));
  const eb = -fracToNumber(betEV(b, wheel));
  const best = Math.abs(ea - eb) < 1e-12 ? 'same' : ea < eb ? 'a' : 'b';
  return {
    id: `edge:${wheel}`,
    prompt: `${wheel === 'european' ? 'European' : 'American'} wheel. Which bet has the lower house edge?`,
    options: [
      { key: 'a', label: BET_INFO[a].label, hotkey: '1' },
      { key: 'b', label: BET_INFO[b].label, hotkey: '2' },
      { key: 'same', label: 'Same edge', hotkey: '3' },
    ],
    best,
    explain: `${BET_INFO[a].label}: ${formatPercent(ea)}; ${BET_INFO[b].label}: ${formatPercent(eb)}. On a ${pocketCount(wheel)}-pocket wheel every bet costs ${wheel === 'european' ? '1/37' : '2/38'}${wheel === 'american' ? ', except the five-number bet (3/38)' : ''}.`,
  };
}

export const roulettePool: DrillPool = {
  id: 'roulette-bets',
  title: 'Roulette bets',
  drillKey: 'roulette-bets',
  generate: (rng) =>
    rng() < 0.5
      ? payoutSpot(TYPES[randInt(rng, TYPES.length)], rng)
      : edgeSpot(rng() < 0.5 ? 'european' : 'american', rng),
};

/** Every roulette drill pool (registered in features/trainer/pools.ts). */
export const ROULETTE_POOLS: DrillPool[] = [roulettePool];
