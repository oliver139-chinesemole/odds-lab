import { describe, expect, it } from 'vitest';
import { fracToNumber } from '../../src/core/combinatorics';
import { mulberry32 } from '../../src/core/rng';
import { getWorld } from '../../src/features/campaign/levels';
import { nextSpot } from '../../src/features/trainer/adaptive';
import { DRILL_POOLS } from '../../src/features/trainer/pools';
import type { DrillSpot } from '../../src/features/trainer/types';
import { BET_INFO, betEV, winFraction, type BetType } from '../../src/games/roulette/engine';
import { roulettePool } from '../../src/games/roulette/drills';
import { pocketCount, type WheelType } from '../../src/games/roulette/wheel';

const many = (filter?: string, n = 400): DrillSpot[] => {
  const rng = mulberry32(7);
  return Array.from({ length: n }, () => roulettePool.generate!(rng, filter));
};
const kind = (s: DrillSpot) => s.id.split(':')[0];

describe('roulette-bets pool', () => {
  it('every spot has a best answer among its options', () => {
    for (const s of many()) expect(s.options!.map((o) => o.key)).toContain(s.best);
  });

  it('mixes payouts, chances and edges on both wheels when unfiltered', () => {
    const spots = many();
    expect(new Set(spots.map(kind))).toEqual(new Set(['pays', 'chance', 'edge']));
    const wheels = new Set(spots.filter((s) => kind(s) !== 'pays').map((s) => s.id.split(':')[1]));
    expect(wheels).toEqual(new Set(['european', 'american']));
  });

  it('the "payouts" filter gives payout spots only', () => {
    expect(new Set(many('payouts').map(kind))).toEqual(new Set(['pays']));
  });

  it('a wheel filter keeps that wheel only', () => {
    for (const wheel of ['european', 'american'] as const) {
      const other = many(wheel).filter((s) => kind(s) !== 'pays' && s.id.split(':')[1] !== wheel);
      expect(other).toEqual([]);
    }
    expect(many('european').some((s) => s.id.includes('fiveNumber'))).toBe(false);
  });

  it('answers come from the bet definitions', () => {
    for (const s of many(undefined, 1200)) {
      const [k, a, b, c] = s.id.split(':');
      if (k === 'pays') expect(s.best).toBe(String(BET_INFO[a as BetType].pays));
      if (k === 'chance') {
        // Shown unreduced (numbers covered / pockets), worth exactly the engine's win chance.
        const [num, den] = s.best.split('/').map(Number);
        expect(den).toBe(pocketCount(a as WheelType));
        expect(num / den).toBeCloseTo(fracToNumber(winFraction(b as BetType, a as WheelType)), 15);
      }
      if (k === 'edge') {
        const ea = fracToNumber(betEV(b as BetType, a as WheelType));
        const eb = fracToNumber(betEV(c as BetType, a as WheelType));
        expect(s.best).toBe(ea === eb ? 'same' : ea > eb ? 'a' : 'b');
      }
    }
  });

  it('European edge spots are always "same"; the American five-number bet always loses', () => {
    for (const s of many('european', 600)) if (kind(s) === 'edge') expect(s.best).toBe('same');
    const five = many('american', 2000).filter((s) => kind(s) === 'edge' && s.id.includes('fiveNumber'));
    expect(five.length).toBeGreaterThan(0);
    for (const s of five) expect(s.best).not.toBe('same');
  });

  it('every spot can be rebuilt from its id (weak-spot drills and missed-decision summaries)', () => {
    for (const s of many(undefined, 600)) {
      const r = roulettePool.fromId!(s.id, mulberry32(99));
      expect(r.id).toBe(s.id);
      expect(r.prompt).toBe(s.prompt);
      expect(r.best).toBe(s.best);
      expect(new Set(r.options!.map((o) => `${o.key}=${o.label}`))).toEqual(
        new Set(s.options!.map((o) => `${o.key}=${o.label}`)),
      );
      expect(roulettePool.label!(s.id)).not.toBe(s.id);
    }
  });

  it('old coarse ids from before the rebuild still produce a spot', () => {
    for (const id of ['edge:european', 'edge:american']) {
      const s = roulettePool.fromId!(id, mulberry32(3));
      expect(s.options!.map((o) => o.key)).toContain(s.best);
      expect(roulettePool.label!(id)).toMatch(/wheel/);
    }
  });

  it('a weak-spot drill serves exactly the weak ids', () => {
    const ids = ['pays:corner', 'edge:american:fiveNumber:red', 'chance:european:dozen'];
    const rng = mulberry32(1);
    for (let i = 0; i < 30; i++) expect(ids).toContain(nextSpot(roulettePool, rng, {}, { ids }).id);
  });

  it('the roulette world offers weak-spot drills from this pool', () => {
    const w = getWorld('roulette')!;
    expect(w.weakSpot).toEqual({ pool: 'roulette-bets', drillKey: roulettePool.drillKey });
    expect(DRILL_POOLS[w.weakSpot!.pool]).toBe(roulettePool);
  });
});
