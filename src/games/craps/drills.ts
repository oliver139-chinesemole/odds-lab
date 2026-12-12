/** Craps drill: which bet costs less, and dice probabilities. All answers are computed. */
import { fracToNumber, fracToString } from '../../core/combinatorics';
import { formatPercent } from '../../core/format';
import type { Rng } from '../../core/rng';
import type { DrillPool, DrillSpot } from '../../features/trainer/types';
import { allCrapsBets, crapsPriceList, moreCrapsBets, pSum, WAYS, type BetEdge } from './engine';

const SUMS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const edgeOf = (b: BetEdge) => -fracToNumber(b.ev);
const byId = (id: string) => {
  const b = crapsPriceList().find((x) => x.id === id);
  if (!b) throw new Error(`Unknown craps bet ${id}`);
  return b;
};

/** Pairs of bets with different edges, as "cmp:a-b" in list order. */
function pairs(bets: BetEdge[], keep: (a: BetEdge, b: BetEdge) => boolean = () => true): string[] {
  return bets.flatMap((a, i) =>
    bets
      .slice(i + 1)
      .filter((b) => edgeOf(a) !== edgeOf(b) && keep(a, b))
      .map((b) => `cmp:${a.id}-${b.id}`),
  );
}

function compareSpot(id: string, rng: Rng): DrillSpot {
  const [x, y] = id.slice(4).split('-').map(byId);
  // The order on screen is cosmetic, so the rng picks it.
  const [a, b] = rng() < 0.5 ? [x, y] : [y, x];
  const ea = edgeOf(a);
  const eb = edgeOf(b);
  return {
    id,
    prompt: 'Which bet has the lower house edge?',
    options: [
      { key: 'a', label: a.label, hotkey: '1' },
      { key: 'b', label: b.label, hotkey: '2' },
    ],
    best: ea < eb ? 'a' : 'b',
    explain: `${a.label}: ${formatPercent(ea)}. ${b.label}: ${formatPercent(eb)}.`,
  };
}

function sumSpot(s: number): DrillSpot {
  return {
    id: `ways:${s}`,
    prompt: `In how many of the 36 rolls do two dice sum to **${s}**?`,
    numeric: { answer: WAYS[s], tolerance: 0, unit: 'ways' },
    best: String(WAYS[s]),
    explain: `${WAYS[s]} ways, so P = ${fracToString(pSum(s))} ≈ ${formatPercent(fracToNumber(pSum(s)))}.`,
  };
}

/**
 * Filters: none = the original bets and the dice sums (cr-07, the Train tab); 'price-list' = pairs
 * that include at least one Advanced bet (don't come, lay odds, buy bets, the 3:1 field; cr-18).
 */
export const crapsPool: DrillPool = {
  id: 'craps-bets',
  title: 'Craps bets and dice',
  drillKey: 'craps-bets',
  ids: (filter) => {
    if (filter === 'price-list') {
      const more = new Set(moreCrapsBets().map((b) => b.id));
      return pairs(crapsPriceList(), (a, b) => more.has(a.id) || more.has(b.id));
    }
    return [...pairs(allCrapsBets()), ...SUMS.map((s) => `ways:${s}`)];
  },
  fromId: (id, rng) => (id.startsWith('ways:') ? sumSpot(Number(id.slice(5))) : compareSpot(id, rng)),
  label: (id) => {
    if (id.startsWith('ways:')) return `Ways to roll ${id.slice(5)}`;
    const [a, b] = id.slice(4).split('-').map(byId);
    return `${a.label} vs ${b.label}`;
  },
};

/** Every craps drill pool (registered in features/trainer/pools.ts). */
export const CRAPS_POOLS: DrillPool[] = [crapsPool];
