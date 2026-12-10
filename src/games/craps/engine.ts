/**
 * Craps: dice probabilities and exact house edges for the common bets (all as fractions),
 * plus a small table state machine for the simulated table.
 */
import { frac, fracAdd, fracMul, fracSub, type Fraction } from '../../core/combinatorics';
import { randInt, type Rng } from '../../core/rng';

/** Number of ways (out of 36) to roll each sum 2..12. */
export const WAYS: Record<number, number> = {
  2: 1,
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  7: 6,
  8: 5,
  9: 4,
  10: 3,
  11: 2,
  12: 1,
};
export const POINTS = [4, 5, 6, 8, 9, 10];
export const pSum = (s: number): Fraction => frac(WAYS[s] ?? 0, 36);

/** P(rolling `point` before a 7) = ways(point) / (ways(point) + 6). */
export const pPointBefore7 = (point: number): Fraction => frac(WAYS[point], WAYS[point] + 6);

export interface BetEdge {
  id: string;
  label: string;
  pays: string;
  /** EV per unit bet (exact). */
  ev: Fraction;
  /** House edge per bet resolved (−EV); for bets that can push, per bet made. */
  note?: string;
}

const ONE = frac(1);

/** Pass line: win on 7/11, lose on 2/3/12, otherwise make the point before a 7. */
export function passWinFraction(): Fraction {
  let p = fracAdd(pSum(7), pSum(11));
  for (const pt of POINTS) p = fracAdd(p, fracMul(pSum(pt), pPointBefore7(pt)));
  return p; // 244/495
}

export function passEV(): Fraction {
  const w = passWinFraction();
  return fracSub(w, fracSub(ONE, w)); // −7/495
}

/** Don't pass (bar 12): win on 2/3, lose on 7/11, push on 12; then 7 before the point. */
export function dontPassEV(): Fraction {
  let win = fracAdd(pSum(2), pSum(3));
  let lose = fracAdd(pSum(7), pSum(11));
  for (const pt of POINTS) {
    win = fracAdd(win, fracMul(pSum(pt), fracSub(ONE, pPointBefore7(pt))));
    lose = fracAdd(lose, fracMul(pSum(pt), pPointBefore7(pt)));
  }
  return fracSub(win, lose); // −3/220 (12 pushes)
}

/** Free odds pay true odds, so their EV is exactly 0. */
export const ODDS_PAYS: Record<number, [number, number]> = {
  4: [2, 1],
  10: [2, 1],
  5: [3, 2],
  9: [3, 2],
  6: [6, 5],
  8: [6, 5],
};
export function oddsEV(point: number): Fraction {
  const [num, den] = ODDS_PAYS[point];
  const p = pPointBefore7(point);
  return fracSub(fracMul(p, frac(num, den)), fracSub(ONE, p));
}

/** Place bets: pay 9:5 on 4/10, 7:5 on 5/9, 7:6 on 6/8. Win if the number comes before a 7. */
export const PLACE_PAYS: Record<number, [number, number]> = {
  4: [9, 5],
  10: [9, 5],
  5: [7, 5],
  9: [7, 5],
  6: [7, 6],
  8: [7, 6],
};
export function placeEV(n: number): Fraction {
  const [num, den] = PLACE_PAYS[n];
  const p = pPointBefore7(n);
  return fracSub(fracMul(p, frac(num, den)), fracSub(ONE, p));
}

/** One-roll field bet: 3, 4, 9, 10, 11 pay 1:1; 2 pays 2:1; 12 pays `twelvePays`:1. */
export function fieldEV(twelvePays = 2): Fraction {
  const win1 = [3, 4, 9, 10, 11].reduce((s, x) => s + WAYS[x], 0);
  const num = win1 * 1 + 1 * 2 + 1 * twelvePays - (36 - win1 - 2);
  return frac(num, 36);
}

/** One-roll proposition bets. */
export function oneRollEV(sums: number[], paysTo1: number): Fraction {
  const ways = sums.reduce((s, x) => s + WAYS[x], 0);
  return frac(ways * paysTo1 - (36 - ways), 36);
}

/** Hard way: the pair (e.g. 4+4) before a 7 or the "easy" way. Pays 9:1 (6, 8) or 7:1 (4, 10). */
export function hardwayEV(n: number): Fraction {
  const pays = n === 6 || n === 8 ? 9 : 7;
  const win = 1;
  const lose = 6 + (WAYS[n] - 1);
  return frac(win * pays - lose, win + lose);
}

/** Big 6 / Big 8: even money if the number comes before a 7. */
export function big6EV(): Fraction {
  const p = pPointBefore7(6);
  return fracSub(p, fracSub(ONE, p));
}

export function allCrapsBets(): BetEdge[] {
  return [
    { id: 'pass', label: 'Pass line', pays: '1:1', ev: passEV() },
    {
      id: 'dontpass',
      label: "Don't pass (bar 12)",
      pays: '1:1',
      ev: dontPassEV(),
      note: 'A 12 on the come-out is a push.',
    },
    {
      id: 'come',
      label: 'Come',
      pays: '1:1',
      ev: passEV(),
      note: 'Same math as the pass line, started on any roll.',
    },
    {
      id: 'odds',
      label: 'Odds (behind the line)',
      pays: 'true odds',
      ev: frac(0),
      note: '2:1 on 4/10, 3:2 on 5/9, 6:5 on 6/8.',
    },
    { id: 'place68', label: 'Place 6 or 8', pays: '7:6', ev: placeEV(6) },
    { id: 'place59', label: 'Place 5 or 9', pays: '7:5', ev: placeEV(5) },
    { id: 'place410', label: 'Place 4 or 10', pays: '9:5', ev: placeEV(4) },
    { id: 'field', label: 'Field (2 and 12 pay 2:1)', pays: '1:1, 2:1', ev: fieldEV(2) },
    { id: 'big6', label: 'Big 6 / Big 8', pays: '1:1', ev: big6EV() },
    { id: 'hard68', label: 'Hard 6 or 8', pays: '9:1', ev: hardwayEV(6) },
    { id: 'hard410', label: 'Hard 4 or 10', pays: '7:1', ev: hardwayEV(4) },
    { id: 'yo', label: 'Yo (11), one roll', pays: '15:1', ev: oneRollEV([11], 15) },
    { id: 'anycraps', label: 'Any craps (2, 3, 12), one roll', pays: '7:1', ev: oneRollEV([2, 3, 12], 7) },
    { id: 'any7', label: 'Any seven, one roll', pays: '4:1', ev: oneRollEV([7], 4) },
  ];
}

export interface Roll {
  d1: number;
  d2: number;
  sum: number;
}

export function rollDice(rng: Rng): Roll {
  const d1 = randInt(rng, 6) + 1;
  const d2 = randInt(rng, 6) + 1;
  return { d1, d2, sum: d1 + d2 };
}

/** Simulate one pass-line decision (come-out to resolution); value = net units. */
export function passLineTrial(rng: Rng): { key: string; value: number } {
  const first = rollDice(rng).sum;
  if (first === 7 || first === 11) return { key: 'win', value: 1 };
  if (first === 2 || first === 3 || first === 12) return { key: 'lose', value: -1 };
  for (;;) {
    const s = rollDice(rng).sum;
    if (s === first) return { key: 'win', value: 1 };
    if (s === 7) return { key: 'lose', value: -1 };
  }
}
