/**
 * Blackjack Intermediate and Advanced levels: every EV, cell and ranking a level teaches is
 * recomputed here from the strategy engine (numbers in the text are in tests/unit/audit/blackjack.ts).
 */
import { describe, expect, it } from 'vitest';
import { getLevel } from '../../src/features/campaign/levels';
import type { LevelStep } from '../../src/features/campaign/types';
import { DEFAULT_RULES, type RuleConfig } from '../../src/games/blackjack/rules';
import { buildStrategy, chartChanges, type StrategyTable } from '../../src/games/blackjack/strategy';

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
