import { describe, expect, it } from 'vitest';
import { frac, fracToNumber } from '../../src/core/combinatorics';
import { meanValue, simulate } from '../../src/core/simulate';
import {
  allCrapsBets,
  dontPassEV,
  oddsEV,
  passEV,
  passLineTrial,
  passWinFraction,
  pSum,
} from '../../src/games/craps/engine';
import { BET_INFO, betEV, outsideNumbers, settle, type BetType } from '../../src/games/roulette/engine';
import { colorOf, RED_NUMBERS } from '../../src/games/roulette/wheel';

const pct = (x: number, d: number) => Math.round(x * 100 * 10 ** d) / 10 ** d;

describe('§11 roulette', () => {
  it('every European bet has a 1/37 house edge', () => {
    for (const t of Object.keys(BET_INFO) as BetType[]) {
      if (BET_INFO[t].americanOnly) continue;
      expect(betEV(t, 'european')).toEqual(frac(-1, 37));
    }
    expect(pct(1 / 37, 2)).toBe(2.7);
  });
  it('American bets are 2/38, except the five-number bet at 3/38', () => {
    for (const t of Object.keys(BET_INFO) as BetType[]) {
      expect(betEV(t, 'american')).toEqual(t === 'fiveNumber' ? frac(-3, 38) : frac(-2, 38));
    }
    expect(pct(fracToNumber(frac(2, 38)), 2)).toBe(5.26);
    expect(pct(fracToNumber(frac(3, 38)), 2)).toBe(7.89);
  });
  it('layout bets cover the right numbers', () => {
    expect(RED_NUMBERS.size).toBe(18);
    expect(outsideNumbers('red').every((n) => colorOf(n) === 'red')).toBe(true);
    expect(outsideNumbers('dozen', 2)).toEqual([25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36]);
    expect(outsideNumbers('column', 0)).toContain(34);
    expect(settle({ type: 'straight', numbers: [17], amount: 10, label: '17' }, 17)).toBe(350);
    expect(settle({ type: 'red', numbers: outsideNumbers('red'), amount: 10, label: 'red' }, 0)).toBe(-10);
  });
  it('gambler’s fallacy: P(black) after 10 reds is still 18/37', () => {
    expect(pct(18 / 37, 2)).toBe(48.65);
  });
});

describe('§11 craps', () => {
  it('dice sums', () => {
    expect(pSum(7)).toEqual(frac(6, 36));
    expect(pct(fracToNumber(pSum(7)), 2)).toBe(16.67);
    expect([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].reduce((s, n) => s + fracToNumber(pSum(n)), 0)).toBeCloseTo(
      1,
      12,
    );
  });
  it('pass line 7/495 and don’t pass 3/220', () => {
    expect(passWinFraction()).toEqual(frac(244, 495));
    expect(passEV()).toEqual(frac(-7, 495));
    expect(dontPassEV()).toEqual(frac(-3, 220));
    expect(pct(7 / 495, 3)).toBe(1.414);
    expect(pct(3 / 220, 3)).toBe(1.364);
  });
  it('odds bets have exactly zero edge; props are expensive', () => {
    for (const p of [4, 5, 6, 8, 9, 10]) expect(oddsEV(p)).toEqual(frac(0));
    const e = Object.fromEntries(allCrapsBets().map((b) => [b.id, fracToNumber(b.ev)]));
    expect(e.place68).toBeCloseTo(-1 / 66, 12);
    expect(e.field).toBeCloseTo(-1 / 18, 12);
    expect(e.any7).toBeCloseTo(-1 / 6, 12);
    expect(e.hard68).toBeCloseTo(-1 / 11, 12);
    expect(e.hard410).toBeCloseTo(-1 / 9, 12);
  });
  it('simulated pass line falls within its CI of −7/495', () => {
    const r = simulate({ trial: passLineTrial, n: 500_000, seed: 4 });
    const ci = meanValue(r);
    expect(ci.low).toBeLessThanOrEqual(-7 / 495);
    expect(ci.high).toBeGreaterThanOrEqual(-7 / 495);
  });
});

import { simulateSystem } from '../../src/games/roulette/systems';
import { getLevel, isUnlocked } from '../../src/features/campaign/levels';
import { EMPTY_PROGRESS } from '../../src/store/appStore';
import { placeEV, oneRollEV, hardwayEV } from '../../src/games/craps/engine';

describe('betting systems', () => {
  it('Martingale wins most sessions but the loss per unit wagered stays near the edge', () => {
    const r = simulateSystem({
      system: 'martingale',
      wheel: 'european',
      base: 5,
      bankroll: 500,
      spins: 100,
      tableMax: 500,
      sessions: 20_000,
      seed: 3,
    });
    expect(r.pAhead).toBeGreaterThan(0.5);
    expect(r.lossPerUnit).toBeGreaterThan(0.015);
    expect(r.lossPerUnit).toBeLessThan(0.04);
    expect(r.worst).toBeLessThan(-300);
  });
  it('flat betting loses about the edge per unit', () => {
    const r = simulateSystem({
      system: 'flat',
      wheel: 'american',
      base: 5,
      bankroll: 1000,
      spins: 200,
      tableMax: 500,
      sessions: 20_000,
      seed: 5,
    });
    expect(Math.abs(r.lossPerUnit - 2 / 38)).toBeLessThan(0.004);
  });
});

describe('scenario EV numbers in World 4 and 5 match the engines', () => {
  const opt = (levelId: string, spot: string, label: string) => {
    const step = getLevel(levelId)!.setup.steps!.find((s) => s.kind === 'choice' && s.spot === spot);
    if (step?.kind !== 'choice') throw new Error('missing');
    return step.options.find((o) => o.label.startsWith(label))!.evLoss;
  };
  const passEdge = 7 / 495;
  it('roulette', () => {
    expect(opt('rl-02', 'wheel', 'Double zero')).toBeCloseTo(2 / 38 - 1 / 37, 3);
    expect(opt('rl-02', 'five-number', 'The five-number')).toBeCloseTo(3 / 38 - 2 / 38, 3);
  });
  it('craps', () => {
    expect(opt('cr-03', 'odds-vs-place', 'Place')).toBeCloseTo(-fracToNumber(placeEV(6)), 3);
    expect(opt('cr-05', 'prop-any7', 'Bet')).toBeCloseTo(-fracToNumber(oneRollEV([7], 4)) - passEdge, 3);
    expect(opt('cr-05', 'prop-hard8', 'Bet')).toBeCloseTo(-fracToNumber(hardwayEV(8)) - passEdge, 3);
    expect(opt('cr-05', 'prop-yo', 'Bet')).toBeCloseTo(-fracToNumber(oneRollEV([11], 15)) - passEdge, 3);
  });
});

describe('Casino Night', () => {
  it('unlocks only after every game world boss', () => {
    const cn = getLevel('cn-01')!;
    expect(isUnlocked(cn, EMPTY_PROGRESS)).toBe(false);
    const lv = { stars: 1 as const, bestAccuracy: 1, completions: 1, lastPlayed: 0 };
    const levels = { 'bac-06': lv, 'bj-15': lv, 'pk-15': lv, 'rl-05': lv, 'cr-06': lv };
    expect(isUnlocked(cn, { ...EMPTY_PROGRESS, campaign: { badges: [], levels } })).toBe(true);
  });
});
