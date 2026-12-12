/** The preflop matchup table (exact counts) and the "Who's ahead preflop?" drill pool built on it. */
import { describe, expect, it } from 'vitest';
import { parseCards, cardIndex } from '../../src/core/cards';
import { mulberry32 } from '../../src/core/rng';
import { equity } from '../../src/games/poker/equity';
import { toInt } from '../../src/games/poker/evaluator';
import { classOf } from '../../src/games/poker/ranges';
import { matchupPool, POKER_POOLS } from '../../src/games/poker/drills';
import { POKER_WORLD } from '../../src/features/campaign/levels/poker';
import { nextSpot } from '../../src/features/trainer/adaptive';
import {
  getMatchup,
  MATCHUPS,
  matchupEquity,
  matchupId,
  PREFLOP_BOARDS,
} from '../../src/games/poker/matchups';

const ints = (s: string) => parseCards(s).map(toInt) as [number, number];

describe('preflop matchups: the stored counts are exact', () => {
  it('there are C(48,5) = 1,712,304 boards for two known hands', () => {
    expect(PREFLOP_BOARDS).toBe(1_712_304);
  });

  it('ids are unique and name both classes', () => {
    const ids = MATCHUPS.map(matchupId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(matchupId(getMatchup('QQ-AKo')!)).toBe('QQ-AKo');
    expect(getMatchup('nope')).toBeUndefined();
  });

  // Each row is re-enumerated with the evaluator: every board, wins and ties counted.
  it.each(MATCHUPS.map((m) => [matchupId(m), m] as const))('%s', (_id, m) => {
    const r = equity({ hero: ints(m.a), villains: [{ kind: 'hand', cards: ints(m.b) }], board: [] });
    expect(r.exact).toBe(true);
    expect(r.n).toBe(PREFLOP_BOARDS);
    expect(Math.round(r.win * r.n)).toBe(m.win);
    expect(Math.round(r.tie * r.n)).toBe(m.tie);
    expect(matchupEquity(m)).toBeCloseTo(r.equity, 12);
  });

  it('covers the classic shapes with the expected favorite', () => {
    // Pair vs two overcards: a near coin flip with the pair ahead.
    expect(matchupEquity(getMatchup('QQ-AKo')!)).toBeGreaterThan(0.5);
    expect(matchupEquity(getMatchup('QQ-AKo')!)).toBeLessThan(0.6);
    // Pair vs underpair: about 4 to 1.
    expect(matchupEquity(getMatchup('AA-KK')!)).toBeGreaterThan(0.8);
    // Dominated: the better kicker wins about three times in four.
    expect(matchupEquity(getMatchup('AKo-AQo')!)).toBeGreaterThan(0.7);
    for (const m of MATCHUPS) expect(m.win + m.tie).toBeLessThanOrEqual(PREFLOP_BOARDS);
  });
});

describe('poker-matchups drill pool', () => {
  it('is registered with the other Hold’em pools and lists every matchup', () => {
    expect(POKER_POOLS).toContain(matchupPool);
    expect(matchupPool.ids!()).toEqual(MATCHUPS.map(matchupId));
    expect(matchupPool.ids!('dominated').length).toBeGreaterThan(2);
    expect(matchupPool.ids!('dominated').every((id) => getMatchup(id)!.kind === 'dominated')).toBe(true);
  });

  it('a spot shows the matchup (suits relabeled, sides maybe swapped) and grades the shown hand A', () => {
    const rng = mulberry32(42);
    let swapped = 0;
    for (let i = 0; i < 60; i++) {
      for (const id of ['QQ-AKo', 'AKo-AQo', 'JJ-77']) {
        const m = getMatchup(id)!;
        const spot = matchupPool.fromId!(id, rng);
        expect(spot.id).toBe(id);
        const [a, b] = spot.cards!.map((h) => h.cards.map(cardIndex));
        expect(new Set([...a, ...b]).size).toBe(4);
        const labels = [classOf(a[0], a[1]).label, classOf(b[0], b[1]).label];
        const orig = [classOf(...ints(m.a)).label, classOf(...ints(m.b)).label];
        const swap = labels[0] !== orig[0];
        if (swap) swapped++;
        expect(swap ? [labels[1], labels[0]] : labels).toEqual(orig);
        const eqA = swap ? 1 - matchupEquity(m) : matchupEquity(m);
        expect(spot.numeric!.answer).toBeCloseTo(Math.round(eqA * 1000) / 10, 10);
        expect(spot.numeric!.tolerance).toBe(5);
        expect(spot.best).toBe(String(spot.numeric!.answer));
      }
    }
    // Both orders appear.
    expect(swapped).toBeGreaterThan(20);
    expect(swapped).toBeLessThan(160);
  });

  it('relabeling suits keeps the exact equity (spot check by enumeration)', () => {
    const spot = matchupPool.fromId!('AKo-AQo', mulberry32(7));
    const [a, b] = spot.cards!.map((h) => h.cards.map(cardIndex) as [number, number]);
    const r = equity({ hero: a, villains: [{ kind: 'hand', cards: b }], board: [] });
    expect(Math.round(r.equity * 1000) / 10).toBe(spot.numeric!.answer);
  });

  it('labels name both hands and the shape', () => {
    expect(matchupPool.label!('QQ-AKo')).toMatch(/QQ vs AKo/);
  });

  it('is the Hold’em world’s weak-spot source: missed ids come back as the same matchups (review A12)', () => {
    expect(POKER_WORLD.weakSpot).toEqual({ pool: matchupPool.id, drillKey: matchupPool.drillKey });
    const rng = mulberry32(3);
    const spot = nextSpot(matchupPool, rng, { 'AKo-AQo': 8 }, { ids: ['AKo-AQo', 'JJ-77'] });
    expect(['AKo-AQo', 'JJ-77']).toContain(spot.id);
  });
});
