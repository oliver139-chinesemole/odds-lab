/**
 * The Probability Basics drill pools added with the Intermediate and Advanced tiers
 * (src/content/basicsPools.ts): every spot's answer is the engine's value, its options are
 * distinct, and its claims (such as "roughly 95% of sessions") hold exactly.
 */
import { describe, expect, it } from 'vitest';
import { fracToNumber } from '../../src/core/combinatorics';
import { mulberry32 } from '../../src/core/rng';
import { createDeck } from '../../src/core/cards';
import { binomialAtLeast, moments, sessionSpread } from '../../src/content/basicsMath';
import {
  basicsCountingPool,
  basicsSpreadPool,
  SPREAD_BETS,
  SPREAD_RANGES,
} from '../../src/content/basicsPools';
import { basicsEdgePool, basicsEVPool, basicsExamPool } from '../../src/content/basicsDrills';
import { DRILL_POOLS } from '../../src/features/trainer/pools';
import type { DrillPool, DrillSpot } from '../../src/features/trainer/types';
import { HAND_RANKINGS } from '../../src/games/poker/probability';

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

describe('basics-counting: counting combinations', () => {
  const answer = (id: string) => bestLabel(build(basicsCountingPool, id));
  const fmt = (n: number) => n.toLocaleString('en-US');
  const deck = createDeck();
  /** Every unordered pair of distinct cards, by brute force. */
  const pairs = deck.flatMap((a, i) => deck.slice(i + 1).map((b) => [a, b] as const));

  it('is registered, and every spot is well formed', () => {
    expect(DRILL_POOLS['basics-counting']).toBe(basicsCountingPool);
    expect(basicsCountingPool.ids!().length).toBeGreaterThanOrEqual(12);
    checkShape(basicsCountingPool);
  });

  it('two-card counts match a brute-force pass over the deck', () => {
    expect(answer('count:holdem')).toBe(fmt(pairs.length));
    const pairsOfRank = pairs.filter(([a, b]) => a.rank === b.rank).length;
    const suited = pairs.filter(([a, b]) => a.suit === b.suit).length;
    const offsuit = pairs.length - pairsOfRank - suited;
    expect(answer('count:pairs')).toBe(fmt(pairsOfRank));
    expect(answer('count:suited')).toBe(fmt(suited));
    expect(answer('count:offsuit')).toBe(fmt(offsuit));
    const ten = (r: number) => r >= 10 && r <= 13;
    const naturals = pairs.filter(
      ([a, b]) => (a.rank === 14 && ten(b.rank)) || (b.rank === 14 && ten(a.rank)),
    ).length;
    expect(answer('count:naturals')).toBe(fmt(naturals));
  });

  it('five-card counts match the poker engine’s hand table', () => {
    const total = HAND_RANKINGS.reduce((s, r) => s + r.count, 0n);
    expect(answer('count:five-card')).toBe(fmt(Number(total)));
    const fullHouse = HAND_RANKINGS.find((r) => r.name === 'Full house')!.count;
    expect(answer('count:full-house')).toBe(fmt(Number(fullHouse)));
    // Five hearts: brute force over every subset of the 13 hearts (bit masks).
    let hearts = 0;
    for (let m = 0; m < 1 << 13; m++) if (m.toString(2).replace(/0/g, '').length === 5) hearts++;
    expect(answer('count:hearts')).toBe(fmt(hearts));
  });

  it('dice, wheels, seats and boards, counted directly', () => {
    let dice3 = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) dice3++;
    expect(answer('count:dice2')).toBe('36');
    expect(answer('count:dice3')).toBe(fmt(dice3));
    expect(answer('count:spins')).toBe(fmt(37 * 37));
    const perms = (xs: number[]): number =>
      xs.length <= 1 ? 1 : xs.reduce((s, _x, i) => s + perms(xs.filter((_, j) => j !== i)), 0);
    expect(answer('count:seats')).toBe(fmt(perms([1, 2, 3, 4, 5, 6])));
    let flops = 0;
    for (let a = 0; a < 50; a++) for (let b = a + 1; b < 50; b++) for (let c = b + 1; c < 50; c++) flops++;
    expect(answer('count:flops')).toBe(fmt(flops));
    let turnRiver = 0;
    for (let a = 0; a < 47; a++) for (let b = a + 1; b < 47; b++) turnRiver++;
    expect(answer('count:turn-river')).toBe(fmt(turnRiver));
  });
});

describe('basics-exam: the final exam mixes four pools', () => {
  const sources = [basicsEVPool, basicsEdgePool, basicsSpreadPool, basicsCountingPool];
  it('is registered and draws every spot of the four pools, each once', () => {
    expect(DRILL_POOLS['basics-exam']).toBe(basicsExamPool);
    const ids = basicsExamPool.ids!();
    expect(ids).toEqual(sources.flatMap((p) => p.ids!()));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('builds each spot exactly as its own pool does, so misses can be named', () => {
    for (const pool of sources)
      for (const id of pool.ids!()) {
        expect(basicsExamPool.fromId!(id, mulberry32(7))).toEqual(pool.fromId!(id, mulberry32(7)));
        expect(basicsExamPool.label!(id)).toBe(pool.label!(id));
      }
  });
});
