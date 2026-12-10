/** Exact poker probabilities: hand categories, preflop facts, outs and drawing odds. */
import { frac, nCr, type Fraction } from '../../core/combinatorics';
import type { Derivation } from '../../components/MathPanel';
import { categoryOf, evaluate, CATEGORY_NAMES } from './evaluator';

export interface RankingRow {
  name: string;
  example: string;
  count: bigint;
  derivation: Derivation;
}

const C = (n: number, k: number) => nCr(n, k);
const TOTAL5 = C(52, 5);

/** The 5-card hand counts, each built from its counting formula (the evaluator test confirms them by enumeration). */
export const HAND_RANKINGS: RankingRow[] = [
  {
    name: 'Royal flush',
    example: 'Ah Kh Qh Jh Th',
    count: 4n,
    derivation: { steps: [{ tex: String.raw`4 \text{ suits} = 4` }] },
  },
  {
    name: 'Straight flush',
    example: '9s 8s 7s 6s 5s',
    count: 10n * 4n - 4n,
    derivation: {
      steps: [{ tex: String.raw`10 \text{ high cards} \times 4 \text{ suits} - 4 \text{ royals} = 36` }],
    },
  },
  {
    name: 'Four of a kind',
    example: 'Qc Qd Qh Qs 4d',
    count: 13n * C(4, 4) * 48n,
    derivation: { steps: [{ tex: String.raw`13 \cdot \binom{4}{4} \cdot 48 = 624` }] },
  },
  {
    name: 'Full house',
    example: 'Kh Kd Ks 7c 7h',
    count: 13n * C(4, 3) * 12n * C(4, 2),
    derivation: { steps: [{ tex: String.raw`13\cdot\binom{4}{3}\cdot 12\cdot\binom{4}{2} = 3{,}744` }] },
  },
  {
    name: 'Flush',
    example: 'Ad Jd 8d 5d 2d',
    count: C(13, 5) * 4n - 40n,
    derivation: {
      steps: [
        {
          tex: String.raw`\binom{13}{5}\cdot 4 - 40 = 5{,}108`,
          note: 'Subtract the 40 straight and royal flushes.',
        },
      ],
    },
  },
  {
    name: 'Straight',
    example: 'Th 9c 8d 7s 6h',
    count: 10n * 4n ** 5n - 40n,
    derivation: {
      steps: [
        {
          tex: String.raw`10 \cdot 4^5 - 40 = 10{,}200`,
          note: '10 high cards, any suit for each of the 5 cards, minus straight flushes.',
        },
      ],
    },
  },
  {
    name: 'Three of a kind',
    example: '7c 7d 7s Kh 2c',
    count: 13n * C(4, 3) * C(12, 2) * 16n,
    derivation: { steps: [{ tex: String.raw`13\cdot\binom{4}{3}\cdot\binom{12}{2}\cdot 4^2 = 54{,}912` }] },
  },
  {
    name: 'Two pair',
    example: 'Jh Jc 4s 4d Ac',
    count: C(13, 2) * C(4, 2) ** 2n * 44n,
    derivation: { steps: [{ tex: String.raw`\binom{13}{2}\cdot\binom{4}{2}^2\cdot 44 = 123{,}552` }] },
  },
  {
    name: 'One pair',
    example: '9h 9s Ac Jd 4h',
    count: 13n * C(4, 2) * C(12, 3) * 64n,
    derivation: {
      steps: [{ tex: String.raw`13\cdot\binom{4}{2}\cdot\binom{12}{3}\cdot 4^3 = 1{,}098{,}240` }],
    },
  },
  {
    name: 'High card',
    example: 'Ks Jh 8c 5d 3s',
    count: (C(13, 5) - 10n) * (4n ** 5n - 4n),
    derivation: {
      steps: [
        {
          tex: String.raw`\left(\binom{13}{5} - 10\right)\cdot(4^5 - 4) = 1{,}302{,}540`,
          note: 'Rank sets that are not straights, times suit patterns that are not flushes.',
        },
      ],
    },
  },
];

export const rankingFraction = (r: RankingRow): Fraction => frac(r.count, TOTAL5);

export interface PreflopFact {
  label: string;
  frac: Fraction;
  derivation: Derivation;
}

export const PREFLOP_FACTS: PreflopFact[] = [
  {
    label: 'Any pocket pair',
    frac: frac(3, 51),
    derivation: {
      steps: [
        {
          tex: String.raw`\frac{3}{51}`,
          note: 'Whatever your first card is, 3 of the remaining 51 cards match it.',
        },
      ],
    },
  },
  {
    label: 'A specific pair (e.g. AA)',
    frac: frac(6, 1326),
    derivation: {
      steps: [{ tex: String.raw`\frac{\binom{4}{2}}{\binom{52}{2}} = \frac{6}{1326} = \frac{1}{221}` }],
    },
  },
  {
    label: 'Suited hole cards',
    frac: frac(12, 51),
    derivation: {
      steps: [
        {
          tex: String.raw`\frac{12}{51}`,
          note: '12 of the remaining 51 cards share your first card’s suit.',
        },
      ],
    },
  },
  {
    label: 'Suited connectors (e.g. 7♥6♥, A♠K♠ … 3♦2♦)',
    frac: frac(12 * 4, 1326),
    derivation: {
      steps: [
        {
          tex: String.raw`\frac{12 \cdot 4}{1326} = \frac{48}{1326}`,
          note: '12 neighboring rank pairs from 3-2 to A-K, in 4 suits (A-2 not counted).',
        },
      ],
    },
  },
  {
    label: 'Ace-King (any suits)',
    frac: frac(16, 1326),
    derivation: { steps: [{ tex: String.raw`\frac{4\cdot 4}{1326} = \frac{16}{1326}` }] },
  },
];

/** Exact chance to hit at least one of `outs` cards by the river from the flop (47 unseen). */
export function hitByRiver(outs: number, unseen = 47): number {
  return 1 - ((unseen - outs) / unseen) * ((unseen - 1 - outs) / (unseen - 1));
}
export const hitOnNext = (outs: number, unseen: number) => outs / unseen;

/** Rule of 2 and 4: outs × 4% from the flop to the river, outs × 2% for one card. */
export const ruleOf4 = (outs: number) => Math.min(1, outs * 0.04);
export const ruleOf2 = (outs: number) => Math.min(1, outs * 0.02);

export interface OutsResult {
  current: number;
  /** Unseen cards grouped by the category they make on the next card. */
  byCategory: { category: number; name: string; cards: number[] }[];
  /** Cards that reach `target` category or better on the next card. */
  outs: number[];
  unseen: number;
  /** Exact chance to reach the target by the turn (or river if 4 board cards) and by the river. */
  pNext: number;
  pByRiver: number;
}

/**
 * Outs for `hero` (2 cards) on a 3- or 4-card board, toward `target` (a category). By default the
 * target is "better than now". Known opponent cards aren't considered (unseen = all others).
 */
export function outsFor(hero: number[], board: number[], target?: number): OutsResult {
  const known = new Set([...hero, ...board]);
  const unseenCards = Array.from({ length: 52 }, (_, i) => i).filter((c) => !known.has(c));
  const cur = categoryOf(evaluate([...hero, ...board]));
  const goal = target ?? cur + 1;
  const groups = new Map<number, number[]>();
  const outs: number[] = [];
  for (const c of unseenCards) {
    const cat = categoryOf(evaluate([...hero, ...board, c]));
    if (cat > cur) (groups.get(cat) ?? groups.set(cat, []).get(cat)!).push(c);
    if (cat >= goal) outs.push(c);
  }
  const unseen = unseenCards.length;
  let pByRiver = outs.length / unseen;
  if (board.length === 3) {
    // Exact over all turn/river pairs, including runner-runner.
    let hit = 0;
    let total = 0;
    for (let i = 0; i < unseen; i++)
      for (let j = i + 1; j < unseen; j++) {
        total++;
        if (categoryOf(evaluate([...hero, ...board, unseenCards[i], unseenCards[j]])) >= goal) hit++;
      }
    pByRiver = hit / total;
  }
  return {
    current: cur,
    byCategory: [...groups.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([category, cards]) => ({ category, name: CATEGORY_NAMES[category], cards })),
    outs,
    unseen,
    pNext: outs.length / unseen,
    pByRiver,
  };
}

/** Equity needed to call: price / (pot after calling). */
export function requiredEquity(pot: number, toCall: number, implied = 0): number {
  return toCall / (pot + toCall + implied);
}

/** EV of calling relative to folding, given equity and the current pot (which includes the bet faced). */
export function callEV(equity: number, pot: number, toCall: number): number {
  return equity * (pot + toCall) - toCall;
}
