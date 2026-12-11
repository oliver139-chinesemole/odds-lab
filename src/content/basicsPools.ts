/**
 * Probability Basics drill pools for the Intermediate and Advanced tiers: "Spread of a bet"
 * (basics-09) and "Counting combinations" (basics-16). Every answer and every wrong option is
 * computed: from the bet's exact outcomes, or with exact BigInt counts.
 */
import { factorial, frac, fracToNumber, nCr } from '../core/combinatorics';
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

// ---- Counting combinations (basics-16) -----------------------------------------------------

/** Ordered choices: n × (n − 1) × … (k factors). */
const perm = (n: number, k: number) => factorial(n) / factorial(n - k);
const fi = formatInt;

interface CountItem {
  id: string;
  prompt: string;
  /** The answer, then wrong counts from a specific mistake (order counted, repeats allowed…). */
  counts: bigint[];
  explain: string;
}

function countItems(): CountItem[] {
  const c = nCr;
  const hands = c(52, 2);
  const pairs = 13n * c(4, 2);
  const suited = 4n * c(13, 2);
  const offsuit = c(13, 2) * 4n * 3n;
  const hearts = c(13, 5);
  return [
    {
      id: 'count:holdem',
      prompt: 'How many different 2-card starting hands can be dealt from a 52-card deck?',
      counts: [hands, perm(52, 2), 52n ** 2n, c(52, 3)],
      explain: `Order doesn't matter: 52 × 51 ÷ 2 = ${fi(hands)}.`,
    },
    {
      id: 'count:five-card',
      prompt: 'How many different 5-card poker hands are there?',
      counts: [c(52, 5), perm(52, 5), 52n ** 5n, c(52, 4)],
      explain: `C(52, 5) = 52 × 51 × 50 × 49 × 48 ÷ 5! = ${fi(c(52, 5))}. Dividing by 5! = ${fi(factorial(5))} removes the orderings.`,
    },
    {
      id: 'count:pairs',
      prompt: 'How many 2-card hands are a pocket pair (two cards of the same rank)?',
      counts: [pairs, 13n * perm(4, 2), 13n * 4n, c(4, 2)],
      explain: `13 ranks × C(4, 2) = 13 × ${fi(c(4, 2))} = ${fi(pairs)}.`,
    },
    {
      id: 'count:suited',
      prompt: 'How many 2-card hands are suited (both cards of one suit)?',
      counts: [suited, 4n * perm(13, 2), c(13, 2), c(26, 2)],
      explain: `4 suits × C(13, 2) = 4 × ${fi(c(13, 2))} = ${fi(suited)}.`,
    },
    {
      id: 'count:offsuit',
      prompt: 'How many 2-card hands are two different ranks in two different suits?',
      counts: [offsuit, c(13, 2) * 16n, perm(13, 2) * 12n, hands - suited],
      explain: `C(13, 2) rank pairs × 4 × 3 suit choices = ${fi(c(13, 2))} × 12 = ${fi(offsuit)}. Check: ${fi(pairs)} + ${fi(suited)} + ${fi(offsuit)} = ${fi(hands)}.`,
    },
    {
      id: 'count:naturals',
      prompt: 'From one deck, how many 2-card hands are a blackjack (an ace and a ten-value card)?',
      counts: [4n * 16n, 2n * 4n * 16n, 4n + 16n, c(20, 2)],
      explain: `4 aces × 16 ten-value cards = ${fi(4n * 16n)} of the ${fi(hands)} two-card hands.`,
    },
    {
      id: 'count:dice2',
      prompt: 'A red die and a blue die are rolled. How many different outcomes are there?',
      counts: [6n * 6n, 12n, c(7, 2), 11n],
      explain: `6 × 6 = ${fi(6n * 6n)}. (${fi(c(7, 2))} would treat 2-then-5 and 5-then-2 as one outcome.)`,
    },
    {
      id: 'count:dice3',
      prompt: 'How many outcomes does a roll of three dice have, with the dice told apart?',
      counts: [6n ** 3n, 18n, c(8, 3), perm(6, 3)],
      explain: `6 × 6 × 6 = ${fi(6n ** 3n)}. Repeats are allowed, so it is not 6 × 5 × 4.`,
    },
    {
      id: 'count:spins',
      prompt: 'How many different results can two spins of a European wheel (37 pockets) have, in order?',
      counts: [37n ** 2n, 74n, perm(37, 2), c(37, 2)],
      explain: `Repeats are allowed: 37 × 37 = ${fi(37n ** 2n)}.`,
    },
    {
      id: 'count:flops',
      prompt: 'You hold two cards. How many different flops (3 board cards) can come?',
      counts: [c(50, 3), perm(50, 3), c(52, 3), c(50, 2)],
      explain: `Your two cards are out, so 50 remain: C(50, 3) = 50 × 49 × 48 ÷ 6 = ${fi(c(50, 3))}.`,
    },
    {
      id: 'count:turn-river',
      prompt: 'On the flop you can see 5 cards. How many turn-and-river pairs can still come?',
      counts: [c(47, 2), perm(47, 2), hands, c(45, 2)],
      explain: `47 cards are unseen: C(47, 2) = 47 × 46 ÷ 2 = ${fi(c(47, 2))}.`,
    },
    {
      id: 'count:seats',
      prompt: 'In how many orders can 6 players sit in 6 seats?',
      counts: [factorial(6), 36n, 6n ** 6n, c(7, 2)],
      explain: `6 × 5 × 4 × 3 × 2 × 1 = ${fi(factorial(6))}.`,
    },
    {
      id: 'count:hearts',
      prompt: 'How many 5-card hands are all hearts?',
      counts: [hearts, perm(13, 5), 4n * hearts, 13n ** 5n],
      explain: `Choose 5 of the 13 hearts: C(13, 5) = ${fi(hearts)}. (Any one suit: 4 × ${fi(hearts)} = ${fi(4n * hearts)}.)`,
    },
    {
      id: 'count:full-house',
      prompt: 'How many 5-card hands are a full house (three of one rank and two of another)?',
      counts: [
        13n * c(4, 3) * 12n * c(4, 2),
        c(13, 2) * c(4, 3) * c(4, 2),
        2n * 13n * c(4, 3) * 12n * c(4, 2),
        13n * 48n,
      ],
      explain: `13 ranks for the three × 4 ways × 12 ranks for the pair × 6 ways = ${fi(13n * c(4, 3) * 12n * c(4, 2))}. Kings full of fives and fives full of kings are different hands, so the ranks are ordered.`,
    },
  ];
}

let cachedCounts: CountItem[] | null = null;
const countItem = (id: string) => {
  const items = (cachedCounts ??= countItems());
  return items.find((i) => i.id === id) ?? items[0];
};

export const basicsCountingPool: DrillPool = {
  id: 'basics-counting',
  title: 'Counting combinations',
  drillKey: 'basics-counting',
  ids: () => (cachedCounts ??= countItems()).map((i) => i.id),
  fromId: (id, rng) => {
    const item = countItem(id);
    return choiceSpot(item.id, item.prompt, item.counts.map(fi), item.explain, rng);
  },
  label: (id) => countItem(id).prompt,
};
