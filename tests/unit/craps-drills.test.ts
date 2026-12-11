/** The craps-bets drill pool: enumerable spots (for weak spots), and the Advanced price list. */
import { describe, expect, it } from 'vitest';
import { fracToNumber } from '../../src/core/combinatorics';
import { mulberry32 } from '../../src/core/rng';
import { getWorld } from '../../src/features/campaign/levels';
import { nextSpot } from '../../src/features/trainer/adaptive';
import { DRILL_POOLS } from '../../src/features/trainer/pools';
import { allCrapsBets, crapsPriceList, moreCrapsBets, WAYS } from '../../src/games/craps/engine';
import { crapsPool } from '../../src/games/craps/drills';

const edge = Object.fromEntries(crapsPriceList().map((b) => [b.id, -fracToNumber(b.ev)]));
const label = Object.fromEntries(crapsPriceList().map((b) => [b.id, b.label]));
const pair = (id: string) => id.slice(4).split('-');

describe('craps-bets pool', () => {
  it('is registered and is the craps weak-spot source', () => {
    expect(DRILL_POOLS['craps-bets']).toBe(crapsPool);
    expect(getWorld('craps')!.weakSpot).toEqual({ pool: 'craps-bets', drillKey: 'craps-bets' });
  });

  it('lists every dice sum and every pair of the original bets with different edges', () => {
    const ids = crapsPool.ids!();
    for (let s = 2; s <= 12; s++) expect(ids).toContain(`ways:${s}`);
    const cmps = ids.filter((i) => i.startsWith('cmp:'));
    const base = allCrapsBets().map((b) => b.id);
    for (const id of cmps) {
      const [a, b] = pair(id);
      expect(base).toContain(a);
      expect(base).toContain(b);
      expect(edge[a]).not.toBe(edge[b]);
    }
    const distinct = base.flatMap((a, i) => base.slice(i + 1).filter((b) => edge[a] !== edge[b]));
    expect(cmps).toHaveLength(distinct.length);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('the price list adds the Advanced bets: every pair has at least one of them', () => {
    const more = moreCrapsBets().map((b) => b.id);
    const ids = crapsPool.ids!('price-list');
    expect(ids.length).toBeGreaterThan(50);
    for (const id of ids) {
      expect(id.startsWith('cmp:')).toBe(true);
      const [a, b] = pair(id);
      expect(more.includes(a) || more.includes(b), id).toBe(true);
      expect(edge[a]).not.toBe(edge[b]);
    }
  });

  it('every spot is rebuilt from its id with the cheaper bet as the answer', () => {
    const rng = mulberry32(3);
    for (const id of [...crapsPool.ids!(), ...crapsPool.ids!('price-list')]) {
      const spot = crapsPool.fromId!(id, rng);
      expect(spot.id).toBe(id);
      if (id.startsWith('ways:')) {
        const s = Number(id.slice(5));
        expect(spot.numeric!.answer).toBe(WAYS[s]);
        continue;
      }
      const [a, b] = pair(id);
      const cheaper = edge[a] < edge[b] ? a : b;
      const best = spot.options!.find((o) => o.key === spot.best)!;
      expect(best.label).toBe(label[cheaper]);
      expect(spot.explain).toContain(label[a]);
      expect(spot.explain).toContain(label[b]);
      expect(crapsPool.label!(id)).toContain(label[a]);
    }
  });

  it('accepts either order of a pair (ids stored by the old generator)', () => {
    const spot = crapsPool.fromId!('cmp:any7-pass', mulberry32(1));
    expect(spot.options!.find((o) => o.key === spot.best)!.label).toBe(label.pass);
  });

  it('adaptive picking stays inside the filter', () => {
    const rng = mulberry32(9);
    const more = new Set(moreCrapsBets().map((b) => b.id));
    for (let i = 0; i < 50; i++) {
      const s = nextSpot(crapsPool, rng, {}, { filter: 'price-list' });
      const [a, b] = pair(s.id);
      expect(more.has(a) || more.has(b)).toBe(true);
    }
  });
});
