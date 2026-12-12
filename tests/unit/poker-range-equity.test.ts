/** Exact equity against a range (every combo, every runout) and the "equity against a range" drill. */
import { describe, expect, it } from 'vitest';
import { cardIndex, parseCards } from '../../src/core/cards';
import { mulberry32 } from '../../src/core/rng';
import { equity, equityVsCombos } from '../../src/games/poker/equity';
import { toInt } from '../../src/games/poker/evaluator';
import { equityPool, rangeEquitySpot } from '../../src/games/poker/drills';
import { OPENING_RANGES, parseRange, rangeCombos } from '../../src/games/poker/ranges';

const ints = (s: string) => parseCards(s).map(toInt);
const two = (s: string) => ints(s) as [number, number];
const vsHand = (h: string, v: string, b: string) =>
  equity({ hero: two(h), villains: [{ kind: 'hand', cards: two(v) }], board: ints(b) }).equity;

describe('equityVsCombos: exact equity against a list of opponent hands', () => {
  it('one combo is exactly hand vs hand (flop and turn)', () => {
    expect(equityVsCombos(two('Ah Kh'), [two('Qs Qd')], ints('Qh 7h 2c')).equity).toBeCloseTo(
      vsHand('Ah Kh', 'Qs Qd', 'Qh 7h 2c'),
      12,
    );
    expect(equityVsCombos(two('9h 8h'), [two('Ah Kh')], ints('Qh 7h 2c 3s')).equity).toBeCloseTo(
      vsHand('9h 8h', 'Ah Kh', 'Qh 7h 2c 3s'),
      12,
    );
  });

  it('several combos average their equities (each has the same number of runouts), with weights', () => {
    const b = 'Ks 9d 8h';
    const e1 = vsHand('Kh Qd', 'Kc 9c', b);
    const e2 = vsHand('Kh Qd', '7c 6c', b);
    const r = equityVsCombos(two('Kh Qd'), [two('Kc 9c'), two('7c 6c')], ints(b));
    expect(r.equity).toBeCloseTo((e1 + e2) / 2, 12);
    expect(r.combos).toBe(2);
    expect(r.runouts).toBe(990);
    const w = equityVsCombos(two('Kh Qd'), [two('Kc 9c'), two('7c 6c')], ints(b), [3, 1]);
    expect(w.equity).toBeCloseTo((3 * e1 + e2) / 4, 12);
  });

  it('skips combos that use a known card, and zero-weight combos', () => {
    const b = ints('Ks 9d 8h');
    const r = equityVsCombos(
      two('Kh Qd'),
      [two('Ks 9c'), two('Kc 9c'), two('Qd 2c'), two('7c 6c')],
      b,
      [1, 1, 1, 0],
    );
    expect(r.combos).toBe(1);
    expect(r.equity).toBeCloseTo(vsHand('Kh Qd', 'Kc 9c', 'Ks 9d 8h'), 12);
    expect(() => equityVsCombos(two('Kh Qd'), [two('Ks 9c')], b)).toThrow();
  });

  it('agrees with the Monte Carlo range equity within its confidence interval', () => {
    const labels = parseRange(OPENING_RANGES.UTG.range);
    const hero = two('Jh Th');
    const board = ints('9h 8c 2h');
    const exact = equityVsCombos(hero, rangeCombos(labels, [...hero, ...board]), board).equity;
    const mc = equity({ hero, villains: [{ kind: 'range', labels }], board, samples: 200_000, seed: 4 });
    expect(Math.abs(exact - mc.equity)).toBeLessThan(mc.halfWidth * 1.5 + 1e-3);
  });

  it('refuses a preflop board (millions of runouts per combo)', () => {
    expect(() => equityVsCombos(two('Ah Kh'), [two('Qs Qd')], [])).toThrow();
  });
});

describe('poker-equity "range" filter: estimate equity against an opening range', () => {
  it('builds a flop spot against a whole opening range, with exact equity', () => {
    const rng = mulberry32(31);
    for (let i = 0; i < 12; i++) {
      const s = rangeEquitySpot(rng);
      expect(['UTG', 'MP', 'CO']).toContain(s.position);
      expect(s.flop).toHaveLength(3);
      const combos = rangeCombos(parseRange(OPENING_RANGES[s.position].range), [...s.hero, ...s.flop]);
      expect(s.combos).toBe(combos.length);
      expect(s.equity).toBeCloseTo(equityVsCombos(s.hero, combos, s.flop).equity, 12);
      expect(s.ahead).toBeGreaterThanOrEqual(0);
      expect(s.ahead).toBeLessThanOrEqual(s.combos);
    }
  });

  it('the pool grades the estimate within 7 points of the exact equity; no filter is unchanged', () => {
    const s = rangeEquitySpot(mulberry32(8));
    const spot = equityPool.generate!(mulberry32(8), 'range');
    expect(spot.cards![0].cards.map(cardIndex)).toEqual(s.hero);
    expect(spot.numeric!.answer).toBe(Math.round(s.equity * 1000) / 10);
    expect(spot.numeric!.tolerance).toBe(7);
    expect(spot.id.startsWith(`eqr:${s.position}`)).toBe(true);
    const plain = equityPool.generate!(mulberry32(8));
    expect(plain.id.startsWith('eq:')).toBe(true);
  });
});
