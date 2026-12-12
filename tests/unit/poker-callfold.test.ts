/** "Call or fold" on later streets: the poker-callfold pool's turn and river filters. */
import { describe, expect, it } from 'vitest';
import { cardIndex } from '../../src/core/cards';
import { mulberry32 } from '../../src/core/rng';
import { callFoldPool, riverCallSpot, turnCallSpot } from '../../src/games/poker/drills';
import { equity } from '../../src/games/poker/equity';
import { categoryOf, evaluate, ONE_PAIR, THREE_OF_A_KIND, TWO_PAIR } from '../../src/games/poker/evaluator';
import { madeTier } from '../../src/games/poker/bots';

describe('poker-callfold: turn spots (one card to come)', () => {
  it('a drawing hand on a 4-card board against a known top pair, with exact equity over the 44 rivers', () => {
    const rng = mulberry32(11);
    for (let i = 0; i < 40; i++) {
      const s = turnCallSpot(rng);
      expect(s.board).toHaveLength(4);
      expect(new Set([...s.hero, ...s.villain, ...s.board]).size).toBe(8);
      // Still drawing: the target hand isn't made yet.
      expect(categoryOf(evaluate([...s.hero, ...s.board]))).toBeLessThan(s.target);
      // The opponent pairs the top board card.
      const top = Math.max(...s.board.map((c) => c >> 2));
      expect(s.villain.some((c) => c >> 2 === top)).toBe(true);
      const r = equity({ hero: s.hero, villains: [{ kind: 'hand', cards: s.villain }], board: s.board });
      expect(r.exact).toBe(true);
      expect(r.n).toBe(44);
      expect(s.equity).toBeCloseTo(r.equity, 12);
    }
  });
});

describe('poker-callfold: river spots (a bluff-catcher against value and missed draws)', () => {
  it('the range is every value combo (two pair+, or sets+) plus every missed flush draw, and equity is exact', () => {
    const rng = mulberry32(12);
    const thresholds = new Set<number>();
    for (let i = 0; i < 40; i++) {
      const s = riverCallSpot(rng);
      expect(s.board).toHaveLength(5);
      // An unpaired board with no three of a suit, and a flush draw on the turn that missed.
      expect(new Set(s.board.map((c) => c >> 2)).size).toBe(5);
      for (let suit = 0; suit < 4; suit++)
        expect(s.board.filter((c) => (c & 3) === suit).length).toBeLessThanOrEqual(2);
      expect(s.board.slice(0, 4).filter((c) => (c & 3) === s.drawSuit)).toHaveLength(2);
      expect(s.board[4] & 3).not.toBe(s.drawSuit);
      // You hold exactly one pair that uses a hole card.
      const hero = evaluate([...s.hero, ...s.board]);
      expect(categoryOf(hero)).toBe(ONE_PAIR);
      expect(madeTier(s.hero, s.board)).toBeGreaterThanOrEqual(1);
      // Value hands all beat you; bluffs (two cards of the draw suit, no pair) all lose to you.
      // madeTier: 3 = two pair, 4 = a set (on an unpaired board), 5 = a straight or better.
      thresholds.add(s.valueFrom);
      const minTier = s.valueFrom === TWO_PAIR ? 3 : 4;
      expect([TWO_PAIR, THREE_OF_A_KIND]).toContain(s.valueFrom);
      const dead = new Set([...s.hero, ...s.board]);
      for (const c of [...s.value, ...s.bluffs]) expect(dead.has(c[0]) || dead.has(c[1])).toBe(false);
      for (const c of s.value) expect(madeTier(c, s.board)).toBeGreaterThanOrEqual(minTier);
      for (const c of s.bluffs) {
        expect(c.every((x) => (x & 3) === s.drawSuit)).toBe(true);
        expect(madeTier(c, s.board)).toBe(0);
      }
      // Every combo is counted once: the value list is complete.
      let complete = 0;
      for (let a = 0; a < 52; a++)
        for (let b = a + 1; b < 52; b++)
          if (!dead.has(a) && !dead.has(b) && madeTier([a, b], s.board) >= minTier) complete++;
      expect(s.value).toHaveLength(complete);
      // Exact equity: you win against each bluff and lose to each value hand.
      let share = 0;
      for (const c of [...s.value, ...s.bluffs]) {
        const v = evaluate([...c, ...s.board]);
        share += hero > v ? 1 : hero === v ? 0.5 : 0;
      }
      expect(s.equity).toBeCloseTo(share / (s.value.length + s.bluffs.length), 12);
      expect(s.equity).toBeCloseTo(s.bluffs.length / (s.value.length + s.bluffs.length), 12);
    }
    expect(thresholds.size).toBe(2);
  });
});

describe('poker-callfold: street filters on the pool', () => {
  const sample = (filter: string | undefined, n: number, seed: number) => {
    const rng = mulberry32(seed);
    return Array.from({ length: n }, () => callFoldPool.generate!(rng, filter));
  };
  it('grades by EV: call when equity covers the price, and both answers occur on each street', () => {
    for (const filter of ['turn', 'river']) {
      const spots = sample(filter, 80, 21);
      for (const s of spots) {
        expect(s.id.startsWith(`cf:${filter}:`)).toBe(true);
        expect(s.best).toBe(s.ev!.call >= 0 ? 'call' : 'fold');
        expect(s.cards!.find((c) => c.label === 'Board')!.cards).toHaveLength(filter === 'turn' ? 4 : 5);
      }
      expect(spots.some((s) => s.best === 'call')).toBe(true);
      expect(spots.some((s) => s.best === 'fold')).toBe(true);
    }
  });
  it('"late" mixes turn and river spots; no filter keeps the flop drill as it was', () => {
    const late = sample('late', 40, 22).map((s) => s.id.split(':')[1]);
    expect(late).toContain('turn');
    expect(late).toContain('river');
    const flop = sample(undefined, 20, 23);
    for (const s of flop) {
      expect(s.id === 'cf:call' || s.id === 'cf:fold').toBe(true);
      expect(s.cards!.find((c) => c.label === 'Flop')!.cards).toHaveLength(3);
    }
  });
  it('shows the cards it grades', () => {
    const rng = mulberry32(5);
    const s = turnCallSpot(rng);
    const spot = callFoldPool.generate!(mulberry32(5), 'turn');
    expect(spot.cards![0].cards.map(cardIndex)).toEqual(s.hero);
  });
});
