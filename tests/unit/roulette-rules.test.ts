import { describe, expect, it } from 'vitest';
import { frac, fracEquals, fracToNumber } from '../../src/core/combinatorics';
import { mulberry32 } from '../../src/core/rng';
import { betEV, evenMoneyEV, outsideNumbers } from '../../src/games/roulette/engine';
import { spinWheel, type WheelType } from '../../src/games/roulette/wheel';

describe('evenMoneyEV: even-money bets under the zero rules', () => {
  it('standard rules are the plain bet', () => {
    for (const w of ['european', 'american'] as WheelType[])
      expect(fracEquals(evenMoneyEV(w, 'standard'), betEV('red', w))).toBe(true);
  });

  it('la partage loses half on a zero: −1/74 European, −1/38 American (surrender)', () => {
    expect(fracEquals(evenMoneyEV('european', 'laPartage'), frac(-1, 74))).toBe(true);
    expect(fracEquals(evenMoneyEV('american', 'laPartage'), frac(-1, 38))).toBe(true);
  });

  it('en prison, kept waiting on another zero, is worth exactly la partage', () => {
    for (const w of ['european', 'american'] as WheelType[])
      expect(fracEquals(evenMoneyEV(w, 'enPrison'), evenMoneyEV(w, 'laPartage'))).toBe(true);
  });

  it('en prison where a second zero loses the bet: −19/1369', () => {
    expect(fracEquals(evenMoneyEV('european', 'enPrisonOnce'), frac(-19, 1369))).toBe(true);
  });

  it('every zero rule beats standard rules, and the order is laPartage = enPrison > enPrisonOnce', () => {
    const v = (r: Parameters<typeof evenMoneyEV>[1]) => fracToNumber(evenMoneyEV('european', r));
    expect(v('enPrison')).toBeGreaterThan(v('enPrisonOnce'));
    expect(v('enPrisonOnce')).toBeGreaterThan(v('standard'));
  });

  it('agrees with a seeded simulation of en prison (a bet waits until a spin decides it)', () => {
    const red = new Set(outsideNumbers('red'));
    const rng = mulberry32(1234);
    const runs = 200_000;
    let total = 0;
    let sumSq = 0;
    for (let r = 0; r < runs; r++) {
      let x = spinWheel(rng, 'european');
      let jailed = false;
      while (x === 0) {
        jailed = true;
        x = spinWheel(rng, 'european');
      }
      const net = red.has(x) ? (jailed ? 0 : 1) : -1;
      total += net;
      sumSq += net * net;
    }
    const mean = total / runs;
    const se = Math.sqrt((sumSq / runs - mean * mean) / runs);
    expect(Math.abs(mean - fracToNumber(evenMoneyEV('european', 'enPrison')))).toBeLessThan(4 * se);
  });
});
