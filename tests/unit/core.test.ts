import { describe, expect, it } from 'vitest';
import {
  cardCode,
  cardFromIndex,
  cardIndex,
  cardName,
  createDeck,
  createShoe,
  cutCardReached,
  drawFromShoe,
  newShoe,
  parseCard,
  parseCards,
} from '../../src/core/cards';
import {
  factorial,
  frac,
  fracAdd,
  fracMul,
  fracToNumber,
  nCr,
  nCrNumber,
} from '../../src/core/combinatorics';
import {
  formatEV,
  formatEVPer100,
  formatOddsAgainst,
  formatOneIn,
  formatPercent,
} from '../../src/core/format';
import { deriveSeed, formatSeed, mulberry32, parseSeed, randInt, shuffle } from '../../src/core/rng';
import { meanValue, proportion, simulate } from '../../src/core/simulate';
import {
  confidenceInterval95,
  mean,
  meanInterval95,
  percentileSorted,
  stdDev,
  variance,
} from '../../src/core/stats';

describe('cards', () => {
  it('creates a 52-card deck with unique cards', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map(cardCode)).size).toBe(52);
  });
  it('creates multi-deck shoes', () => {
    expect(createShoe(6)).toHaveLength(312);
    expect(createShoe(8)).toHaveLength(416);
  });
  it('names cards for screen readers', () => {
    expect(cardName({ rank: 14, suit: 'S' })).toBe('Ace of spades');
    expect(cardName({ rank: 10, suit: 'H' })).toBe('Ten of hearts');
  });
  it('parses card codes', () => {
    expect(parseCard('As')).toEqual({ rank: 14, suit: 'S' });
    expect(parseCard('Td')).toEqual({ rank: 10, suit: 'D' });
    expect(parseCard('10h')).toEqual({ rank: 10, suit: 'H' });
    expect(parseCards('AsKd 7c')).toHaveLength(3);
    expect(() => parseCard('Zz')).toThrow();
  });
  it('round-trips card indices', () => {
    for (let i = 0; i < 52; i++) expect(cardIndex(cardFromIndex(i))).toBe(i);
  });
  it('deals from a shoe until the cut card', () => {
    let shoe = newShoe(1, mulberry32(1), 0.5);
    let dealt = 0;
    while (!cutCardReached(shoe)) {
      [, shoe] = drawFromShoe(shoe);
      dealt++;
    }
    expect(dealt).toBe(26);
  });
});

describe('rng', () => {
  it('seeded shuffle is reproducible', () => {
    const a = shuffle(createDeck(), mulberry32(12345)).map(cardCode);
    const b = shuffle(createDeck(), mulberry32(12345)).map(cardCode);
    const c = shuffle(createDeck(), mulberry32(12346)).map(cardCode);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });
  it('shuffle is a permutation and does not mutate input', () => {
    const deck = createDeck();
    const copy = deck.slice();
    const s = shuffle(deck, mulberry32(7));
    expect(deck).toEqual(copy);
    expect([...s.map(cardCode)].sort()).toEqual([...deck.map(cardCode)].sort());
  });
  it('produces roughly uniform integers', () => {
    const rng = mulberry32(99);
    const counts = new Array(6).fill(0);
    const n = 60_000;
    for (let i = 0; i < n; i++) counts[randInt(rng, 6)]++;
    for (const c of counts) expect(Math.abs(c / n - 1 / 6)).toBeLessThan(0.01);
  });
  it('shuffle puts each card in each position about equally often', () => {
    const rng = mulberry32(2024);
    const firstCount = new Array(4).fill(0);
    for (let i = 0; i < 40_000; i++) firstCount[shuffle([0, 1, 2, 3], rng)[0]]++;
    for (const c of firstCount) expect(Math.abs(c / 40_000 - 0.25)).toBeLessThan(0.01);
  });
  it('formats and parses seeds', () => {
    expect(formatSeed(0x4f2a9c01)).toBe('4F2A9C01');
    expect(parseSeed('#4f2a9c01')).toBe(0x4f2a9c01);
    expect(parseSeed('nope')).toBeNull();
    expect(deriveSeed(1, 0)).not.toBe(deriveSeed(1, 1));
  });
});

describe('combinatorics', () => {
  it('computes nCr exactly', () => {
    expect(nCr(52, 5)).toBe(2_598_960n);
    expect(nCr(52, 2)).toBe(1326n);
    expect(nCr(52, 7)).toBe(133_784_560n);
    expect(nCr(416, 6)).toBe(nCr(416, 410));
    expect(nCr(5, 7)).toBe(0n);
    expect(nCrNumber(52, 5)).toBe(2_598_960);
  });
  it('computes factorials', () => {
    expect(factorial(0)).toBe(1n);
    expect(factorial(10)).toBe(3_628_800n);
    expect(factorial(52) > 10n ** 67n).toBe(true);
  });
  it('keeps fractions exact', () => {
    const f = frac(3744, 2_598_960);
    expect(f).toEqual({ numerator: 6n, denominator: 4165n });
    expect(fracAdd(frac(1, 3), frac(1, 6))).toEqual(frac(1, 2));
    expect(fracMul(frac(4, 52), frac(16, 51))).toEqual(frac(16, 663));
    expect(fracToNumber(frac(1, 3))).toBeCloseTo(1 / 3, 15);
    expect(fracToNumber(frac(4, 2_598_960))).toBeCloseTo(1.539077e-6, 10);
  });
});

describe('format', () => {
  it('formats probabilities three ways', () => {
    const p = 624 / 2_598_960;
    expect(formatPercent(p)).toBe('0.0240%');
    expect(formatOneIn(p)).toBe('1 in 4,165');
    expect(formatOddsAgainst(p)).toBe('4,164 : 1');
    expect(formatPercent(4 / 2_598_960)).toBe('0.000154%');
    expect(formatPercent(0.422569)).toBe('42.26%');
    expect(formatPercent(0.458597, 4)).toBe('45.8597%');
    expect(formatOneIn(0.5)).toBe('1 in 2');
    expect(formatOddsAgainst(0.25)).toBe('3 : 1');
  });
  it('formats EV', () => {
    expect(formatEV(-0.012)).toBe('−0.012 units per hand');
    expect(formatEVPer100(-0.010579)).toBe('−$1.06 per $100 wagered');
  });
});

describe('stats', () => {
  it('computes mean, variance and std dev', () => {
    const xs = [2, 4, 4, 4, 5, 5, 7, 9];
    expect(mean(xs)).toBe(5);
    expect(variance(xs)).toBeCloseTo(32 / 7, 12);
    expect(stdDev(xs)).toBeCloseTo(Math.sqrt(32 / 7), 12);
  });
  it('builds 95% CIs that contain the estimate', () => {
    const ci = confidenceInterval95(0.5, 10_000);
    expect(ci.low).toBeLessThan(0.5);
    expect(ci.high).toBeGreaterThan(0.5);
    expect(ci.halfWidth).toBeCloseTo(0.0098, 4);
    const m = meanInterval95(10, 30, 10);
    expect(m.estimate).toBe(1);
  });
  it('interpolates percentiles', () => {
    expect(percentileSorted([1, 2, 3, 4, 5], 0.5)).toBe(3);
    expect(percentileSorted([0, 10], 0.25)).toBe(2.5);
  });
});

describe('simulate', () => {
  it('is reproducible from its seed and reports progress', () => {
    const trial = (rng: () => number) => ({ key: rng() < 0.5 ? 'H' : 'T', value: rng() < 0.5 ? 1 : -1 });
    let calls = 0;
    const a = simulate({ trial, n: 10_000, seed: 42, onProgress: () => calls++ });
    const b = simulate({ trial, n: 10_000, seed: 42 });
    expect(a.counts).toEqual(b.counts);
    expect(calls).toBe(100);
    const heads = proportion(a, 'H');
    expect(heads.low).toBeLessThan(0.5);
    expect(heads.high).toBeGreaterThan(0.5);
    const mv = meanValue(a);
    expect(mv.low).toBeLessThan(0);
    expect(mv.high).toBeGreaterThan(0);
  });
  it('can be cancelled', () => {
    const r = simulate({ trial: () => ({ key: 'x' }), n: 1000, seed: 1, isCancelled: () => true });
    expect(r.n).toBe(10);
  });
  it('dice sums converge to 6/36 for a seven', () => {
    const r = simulate({
      trial: (rng) => ({ key: String(randInt(rng, 6) + randInt(rng, 6) + 2) }),
      n: 200_000,
      seed: 7,
    });
    const ci = proportion(r, '7');
    expect(ci.low).toBeLessThanOrEqual(6 / 36);
    expect(ci.high).toBeGreaterThanOrEqual(6 / 36);
  });
});
