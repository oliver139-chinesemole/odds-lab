/**
 * The exact helpers behind the Intermediate and Advanced Probability Basics levels
 * (src/content/basicsMath.ts): a bet's moments, a session's spread, "at least once", Bayes and
 * binomial tails. Each is checked against brute force or an independent formula.
 */
import { describe, expect, it } from 'vitest';
import { frac, fracToNumber, nCr, type Fraction } from '../../src/core/combinatorics';
import {
  atLeastOnce,
  binomialAtLeast,
  moments,
  posterior,
  redSpins,
  sessionSpread,
  simpleBet,
  trialsToBeat,
} from '../../src/content/basicsMath';
import { mulberry32, randInt } from '../../src/core/rng';
import { rouletteOutcomes } from '../../src/games/roulette/engine';

const num = fracToNumber;
const eq = (a: Fraction, b: Fraction) => expect(a).toEqual(b);

/** Exact P(X ≥ k) for X ~ Binomial(n, a/b), with BigInt arithmetic (the reference). */
function exactTail(n: number, p: Fraction, k: number): Fraction {
  const a = p.numerator;
  const b = p.denominator;
  let sum = 0n;
  for (let i = k; i <= n; i++) sum += nCr(n, i) * a ** BigInt(i) * (b - a) ** BigInt(n - i);
  return frac(sum, b ** BigInt(n));
}

describe('moments of a bet', () => {
  it('red on a European wheel: EV −1/37, variance 1368/1369', () => {
    const m = moments(simpleBet(frac(18, 37), 1));
    eq(m.ev, frac(-1, 37));
    eq(m.variance, frac(1368, 1369));
    expect(m.sd).toBeCloseTo(Math.sqrt(1368) / 37, 14);
  });
  it('a single number: E[X²] = 1261/37, and the SD matches the roulette engine’s outcomes', () => {
    const m = moments(simpleBet(frac(1, 37), 35));
    eq(m.ex2, frac(1261, 37));
    const o = rouletteOutcomes('straight', 'european');
    const m1 = o.reduce((s, x) => s + x.p * x.value, 0);
    const m2 = o.reduce((s, x) => s + x.p * x.value ** 2, 0);
    expect(m.sd).toBeCloseTo(Math.sqrt(m2 - m1 * m1), 12);
  });
  it('a fair coin paying 2 to 1: EV 1/2, variance 9/4, SD exactly 1.5', () => {
    const m = moments(simpleBet(frac(1, 2), 2));
    eq(m.ev, frac(1, 2));
    eq(m.variance, frac(9, 4));
    expect(m.sd).toBe(1.5);
  });
  it('a push (value 0) lowers the spread; fractional payouts stay exact', () => {
    const banker = moments([
      { p: frac(1, 2), value: frac(19, 20) },
      { p: frac(2, 5), value: frac(-1) },
      { p: frac(1, 10), value: frac(0) },
    ]);
    eq(banker.ev, frac(3, 40)); // 19/40 − 2/5
    eq(banker.ex2, frac(681, 800)); // 361/800 + 2/5
    eq(banker.variance, frac(1353, 1600));
    expect(banker.sd).toBeLessThan(moments(simpleBet(frac(1, 2), 1)).sd);
  });
  it('rejects outcomes whose chances do not add up to 1', () => {
    expect(() => moments([{ p: frac(1, 2), value: frac(1) }])).toThrow();
  });
});

describe('session spread', () => {
  const red = simpleBet(frac(18, 37), 1);
  it('mean n·EV, SD √n·σ, range mean ± 2 SD', () => {
    const s = sessionSpread(red, 100);
    expect(s.mean).toBeCloseTo(-100 / 37, 12);
    expect(s.sd).toBeCloseTo(10 * moments(red).sd, 12);
    expect(s.low).toBeCloseTo(s.mean - 2 * s.sd, 12);
    expect(s.high).toBeCloseTo(s.mean + 2 * s.sd, 12);
  });
  it('four times the bets: twice the SD, four times the expected loss', () => {
    const a = sessionSpread(red, 100);
    const b = sessionSpread(red, 400);
    expect(b.sd).toBeCloseTo(2 * a.sd, 12);
    expect(b.mean).toBeCloseTo(4 * a.mean, 12);
  });
});

describe('at least once (the complement rule)', () => {
  it('matches a brute-force count of all 6⁴ sequences of four rolls', () => {
    let hits = 0;
    for (let i = 0; i < 6 ** 4; i++) {
      let x = i;
      let six = false;
      for (let r = 0; r < 4; r++) {
        if (x % 6 === 5) six = true;
        x = Math.floor(x / 6);
      }
      if (six) hits++;
    }
    eq(atLeastOnce(frac(1, 6), 4), frac(hits, 1296));
    eq(atLeastOnce(frac(1, 6), 4), frac(671, 1296));
  });
  it('de Méré’s second wager is exact and follows the one-more-trial recurrence', () => {
    const p = frac(1, 36);
    for (let n = 1; n <= 30; n++) {
      const prev = num(atLeastOnce(p, n - 1));
      expect(num(atLeastOnce(p, n))).toBeCloseTo(prev + (1 - prev) / 36, 14);
    }
    eq(atLeastOnce(p, 24), frac(36n ** 24n - 35n ** 24n, 36n ** 24n));
    expect(num(atLeastOnce(p, 24))).toBeLessThan(0.5);
  });
  it('trialsToBeat finds the first n that passes the target', () => {
    expect(trialsToBeat(frac(1, 6), frac(1, 2))).toBe(4);
    expect(trialsToBeat(frac(1, 36), frac(1, 2))).toBe(25);
    expect(num(atLeastOnce(frac(1, 36), 25))).toBeGreaterThan(0.5);
  });
});

describe('Bayes', () => {
  const half = frac(1, 2);
  it('one six from a 50/50 bag of a fair die and a die that shows 6 half the time: 3/4', () => {
    eq(posterior(half, half, frac(1, 6)), frac(3, 4));
  });
  it('updating twice equals one update on both rolls', () => {
    const once = posterior(half, half, frac(1, 6));
    eq(posterior(once, half, frac(1, 6)), frac(9, 10));
    eq(posterior(half, frac(1, 4), frac(1, 36)), frac(9, 10));
    eq(posterior(once, frac(1, 10), frac(1, 6)), frac(9, 14));
  });
  it('a rare cause stays unlikely after one clue (base rate 1 in 100)', () => {
    eq(posterior(frac(1, 100), half, frac(1, 6)), frac(1, 34));
  });
  it('k sixes in a row give odds 3^k to 1', () => {
    let p = half;
    for (let k = 1; k <= 6; k++) {
      p = posterior(p, half, frac(1, 6));
      eq(p, frac(3 ** k, 3 ** k + 1));
    }
  });
});

describe('binomial tails', () => {
  it('a fair coin: P(≥ 7 heads in 10) = 176/1024', () => {
    expect(binomialAtLeast(10, 0.5, 7)).toBeCloseTo(176 / 1024, 14);
  });
  it('agrees with exact BigInt sums for red at 100 and 1,000 spins', () => {
    const p = frac(18, 37);
    for (const [n, k] of [
      [100, 51],
      [100, 40],
      [1000, 501],
    ]) {
      const exact = num(exactTail(n, p, k));
      expect(Math.abs(binomialAtLeast(n, 18 / 37, k) - exact)).toBeLessThan(1e-12);
    }
  });
  it('a seeded run of red spins reports its count, share and 95% interval, and replays exactly', () => {
    const a = redSpins(10_000, 23);
    expect(a).toEqual(redSpins(10_000, 23));
    // Same draws by hand: a pocket below 18 of 37 counts as red.
    const rng = mulberry32(23);
    let reds = 0;
    for (let i = 0; i < 10_000; i++) if (randInt(rng, 37) < 18) reds++;
    expect(a.reds).toBe(reds);
    expect(a.share).toBe(reds / 10_000);
    expect(a.ci.halfWidth).toBeCloseTo(1.959963984540054 * Math.sqrt((a.share * (1 - a.share)) / 10_000), 15);
    expect(a.ci.low).toBeLessThan(18 / 37);
    expect(a.ci.high).toBeGreaterThan(18 / 37);
  });
  it('edges: k ≤ 0 is certain, k > n impossible, and large n stays finite', () => {
    expect(binomialAtLeast(50, 0.3, 0)).toBeCloseTo(1, 14);
    expect(binomialAtLeast(50, 0.3, 51)).toBe(0);
    const big = binomialAtLeast(10_000, 18 / 37, 5001);
    expect(big).toBeGreaterThan(0);
    expect(big).toBeLessThan(0.01);
  });
});
