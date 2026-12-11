/** Craps table settlement (src/games/craps/table.ts): the classic bets as before, plus the Advanced ones. */
import { describe, expect, it } from 'vitest';
import { fracToNumber, type Fraction } from '../../src/core/combinatorics';
import {
  big6EV,
  buyEV,
  dontPassEV,
  fieldEV,
  hardwayEV,
  oneRollEV,
  passEV,
  placeEV,
  POINTS,
  type Roll,
} from '../../src/games/craps/engine';
import {
  BET_INFO,
  CLASSIC_BETS,
  FULL_BETS,
  canPlace,
  isSound,
  layCap,
  oddsCap,
  settleRoll,
  type BetId,
  type TableState,
} from '../../src/games/craps/table';

const r = (d1: number, d2: number): Roll => ({ d1, d2, sum: d1 + d2 });
/** A roll with this sum that isn't a pair (a pair only where the sum needs one). */
const roll = (sum: number): Roll =>
  sum === 2 ? r(1, 1) : sum === 12 ? r(6, 6) : r(sum <= 7 ? 1 : sum - 6, sum <= 7 ? sum - 1 : 6);
const table = (
  point: number | null,
  bets: TableState['bets'],
  come: TableState['come'] = [],
): TableState => ({
  point,
  bets,
  come,
});

describe('classic bets settle exactly as before', () => {
  it('come-out 7 and 11: pass wins, don’t pass loses', () => {
    for (const s of [7, 11]) {
      const x = settleRoll(table(null, { pass: 10, dontpass: 10 }), roll(s));
      expect(x.net).toBe(0);
      expect(x.state.bets).toEqual({});
      expect(x.text).toBe(`${s} on the come-out: pass wins.`);
      expect(x.off.sort()).toEqual(['dontpass', 'pass']);
    }
  });
  it('come-out 12: pass loses, don’t pass pushes and stays', () => {
    const x = settleRoll(table(null, { pass: 10, dontpass: 10 }), roll(12));
    expect(x.net).toBe(-10);
    expect(x.state.bets).toEqual({ dontpass: 10 });
    expect(x.text).toBe('12: craps. Pass loses, don’t pass pushes.');
    expect(x.results).toContainEqual({ bet: 'dontpass', result: 'push', net: 0 });
  });
  it('come-out 3: pass loses, don’t pass wins', () => {
    const x = settleRoll(table(null, { pass: 10, dontpass: 5 }), roll(3));
    expect(x.net).toBe(-5);
    expect(x.text).toBe('3: craps. Pass loses, don’t pass wins.');
  });
  it('a point is set; place bets are off on the come-out', () => {
    const x = settleRoll(table(null, { pass: 10, place6: 12 }), roll(6));
    expect(x.state.point).toBe(6);
    expect(x.net).toBe(0);
    expect(x.state.bets).toEqual({ pass: 10, place6: 12 });
    expect(x.text).toBe('The point is 6.');
    expect(settleRoll(table(null, { place8: 6 }), roll(7)).net).toBe(0);
  });
  it('point made: pass and odds win at true odds; a place bet is paid and stays up', () => {
    const x = settleRoll(table(6, { pass: 10, odds: 30, dontpass: 5, place6: 12 }), roll(6));
    expect(x.net).toBeCloseTo(10 + 36 - 5 + 14, 9);
    expect(x.state).toEqual(table(null, { place6: 12 }));
    expect(x.text).toBe('6: point made! Pass and odds win.');
    expect(x.off.sort()).toEqual(['dontpass', 'odds', 'pass']);
  });
  it('seven-out: pass, odds and place bets lose; don’t pass wins', () => {
    const x = settleRoll(table(8, { pass: 10, odds: 20, dontpass: 5, place6: 6, place8: 6 }), roll(7));
    expect(x.net).toBe(-10 - 20 + 5 - 12);
    expect(x.state).toEqual(table(null, {}));
    expect(x.text).toBe('7: seven out. Pass, odds and place bets lose; don’t pass wins.');
  });
  it('no decision on the line', () => {
    const x = settleRoll(table(6, { pass: 10 }), roll(5));
    expect(x.text).toBe('5: no decision on the line.');
    expect(x.state.point).toBe(6);
  });
  it('one-roll bets: field (2 and 12 pay double), any seven 4:1, yo 15:1', () => {
    expect(settleRoll(table(null, { field: 5 }), roll(2)).net).toBe(10);
    expect(settleRoll(table(null, { field: 5 }), roll(12)).net).toBe(10);
    expect(settleRoll(table(null, { field: 5 }), roll(9)).net).toBe(5);
    expect(settleRoll(table(null, { field: 5 }), roll(8)).net).toBe(-5);
    expect(settleRoll(table(6, { any7: 5 }), roll(7)).net).toBe(20);
    expect(settleRoll(table(6, { any7: 5 }), roll(8)).net).toBe(-5);
    expect(settleRoll(table(6, { yo: 5 }), roll(11)).net).toBe(75);
    for (const s of [2, 9, 12])
      expect(settleRoll(table(6, { any7: 5, yo: 5 }), roll(s)).state.bets).toEqual({});
  });
  it('hard 8 and big 8 work on every roll', () => {
    expect(settleRoll(table(null, { hard8: 5 }), r(4, 4)).net).toBe(45);
    expect(settleRoll(table(null, { hard8: 5 }), r(5, 3)).net).toBe(-5);
    expect(settleRoll(table(null, { hard8: 5 }), roll(7)).net).toBe(-5);
    expect(settleRoll(table(null, { hard8: 5 }), roll(6)).state.bets).toEqual({ hard8: 5 });
    expect(settleRoll(table(null, { big8: 5 }), roll(8)).net).toBe(5);
    expect(settleRoll(table(5, { big8: 5 }), roll(7)).net).toBe(-5);
  });
});

describe('Advanced bets', () => {
  it('come: 7/11 win and 2/3/12 lose on its first roll; any other number moves it there', () => {
    expect(settleRoll(table(6, { come: 10 }), roll(11)).net).toBe(10);
    expect(settleRoll(table(6, { come: 10 }), roll(7)).net).toBe(10);
    for (const s of [2, 3, 12]) expect(settleRoll(table(6, { come: 10 }), roll(s)).net).toBe(-10);
    const moved = settleRoll(table(6, { come: 10 }), roll(5));
    expect(moved.net).toBe(0);
    expect(moved.state.come).toEqual([{ side: 'do', point: 5, amount: 10 }]);
    expect(moved.state.bets).toEqual({});
    expect(moved.off).toEqual(['come']);
    expect(moved.text).toContain('Come bet moves to 5.');
  });
  it('a come bet on a number wins on that number and loses on any 7, even on the come-out', () => {
    const on5 = table(6, {}, [{ side: 'do', point: 5, amount: 10 }]);
    expect(settleRoll(on5, roll(5)).net).toBe(10);
    expect(settleRoll(on5, roll(5)).state.come).toEqual([]);
    expect(settleRoll(on5, roll(7)).net).toBe(-10);
    expect(settleRoll(on5, roll(9)).state.come).toEqual(on5.come);
    expect(settleRoll(table(null, {}, on5.come), roll(7)).net).toBe(-10);
  });
  it('the same number pays the old come bet and moves the new one there', () => {
    const x = settleRoll(table(6, { come: 5 }, [{ side: 'do', point: 9, amount: 10 }]), roll(9));
    expect(x.net).toBe(10);
    expect(x.state.come).toEqual([{ side: 'do', point: 9, amount: 5 }]);
  });
  it('don’t come: 2/3 win, 12 pushes and stays, 7/11 lose; on a number it wins on the 7', () => {
    expect(settleRoll(table(6, { dontcome: 10 }), roll(3)).net).toBe(10);
    const push = settleRoll(table(6, { dontcome: 10 }), roll(12));
    expect(push.net).toBe(0);
    expect(push.state.bets).toEqual({ dontcome: 10 });
    for (const s of [7, 11]) expect(settleRoll(table(6, { dontcome: 10 }), roll(s)).net).toBe(-10);
    const on9 = settleRoll(table(6, { dontcome: 10 }), roll(9)).state;
    expect(on9.come).toEqual([{ side: 'dont', point: 9, amount: 10 }]);
    expect(settleRoll(on9, roll(7)).net).toBe(10);
    expect(settleRoll(on9, roll(9)).net).toBe(-10);
  });
  it('lay odds win at true odds on the seven-out and lose when the point is made', () => {
    expect(settleRoll(table(4, { lay: 20 }), roll(7)).net).toBe(10);
    expect(settleRoll(table(5, { lay: 30 }), roll(7)).net).toBe(20);
    expect(settleRoll(table(6, { lay: 30 }), roll(7)).net).toBe(25);
    expect(settleRoll(table(4, { lay: 20 }), r(2, 2)).net).toBe(-20);
    expect(settleRoll(table(4, { lay: 20 }), roll(9)).state.bets).toEqual({ lay: 20 });
  });
  it('place 4/5/9/10 pay 9:5 and 7:5; buy 4/10 pays 2:1 less 5% of the bet', () => {
    expect(settleRoll(table(6, { place4: 5 }), r(1, 3)).net).toBe(9);
    expect(settleRoll(table(6, { place9: 5 }), roll(9)).net).toBe(7);
    const buy = settleRoll(table(6, { buy10: 20 }), r(4, 6));
    expect(buy.net).toBeCloseTo(39, 9);
    expect(buy.state.bets).toEqual({ buy10: 20 });
    expect(settleRoll(table(6, { buy4: 20, place5: 5 }), roll(7)).net).toBe(-25);
    expect(settleRoll(table(null, { buy4: 20 }), r(1, 3)).net).toBe(0); // off on the come-out
  });
});

/**
 * Exact EV of a bet's first decision (win, lose or push), by value iteration over the table states
 * that settleRoll produces, rolling all 36 (d1, d2) pairs each time.
 */
function decisionEV(start: TableState, bet: string, depth = 700): number {
  const memo = new Map<string, number>();
  const rolls = Array.from({ length: 36 }, (_, i) => r(Math.floor(i / 6) + 1, (i % 6) + 1));
  const go = (s: TableState, d: number): number => {
    if (d === 0) return 0;
    const key = `${d}|${JSON.stringify(s)}`;
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    let v = 0;
    for (const x of rolls) {
      const st = settleRoll(s, x);
      const done = st.results.find((y) => y.bet.split('@')[0] === bet && y.result !== 'move');
      v += (done ? done.net : go(st.state, d - 1)) / 36;
    }
    memo.set(key, v);
    return v;
  };
  return go(start, depth);
}

describe('settling every bet with settleRoll reproduces the engine’s exact EV', () => {
  const f = (x: Fraction) => fracToNumber(x);
  it('line, come and odds bets', () => {
    expect(decisionEV(table(null, { pass: 1 }), 'pass')).toBeCloseTo(f(passEV()), 12);
    expect(decisionEV(table(null, { dontpass: 1 }), 'dontpass')).toBeCloseTo(f(dontPassEV()), 12);
    expect(decisionEV(table(6, { come: 1 }), 'come')).toBeCloseTo(f(passEV()), 12);
    expect(decisionEV(table(4, { dontcome: 1 }), 'dontcome')).toBeCloseTo(f(dontPassEV()), 12);
    for (const p of POINTS) {
      expect(decisionEV(table(p, { odds: 1 }), 'odds')).toBeCloseTo(0, 12);
      expect(decisionEV(table(p, { lay: 1 }), 'lay')).toBeCloseTo(0, 12);
    }
  });
  it('place and buy bets (from the come-out too: they wait for a point)', () => {
    for (const n of POINTS) {
      const id = `place${n}` as BetId;
      expect(decisionEV(table(null, { [id]: 1 }), id)).toBeCloseTo(f(placeEV(n)), 12);
      expect(decisionEV(table(8, { [id]: 1 }), id)).toBeCloseTo(f(placeEV(n)), 12);
    }
    for (const n of [4, 10]) {
      const id = `buy${n}` as BetId;
      expect(decisionEV(table(5, { [id]: 1 }), id)).toBeCloseTo(f(buyEV(n, 'onWin')), 12);
    }
  });
  it('field, big 8, hard 8 and the one-roll props', () => {
    expect(decisionEV(table(null, { field: 1 }), 'field')).toBeCloseTo(f(fieldEV(2)), 12);
    expect(decisionEV(table(null, { big8: 1 }), 'big8')).toBeCloseTo(f(big6EV()), 12);
    expect(decisionEV(table(null, { hard8: 1 }), 'hard8')).toBeCloseTo(f(hardwayEV(8)), 12);
    expect(decisionEV(table(6, { any7: 1 }), 'any7')).toBeCloseTo(f(oneRollEV([7], 4)), 12);
    expect(decisionEV(table(6, { yo: 1 }), 'yo')).toBeCloseTo(f(oneRollEV([11], 15)), 12);
  });
  it('BET_INFO quotes the same EVs', () => {
    expect(BET_INFO.place5.ev).toEqual(placeEV(5));
    expect(BET_INFO.buy4.ev).toEqual(buyEV(4, 'onWin'));
    expect(BET_INFO.come.ev).toEqual(passEV());
    expect(BET_INFO.lay.ev.numerator).toBe(0n);
  });
});

describe('table rules', () => {
  it('the classic table keeps its ten bets in order; the full table adds the Advanced ones', () => {
    expect(CLASSIC_BETS).toEqual([
      'pass',
      'dontpass',
      'odds',
      'place6',
      'place8',
      'field',
      'big8',
      'hard8',
      'any7',
      'yo',
    ]);
    for (const b of CLASSIC_BETS) expect(FULL_BETS).toContain(b);
    for (const b of ['come', 'dontcome', 'lay', 'place4', 'place5', 'place9', 'place10', 'buy4', 'buy10'])
      expect(FULL_BETS).toContain(b);
  });
  it('sound bets: house edge under 2% (the classic five are unchanged)', () => {
    expect(CLASSIC_BETS.filter(isSound)).toEqual(['pass', 'dontpass', 'odds', 'place6', 'place8']);
    expect(FULL_BETS.filter((b) => !CLASSIC_BETS.includes(b) && isSound(b)).sort()).toEqual(
      ['buy10', 'buy4', 'come', 'dontcome', 'lay'].sort(),
    );
  });
  it('odds caps: a flat multiple or 3-4-5×; the don’t side may lay enough to win the odds cap', () => {
    for (const p of POINTS) expect(oddsCap(3, p, 10)).toBe(30);
    expect([4, 5, 6, 8, 9, 10].map((p) => oddsCap('345', p, 10))).toEqual([30, 40, 50, 50, 40, 30]);
    for (const p of POINTS) expect(layCap('345', p, 10)).toBeCloseTo(60, 9);
    expect([4, 5, 6].map((p) => layCap(3, p, 10))).toEqual([60, 45, 36]);
  });
  it('what can be bet when', () => {
    const off = table(null, {});
    const on = table(6, { pass: 10, dontpass: 10 });
    expect(canPlace('pass', off)).toBe(true);
    expect(canPlace('pass', on)).toBe(false);
    expect(canPlace('come', off)).toBe(false);
    expect(canPlace('come', on)).toBe(true);
    expect(canPlace('dontcome', on)).toBe(true);
    expect(canPlace('odds', off)).toBe(false);
    expect(canPlace('odds', on)).toBe(true);
    expect(canPlace('odds', table(6, { pass: 10, odds: 30 }))).toBe(false);
    expect(canPlace('odds', table(6, { pass: 10, odds: 30 }), '345')).toBe(true);
    expect(canPlace('lay', on)).toBe(true);
    expect(canPlace('lay', table(6, { pass: 10 }))).toBe(false);
    expect(canPlace('lay', table(6, { dontpass: 10, lay: 36 }))).toBe(false);
    expect(canPlace('place5', off)).toBe(true);
  });
});
