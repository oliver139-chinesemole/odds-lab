/** Baccarat drill pools: tableau (player/banker draw rules) and hand scoring. */
import { SUITS, type Card, type Rank } from '../../core/cards';
import { randInt, type Rng } from '../../core/rng';
import type { DrillPool, DrillSpot } from '../../features/trainer/types';
import { bankerDraws, explainBanker, explainPlayer, handTotal, playerDraws } from './engine';

/** A random card worth `points` baccarat points (0 → 10/J/Q/K). */
export function cardWithPoints(points: number, rng: Rng): Card {
  const suit = SUITS[randInt(rng, 4)];
  if (points === 0) return { rank: (10 + randInt(rng, 4)) as Rank, suit };
  if (points === 1) return { rank: 14, suit };
  return { rank: points as Rank, suit };
}

/** Two random cards whose baccarat total is `total`. */
export function twoCardsTotaling(total: number, rng: Rng): Card[] {
  const a = randInt(rng, 10);
  return [cardWithPoints(a, rng), cardWithPoints((total - a + 10) % 10, rng)];
}

const DRAW_STAND = [
  { key: 'draw', label: 'Draw', hotkey: 'd' },
  { key: 'stand', label: 'Stand', hotkey: 's' },
];

function playerSpot(pt: number, rng: Rng): DrillSpot {
  const natural = pt >= 8;
  const bt = randInt(rng, 8);
  return {
    id: `P:${pt}`,
    prompt: 'Does the **Player** hand draw a third card?',
    cards: [
      { label: `Player · ${pt}`, cards: twoCardsTotaling(pt, rng) },
      { label: `Banker · ${bt}`, cards: twoCardsTotaling(bt, rng) },
    ],
    options: DRAW_STAND,
    best: !natural && playerDraws(pt) ? 'draw' : 'stand',
    explain: natural ? `Player has a natural ${pt}. On a natural, neither hand draws.` : explainPlayer(pt),
  };
}

function bankerSpot(bt: number, p3: number | null, rng: Rng): DrillSpot {
  const player =
    p3 === null
      ? twoCardsTotaling(6 + randInt(rng, 2), rng)
      : [...twoCardsTotaling(randInt(rng, 6), rng), cardWithPoints(p3, rng)];
  return {
    id: `B:${bt}:${p3 ?? 'S'}`,
    prompt:
      p3 === null
        ? 'The Player stood. Does the **Banker** draw?'
        : `The Player drew a card worth **${p3}**. Does the **Banker** draw?`,
    cards: [
      { label: `Player · ${handTotal(player)}`, cards: player },
      { label: `Banker · ${bt}`, cards: twoCardsTotaling(bt, rng) },
    ],
    options: DRAW_STAND,
    best: bankerDraws(bt, p3) ? 'draw' : 'stand',
    explain: explainBanker(bt, p3),
  };
}

const PLAYER_IDS = Array.from({ length: 10 }, (_, pt) => `P:${pt}`);
const BANKER_IDS: string[] = [];
for (let bt = 0; bt <= 7; bt++)
  for (const x of ['S', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']) BANKER_IDS.push(`B:${bt}:${x}`);

export function tableauLabel(id: string): string {
  const [kind, a, b] = id.split(':');
  if (kind === 'P') return `Player has ${a}`;
  return b === 'S' ? `Banker ${a}, Player stood` : `Banker ${a}, Player's 3rd card ${b}`;
}

function fromId(id: string, rng: Rng): DrillSpot {
  const [kind, a, b] = id.split(':');
  if (kind === 'P') return playerSpot(Number(a), rng);
  return bankerSpot(Number(a), b === 'S' ? null : Number(b), rng);
}

export const baccaratPlayerPool: DrillPool = {
  id: 'baccarat-player',
  title: 'When does the Player draw?',
  drillKey: 'baccarat-tableau',
  ids: () => PLAYER_IDS,
  fromId,
  label: tableauLabel,
};

export const baccaratBankerPool: DrillPool = {
  id: 'baccarat-banker',
  title: "The Banker's tableau",
  drillKey: 'baccarat-tableau',
  ids: () => BANKER_IDS,
  fromId,
  label: tableauLabel,
};

export const baccaratTableauPool: DrillPool = {
  id: 'baccarat-tableau',
  title: 'All drawing rules',
  drillKey: 'baccarat-tableau',
  ids: (filter) =>
    filter === 'player' ? PLAYER_IDS : filter === 'banker' ? BANKER_IDS : [...PLAYER_IDS, ...BANKER_IDS],
  fromId,
  label: tableauLabel,
};

export const baccaratScorePool: DrillPool = {
  id: 'baccarat-score',
  title: 'Count the hand',
  drillKey: 'baccarat-score',
  generate: (rng) => {
    const n = 2 + randInt(rng, 2);
    const cards = Array.from({ length: n }, () => cardWithPoints(randInt(rng, 10), rng));
    const raw = cards.reduce((s, c) => s + (c.rank === 14 ? 1 : c.rank >= 10 ? 0 : c.rank), 0);
    const t = raw % 10;
    return {
      id: `T:${t}`,
      prompt: 'What is this hand worth?',
      cards: [{ label: 'Hand', cards }],
      options: Array.from({ length: 10 }, (_, i) => ({
        key: String(i),
        label: String(i),
        hotkey: String(i),
      })),
      best: String(t),
      explain:
        raw >= 10
          ? `The cards add up to ${raw}. Drop the tens digit: the hand is worth ${t}.`
          : `The cards add up to ${raw}.`,
    };
  },
};

/** Every baccarat drill pool (registered in features/trainer/pools.ts). */
export const BACCARAT_POOLS: DrillPool[] = [
  baccaratPlayerPool,
  baccaratBankerPool,
  baccaratTableauPool,
  baccaratScorePool,
];
