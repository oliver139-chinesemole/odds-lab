import { describe, expect, it } from 'vitest';
import { newShoe, parseCards, type ShoeState } from '../../src/core/cards';
import { fracToNumber } from '../../src/core/combinatorics';
import { formatPercent } from '../../src/core/format';
import { mulberry32 } from '../../src/core/rng';
import { meanValue, simulate } from '../../src/core/simulate';
import { blackjackPool, FILTERS, parseSpotId, strategyReason } from '../../src/games/blackjack/drills';
import {
  applyAction,
  cardValue,
  dealRound,
  handValue,
  legalActions,
  playDealer,
  settle,
  takeInsurance,
  type RoundState,
} from '../../src/games/blackjack/engine';
import {
  bustIfHit,
  dealerTable,
  DBUST,
  insuranceEV,
  naturalFraction,
  sixFiveCost,
} from '../../src/games/blackjack/probability';
import { DEFAULT_RULES, type RuleConfig } from '../../src/games/blackjack/rules';
import { blackjackTrialFactory } from '../../src/games/blackjack/simulate';
import { buildStrategy, cellFor, handEVs } from '../../src/games/blackjack/strategy';

/** A shoe whose next cards are exactly `codes` (then arbitrary). */
function stacked(codes: string): ShoeState {
  const cards = parseCards(codes);
  const filler = newShoe(1, mulberry32(1)).cards;
  return { cards: [...cards, ...filler], next: 0, cutIndex: 1000, nDecks: 1 };
}

const pct = (x: number, d = 1) => Math.round(x * 100 * 10 ** d) / 10 ** d;

describe('hand values', () => {
  it('counts soft and hard totals', () => {
    expect(handValue(parseCards('As 6d'))).toEqual({ total: 17, soft: true });
    expect(handValue(parseCards('As 6d Tc'))).toEqual({ total: 17, soft: false });
    expect(handValue(parseCards('As Ad'))).toEqual({ total: 12, soft: true });
    expect(handValue(parseCards('Kh Qs 2c'))).toEqual({ total: 22, soft: false });
  });
});

describe('§11 natural blackjack', () => {
  it('matches the reference values', () => {
    expect(pct(fracToNumber(naturalFraction(1)), 3)).toBe(4.827);
    expect(pct(fracToNumber(naturalFraction(6)), 3)).toBe(4.749);
    expect(pct(fracToNumber(naturalFraction(8)), 3)).toBe(4.745);
  });
});

describe('§11 dealer bust by upcard (infinite deck, not conditioned on peek)', () => {
  const S17 = [11.5, 35.4, 37.4, 39.4, 41.6, 42.3, 26.2, 24.5, 22.8, 21.2]; // A, 2..10
  const H17 = [13.9, 35.7, 37.7, 39.7, 41.8, 43.9, 26.2, 24.5, 22.8, 21.2];
  it.each([
    ['S17', false, S17],
    ['H17', true, H17],
  ] as const)('%s', (_n, h17, ref) => {
    const t = dealerTable('infinite', h17, false);
    for (let up = 1; up <= 10; up++) expect(pct(t[up][DBUST]), `upcard ${up}`).toBe(ref[up - 1]);
  });
  it('each distribution sums to 1 (finite and infinite)', () => {
    for (const d of [dealerTable(6, false), dealerTable('infinite', true, true)])
      for (let up = 1; up <= 10; up++) expect(d[up].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });
});

describe('other probabilities', () => {
  it('bust-if-hit', () => {
    expect(bustIfHit(12, false, 'infinite')).toBeCloseTo(4 / 13, 12);
    expect(bustIfHit(16, false, 'infinite')).toBeCloseTo(8 / 13, 12);
    expect(bustIfHit(17, true, 'infinite')).toBe(0);
    expect(bustIfHit(11, false, 'infinite')).toBe(0);
  });
  it('insurance is a losing side bet', () => {
    expect(insuranceEV('infinite').ev).toBeCloseTo(-1 / 13, 12);
    expect(insuranceEV(6).ev).toBeLessThan(0);
  });
  it('6:5 costs roughly 1.4% more than 3:2', () => {
    expect(sixFiveCost(6)).toBeGreaterThan(0.013);
    expect(sixFiveCost(6)).toBeLessThan(0.0145);
  });
});

describe('basic strategy sanity checks (6 decks, S17, DAS, no surrender)', () => {
  const rules: RuleConfig = {
    ...DEFAULT_RULES,
    decks: 6,
    dealerHitsSoft17: false,
    doubleAfterSplit: true,
    lateSurrender: false,
  };
  const t = buildStrategy(rules);
  const best = (values: number[], up: number) => cellFor(t, values, up, true).cell.ranked[0];
  it.each([
    ['hard 16 vs 10 → hit', [10, 6], 10, 'hit'],
    ['hard 12 vs 4 → stand', [10, 2], 4, 'stand'],
    ['hard 11 vs 6 → double', [6, 5], 6, 'double'],
    ['soft 18 vs 9 → hit', [1, 7], 9, 'hit'],
    ['A,A → split', [1, 1], 6, 'split'],
    ['A,A vs A → split', [1, 1], 1, 'split'],
    ['8,8 vs 6 → split', [8, 8], 6, 'split'],
    ['10,10 vs 6 → stand', [10, 10], 6, 'stand'],
    ['10,10 vs A → stand', [10, 10], 1, 'stand'],
    ['hard 12 vs 2 → hit', [10, 2], 2, 'hit'],
    ['hard 13 vs 2 → stand', [10, 3], 2, 'stand'],
    ['hard 9 vs 3 → double', [5, 4], 3, 'double'],
    ['hard 10 vs 10 → hit', [6, 4], 10, 'hit'],
    ['soft 17 vs 3 → double', [1, 6], 3, 'double'],
    ['5,5 vs 6 → double', [5, 5], 6, 'double'],
    ['9,9 vs 7 → stand', [9, 9], 7, 'stand'],
    ['9,9 vs 9 → split', [9, 9], 9, 'split'],
    ['4,4 vs 5 (DAS) → split', [4, 4], 5, 'split'],
  ] as const)('%s', (_name, values, up, action) => {
    expect(best([...values], up)).toBe(action);
  });
  it('late surrender appears where expected', () => {
    const t2 = buildStrategy({ ...rules, lateSurrender: true });
    expect(cellFor(t2, [10, 6], 10, true).cell.ranked[0]).toBe('surrender');
    expect(cellFor(t2, [10, 5], 10, true).cell.ranked[0]).toBe('surrender');
    expect(cellFor(t2, [10, 6], 7, true).cell.ranked[0]).toBe('hit');
  });
  it('16 vs 10 EVs are in the right neighborhood', () => {
    const e = handEVs(rules, 10, 10, 6);
    expect(e.stand).toBeGreaterThan(-0.56);
    expect(e.stand).toBeLessThan(-0.52);
    expect(e.hit).toBeGreaterThan(e.stand);
  });
});

describe('strategy drill', () => {
  const spot = (id: string, seed: number, context: Record<string, unknown> = {}) =>
    blackjackPool.fromId!(id, mulberry32(seed), context);
  /** Your bust chance if you hit, from the shoe minus the cards on the table (engine, 6 decks). */
  const yourBust = (s: ReturnType<typeof spot>, up: number) => {
    const values = s.cards![1].cards.map(cardValue);
    const total = values[0] + values[1];
    return formatPercent(bustIfHit(total, false, DEFAULT_RULES.decks, [...values, up]), 0);
  };

  it('standing on 14 vs 2 is explained by your bust chance; hitting 12 vs 2 is not', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s14 = spot('h14v2', seed);
      expect(s14.best).toBe('stand');
      expect(s14.explain).toContain(`Hitting 14 would bust you about ${yourBust(s14, 2)} of the time`);
      const s12 = spot('h12v2', seed);
      expect(s12.best).toBe('hit');
      expect(s12.explain).not.toMatch(/bust you/);
      expect(s12.explain).not.toContain(yourBust(s12, 2));
    }
    // Without the cards (the strategy chart), the infinite-deck figure: 6 of 13 cards bust 14.
    expect(strategyReason('h', 14, 3, 'stand', 0.37)).toContain(`about ${formatPercent(6 / 13, 0)}`);
  });

  it('a 10 upcard busts about 23% once it has checked for blackjack (the drill is mid-hand)', () => {
    const afterPeek = formatPercent(dealerTable(DEFAULT_RULES.decks, false, true)[10][DBUST], 0);
    const beforePeek = formatPercent(dealerTable(DEFAULT_RULES.decks, false, false)[10][DBUST], 0);
    expect(afterPeek).not.toBe(beforePeek);
    const s = spot('h16v10', 1).explain;
    expect(s).toContain(`busts only about ${afterPeek} once they have checked for blackjack`);
    // No peek (European no-hole-card): the unconditional figure, with no "checked" qualifier.
    const enhc = spot('h16v10', 1, { rules: { dealerPeeks: false } }).explain;
    expect(enhc).toContain(`busts only about ${beforePeek})`);
  });

  it('the hit-or-stand filter offers only Hit and Stand, graded by the better of the two', () => {
    const ids = FILTERS['hard-hs'](DEFAULT_RULES);
    expect(ids).toHaveLength(60);
    const table = buildStrategy(DEFAULT_RULES);
    for (const id of ids) {
      const s = spot(id, 3, { filter: 'hard-hs' });
      expect(
        s.options!.map((o) => o.key),
        id,
      ).toEqual(['hit', 'stand']);
      // At the default table no hard 12–17 is a double, so the graded answer is the chart's.
      const { total, up } = parseSpotId(id);
      expect(s.best, id).toBe(table.hard[total][up].ranked[0]);
      expect(Object.keys(s.ev!).sort()).toEqual(['hit', 'stand']);
    }
    // The same spot in the full drill still offers Double.
    expect(spot('h12v2', 3).options!.map((o) => o.key)).toContain('double');
    // With late surrender, 16 vs 10 surrenders on the chart; this drill grades the better of hit/stand.
    const sur = spot('h16v10', 3, { filter: 'hard-hs', rules: { lateSurrender: true } });
    expect(sur.options!.map((o) => o.key)).toEqual(['hit', 'stand']);
    expect(sur.best).toBe(sur.ev!.hit >= sur.ev!.stand ? 'hit' : 'stand');
  });
});

describe('rules engine', () => {
  const rules: RuleConfig = { ...DEFAULT_RULES, decks: 1, lateSurrender: true };
  const finish = (s: RoundState) => {
    let x = s;
    while (x.phase === 'player') x = applyAction(x, 'stand');
    return settle(playDealer(x));
  };
  it('pays 3:2 naturals and 6:5 when set', () => {
    // P: A, K ; D: 9, 7
    const s = dealRound(rules, stacked('As 9h Kd 7c'), [10]);
    expect(settle(playDealer(s)).hands[0]).toEqual({ seat: 0, net: 15, outcome: 'blackjack' });
    const s65 = dealRound({ ...rules, blackjackPays: 1.2 }, stacked('As 9h Kd 7c'), [10]);
    expect(settle(playDealer(s65)).hands[0].net).toBe(12);
  });
  it('settles a split with a double after split', () => {
    // P: 8 8 ; D: 6 up, T hole. Split: 8+3 (double → +9 = 20), 8+K (18). Dealer 16 draws 7 → 23 bust.
    let s = dealRound(rules, stacked('8s 6h 8d Tc 3c Kh 9d 7s'), [10]);
    expect(legalActions(s)).toContain('split');
    s = applyAction(s, 'split');
    expect(s.hands).toHaveLength(2);
    expect(legalActions(s)).toContain('double');
    s = applyAction(s, 'double');
    s = applyAction(s, 'stand');
    const r = settle(playDealer(s));
    expect(r.hands.map((h) => h.net)).toEqual([20, 10]);
  });
  it('21 after splitting is not a blackjack', () => {
    let s = dealRound(rules, stacked('As 9h Ad 7c Kc 5h 9s'), [10]);
    s = applyAction(s, 'split');
    // split aces get one card each and are done
    expect(s.phase).toBe('dealer');
    const r = settle(playDealer(s));
    expect(r.hands[0]).toMatchObject({ net: 10, outcome: 'win' }); // 21 vs dealer 9+7+9=25 bust
  });
  it('late surrender returns half the bet', () => {
    let s = dealRound(rules, stacked('Ts 9h 6d Kc'), [10]);
    s = applyAction(s, 'surrender');
    expect(settle(playDealer(s)).hands[0]).toEqual({ seat: 0, net: -5, outcome: 'surrender' });
  });
  it('dealer peeks: a dealer natural ends the round, insurance pays 2:1', () => {
    let s = dealRound(rules, stacked('Ts As 9d Kc'), [10]);
    expect(s.phase).toBe('insurance');
    s = takeInsurance(s, [5]);
    expect(s.phase).toBe('settled');
    const r = settle(s);
    expect(r.hands[0].net).toBe(-10);
    expect(r.insurance[0]).toBe(10);
  });
  it('bust loses even if the dealer busts later', () => {
    let s = dealRound(rules, stacked('Ts 6h 6d Tc 9c 8d'), [10]);
    s = applyAction(s, 'hit'); // 16 + 9 = 25 bust
    const r = finish(s);
    expect(r.hands[0]).toMatchObject({ net: -10, outcome: 'bust' });
  });
  it('dealer hits soft 17 only under H17', () => {
    const s17 = dealRound(rules, stacked('Ts As Td 6c 5h'), [10]);
    expect(finish(takeInsurance(s17, [0])).hands[0].outcome).toBe('win'); // 20 vs soft 17 stands
    const h17 = dealRound({ ...rules, dealerHitsSoft17: true }, stacked('Ts As Td 6c 4h'), [10]);
    expect(finish(takeInsurance(h17, [0])).hands[0].outcome).toBe('lose'); // H17: soft 17 hits, + 4 = 21 beats 20
  });
  it('handles three seats', () => {
    const s = dealRound(rules, stacked('Ts 9s 8s 7h Ts 9d 8d 7c'), [10, 20, 30]);
    expect(s.hands).toHaveLength(3);
    expect(s.dealer).toHaveLength(2);
  });
});

describe('simulated house edge', () => {
  it('6D S17 DAS no surrender: CI overlaps 0.4–0.5%', () => {
    const rules: RuleConfig = {
      ...DEFAULT_RULES,
      decks: 6,
      dealerHitsSoft17: false,
      doubleAfterSplit: true,
      lateSurrender: false,
    };
    const r = simulate({ trial: blackjackTrialFactory(rules), n: 2_000_000, seed: 1 });
    const ci = meanValue(r);
    const edge = { low: -ci.high, high: -ci.low };
    expect(edge.low).toBeLessThanOrEqual(0.005);
    expect(edge.high).toBeGreaterThanOrEqual(0.004);
  });
});
