import { describe, expect, it } from 'vitest';
import {
  frac,
  fracAdd,
  fracEquals,
  fracMul,
  fracSub,
  fracToNumber,
  type Fraction,
} from '../../src/core/combinatorics';
import { mulberry32 } from '../../src/core/rng';
import { BET_INFO, betEV, outsideNumbers, type BetType } from '../../src/games/roulette/engine';
import {
  atLeastOnce,
  betMoments,
  lossStreak,
  martingaleSeries,
  sessionNets,
  sessionOutcome,
} from '../../src/games/roulette/sessions';
import { pocketCount, spinWheel, type WheelType } from '../../src/games/roulette/wheel';

const pow = (x: Fraction, k: number) => frac(x.numerator ** BigInt(k), x.denominator ** BigInt(k));
const sum = (xs: Fraction[]) => xs.reduce(fracAdd, frac(0));

describe('betMoments: exact mean and variance of one 1-unit bet', () => {
  it('red, European: mean −1/37, variance 1 − 1/37²', () => {
    const m = betMoments('red', 'european');
    expect(fracEquals(m.mean, frac(-1, 37))).toBe(true);
    expect(fracEquals(m.variance, frac(1368, 1369))).toBe(true);
    expect(m.sd).toBeCloseTo(Math.sqrt(1368) / 37, 15);
  });

  it('straight up, European: the SD is exactly 216/37', () => {
    const m = betMoments('straight', 'european');
    expect(fracEquals(m.variance, frac(216 * 216, 37 * 37))).toBe(true);
    expect(m.sd).toBeCloseTo(216 / 37, 15);
  });

  it('the mean is the engine’s EV on both wheels', () => {
    for (const w of ['european', 'american'] as WheelType[])
      for (const t of Object.keys(BET_INFO) as BetType[])
        expect(fracEquals(betMoments(t, w).mean, betEV(t, w))).toBe(true);
  });
});

describe('sessionNets / sessionOutcome: exact binomial results after N spins', () => {
  it('one spin is just the bet', () => {
    const o = sessionOutcome('red', 'european', 1);
    expect(fracEquals(o.ahead, frac(18, 37))).toBe(true);
    expect(fracEquals(o.behind, frac(19, 37))).toBe(true);
    expect(o.even.numerator).toBe(0n);
  });

  it('matches brute force over every sequence of 3 spins', () => {
    for (const [t, w] of [
      ['red', 'european'],
      ['straight', 'american'],
      ['dozen', 'european'],
    ] as [BetType, WheelType][]) {
      const n = pocketCount(w);
      const win = new Set(t === 'straight' ? [17] : outsideNumbers(t, 0));
      const counts = { ahead: 0, even: 0, behind: 0 };
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++)
          for (let c = 0; c < n; c++) {
            const net = [a, b, c].reduce((s, p) => s + (win.has(p) ? BET_INFO[t].pays : -1), 0);
            counts[net > 0 ? 'ahead' : net < 0 ? 'behind' : 'even']++;
          }
      const o = sessionOutcome(t, w, 3);
      for (const k of ['ahead', 'even', 'behind'] as const)
        expect(fracEquals(o[k], frac(counts[k], n ** 3)), `${t} ${w} ${k}`).toBe(true);
    }
  });

  it('probabilities sum to 1, the mean is N × EV and the variance N × Var, exactly', () => {
    for (const [t, w, N] of [
      ['red', 'european', 100],
      ['straight', 'european', 100],
      ['corner', 'american', 37],
    ] as [BetType, WheelType, number][]) {
      const d = sessionNets(t, w, N);
      expect(fracEquals(sum(d.map((x) => x.p)), frac(1))).toBe(true);
      const mean = sum(d.map((x) => fracMul(frac(x.net), x.p)));
      expect(fracEquals(mean, fracMul(frac(N), betEV(t, w)))).toBe(true);
      const m2 = sum(d.map((x) => fracMul(frac(x.net * x.net), x.p)));
      const variance = fracSub(m2, fracMul(mean, mean));
      expect(fracEquals(variance, fracMul(frac(N), betMoments(t, w).variance))).toBe(true);
    }
  });

  it('agrees with a seeded simulation (100 spins, straight up)', () => {
    const rng = mulberry32(4242);
    const runs = 20_000;
    let ahead = 0;
    for (let r = 0; r < runs; r++) {
      let net = 0;
      for (let i = 0; i < 100; i++) net += spinWheel(rng, 'european') === 17 ? 35 : -1;
      if (net > 0) ahead++;
    }
    const exact = fracToNumber(sessionOutcome('straight', 'european', 100).ahead);
    const se = Math.sqrt((exact * (1 - exact)) / runs);
    expect(Math.abs(ahead / runs - exact)).toBeLessThan(4 * se);
  });
});

describe('Martingale against a table maximum', () => {
  it('lossStreak(k) is (losing pockets ÷ pockets)^k for an even-money bet', () => {
    expect(fracEquals(lossStreak(7, 'european'), pow(frac(19, 37), 7))).toBe(true);
    expect(fracEquals(lossStreak(3, 'american'), pow(frac(20, 38), 3))).toBe(true);
  });

  it('base 5, maximum 500: seven bets (5 … 320), 635 lost when all seven lose', () => {
    const s = martingaleSeries(5, 500, 'european');
    expect(s.bets).toEqual([5, 10, 20, 40, 80, 160, 320]);
    expect(s.bustLoss).toBe(635);
    expect(fracEquals(s.bust, pow(frac(19, 37), 7))).toBe(true);
  });

  it('a series wins the base or loses the lot: EV = base(1 − (2q)^m), the edge times the amount wagered', () => {
    const s = martingaleSeries(5, 500, 'european');
    expect(fracEquals(s.ev, fracMul(frac(5), fracSub(frac(1), pow(frac(38, 37), 7))))).toBe(true);
    expect(fracEquals(s.ev, fracMul(betEV('red', 'european'), s.wagered))).toBe(true);
    expect(fracToNumber(s.ev)).toBeLessThan(0);
  });

  it('agrees with a seeded simulation of whole series', () => {
    const s = martingaleSeries(5, 500, 'european');
    const red = new Set(outsideNumbers('red'));
    const rng = mulberry32(77);
    const runs = 200_000;
    let total = 0;
    let busts = 0;
    for (let r = 0; r < runs; r++) {
      let lost = 0;
      let won = false;
      for (const b of s.bets) {
        if (red.has(spinWheel(rng, 'european'))) {
          won = true;
          total += b - lost;
          break;
        }
        lost += b;
      }
      if (!won) {
        busts++;
        total -= lost;
      }
    }
    const p = fracToNumber(s.bust);
    const se = Math.sqrt((p * (1 - p)) / runs);
    expect(Math.abs(busts / runs - p)).toBeLessThan(4 * se);
    // A series ends +5 or −635, so its SD is 640·√(p(1 − p)).
    expect(Math.abs(total / runs - fracToNumber(s.ev))).toBeLessThan(4 * 640 * se);
  });

  it('atLeastOnce(p, n) = 1 − (1 − p)^n', () => {
    const p = lossStreak(7, 'european');
    expect(fracEquals(atLeastOnce(p, 100), fracSub(frac(1), pow(fracSub(frac(1), p), 100)))).toBe(true);
    expect(fracEquals(atLeastOnce(frac(1, 2), 2), frac(3, 4))).toBe(true);
  });

  it('rejects a base above the table maximum', () => {
    expect(() => martingaleSeries(600, 500, 'european')).toThrow();
  });
});
