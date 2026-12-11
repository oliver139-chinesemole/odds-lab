import { describe, expect, it } from 'vitest';
import { gamblersRuin } from '../../src/core/ruin';
import { mulberry32 } from '../../src/core/rng';

describe('gamblersRuin(p, start, target): P(reach target before 0) with even-money unit bets', () => {
  it('a fair game is start / target', () => {
    expect(gamblersRuin(0.5, 3, 10)).toBeCloseTo(0.3, 12);
    expect(gamblersRuin(0.5, 50, 100)).toBeCloseTo(0.5, 12);
  });

  it('is already decided at the ends', () => {
    expect(gamblersRuin(18 / 37, 0, 100)).toBe(0);
    expect(gamblersRuin(18 / 37, 100, 100)).toBe(1);
  });

  it('satisfies P(i) = p·P(i+1) + q·P(i−1)', () => {
    const p = 18 / 37;
    for (const i of [1, 7, 25, 49, 99]) {
      const lhs = gamblersRuin(p, i, 100);
      const rhs = p * gamblersRuin(p, i + 1, 100) + (1 - p) * gamblersRuin(p, i - 1, 100);
      expect(lhs).toBeCloseTo(rhs, 12);
    }
  });

  it('the house’s side of the same game is the complement', () => {
    const p = 244 / 495; // the pass line
    expect(gamblersRuin(p, 30, 80) + gamblersRuin(1 - p, 50, 80)).toBeCloseTo(1, 12);
  });

  it('matches the closed form (1 − (q/p)^i) / (1 − (q/p)^N) on a small case', () => {
    const p = 0.4;
    const r = 0.6 / 0.4;
    expect(gamblersRuin(p, 2, 5)).toBeCloseTo((1 - r ** 2) / (1 - r ** 5), 12);
  });

  it('agrees with a seeded simulation (red at a European wheel, 10 → 20 units)', () => {
    const rng = mulberry32(2026);
    const runs = 40_000;
    let wins = 0;
    for (let k = 0; k < runs; k++) {
      let x = 10;
      while (x > 0 && x < 20) x += rng() < 18 / 37 ? 1 : -1;
      if (x === 20) wins++;
    }
    const exact = gamblersRuin(18 / 37, 10, 20);
    const se = Math.sqrt((exact * (1 - exact)) / runs);
    expect(Math.abs(wins / runs - exact)).toBeLessThan(4 * se);
  });

  it('stays finite and accurate for long, very unfair games (no overflow)', () => {
    const v = gamblersRuin(0.4, 500, 1000);
    expect(Number.isFinite(v)).toBe(true);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1e-80);
  });

  it('rejects impossible inputs', () => {
    expect(() => gamblersRuin(1.2, 1, 2)).toThrow();
    expect(() => gamblersRuin(0.5, 3, 2)).toThrow();
    expect(() => gamblersRuin(0.5, 1.5, 4)).toThrow();
  });
});
