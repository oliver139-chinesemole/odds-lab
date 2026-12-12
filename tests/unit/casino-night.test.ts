import { describe, expect, it } from 'vitest';
import { fracToNumber } from '../../src/core/combinatorics';
import {
  casinoNightOptions,
  DEFAULT_CASINO_NIGHT,
  FLOOR,
  gradeTableChoice,
  type TableId,
} from '../../src/features/campaign/casinoFloor';
import { buildStrategy } from '../../src/games/blackjack/strategy';
import { getLevel } from '../../src/features/campaign/levels';
import { enumerateBaccarat } from '../../src/games/baccarat/probability';
import { passEV } from '../../src/games/craps/engine';

describe('Casino Night floor options', () => {
  it('cn-01 (no options) gets the original evening: six tables, 3 sessions, 1.2 points, normal stakes', () => {
    const opts = casinoNightOptions(getLevel('cn-01')!.setup.table);
    expect(opts).toEqual(DEFAULT_CASINO_NIGHT);
    expect(opts.tables).toEqual(['bj-good', 'bj-bad', 'baccarat', 'roulette-eu', 'roulette-us', 'craps']);
    expect(opts.sessions).toBe(3);
    expect(opts.goodMargin).toBe(0.012);
    expect(opts.stakes).toBe(1);
  });

  it('a level can choose the floor, sessions, margin and stakes', () => {
    const opts = casinoNightOptions({
      tables: ['bj-bad', 'craps'],
      sessions: 4,
      goodMargin: 0.006,
      stakes: 5,
    });
    expect(opts).toEqual({ tables: ['bj-bad', 'craps'], sessions: 4, goodMargin: 0.006, stakes: 5 });
  });

  it('rejects floors and settings that cannot be played', () => {
    expect(() => casinoNightOptions({ tables: ['craps'] })).toThrow();
    expect(() => casinoNightOptions({ tables: ['craps', 'slots'] })).toThrow();
    expect(() => casinoNightOptions({ sessions: 0 })).toThrow();
    expect(() => casinoNightOptions({ sessions: 2.5 })).toThrow();
    expect(() => casinoNightOptions({ goodMargin: 0.2 })).toThrow();
    expect(() => casinoNightOptions({ stakes: 0.5 })).toThrow();
  });

  it('the synchronous table edges come from the engines', () => {
    expect(FLOOR.baccarat.edge()).toBe(enumerateBaccarat(8).houseEdge.banker);
    expect(FLOOR['roulette-eu'].edge()).toBe(1 / 37);
    expect(FLOOR['roulette-us'].edge()).toBe(2 / 38);
    expect(FLOOR.craps.edge()).toBe(-fracToNumber(passEV()));
  });
});

describe('gradeTableChoice', () => {
  const edges = { 'bj-good': 0.004, baccarat: 0.0106, 'roulette-us': 0.0526, craps: 0.0141 };

  it('the best table and anything within the margin are good choices, at no cost', () => {
    expect(gradeTableChoice(edges, 'bj-good', 0.012)).toEqual({ ok: true, best: 'bj-good', evLoss: 0 });
    expect(gradeTableChoice(edges, 'craps', 0.012)).toMatchObject({ ok: true, best: 'bj-good' });
  });

  it('a tighter margin (a harder evening) turns a close table into a mistake costing 10 rounds of the gap', () => {
    const g = gradeTableChoice(edges, 'craps', 0.006);
    expect(g.ok).toBe(false);
    expect(g.evLoss).toBeCloseTo((0.0141 - 0.004) * 10, 12);
  });

  it('a far worse table is always a mistake', () => {
    const g = gradeTableChoice(edges, 'roulette-us', 0.012);
    expect(g).toMatchObject({ ok: false, best: 'bj-good' });
    expect(g.evLoss).toBeCloseTo((0.0526 - 0.004) * 10, 12);
  });
});

describe('cn-02 and cn-03: the high-limit floors teach what they say', () => {
  /** Every table's best-play edge, computed (blackjack from the strategy model). */
  const edgeOf = (id: TableId) => {
    const t = FLOOR[id];
    return t.rules ? -buildStrategy(t.rules).overallEV : (t.edge() as number);
  };
  const good = (levelId: string) => {
    const opts = casinoNightOptions(getLevel(levelId)!.setup.table);
    const edges = Object.fromEntries(opts.tables.map((id) => [id, edgeOf(id)])) as Record<TableId, number>;
    return opts.tables.filter((id) => gradeTableChoice(edges, id, opts.goodMargin).ok).sort();
  };

  it('High Limit: the single-deck 6:5 sign is a mistake; good blackjack and Banker are fine', () => {
    expect(good('cn-02')).toEqual(['baccarat', 'bj-good']);
  });

  it('The Grand Final: only the three good blackjack games count', () => {
    expect(good('cn-03')).toEqual(['bj-double-h17', 'bj-good', 'bj-surrender']);
  });

  it('each later evening raises the stakes and adds a session; the requirements chain', () => {
    const [one, two, three] = ['cn-01', 'cn-02', 'cn-03'].map((id) => getLevel(id)!);
    const o = [one, two, three].map((l) => casinoNightOptions(l.setup.table));
    expect(o.map((x) => x.stakes)).toEqual([1, 5, 10]);
    expect(o.map((x) => x.sessions)).toEqual([3, 4, 5]);
    expect(two.unlock.requires).toEqual(expect.arrayContaining(['cn-01', 'bj-23', 'cr-13']));
    expect(three.unlock.requires).toEqual(expect.arrayContaining(['cn-02', 'bj-30', 'cr-20']));
    for (const l of [two, three])
      expect(l.setup.rounds!).toBeLessThanOrEqual(casinoNightOptions(l.setup.table).sessions);
  });
});
