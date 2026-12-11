/**
 * Probability Basics drill pools for the Intermediate and Advanced tiers: "Spread of a bet"
 * (basics-09). Every answer and every wrong option is computed from the bet's exact outcomes.
 */
import { frac, fracToNumber } from '../core/combinatorics';
import { formatInt, formatPercent, formatSigned } from '../core/format';
import { shuffle, type Rng } from '../core/rng';
import type { DrillPool, DrillSpot } from '../features/trainer/types';
import { enumerateBaccarat } from '../games/baccarat/probability';
import { moments, sessionSpread, simpleBet, type BetOutcome } from './basicsMath';

/**
 * A spot with 3–4 numeric options: the answer first, then believable mistakes. Options whose label
 * repeats an earlier one are dropped. Keys follow the list order (o0 is the answer), so a key names
 * the same option whatever the shuffle.
 */
export function choiceSpot(
  id: string,
  prompt: string,
  labels: string[],
  explain: string,
  rng: Rng,
): DrillSpot {
  const opts = labels
    .map((label, i) => ({ key: `o${i}`, label }))
    .filter((o, i, all) => all.findIndex((x) => x.label === o.label) === i)
    .slice(0, 4);
  return {
    id,
    prompt,
    options: shuffle(opts, rng).map((o, i) => ({ ...o, hotkey: String(i + 1) })),
    best: 'o0',
    explain,
  };
}

// ---- Spread of a bet (basics-09) -----------------------------------------------------------

interface SpreadBet {
  name: string;
  /** The bet in words, with its chances and payouts. */
  text: () => string;
  outcomes: () => BetOutcome[];
}

const bank = () => enumerateBaccarat(8);
export const SPREAD_BETS: Record<string, SpreadBet> = {
  'eu-red': {
    name: 'Red (European)',
    text: () => 'Red on a European wheel: win 1 with probability 18/37, otherwise lose 1.',
    outcomes: () => simpleBet(frac(18, 37), 1),
  },
  'eu-dozen': {
    name: 'A dozen (European)',
    text: () => 'A dozen on a European wheel: win 2 with probability 12/37, otherwise lose 1.',
    outcomes: () => simpleBet(frac(12, 37), 2),
  },
  'eu-split': {
    name: 'A split (European)',
    text: () => 'A split on a European wheel: win 17 with probability 2/37, otherwise lose 1.',
    outcomes: () => simpleBet(frac(2, 37), 17),
  },
  'eu-straight': {
    name: 'One number (European)',
    text: () => 'One number on a European wheel: win 35 with probability 1/37, otherwise lose 1.',
    outcomes: () => simpleBet(frac(1, 37), 35),
  },
  coin: {
    name: 'The coin bet',
    text: () => 'A fair coin bet: win 2 on heads, lose 1 on tails.',
    outcomes: () => simpleBet(frac(1, 2), 2),
  },
  die: {
    name: 'The die bet',
    text: () => 'Win 4 if a die shows 6, otherwise lose 1.',
    outcomes: () => simpleBet(frac(1, 6), 4),
  },
  banker: {
    name: 'Banker (baccarat)',
    text: () => {
      const p = bank().probs;
      return `Banker in baccarat (8 decks): win 0.95 with probability ${formatPercent(p.banker)}, lose 1 with ${formatPercent(p.player)}, push on a tie (${formatPercent(p.tie)}).`;
    },
    outcomes: () => {
      const f = bank().fractions;
      return [
        { p: f.banker, value: frac(19, 20) },
        { p: f.player, value: frac(-1) },
        { p: f.tie, value: frac(0) },
      ];
    },
  },
};

const n2 = (x: number) => x.toFixed(2);
const n1 = (x: number) => x.toFixed(1);
const range = (lo: number, hi: number) => `${formatSigned(lo, 1)} to ${formatSigned(hi, 1)}`;

function stats(betId: string) {
  const outcomes = SPREAD_BETS[betId].outcomes();
  const m = moments(outcomes);
  return {
    outcomes,
    ev: fracToNumber(m.ev),
    ex2: fracToNumber(m.ex2),
    variance: fracToNumber(m.variance),
    sd: m.sd,
  };
}

/** SD per bet: the answer, then the variance (no square root), |EV|, twice and half the SD. */
function sdSpot(id: string, betId: string, rng: Rng): DrillSpot {
  const s = stats(betId);
  return choiceSpot(
    id,
    `${SPREAD_BETS[betId].text()} What is the SD per bet?`,
    [s.sd, s.variance, Math.abs(s.ev), 2 * s.sd, s.sd / 2].map((x) => `${n2(x)} units`),
    `EV ≈ ${formatSigned(s.ev, 4)} and E[X²] ≈ ${s.ex2.toFixed(4)}, so the variance is E[X²] − EV² ≈ ${s.variance.toFixed(4)} and the SD ≈ ${n2(s.sd)} units.`,
    rng,
  );
}

/** SD of the session total: √n·σ, against n·σ, σ and the expected loss. */
function totalSpot(id: string, betId: string, n: number, rng: Rng): DrillSpot {
  const s = stats(betId);
  const t = sessionSpread(s.outcomes, n);
  return choiceSpot(
    id,
    `${SPREAD_BETS[betId].text()} Its SD per bet is about ${n2(s.sd)}. What is the SD of your total after ${formatInt(n)} bets?`,
    [n1(t.sd), n1(n * s.sd), n1(s.sd), n1(Math.abs(t.mean))].map((x) => `${x} units`),
    `The SD of a total grows like √n: √${formatInt(n)} × ${n2(s.sd)} ≈ ${n1(t.sd)} units. (${n1(Math.abs(t.mean))} is the expected ${t.mean < 0 ? 'loss' : 'win'}, a different thing.)`,
    rng,
  );
}

/** The range for about 95% of sessions: mean ± 2 SD of the total. */
function rangeSpot(id: string, betId: string, n: number, rng: Rng): DrillSpot {
  const s = stats(betId);
  const t = sessionSpread(s.outcomes, n);
  return choiceSpot(
    id,
    `${SPREAD_BETS[betId].text()} Its SD per bet is about ${n2(s.sd)}. After ${formatInt(n)} bets, roughly 95% of sessions end between…`,
    [
      range(t.low, t.high),
      range(t.mean - t.sd, t.mean + t.sd),
      range(-2 * t.sd, 2 * t.sd),
      range(t.mean - 2 * s.sd, t.mean + 2 * s.sd),
    ],
    `Expected total: ${formatInt(n)} × ${formatSigned(s.ev, 4)} ≈ ${formatSigned(t.mean, 1)}. SD of the total: √${formatInt(n)} × ${n2(s.sd)} ≈ ${n1(t.sd)}. Expected ± 2 SD: ${range(t.low, t.high)}.`,
    rng,
  );
}

/** Which of two bets swings more per bet. */
function swingSpot(id: string, a: string, b: string, rng: Rng): DrillSpot {
  const [sa, sb] = [stats(a), stats(b)];
  const sameEV = Math.abs(sa.ev - sb.ev) < 1e-12;
  const options = shuffle(
    [
      { key: a, label: SPREAD_BETS[a].name },
      { key: b, label: SPREAD_BETS[b].name },
    ],
    rng,
  );
  return {
    id,
    prompt: `Which bet swings more (has the bigger SD per bet)? ${SPREAD_BETS[a].text()} Or: ${SPREAD_BETS[b].text()}`,
    options: [...options, { key: 'same', label: 'The same' }].map((o, i) => ({
      ...o,
      hotkey: String(i + 1),
    })),
    best: sa.sd > sb.sd ? a : b,
    explain: `SD per bet ≈ ${n2(sa.sd)} for ${SPREAD_BETS[a].name} vs ${n2(sb.sd)} for ${SPREAD_BETS[b].name}.${sameEV ? ' Same EV, different spread.' : ''}`,
  };
}

/** The session-range spots: [bet, bets per session]. Their exact binomial coverage is tested. */
export const SPREAD_RANGES: readonly (readonly [string, number])[] = [
  ['eu-red', 100],
  ['eu-red', 400],
  ['eu-red', 1000],
  ['eu-dozen', 400],
  ['coin', 100],
];

type SpreadItem = { id: string; build: (rng: Rng) => DrillSpot };
const SPREAD_ITEMS: SpreadItem[] = [
  ...['eu-red', 'eu-dozen', 'eu-straight', 'coin', 'die', 'banker'].map((b) => ({
    id: `sd:${b}`,
    build: (rng: Rng) => sdSpot(`sd:${b}`, b, rng),
  })),
  ...(
    [
      ['eu-red', 100],
      ['eu-red', 400],
      ['eu-straight', 100],
      ['coin', 100],
    ] as const
  ).map(([b, n]) => ({ id: `tot:${b}:${n}`, build: (rng: Rng) => totalSpot(`tot:${b}:${n}`, b, n, rng) })),
  ...SPREAD_RANGES.map(([b, n]) => ({
    id: `range:${b}:${n}`,
    build: (rng: Rng) => rangeSpot(`range:${b}:${n}`, b, n, rng),
  })),
  ...(
    [
      ['eu-red', 'eu-straight'],
      ['eu-dozen', 'eu-split'],
      ['banker', 'eu-red'],
      ['coin', 'die'],
    ] as const
  ).map(([a, b]) => ({
    id: `swing:${a}:${b}`,
    build: (rng: Rng) => swingSpot(`swing:${a}:${b}`, a, b, rng),
  })),
];

const spreadItem = (id: string) => SPREAD_ITEMS.find((i) => i.id === id) ?? SPREAD_ITEMS[0];

export const basicsSpreadPool: DrillPool = {
  id: 'basics-spread',
  title: 'Spread of a bet',
  drillKey: 'basics-spread',
  ids: () => SPREAD_ITEMS.map((i) => i.id),
  fromId: (id, rng) => spreadItem(id).build(rng),
  label: (id) => spreadItem(id).build(() => 0.5).prompt,
};
