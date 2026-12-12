import { describe, expect, it } from 'vitest';
import { factorial } from '../../src/core/combinatorics';
import {
  chiSquare,
  chiSquareCritical,
  chiSquareSurvival,
  detectionRate,
  spinCounts,
} from '../../src/games/roulette/bias';

/** The chi-square density, integrated by Simpson's rule: an independent check of the closed form. */
function survivalByIntegration(x: number, df: number): number {
  const k = df / 2;
  const logNorm = -(k * Math.log(2)) - Math.log(Number(factorial(k - 1)));
  const pdf = (t: number) => (t <= 0 ? 0 : Math.exp(logNorm + (k - 1) * Math.log(t) - t / 2));
  const steps = 20_000;
  const h = x / steps;
  let s = pdf(0) + pdf(x);
  for (let i = 1; i < steps; i++) s += (i % 2 ? 4 : 2) * pdf(i * h);
  return 1 - (s * h) / 3;
}

describe('chi-square test for a roulette wheel', () => {
  it('chiSquare is Σ (O − E)² / E against equal counts', () => {
    expect(chiSquare([100, 100, 100])).toBe(0);
    // E = 100: (120 − 100)²/100 + (80 − 100)²/100 + 0 = 8.
    expect(chiSquare([120, 80, 100])).toBeCloseTo(8, 12);
  });

  it('survival: e^(−x/2) for 2 degrees of freedom, 1 at zero, and falling', () => {
    for (const x of [0.5, 3, 10]) expect(chiSquareSurvival(x, 2)).toBeCloseTo(Math.exp(-x / 2), 14);
    expect(chiSquareSurvival(0, 36)).toBe(1);
    expect(chiSquareSurvival(40, 36)).toBeLessThan(chiSquareSurvival(30, 36));
  });

  it('survival matches numerical integration of the density (36 degrees of freedom)', () => {
    for (const x of [20, 36, 51, 70])
      expect(chiSquareSurvival(x, 36)).toBeCloseTo(survivalByIntegration(x, 36), 8);
  });

  it('only even degrees of freedom (the European wheel has 36)', () => {
    expect(() => chiSquareSurvival(10, 37)).toThrow();
  });

  it('the critical value leaves exactly alpha above it', () => {
    const c = chiSquareCritical(0.05, 36);
    expect(chiSquareSurvival(c, 36)).toBeCloseTo(0.05, 10);
    expect(c).toBeGreaterThan(36);
  });

  it('spinCounts is seeded, sums to the spins, and a biased pocket shows up as often as it should', () => {
    const a = spinCounts(5, 37_000);
    expect(a).toHaveLength(37);
    expect(a.reduce((s, x) => s + x, 0)).toBe(37_000);
    expect(spinCounts(5, 37_000)).toEqual(a);
    const n = 200_000;
    const b = spinCounts(6, n, { pocket: 17, factor: 1.5 });
    const p = 1.5 / 37.5;
    expect(Math.abs(b[17] / n - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / n));
  });

  it('a fair wheel fails the 5% test about 5% of the time (seeded, with its 95% CI)', () => {
    const r = detectionRate({ spins: 3700, trials: 4000, seed: 11 });
    expect(r.low).toBeLessThan(0.05);
    expect(r.high).toBeGreaterThan(0.05);
    expect(r.n).toBe(4000);
  });

  it('a biased pocket is caught more often with more spins', () => {
    const bias = { pocket: 17, factor: 1.5 };
    const short = detectionRate({ spins: 1000, bias, trials: 1000, seed: 1 });
    const long = detectionRate({ spins: 10_000, bias, trials: 1000, seed: 1 });
    expect(long.estimate).toBeGreaterThan(short.estimate + 0.3);
  });
});
