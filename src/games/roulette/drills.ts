/**
 * Roulette drill: payouts, chances and edges, all computed from the bet definitions.
 *
 * Spot ids say everything a spot needs, so any spot can be rebuilt from its id (weak-spot drills,
 * missed-decision summaries): `pays:<bet>`, `chance:<wheel>:<bet>`, `edge:<wheel>:<bet a>:<bet b>`.
 * Filters: `payouts` (payout spots only), `european` or `american` (one wheel); none mixes both wheels.
 */
import { fracToNumber } from '../../core/combinatorics';
import { formatPercent } from '../../core/format';
import { randInt, shuffle, type Rng } from '../../core/rng';
import type { DrillPool, DrillSpot } from '../../features/trainer/types';
import { BET_INFO, betEV, type BetType } from './engine';
import { pocketCount, type WheelType } from './wheel';

const TYPES = Object.keys(BET_INFO) as BetType[];
const WHEELS: WheelType[] = ['european', 'american'];
const LADDER = [...new Set(TYPES.map((t) => BET_INFO[t].pays))].sort((a, b) => a - b);
const typesOn = (wheel: WheelType) => TYPES.filter((t) => wheel === 'american' || !BET_INFO[t].americanOnly);
const wheelName = (w: WheelType) => (w === 'european' ? 'European' : 'American');
const lower = (t: BetType) => BET_INFO[t].label.toLowerCase();

function payoutSpot(t: BetType, rng: Rng): DrillSpot {
  const pays = BET_INFO[t].pays;
  const i = LADDER.indexOf(pays);
  // The three nearest payouts on the ladder: close enough to be tempting.
  const near = LADDER.filter((x) => x !== pays)
    .sort((a, b) => Math.abs(LADDER.indexOf(a) - i) - Math.abs(LADDER.indexOf(b) - i) || a - b)
    .slice(0, 3);
  const covers = BET_INFO[t].covers;
  const fair = 36 / covers - 1;
  return {
    id: `pays:${t}`,
    prompt: `What does a **${lower(t)}** bet pay?`,
    options: shuffle([...near, pays], rng).map((o, k) => ({
      key: String(o),
      label: `${o} to 1`,
      hotkey: String(k + 1),
    })),
    best: String(pays),
    explain: `${pays} to 1: it covers ${covers} number${covers > 1 ? 's' : ''}, and payouts are set as if there were 36 pockets (36 ÷ ${covers} − 1 = ${fair === pays ? pays : `${fair.toFixed(1)}, rounded down to ${pays}`}).`,
  };
}

function chanceSpot(wheel: WheelType, t: BetType, rng: Rng): DrillSpot {
  const k = BET_INFO[t].covers;
  const n = pocketCount(wheel);
  const other = pocketCount(wheel === 'european' ? 'american' : 'european');
  const opt = (d: number) => ({ key: `${k}/${d}`, label: `${k}/${d} ≈ ${formatPercent(k / d)}` });
  return {
    id: `chance:${wheel}:${t}`,
    prompt: `${wheelName(wheel)} wheel. What is the chance a **${lower(t)}** bet wins?`,
    options: shuffle([opt(n), opt(36), opt(other)], rng).map((o, i) => ({ ...o, hotkey: String(i + 1) })),
    best: `${k}/${n}`,
    explain: `Numbers covered ÷ pockets: ${k}/${n}. The ${wheel === 'european' ? 'zero counts' : 'zero and double zero count'} as pockets too; payouts pretend they don't.`,
  };
}

function edgeSpot(wheel: WheelType, a: BetType, b: BetType): DrillSpot {
  const ea = -fracToNumber(betEV(a, wheel));
  const eb = -fracToNumber(betEV(b, wheel));
  return {
    id: `edge:${wheel}:${a}:${b}`,
    prompt: `${wheelName(wheel)} wheel. Which bet has the lower house edge?`,
    options: [
      { key: 'a', label: BET_INFO[a].label, hotkey: '1' },
      { key: 'b', label: BET_INFO[b].label, hotkey: '2' },
      { key: 'same', label: 'Same edge', hotkey: '3' },
    ],
    best: ea === eb ? 'same' : ea < eb ? 'a' : 'b',
    explain: `${BET_INFO[a].label}: ${formatPercent(ea)}; ${BET_INFO[b].label}: ${formatPercent(eb)}. On a ${pocketCount(wheel)}-pocket wheel every bet costs ${wheel === 'european' ? '1/37' : '2/38'}${wheel === 'american' ? ', except the five-number bet (3/38)' : ''}.`,
  };
}

/** Two different bets on a wheel. On the American wheel the five-number bet shows up often enough to matter. */
function edgePair(wheel: WheelType, rng: Rng): [BetType, BetType] {
  const pool = typesOn(wheel);
  const a = wheel === 'american' && rng() < 0.3 ? 'fiveNumber' : pool[randInt(rng, pool.length)];
  const rest = pool.filter((t) => t !== a);
  const b = rest[randInt(rng, rest.length)];
  return rng() < 0.5 ? [a, b] : [b, a];
}

const isType = (x: string | undefined): x is BetType => !!x && x in BET_INFO;
const isWheel = (x: string | undefined): x is WheelType => x === 'european' || x === 'american';

function fromId(id: string, rng: Rng): DrillSpot {
  const [kind, x, y, z] = id.split(':');
  if (kind === 'pays' && isType(x)) return payoutSpot(x, rng);
  if (kind === 'chance' && isWheel(x) && isType(y)) return chanceSpot(x, y, rng);
  if (kind === 'edge' && isWheel(x)) {
    // `edge:<wheel>` alone is the coarse id used before spots named their bets.
    const [a, b] = isType(y) && isType(z) ? [y, z] : edgePair(x, rng);
    return edgeSpot(x, a, b);
  }
  throw new Error(`Unknown roulette spot ${id}`);
}

function label(id: string): string {
  const [kind, x, y, z] = id.split(':');
  if (kind === 'pays' && isType(x)) return `Payout: ${lower(x)}`;
  if (!isWheel(x)) return id;
  if (kind === 'chance' && isType(y)) return `Chance to win: ${lower(y)}, ${wheelName(x)} wheel`;
  if (kind === 'edge')
    return isType(y) && isType(z)
      ? `House edge: ${lower(y)} vs ${lower(z)}, ${wheelName(x)} wheel`
      : `House edge, ${wheelName(x)} wheel`;
  return id;
}

function generate(rng: Rng, filter?: string): DrillSpot {
  const wheel = isWheel(filter) ? filter : WHEELS[randInt(rng, 2)];
  const types = filter === 'payouts' ? TYPES : typesOn(wheel);
  if (filter === 'payouts' || rng() < 1 / 3) return payoutSpot(types[randInt(rng, types.length)], rng);
  if (rng() < 0.5) return chanceSpot(wheel, types[randInt(rng, types.length)], rng);
  const [a, b] = edgePair(wheel, rng);
  return edgeSpot(wheel, a, b);
}

export const roulettePool: DrillPool = {
  id: 'roulette-bets',
  title: 'Roulette bets',
  drillKey: 'roulette-bets',
  generate,
  fromId,
  label,
};

/** Every roulette drill pool (registered in features/trainer/pools.ts). */
export const ROULETTE_POOLS: DrillPool[] = [roulettePool];
