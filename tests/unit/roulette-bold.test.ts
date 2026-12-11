import { describe, expect, it } from 'vitest';
import {
  frac,
  fracEquals,
  fracMul,
  fracSub,
  fracToNumber,
  type Fraction,
} from '../../src/core/combinatorics';
import { mulberry32 } from '../../src/core/rng';
import { gamblersRuin } from '../../src/core/ruin';
import { boldPlay } from '../../src/games/roulette/bold';

const RED = frac(18, 37);
const q = (p: Fraction) => fracSub(frac(1), p);
const n = fracToNumber;

describe('boldPlay(p, start, target): P(reach target) staking min(bankroll, target − bankroll)', () => {
  it('halfway to the target it is one bet: p', () => {
    expect(fracEquals(boldPlay(RED, 50, 100), RED)).toBe(true);
    expect(fracEquals(boldPlay(RED, 1, 2), RED)).toBe(true);
  });

  it('is decided at the ends', () => {
    expect(boldPlay(RED, 0, 100).numerator).toBe(0n);
    expect(fracEquals(boldPlay(RED, 100, 100), frac(1))).toBe(true);
  });

  it('small cases by hand: 1 → 4 is p², 3 → 4 is p + qp, 1 → 3 is p²/(1 − pq)', () => {
    const p = RED;
    expect(fracEquals(boldPlay(p, 1, 4), fracMul(p, p))).toBe(true);
    expect(fracEquals(boldPlay(p, 3, 4), frac(18 * 37 + 19 * 18, 37 * 37))).toBe(true);
    const pq = fracMul(p, q(p));
    const want = frac(
      p.numerator * p.numerator * pq.denominator,
      p.denominator * p.denominator * (pq.denominator - pq.numerator),
    );
    expect(fracEquals(boldPlay(p, 1, 3), want)).toBe(true);
  });

  it('satisfies P(x) = p·P(x + b) + q·P(x − b) with b = min(x, T − x)', () => {
    const T = 100;
    for (const x of [1, 7, 30, 64, 99]) {
      const b = Math.min(x, T - x);
      const rhs = n(RED) * n(boldPlay(RED, x + b, T)) + n(q(RED)) * n(boldPlay(RED, x - b, T));
      expect(n(boldPlay(RED, x, T))).toBeCloseTo(rhs, 14);
    }
  });

  it('in a fair game it is start ÷ target, like every other plan', () => {
    for (const [s, t] of [
      [30, 100],
      [1, 3],
      [7, 20],
    ])
      expect(fracEquals(boldPlay(frac(1, 2), s, t), frac(s, t))).toBe(true);
  });

  it('beats timid play in a sub-fair game (gamblersRuin with 1-unit bets)', () => {
    for (const [s, t] of [
      [30, 100],
      [100, 200],
      [5, 12],
    ])
      expect(n(boldPlay(RED, s, t))).toBeGreaterThan(gamblersRuin(18 / 37, s, t));
    // From 1 to 3 every bet is 1 unit anyway: the two plans are the same.
    expect(n(boldPlay(RED, 1, 3))).toBeCloseTo(gamblersRuin(18 / 37, 1, 3), 14);
  });

  it('agrees with a seeded simulation (30 → 100 on red)', () => {
    const rng = mulberry32(31337);
    const runs = 200_000;
    let hits = 0;
    for (let r = 0; r < runs; r++) {
      let x = 30;
      while (x > 0 && x < 100) {
        const b = Math.min(x, 100 - x);
        x += rng() < 18 / 37 ? b : -b;
      }
      if (x === 100) hits++;
    }
    const exact = n(boldPlay(RED, 30, 100));
    expect(Math.abs(hits / runs - exact)).toBeLessThan(4 * Math.sqrt((exact * (1 - exact)) / runs));
  });

  it('rejects impossible inputs', () => {
    expect(() => boldPlay(RED, 5, 4)).toThrow();
    expect(() => boldPlay(RED, 1.5, 4)).toThrow();
    expect(() => boldPlay(frac(3, 2), 1, 4)).toThrow();
  });
});
