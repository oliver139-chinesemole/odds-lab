import { describe, expect, it } from 'vitest';
import { frac, fracAdd, fracEquals, fracMul } from '../../src/core/combinatorics';
import { BET_INFO, betEV } from '../../src/games/roulette/engine';
import { bundleEV, bundleNet, CALL_BETS, coverFraction } from '../../src/games/roulette/callBets';

describe('call bets: bundles of ordinary bets', () => {
  it('voisins, tiers and orphelins split the wheel between them; jeu zéro sits inside voisins', () => {
    const { voisins, tiers, orphelins, jeuZero } = CALL_BETS;
    const all = [...voisins.covers, ...tiers.covers, ...orphelins.covers].sort((a, b) => a - b);
    expect(all).toEqual(Array.from({ length: 37 }, (_, i) => i));
    expect(voisins.covers).toHaveLength(17);
    expect(tiers.covers).toHaveLength(12);
    expect(orphelins.covers).toHaveLength(8);
    expect(jeuZero.covers).toHaveLength(7);
    for (const x of jeuZero.covers) expect(voisins.covers).toContain(x);
  });

  it('uses 9, 6, 5 and 4 chips, each piece an ordinary bet covering the right count of numbers', () => {
    const chips = (k: keyof typeof CALL_BETS) => CALL_BETS[k].bets.reduce((s, b) => s + b.chips, 0);
    expect([chips('voisins'), chips('tiers'), chips('orphelins'), chips('jeuZero')]).toEqual([9, 6, 5, 4]);
    for (const c of Object.values(CALL_BETS))
      for (const b of c.bets) expect(b.numbers).toHaveLength(BET_INFO[b.type].covers);
  });

  it('enumerating all 37 pockets gives the sum of the pieces’ EVs: −chips/37', () => {
    for (const c of Object.values(CALL_BETS)) {
      const chips = c.bets.reduce((s, b) => s + b.chips, 0);
      const byPieces = c.bets.reduce(
        (s, b) => fracAdd(s, fracMul(frac(b.chips), betEV(b.type, 'european'))),
        frac(0),
      );
      expect(fracEquals(bundleEV(c.bets), frac(-chips, 37))).toBe(true);
      expect(fracEquals(bundleEV(c.bets), byPieces)).toBe(true);
    }
  });

  it('nets on a few pockets (voisins: 26 in the corner, 0 in the trio, 4 on a split, 17 not covered)', () => {
    const v = CALL_BETS.voisins.bets;
    expect(bundleNet(v, 26)).toBe(2 * 8 - 7);
    expect(bundleNet(v, 0)).toBe(2 * 11 - 7);
    expect(bundleNet(v, 4)).toBe(17 - 8);
    expect(bundleNet(v, 17)).toBe(-9);
    // Orphelins covers 17 twice (two splits).
    expect(bundleNet(CALL_BETS.orphelins.bets, 17)).toBe(2 * 17 - 3);
  });

  it('wins something on exactly the numbers it covers', () => {
    expect(fracEquals(coverFraction(CALL_BETS.voisins), frac(17, 37))).toBe(true);
    for (const c of Object.values(CALL_BETS)) {
      const chips = c.bets.reduce((s, b) => s + b.chips, 0);
      for (let p = 0; p <= 36; p++) expect(bundleNet(c.bets, p) > -chips, `${p}`).toBe(c.covers.includes(p));
    }
  });
});
