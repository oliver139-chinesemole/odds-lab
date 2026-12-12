/**
 * Card counting math (Advanced tier): the strategy engine on a given shoe composition, Hi-Lo
 * running and true counts, the average shoe at a true count, insurance on a given shoe, and the
 * index plays the engine derives from composition-dependent EV.
 */
import { describe, expect, it } from 'vitest';
import { HI_LO, hiLoTag, runningCount, shoeAtTrueCount, trueCount } from '../../src/games/blackjack/count';
import {
  INDEX_DECKS_LEFT,
  INDEX_PLAYS,
  computeIndex,
  insuranceAtTrueCount,
  indexTable,
} from '../../src/games/blackjack/indices';
import {
  compTotal,
  fullShoe,
  insuranceEV,
  insuranceEVFrom,
  removeCards,
} from '../../src/games/blackjack/probability';
import { DEFAULT_RULES } from '../../src/games/blackjack/rules';
import { buildStrategy, cellAt, cellGivenUnseen, handEVs } from '../../src/games/blackjack/strategy';
import { indexPool, runningCountPool, trueCountPool } from '../../src/games/blackjack/countDrills';
import { parseSpotId, surrenderBothPool } from '../../src/games/blackjack/drills';
import { cardValue } from '../../src/games/blackjack/engine';
import { mulberry32 } from '../../src/core/rng';
import type { DrillSpot } from '../../src/features/trainer/types';

const rules = DEFAULT_RULES;

describe('strategy on a given shoe composition', () => {
  const fresh = buildStrategy(rules);
  it('a fresh shoe passed in explicitly gives the same table', () => {
    const t = buildStrategy(rules, fullShoe(rules.decks));
    expect(t.overallEV).toBeCloseTo(fresh.overallEV, 12);
    expect(t.hard[16][10].evs.hit).toBeCloseTo(fresh.hard[16][10].evs.hit, 12);
    expect(t.pair[8][10].evs.split!).toBeCloseTo(fresh.pair[8][10].evs.split!, 12);
    const e = handEVs(rules, 10, 10, 6, fullShoe(rules.decks));
    const d = handEVs(rules, 10, 10, 6);
    expect(e.hit).toBeCloseTo(d.hit, 12);
    expect(e.stand).toBeCloseTo(d.stand, 12);
  });
  it('cellAt rebuilds every chart cell of the fresh-shoe table', () => {
    for (const kind of ['hard', 'soft', 'pair'] as const)
      fresh[kind].forEach((row, total) =>
        row?.forEach((cell, up) => {
          const c = cellAt(rules, kind, total, up);
          for (const [a, ev] of Object.entries(cell.evs))
            expect(c.evs[a as keyof typeof c.evs], `${kind}${total}v${up} ${a}`).toBeCloseTo(
              ev as number,
              12,
            );
          expect(c.ranked[0]).toBe(cell.ranked[0]);
        }),
      );
  });
  it('cellGivenUnseen: the same cell from the player’s side, once the upcard and hand are out', () => {
    // Soft 18 vs 9 and 8,8 vs 10 are made by one two-card hand, so the two views agree exactly.
    const s = cellGivenUnseen(rules, 'soft', 18, 9, removeCards(fullShoe(6), [9, 1, 7]));
    expect(s.evs.hit).toBeCloseTo(fresh.soft[18][9].evs.hit, 12);
    expect(s.evs.stand).toBeCloseTo(fresh.soft[18][9].evs.stand, 12);
    const p = cellGivenUnseen(rules, 'pair', 8, 10, removeCards(fullShoe(6), [10, 8, 8]));
    expect(p.evs.split!).toBeCloseTo(fresh.pair[8][10].evs.split!, 12);
    // A 16 vs 10 from a fresh shoe minus the three cards is close to the chart's cell.
    const h = cellGivenUnseen(rules, 'hard', 16, 10, removeCards(fullShoe(6), [10, 10, 6]));
    expect(h.evs.stand).toBeCloseTo(fresh.hard[16][10].evs.stand, 2);
  });
  it('a shoe rich in tens and aces raises the player’s EV; a shoe short of them lowers it', () => {
    const neutral = buildStrategy(rules, fullShoe(4)).overallEV;
    // Swap ten small cards (two each of 2–6) for eight tens and two aces, and the reverse.
    const rich = fullShoe(4);
    const poor = fullShoe(4);
    for (let v = 2; v <= 6; v++) {
      rich[v] -= 2;
      poor[v] += 2;
    }
    rich[10] += 8;
    rich[1] += 2;
    poor[10] -= 8;
    poor[1] -= 2;
    expect(compTotal(rich)).toBe(208);
    expect(compTotal(poor)).toBe(208);
    expect(buildStrategy(rules, rich).overallEV).toBeGreaterThan(neutral + 0.005);
    expect(buildStrategy(rules, poor).overallEV).toBeLessThan(neutral - 0.005);
  });
});

describe('Hi-Lo counting', () => {
  it('tags 2–6 as +1, 7–9 as 0, tens and aces as −1', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(hiLoTag)).toEqual([-1, 1, 1, 1, 1, 1, 0, 0, 0, -1]);
    expect(HI_LO[10]).toBe(-1);
  });
  it('is balanced: a whole deck counts to zero', () => {
    const deck = fullShoe(1).flatMap((n, v) => Array.from({ length: n }, () => v));
    expect(deck).toHaveLength(52);
    expect(runningCount(deck)).toBe(0);
  });
  it('keeps a running count from a starting value', () => {
    // K, 5, 3, 9, A, 2: −1 +1 +1 0 −1 +1 = +1
    expect(runningCount([10, 5, 3, 9, 1, 2])).toBe(1);
    expect(runningCount([10, 10, 1], 4)).toBe(1);
  });
  it('true count = running count ÷ decks left', () => {
    expect(trueCount(6, 3)).toBe(2);
    expect(trueCount(-5, 2.5)).toBe(-2);
  });
});

describe('the average shoe at a true count', () => {
  it('is a plain shoe at true count 0', () => {
    expect(shoeAtTrueCount(3, 0)).toEqual(fullShoe(3));
  });
  it.each([-4, 2, 5])('at true count %i: same size, and the missing cards count tc × decks', (tc) => {
    const d = 3;
    const comp = shoeAtTrueCount(d, tc);
    expect(compTotal(comp)).toBeCloseTo(52 * d, 9);
    const full = fullShoe(d);
    const missing = full.reduce((s, n, v) => s + (v ? hiLoTag(v) * (n - comp[v]) : 0), 0);
    expect(missing).toBeCloseTo(tc * d, 9);
    // Neutral cards (7–9) are untouched; tens and aces keep their 4:1 ratio of the surplus.
    for (const v of [7, 8, 9]) expect(comp[v]).toBe(full[v]);
    expect((comp[10] - full[10]) / (comp[1] - full[1] || 1)).toBeCloseTo(tc ? 4 : 0, 9);
  });
  it('has more tens the higher the count', () => {
    const share = (tc: number) => shoeAtTrueCount(3, tc)[10] / (52 * 3);
    expect(share(4)).toBeGreaterThan(share(0));
    expect(share(0)).toBeGreaterThan(share(-4));
  });
});

describe('insurance on a given shoe', () => {
  it('matches insuranceEV for a fresh shoe minus the ace', () => {
    const a = insuranceEVFrom(removeCards(fullShoe(6), [1]));
    expect(a.ev).toBeCloseTo(insuranceEV(6).ev, 12);
    expect(a.pTen).toBeCloseTo(96 / 311, 12);
  });
  it('breaks even exactly when a third of the unseen cards are tens', () => {
    const c = [0, 10, 10, 10, 10, 10, 10, 10, 10, 10, 45]; // 45 of 135
    expect(insuranceEVFrom(c).ev).toBeCloseTo(0, 12);
  });
  it('turns positive at a high true count', () => {
    expect(insuranceAtTrueCount(INDEX_DECKS_LEFT, 0).ev).toBeLessThan(0);
    expect(insuranceAtTrueCount(INDEX_DECKS_LEFT, 6).ev).toBeGreaterThan(0);
    // The count already includes the ace, so the unseen cards are the average shoe itself.
    expect(insuranceAtTrueCount(3, 2).pTen).toBeCloseTo(shoeAtTrueCount(3, 2)[10] / 156, 12);
  });
});

describe('index plays derived from composition-dependent EV', () => {
  const table = indexTable({ rules, decksLeft: INDEX_DECKS_LEFT, tcMin: -8, tcMax: 10 });

  it('covers every listed play, each with EVs for both actions at every true count', () => {
    expect(table.plays.map((p) => p.play.id)).toEqual(INDEX_PLAYS.map((p) => p.id));
    for (const p of table.plays)
      expect(p.evs.map((e) => e.tc)).toEqual(Array.from({ length: 19 }, (_, i) => i - 8));
  });

  it('the basic play is the 6-deck chart’s play (fresh shoe, no count)', () => {
    const chart = buildStrategy(rules);
    for (const p of table.plays) {
      if (p.play.kind === 'insurance') {
        expect(p.basic).toBe('decline');
        continue;
      }
      const cell = chart[p.play.kind][p.play.total][p.play.up];
      expect(p.basic, p.play.id).toBe(cell.ranked.filter((a) => p.play.actions.includes(a as never))[0]);
    }
  });

  it('16 vs 10 already favors standing at a true count of 0: the count includes the cards in view', () => {
    const p = table.plays.find((x) => x.play.id === 'h16v10')!;
    expect([p.basic, p.deviation, p.direction, p.index]).toEqual(['hit', 'stand', 'rising', 0]);
  });

  it('each index is where the deviation starts to pay, and the gap moves one way', () => {
    for (const p of table.plays) {
      const gaps = p.evs.map((e) => e.deviation - e.basic);
      const diffs = gaps.slice(1).map((g, i) => g - gaps[i]);
      if (p.direction === 'rising')
        expect(
          diffs.every((d) => d > 0),
          p.play.id,
        ).toBe(true);
      else
        expect(
          diffs.every((d) => d < 0),
          p.play.id,
        ).toBe(true);
      expect(p.index, p.play.id).not.toBeNull();
      const at = (tc: number) => gaps[tc + 8];
      const i = p.index!;
      expect(at(i), p.play.id).toBeGreaterThanOrEqual(0);
      const before = p.direction === 'rising' ? i - 1 : i + 1;
      expect(at(before), p.play.id).toBeLessThan(0);
      expect(p.crossing!).toBeGreaterThan(Math.min(i, before));
      expect(p.crossing!).toBeLessThanOrEqual(Math.max(i, before));
    }
  });

  it('computeIndex for one play agrees with the table', () => {
    const one = computeIndex(rules, INDEX_PLAYS[1], { decksLeft: INDEX_DECKS_LEFT, tcMin: -8, tcMax: 10 });
    expect(one).toEqual(table.plays[1]);
  });

  it('the insurance index is where 3 × P(ten) − 1 turns positive', () => {
    const ins = table.plays.find((p) => p.play.kind === 'insurance')!;
    expect(insuranceAtTrueCount(INDEX_DECKS_LEFT, ins.index!).ev).toBeGreaterThanOrEqual(0);
    expect(insuranceAtTrueCount(INDEX_DECKS_LEFT, ins.index! - 1).ev).toBeLessThan(0);
  });
});

describe('drill pools for the Advanced tier', () => {
  const rng = mulberry32(7);
  const values = (s: DrillSpot) => s.cards!.flatMap((g) => g.cards.map(cardValue));
  /** "+3", "−2" or "0" as written in a prompt. */
  const signed = (t: string) => Number(t.replace('−', '-').replace('+', ''));
  const written = (tc: number) => (tc > 0 ? `+${tc}` : tc < 0 ? `−${-tc}` : '0');

  it('surrender at S17 and H17: the same hand is graded by its own table', () => {
    const ids = surrenderBothPool.ids!();
    expect(ids).toHaveLength(22);
    const s17 = buildStrategy({ ...rules, lateSurrender: true });
    const h17 = buildStrategy({ ...rules, lateSurrender: true, dealerHitsSoft17: true });
    for (const id of ids) {
      const s = surrenderBothPool.fromId!(id, rng);
      const [rs, cell] = id.split(':');
      const { kind, total, up } = parseSpotId(cell);
      const t = rs === 'h17' ? h17 : s17;
      const c = kind === 'p' ? t.pair[total][up] : t.hard[total][up];
      expect(s.best, id).toBe(c.ranked[0]);
      expect(s.prompt.startsWith(`${rs.toUpperCase()} table, late surrender.`)).toBe(true);
    }
    const best = (id: string) => surrenderBothPool.fromId!(id, rng).best;
    expect([best('s17:h15v1'), best('h17:h15v1')]).toEqual(['hit', 'surrender']);
    expect([best('s17:h17v1'), best('h17:h17v1')]).toEqual(['stand', 'surrender']);
    expect([best('s17:p8v1'), best('h17:p8v1')]).toEqual(['split', 'surrender']);
  });

  it('running count: the answer is the starting count plus the Hi-Lo tags of the cards shown', () => {
    for (let i = 0; i < 60; i++) {
      const s = runningCountPool.generate!(rng);
      const start = signed(/was ([+−]?\d+)/.exec(s.prompt)![1]);
      expect(s.numeric).toEqual({ answer: runningCount(values(s), start), tolerance: 0 });
      expect(values(s).length).toBeGreaterThanOrEqual(6);
    }
  });

  it('true count: the answer is running count ÷ decks left, within half a point', () => {
    for (let i = 0; i < 60; i++) {
      const s = trueCountPool.generate!(rng);
      const running = signed(/Running count ([+−]?\d+)/.exec(s.prompt)![1]);
      const left = /(\d+(?:\.5)?) decks? left/.exec(s.context!);
      const tray = /(\d+(?:\.5)?) decks? in the discard tray/.exec(s.context!);
      const decks = left ? Number(left[1]) : 6 - Number(tray![1]);
      expect(s.numeric!.tolerance).toBe(0.5);
      expect(s.numeric!.answer).toBeCloseTo(trueCount(running, decks), 2);
    }
  });

  it('names weak spots in words (Progress page)', () => {
    expect(surrenderBothPool.label!('h17:p8v1')).toBe('H17 · 8,8 vs A');
    expect(runningCountPool.label!('rc8')).toBe('A run of 8 cards');
    expect(trueCountPool.label!('tc-tray-2.5')).toBe('2.5 decks left, read off the discard tray');
    expect(trueCountPool.label!('tc-1')).toBe('1 deck left');
    expect(indexPool.label!('h16v10@-1')).toBe('Hard 16 vs 10 at −1');
    expect(indexPool.label!('ins@4')).toBe('Insurance at +4');
  });

  it('index plays: five true counts around each index, graded by the engine’s EVs', () => {
    const table = indexTable({ rules });
    const ids = indexPool.ids!();
    expect(ids).toHaveLength(5 * INDEX_PLAYS.length);
    for (const id of ids) {
      const s = indexPool.fromId!(id, rng);
      const [playId, tcText] = id.split('@');
      const r = table.plays.find((p) => p.play.id === playId)!;
      const e = r.evs.find((x) => x.tc === Number(tcText))!;
      expect(Math.abs(e.tc - r.index!)).toBeLessThanOrEqual(2);
      expect(s.options!.map((o) => o.key).sort()).toEqual([r.basic, r.deviation].sort());
      expect(s.best, id).toBe(e.deviation >= e.basic ? r.deviation : r.basic);
      expect(s.ev).toEqual({ [r.basic]: e.basic, [r.deviation]: e.deviation });
      expect(s.prompt).toContain(`True count ${written(e.tc)}.`);
    }
  });
});
