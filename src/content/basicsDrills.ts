/** Drill pools for World 0 (Probability Basics). Every answer is computed, not typed in. */
import { formatPercent } from '../core/format';
import { shuffle, type Rng } from '../core/rng';
import type { DrillPool, DrillSpot } from '../features/trainer/types';
import { enumerateBaccarat } from '../games/baccarat/probability';
import { basicsCountingPool, basicsSpreadPool } from './basicsPools';

interface EVItem {
  id: string;
  text: string;
  p: number;
  win: number;
  lose: number;
}

const EV_ITEMS: EVItem[] = [
  {
    id: 'ev:roul-eu-straight',
    text: 'European roulette, one number: win 35 with probability 1/37, otherwise lose 1.',
    p: 1 / 37,
    win: 35,
    lose: 1,
  },
  {
    id: 'ev:roul-eu-red',
    text: 'European roulette, red: win 1 with probability 18/37, otherwise lose 1.',
    p: 18 / 37,
    win: 1,
    lose: 1,
  },
  {
    id: 'ev:roul-us-straight',
    text: 'American roulette, one number: win 35 with probability 1/38, otherwise lose 1.',
    p: 1 / 38,
    win: 35,
    lose: 1,
  },
  {
    id: 'ev:coin-2-1',
    text: 'A friend offers: win 2 on heads, lose 1 on tails (fair coin).',
    p: 0.5,
    win: 2,
    lose: 1,
  },
  { id: 'ev:die-4', text: 'Win 4 if a die shows 6, otherwise lose 1.', p: 1 / 6, win: 4, lose: 1 },
  { id: 'ev:die-5', text: 'Win 5 if a die shows 6, otherwise lose 1.', p: 1 / 6, win: 5, lose: 1 },
  {
    id: 'ev:heart-3',
    text: 'Win 3 if a card drawn from a full deck is a heart, otherwise lose 1.',
    p: 1 / 4,
    win: 3,
    lose: 1,
  },
  {
    id: 'ev:ace-10',
    text: 'Win 10 if a card drawn from a full deck is an ace, otherwise lose 1.',
    p: 1 / 13,
    win: 10,
    lose: 1,
  },
  {
    id: 'ev:raffle',
    text: 'A raffle sells 1,000 tickets at 2 each for one prize of 1,500. Win 1,498 with probability 1/1000, otherwise lose 2.',
    p: 1 / 1000,
    win: 1498,
    lose: 2,
  },
];

const fmt = (x: number) => (Math.abs(x) < 0.0005 ? '0.000' : `${x > 0 ? '+' : '−'}${Math.abs(x).toFixed(3)}`);

function optionsFor(correct: number, distractors: number[], rng: Rng) {
  const vals = [correct];
  for (const d of distractors) if (vals.every((v) => Math.abs(v - d) > 0.0005)) vals.push(d);
  let bump = 0.1;
  while (vals.length < 4) {
    const c = correct + bump;
    if (vals.every((v) => Math.abs(v - c) > 0.0005)) vals.push(c);
    bump = bump > 0 ? -bump : -bump + 0.1;
  }
  const order = shuffle(vals.slice(0, 4), rng);
  const keys = ['a', 'b', 'c', 'd'];
  return {
    options: order.map((v, i) => ({ key: keys[i], label: `${fmt(v)} per bet`, hotkey: String(i + 1) })),
    best: keys[order.indexOf(correct)],
  };
}

function evSpot(item: EVItem, rng: Rng): DrillSpot {
  const ev = item.p * item.win - (1 - item.p) * item.lose;
  const { options, best } = optionsFor(
    ev,
    [-ev, item.p * item.win, item.win * item.p - item.lose, ev * 10],
    rng,
  );
  return {
    id: item.id,
    prompt: `${item.text} What is the EV per bet?`,
    options,
    best,
    explain: `EV = ${formatPercent(item.p)} × ${item.win} − ${formatPercent(1 - item.p)} × ${item.lose} = ${fmt(ev)}.`,
  };
}

export const basicsEVPool: DrillPool = {
  id: 'basics-ev',
  title: 'Expected value',
  drillKey: 'basics-ev',
  ids: () => EV_ITEMS.map((i) => i.id),
  fromId: (id, rng) => evSpot(EV_ITEMS.find((i) => i.id === id) ?? EV_ITEMS[0], rng),
  label: (id) => EV_ITEMS.find((i) => i.id === id)?.text ?? id,
};

interface EdgeItem {
  id: string;
  build: (rng: Rng) => DrillSpot;
}

function lossItem(id: string, label: string, edge: number, n: number, bet: number): EdgeItem {
  return {
    id,
    build: (rng) => {
      const loss = n * bet * edge;
      const { options, best } = optionsFor(loss, [n * edge, bet * edge, loss * 2, loss / 2], rng);
      return {
        id,
        prompt: `${n} bets of ${bet} on ${label} (house edge ${formatPercent(edge)}). What is the expected loss?`,
        options: options.map((o) => ({ ...o, label: o.label.replace(' per bet', '').replace(/^[+−]/, '') })),
        best,
        explain: `Expected loss = bets × bet size × edge = ${n} × ${bet} × ${formatPercent(edge)} ≈ ${loss.toFixed(2)}.`,
      };
    },
  };
}

function compareItem(
  id: string,
  prompt: string,
  choices: { key: string; label: string; edge: number }[],
  explain: string,
): EdgeItem {
  return {
    id,
    build: () => {
      const min = Math.min(...choices.map((c) => c.edge));
      const winners = choices.filter((c) => Math.abs(c.edge - min) < 1e-9);
      const best = winners.length > 1 ? 'same' : winners[0].key;
      const options = [
        ...choices.map((c, i) => ({ key: c.key, label: c.label, hotkey: String(i + 1) })),
        { key: 'same', label: 'Same house edge', hotkey: String(choices.length + 1) },
      ];
      return {
        id,
        prompt,
        options,
        best,
        explain,
        ev: Object.fromEntries([...choices.map((c) => [c.key, -c.edge]), ['same', -min]]),
      };
    },
  };
}

function edgeItems(): EdgeItem[] {
  const bac = enumerateBaccarat(8).houseEdge;
  const eu = 1 / 37;
  const us = 2 / 38;
  const fiveNum = 3 / 38;
  return [
    lossItem('loss:roul-eu-red', 'red in European roulette', eu, 200, 5),
    lossItem('loss:bac-banker', 'Banker in baccarat', bac.banker, 100, 10),
    lossItem('loss:bac-tie', 'Tie in baccarat', bac.tie, 50, 10),
    lossItem('loss:roul-us-red', 'red in American roulette', us, 100, 10),
    compareItem(
      'cmp:banker-tie',
      'Which baccarat bet costs less on average?',
      [
        { key: 'banker', label: 'Banker', edge: bac.banker },
        { key: 'tie', label: 'Tie', edge: bac.tie },
      ],
      `Banker ≈ ${formatPercent(bac.banker)} vs Tie ≈ ${formatPercent(bac.tie)}.`,
    ),
    compareItem(
      'cmp:eu-us',
      'Same bet on red. Which wheel costs less?',
      [
        { key: 'eu', label: 'European (single zero)', edge: eu },
        { key: 'us', label: 'American (double zero)', edge: us },
      ],
      `European 1/37 ≈ ${formatPercent(eu)} vs American 2/38 ≈ ${formatPercent(us)}.`,
    ),
    compareItem(
      'cmp:red-straight',
      'European wheel: red or a single number?',
      [
        { key: 'red', label: 'Red', edge: eu },
        { key: 'straight', label: 'Single number', edge: eu },
      ],
      'Both lose 1/37 per unit on average. They differ in variance, not in edge.',
    ),
    compareItem(
      'cmp:five-number',
      'American wheel: the 5-number bet (0, 00, 1, 2, 3) or red?',
      [
        { key: 'five', label: '5-number bet', edge: fiveNum },
        { key: 'red', label: 'Red', edge: us },
      ],
      `The 5-number bet pays 6:1 on 5 of 38 pockets: EV = (6·5 − 33)/38 = −3/38 ≈ −${formatPercent(fiveNum)}. Red is ${formatPercent(us)}.`,
    ),
  ];
}

let cachedEdge: EdgeItem[] | null = null;
const getEdgeItems = () => (cachedEdge ??= edgeItems());

export const basicsEdgePool: DrillPool = {
  id: 'basics-edge',
  title: 'House edge',
  drillKey: 'basics-edge',
  ids: () => getEdgeItems().map((i) => i.id),
  fromId: (id, rng) => (getEdgeItems().find((i) => i.id === id) ?? getEdgeItems()[0]).build(rng),
  label: (id) =>
    getEdgeItems()
      .find((i) => i.id === id)
      ?.build(() => 0.5).prompt ?? id,
};

/**
 * The final exam (basics-18): every spot of the EV, house-edge, spread and counting pools, each
 * built by its own pool, so a missed spot can be named from its id.
 */
const EXAM_SOURCES = [basicsEVPool, basicsEdgePool, basicsSpreadPool, basicsCountingPool];
const examSource = (id: string) => EXAM_SOURCES.find((p) => p.ids!().includes(id)) ?? EXAM_SOURCES[0];

export const basicsExamPool: DrillPool = {
  id: 'basics-exam',
  title: 'Probability exam',
  drillKey: 'basics-exam',
  ids: () => EXAM_SOURCES.flatMap((p) => p.ids!()),
  fromId: (id, rng, context) => examSource(id).fromId!(id, rng, context),
  label: (id) => examSource(id).label?.(id) ?? id,
};

/** Every Basics drill pool (registered in features/trainer/pools.ts). */
export const BASICS_POOLS: DrillPool[] = [
  basicsEVPool,
  basicsEdgePool,
  basicsSpreadPool,
  basicsCountingPool,
  basicsExamPool,
];
