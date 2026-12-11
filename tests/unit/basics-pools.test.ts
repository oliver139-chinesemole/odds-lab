/**
 * The Probability Basics drill pools added with the Intermediate and Advanced tiers
 * (src/content/basicsPools.ts): every spot's answer is the engine's value, its options are
 * distinct, and its claims (such as "roughly 95% of sessions") hold exactly.
 */
import { describe, expect, it } from 'vitest';
import { fracToNumber } from '../../src/core/combinatorics';
import { mulberry32 } from '../../src/core/rng';
import { binomialAtLeast, moments, sessionSpread } from '../../src/content/basicsMath';
import { basicsSpreadPool, SPREAD_BETS, SPREAD_RANGES } from '../../src/content/basicsPools';
import { DRILL_POOLS } from '../../src/features/trainer/pools';
import type { DrillPool, DrillSpot } from '../../src/features/trainer/types';

const build = (pool: DrillPool, id: string, seed = 1): DrillSpot => pool.fromId!(id, mulberry32(seed));
const bestLabel = (s: DrillSpot) => s.options!.find((o) => o.key === s.best)!.label;

/** Every spot: 3 or 4 options, distinct, the answer among them, and the same answer for any seed. */
function checkShape(pool: DrillPool) {
  for (const id of pool.ids!()) {
    const s = build(pool, id);
    expect(s.id).toBe(id);
    expect(s.options!.length, id).toBeGreaterThanOrEqual(3);
    expect(s.options!.length, id).toBeLessThanOrEqual(4);
    expect(new Set(s.options!.map((o) => o.label)).size, id).toBe(s.options!.length);
    for (const seed of [2, 3, 4]) {
      const t = build(pool, id, seed);
      expect(bestLabel(t), id).toBe(bestLabel(s));
      expect(t.prompt).toBe(s.prompt);
    }
  }
}

describe('basics-spread: spread of a bet', () => {
  it('is registered, and every spot is well formed', () => {
    expect(DRILL_POOLS['basics-spread']).toBe(basicsSpreadPool);
    expect(basicsSpreadPool.ids!().length).toBeGreaterThanOrEqual(15);
    checkShape(basicsSpreadPool);
  });

  it('SD per bet: the answer is the engine’s SD', () => {
    expect(bestLabel(build(basicsSpreadPool, 'sd:eu-straight'))).toBe('5.84 units');
    expect(bestLabel(build(basicsSpreadPool, 'sd:eu-red'))).toBe('1.00 units');
    expect(bestLabel(build(basicsSpreadPool, 'sd:coin'))).toBe('1.50 units');
    for (const id of basicsSpreadPool.ids!().filter((x) => x.startsWith('sd:'))) {
      const sd = moments(SPREAD_BETS[id.slice(3)].outcomes()).sd;
      expect(bestLabel(build(basicsSpreadPool, id))).toBe(`${sd.toFixed(2)} units`);
    }
  });

  it('a push lowers the spread: Banker’s SD is below 1', () => {
    expect(moments(SPREAD_BETS.banker.outcomes()).sd).toBeLessThan(0.95);
    expect(build(basicsSpreadPool, 'swing:banker:eu-red').best).toBe('eu-red');
    expect(build(basicsSpreadPool, 'swing:eu-red:eu-straight').best).toBe('eu-straight');
  });

  it('session SD and range use √n and mean ± 2 SD', () => {
    expect(bestLabel(build(basicsSpreadPool, 'tot:eu-red:100'))).toBe('10.0 units');
    expect(bestLabel(build(basicsSpreadPool, 'range:eu-red:100'))).toBe('−22.7 to +17.3');
    expect(bestLabel(build(basicsSpreadPool, 'range:coin:100'))).toBe('+20.0 to +80.0');
  });

  it.each(SPREAD_RANGES.map(([b, n]) => [`${b} × ${n}`, b, n] as const))(
    '"roughly 95%%" holds exactly for %s',
    (_name, betId, n) => {
      // Two-outcome bets: the total is (win + lose) · W − n · lose for W wins ~ Binomial(n, p).
      const [win, lose] = SPREAD_BETS[betId].outcomes();
      const p = fracToNumber(win.p);
      const w = fracToNumber(win.value);
      const l = -fracToNumber(lose.value);
      const { low, high } = sessionSpread(SPREAD_BETS[betId].outcomes(), n);
      const kLow = Math.ceil((low + n * l) / (w + l) - 1e-9);
      const kHigh = Math.floor((high + n * l) / (w + l) + 1e-9);
      const coverage = binomialAtLeast(n, p, kLow) - binomialAtLeast(n, p, kHigh + 1);
      expect(coverage).toBeGreaterThan(0.93);
      expect(coverage).toBeLessThan(0.97);
    },
  );
});
