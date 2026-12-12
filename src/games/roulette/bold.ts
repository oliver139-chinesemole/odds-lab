/**
 * Bold play: to reach a target in a game that pays even money, stake min(bankroll, target − bankroll)
 * every time. For sub-fair games it is the best possible plan (Dubins and Savage); timid play, one
 * unit at a time, is `gamblersRuin` in core/ruin.ts.
 *
 * Exact: the states bold play can visit from `start` are finite, and P(x) = p·P(x + b) + q·P(x − b)
 * with P(0) = 0 and P(target) = 1 is solved as a linear system in BigInt fractions.
 */
import { frac, fracAdd, fracDiv, fracMul, fracSub, type Fraction } from '../../core/combinatorics';

export function boldPlay(p: Fraction, start: number, target: number): Fraction {
  if (p.numerator < 0n || p.numerator > p.denominator) throw new Error('p must be a probability');
  if (!Number.isInteger(start) || !Number.isInteger(target) || target < 1 || start < 0 || start > target)
    throw new Error(`need whole units with 0 ≤ start ≤ target, got ${start} and ${target}`);
  if (start === 0) return frac(0);
  if (start === target) return frac(1);
  const q = fracSub(frac(1), p);

  // Every bankroll bold play can reach from the start, short of 0 and the target.
  const states: number[] = [];
  const index = new Map<number, number>();
  const todo = [start];
  while (todo.length) {
    const x = todo.pop()!;
    if (x <= 0 || x >= target || index.has(x)) continue;
    index.set(x, states.length);
    states.push(x);
    const b = Math.min(x, target - x);
    todo.push(x + b, x - b);
  }

  // A·P = c, one row per state: P(x) − p·P(x + b) − q·P(x − b) = [x + b reaches the target]·p.
  const m = states.length;
  const A = states.map(() => Array.from({ length: m + 1 }, () => frac(0)));
  states.forEach((x, i) => {
    A[i][i] = frac(1);
    const b = Math.min(x, target - x);
    for (const [y, w] of [
      [x + b, p],
      [x - b, q],
    ] as const) {
      if (y >= target) A[i][m] = fracAdd(A[i][m], w);
      else if (y > 0) A[i][index.get(y)!] = fracSub(A[i][index.get(y)!], w);
    }
  });

  // Gauss–Jordan elimination (the system is non-singular: play ends with probability 1).
  for (let col = 0; col < m; col++) {
    const pivot = A.findIndex((row, r) => r >= col && row[col].numerator !== 0n);
    [A[col], A[pivot]] = [A[pivot], A[col]];
    const lead = A[col][col];
    A[col] = A[col].map((v) => fracDiv(v, lead));
    for (let r = 0; r < m; r++) {
      if (r === col || A[r][col].numerator === 0n) continue;
      const k = A[r][col];
      A[r] = A[r].map((v, j) => fracSub(v, fracMul(k, A[col][j])));
    }
  }
  return A[index.get(start)!][m];
}
