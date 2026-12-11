/** Craps engine additions for the Intermediate and Advanced tiers: all exact, plus seeded cross-checks. */
import { describe, expect, it } from 'vitest';
import { frac, fracAdd, fracMul, fracToNumber, type Fraction } from '../../src/core/combinatorics';
import { meanValue, simulate } from '../../src/core/simulate';
import {
  allCrapsBets,
  buyEV,
  comeEV,
  crapsPriceList,
  dontComeEV,
  dontPassEV,
  edgePerRoll,
  fieldEV,
  ironCross,
  layOddsEV,
  lineOnPointEV,
  lineWithOddsEdge,
  ODDS_345,
  oddsAction,
  passDecisionRolls,
  passDecisionRollsTrial,
  passEV,
  placeEV,
  POINTS,
  rollsToSettle,
  sevenOutPerDecision,
  shooterHandRolls,
  shooterHandTrial,
  shooterLastsMoreThan,
  shooterTail,
} from '../../src/games/craps/engine';

const every = (x: number) => Object.fromEntries(POINTS.map((p) => [p, x]));
const n = (f: Fraction) => fracToNumber(f);

describe('craps: how long a bet lasts', () => {
  it('a pass-line decision takes 557/165 rolls on average (exact)', () => {
    // 1 come-out roll, plus 36/(ways + 6) more rolls when a point is set.
    expect(passDecisionRolls()).toEqual(frac(557, 165));
    expect(rollsToSettle(6)).toEqual(frac(36, 11));
    expect(rollsToSettle(4)).toEqual(frac(4));
  });

  it('a seeded simulation of 200,000 decisions agrees (95% CI)', () => {
    const r = simulate({ trial: passDecisionRollsTrial, n: 200_000, seed: 12 });
    const ci = meanValue(r);
    expect(r.n).toBe(200_000);
    expect(ci.low).toBeLessThanOrEqual(557 / 165);
    expect(ci.high).toBeGreaterThanOrEqual(557 / 165);
  });

  it('edge per roll = edge per bet ÷ rolls the bet is up', () => {
    expect(edgePerRoll(passEV(), passDecisionRolls())).toEqual(frac(-7, 1671));
    expect(edgePerRoll(dontPassEV(), passDecisionRolls())).toEqual(frac(-9, 2228));
    expect(edgePerRoll(placeEV(6), rollsToSettle(6))).toEqual(frac(-1, 216));
    expect(edgePerRoll(fieldEV(2), frac(1))).toEqual(frac(-1, 18));
  });
});

describe('craps: odds behind the line', () => {
  it('3-4-5× odds: every point wins 6 flat bets on the odds', () => {
    for (const p of POINTS) {
      const pays = { 4: 2, 10: 2, 5: 1.5, 9: 1.5, 6: 1.2, 8: 1.2 }[p]!;
      expect(ODDS_345[p] * pays).toBeCloseTo(6, 12);
    }
    expect(oddsAction(ODDS_345)).toEqual(frac(25, 9));
  });

  it('combined edge = line loss ÷ total action; the loss itself never changes', () => {
    expect(lineWithOddsEdge('pass', every(0))).toEqual(frac(7, 495));
    expect(lineWithOddsEdge('pass', every(1))).toEqual(frac(7, 825));
    expect(lineWithOddsEdge('pass', every(2))).toEqual(frac(1, 165));
    expect(lineWithOddsEdge('pass', ODDS_345)).toEqual(frac(7, 1870));
    expect(lineWithOddsEdge('dontpass', every(1))).toEqual(frac(9, 1100));
    expect(lineWithOddsEdge('dontpass', every(6))).toEqual(frac(3, 1100));
  });

  it('laying odds pays true odds the other way: EV exactly 0', () => {
    for (const p of POINTS) expect(layOddsEV(p)).toEqual(frac(0));
  });
});

describe('craps: come, don’t come and contract bets', () => {
  it('come and don’t come are the line bets started on any roll', () => {
    expect(comeEV()).toEqual(passEV());
    expect(dontComeEV()).toEqual(dontPassEV());
  });
  it('once on a number, a do bet is behind and a don’t bet is ahead', () => {
    expect(lineOnPointEV(4, 'do')).toEqual(frac(-1, 3));
    expect(lineOnPointEV(4, 'dont')).toEqual(frac(1, 3));
    expect(lineOnPointEV(6, 'do')).toEqual(frac(-1, 11));
    expect(lineOnPointEV(9, 'dont')).toEqual(frac(1, 5));
  });
});

describe('craps: buy bets (true odds less a 5% commission on the bet)', () => {
  it('commission only on a win', () => {
    expect(buyEV(4, 'onWin')).toEqual(frac(-1, 60));
    expect(buyEV(10, 'onWin')).toEqual(frac(-1, 60));
    expect(buyEV(5, 'onWin')).toEqual(frac(-1, 50));
    expect(buyEV(6, 'onWin')).toEqual(frac(-1, 44));
  });
  it('commission paid up front: per chip put down (bet + commission) it is 1/21 on every number', () => {
    for (const p of POINTS) expect(buyEV(p, 'upFront')).toEqual(frac(-1, 21));
  });
  it('buying beats placing on 4/10 and 5/9 (on a win), never on 6/8', () => {
    expect(n(buyEV(4, 'onWin'))).toBeGreaterThan(n(placeEV(4)));
    expect(n(buyEV(4, 'upFront'))).toBeGreaterThan(n(placeEV(4)));
    expect(n(buyEV(5, 'onWin'))).toBeGreaterThan(n(placeEV(5)));
    expect(n(buyEV(6, 'onWin'))).toBeLessThan(n(placeEV(6)));
  });
});

describe('craps: the Iron Cross (field + place 5, 6, 8)', () => {
  it('wins on 30 of 36 rolls and loses 7/18 of a chip per roll', () => {
    const ic = ironCross();
    expect(ic.staked).toBe(22);
    expect(ic.pWin).toEqual(frac(5, 6));
    expect(ic.loseOn7).toBe(22);
    expect(ic.evPerRoll).toEqual(frac(-7, 18));
  });
  it('the per-roll EV is the existing bet EVs composed', () => {
    // Place bets stay up after a win, so per roll each one costs its EV ÷ the rolls it takes to settle.
    const place = (x: number, stake: number) =>
      fracMul(frac(stake), edgePerRoll(placeEV(x), rollsToSettle(x)));
    const composed = [fracMul(frac(5), fieldEV(2)), place(5, 5), place(6, 6), place(8, 6)].reduce(fracAdd);
    expect(ironCross().evPerRoll).toEqual(composed);
  });
});

describe('craps: a shooter’s hand (rolls until the seven-out)', () => {
  it('a decision ends in a seven-out with probability 196/495', () => {
    expect(sevenOutPerDecision()).toEqual(frac(196, 495));
  });
  it('a hand lasts 1671/196 rolls on average (exact)', () => {
    expect(shooterHandRolls()).toEqual(frac(1671, 196));
    // E[length] = Σ P(length > k), k ≥ 0: the tail of the state walk sums to the same mean.
    const tail = shooterTail(3000);
    expect(tail.reduce((a, b) => a + b, 0)).toBeCloseTo(1671 / 196, 9);
    // The floating-point walk matches the exact one where both run.
    for (const k of [0, 1, 2, 5, 10, 20]) expect(tail[k]).toBeCloseTo(n(shooterLastsMoreThan(k)), 12);
  });
  it('tail probabilities by hand', () => {
    expect(shooterLastsMoreThan(1)).toEqual(frac(1)); // a come-out roll can’t seven out
    expect(shooterLastsMoreThan(2)).toEqual(frac(8, 9)); // 1 − 24/36 × 6/36
  });
  it('a seeded simulation of 200,000 hands agrees (95% CI)', () => {
    const r = simulate({ trial: shooterHandTrial, n: 200_000, seed: 21 });
    const ci = meanValue(r);
    expect(ci.low).toBeLessThanOrEqual(1671 / 196);
    expect(ci.high).toBeGreaterThanOrEqual(1671 / 196);
  });
});

describe('craps: the price list', () => {
  it('keeps the original bets and adds the Advanced ones with exact EVs', () => {
    const list = crapsPriceList();
    expect(list.slice(0, allCrapsBets().length)).toEqual(allCrapsBets());
    const ev = Object.fromEntries(list.map((b) => [b.id, b.ev]));
    expect(ev.dontcome).toEqual(frac(-3, 220));
    expect(ev.lay).toEqual(frac(0));
    expect(ev.buy410).toEqual(frac(-1, 60));
    expect(ev.buy410up).toEqual(frac(-1, 21));
    expect(ev.buy59).toEqual(frac(-1, 50));
    expect(ev.buy68).toEqual(frac(-1, 44));
    expect(ev.field3).toEqual(frac(-1, 36));
    expect(new Set(list.map((b) => b.id)).size).toBe(list.length);
    for (const b of list) expect(b.id).not.toMatch(/-/);
  });
});
