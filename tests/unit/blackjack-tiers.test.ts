/**
 * Blackjack Intermediate and Advanced levels: every EV, cell and ranking a level teaches is
 * recomputed here from the strategy engine (numbers in the text are in tests/unit/audit/blackjack.ts).
 */
import { describe, expect, it } from 'vitest';
import { getLevel } from '../../src/features/campaign/levels';
import type { LevelStep } from '../../src/features/campaign/types';
import { DEFAULT_RULES, type RuleConfig } from '../../src/games/blackjack/rules';
import {
  buildStrategy,
  chartChanges,
  rulesKey,
  type StrategyTable,
} from '../../src/games/blackjack/strategy';
import { parseCards } from '../../src/core/cards';
import { runningCount } from '../../src/games/blackjack/count';
import { cardValue } from '../../src/games/blackjack/engine';
import { INDEX_DECKS_LEFT, indexTable, insuranceAtTrueCount } from '../../src/games/blackjack/indices';
import { indexRule } from '../../src/games/blackjack/countTable';

const table = (r: Partial<RuleConfig> = {}): StrategyTable => buildStrategy({ ...DEFAULT_RULES, ...r });
const edge = (r: Partial<RuleConfig> = {}) => -table(r).overallEV;

function choice(levelId: string, spot: string) {
  const step = getLevel(levelId)!.setup.steps!.find(
    (s): s is Extract<LevelStep, { kind: 'choice' }> => s.kind === 'choice' && s.spot === spot,
  );
  if (!step) throw new Error(`${levelId}/${spot} missing`);
  return step;
}
const loss = (levelId: string, spot: string, label: string) =>
  choice(levelId, spot).options.find((o) => o.label.startsWith(label))!.evLoss;
const gap = (c: { evs: Record<string, number | undefined> }, a: string, b: string) =>
  (c.evs[a] as number) - (c.evs[b] as number);

describe('chartChanges: the cells whose best play differs between two rule sets', () => {
  it('finds nothing between a table and itself', () => {
    expect(chartChanges(table(), table())).toEqual([]);
  });
  it('H17 (6 decks, DAS, no surrender) changes exactly three doubles', () => {
    const c = chartChanges(table(), table({ dealerHitsSoft17: true }));
    expect(c.map((x) => `${x.kind}${x.total}v${x.up}:${x.from}>${x.to}`).sort()).toEqual([
      'hard11v1:hit>double',
      'soft18v2:stand>double',
      'soft19v6:stand>double',
    ]);
  });
  it('with late surrender, H17 adds three surrenders: 15 vs A, 17 vs A and 8,8 vs A', () => {
    const c = chartChanges(
      table({ lateSurrender: true }),
      table({ lateSurrender: true, dealerHitsSoft17: true }),
    );
    const surrenders = c.filter((x) => x.to === 'surrender').map((x) => `${x.kind}${x.total}v${x.up}`);
    expect(surrenders.sort()).toEqual(['hard15v1', 'hard17v1', 'pair8v1']);
  });
});

describe('bj-19: H17 vs S17', () => {
  const h17 = table({ dealerHitsSoft17: true });
  const s17 = table();
  it('each graded cell flips under H17 and its EV gaps match the engine', () => {
    expect(s17.hard[11][1].ranked[0]).toBe('hit');
    expect(h17.hard[11][1].ranked[0]).toBe('double');
    expect(loss('bj-19', 'h17-11vA', 'Hit')).toBeCloseTo(gap(h17.hard[11][1], 'double', 'hit'), 4);
    expect(s17.soft[18][2].ranked[0]).toBe('stand');
    expect(h17.soft[18][2].ranked[0]).toBe('double');
    expect(loss('bj-19', 'h17-s18v2', 'Stand')).toBeCloseTo(gap(h17.soft[18][2], 'double', 'stand'), 4);
    expect(loss('bj-19', 'h17-s18v2', 'Hit')).toBeCloseTo(gap(h17.soft[18][2], 'double', 'hit'), 4);
    expect(s17.soft[19][6].ranked[0]).toBe('stand');
    expect(h17.soft[19][6].ranked[0]).toBe('double');
    expect(loss('bj-19', 'h17-s19v6', 'Stand')).toBeCloseTo(gap(h17.soft[19][6], 'double', 'stand'), 4);
  });
  it('the "same under both" answer really is the same', () => {
    expect(s17.hard[16][10].ranked[0]).toBe('hit');
    expect(h17.hard[16][10].ranked[0]).toBe('hit');
  });
});

describe('bj-21: the rules price list', () => {
  const placards: [string, Partial<RuleConfig>][] = [
    ['2 decks', { decks: 2 }],
    ['6 decks · S17 · DAS · 3:2 · late surrender', { lateSurrender: true }],
    ['6 decks · S17 · no DAS', { doubleAfterSplit: false }],
    ['6 decks · H17', { dealerHitsSoft17: true }],
    ['6 decks · S17 · DAS · 6:5', { blackjackPays: 1.2 }],
  ];
  it('every placard costs its edge over the best one, and the taught order is the engine’s', () => {
    const best = edge(placards[0][1]);
    for (const [label, r] of placards)
      expect(loss('bj-21', 'price-best', label), label).toBeCloseTo(edge(r) - best, 4);
    const order = placards.map(([, r]) => edge(r));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  it('the 6:5 bundle loses to the plain 3:2 game by the engine’s margin', () => {
    expect(loss('bj-21', 'price-bundle', 'The 2-deck')).toBeCloseTo(
      edge({ decks: 2, lateSurrender: true, blackjackPays: 1.2 }) - edge(),
      4,
    );
  });
});

describe('bj-22 and bj-23: surrender at S17 and H17', () => {
  /** Cells of the mixed drill where surrender is the best play. */
  const surrenders = (h17: boolean) => {
    const t = table({ lateSurrender: true, dealerHitsSoft17: h17 });
    const out: string[] = [];
    for (const total of [14, 15, 16, 17])
      for (const up of [8, 9, 10, 1])
        if (t.hard[total][up].ranked[0] === 'surrender') out.push(`${total}v${up}`);
    for (const up of [9, 10, 1]) if (t.pair[8][up].ranked[0] === 'surrender') out.push(`8,8v${up}`);
    return out.sort();
  };
  it('the coaching lines name exactly the engine’s surrender cells', () => {
    expect(surrenders(false)).toEqual(['15v10', '16v1', '16v10', '16v9']);
    expect(surrenders(true)).toEqual(['15v1', '15v10', '16v1', '16v10', '16v9', '17v1', '8,8v1']);
    expect(getLevel('bj-22')!.coach.onMistake).toBe(
      'Both: surrender 15 vs 10 and 16 vs 9, 10, A. H17 adds 15 vs A, 17 vs A and 8,8 vs A. 14 never surrenders.',
    );
    expect(getLevel('bj-23')!.coach.onMistake).toContain('15 vs A, 17 vs A and 8,8 vs A');
  });
});

describe('bj-25: the scripted counts', () => {
  it('each numeric answer is the Hi-Lo count of the cards shown', () => {
    const l = getLevel('bj-25')!;
    const cards = (h: number) =>
      l.setup.scriptedHands![h].hands.flatMap((x) => parseCards(x.cards).map(cardValue));
    const numeric = l.setup.steps!.flatMap((s) =>
      s.kind === 'question' && s.q.kind === 'numeric' ? [{ hand: s.hand!, answer: s.q.answer }] : [],
    );
    expect(numeric).toEqual([
      { hand: 0, answer: runningCount(cards(0)) },
      { hand: 1, answer: runningCount(cards(1), 3) },
    ]);
  });
});

describe('bj-28: insurance at a true count', () => {
  it('the EV losses are half the insurance EV at that count (insurance costs half a bet)', () => {
    const ev = (tc: number) => insuranceAtTrueCount(INDEX_DECKS_LEFT, tc).ev;
    expect(loss('bj-28', 'insure-20-tc5', 'No insurance')).toBeCloseTo(ev(5) / 2, 4);
    expect(loss('bj-28', 'insure-16-tc1', 'Take')).toBeCloseTo(-ev(1) / 2, 4);
  });
});

describe('bj-29 and bj-30: the site’s own index plays', () => {
  const t = indexTable({ rules: DEFAULT_RULES });
  /** "Stand at +2 or higher" → ["Stand", "+2"]. */
  const parts = (id: string) => {
    const r = t.plays.find((p) => p.play.id === id)!;
    const [verb, rest] = indexRule(r).split(' at ');
    return [verb, rest.replace(/ or (higher|lower)$/, '')];
  };
  const at = (id: string) => parts(id)[1];
  it('the coaching line lists the engine’s indices', () => {
    expect(getLevel('bj-29')!.coach.onMistake).toBe(
      `Insure at ${at('ins')}. Stand 16 vs 10 at ${at('h16v10')}, 15 vs 10 at ${at('h15v10')}, ` +
        `12 vs 3 at ${at('h12v3')}, 12 vs 2 at ${at('h12v2')}. Hit 12 vs 4 at ${at('h12v4')}. ` +
        `Double 11 vs A at ${at('h11v1')}, 10 vs 10 at ${at('h10v10')}.`,
    );
    const ids = ['ins', 'h16v10', 'h15v10', 'h12v3', 'h12v2', 'h12v4', 'h11v1', 'h10v10'];
    expect(ids.map((id) => parts(id)[0])).toEqual([
      'Take insurance',
      'Stand',
      'Stand',
      'Stand',
      'Stand',
      'Hit',
      'Double',
      'Double',
    ]);
  });
  it('the final boss plays the rules the indices were computed for, with count check-ins', () => {
    const boss = getLevel('bj-30')!;
    expect(rulesKey({ ...DEFAULT_RULES, ...boss.setup.rules })).toBe(t.rulesKey);
    expect(boss.setup.table?.countCheckEvery).toBe(5);
    expect(boss.setup.overlay).toBe(false);
  });
});
