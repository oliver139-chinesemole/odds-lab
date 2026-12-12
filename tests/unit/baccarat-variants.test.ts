/**
 * Baccarat engine additions for the Intermediate and Advanced levels: exact enumeration of any
 * shoe composition by final totals and card counts, rule variants (commission, EZ, Super 6), side
 * bets (Dragon 7, Panda 8), effect of removal, session swings and the scoreboard-follow simulation.
 */
import { describe, expect, it } from 'vitest';
import type { Card, Rank } from '../../src/core/cards';
import { simulateBankroll } from '../../src/features/bankroll-sim/simulateBankroll';
import { dealRound } from '../../src/games/baccarat/engine';
import {
  BET_RULES,
  bankerRule,
  betMoments,
  effectOfRemoval,
  enumerateBaccarat,
  enumerateHands,
  evAfterRemoving,
  followTheShoeEdge,
  pAheadAfter,
  priceBet,
  shoeComposition,
  type HandResult,
} from '../../src/games/baccarat/probability';
import { nextAfterWinner } from '../../src/games/baccarat/streaks';

const pct4 = (x: number) => Math.round(x * 1e6) / 1e4;
const key = (h: HandResult) => `${h.player}-${h.banker}-${h.playerCards}-${h.bankerCards}`;

describe('enumerateHands: any shoe, by final totals and card counts', () => {
  it('reproduces the 8-deck outcome counts exactly', () => {
    const t = enumerateHands(shoeComposition(8));
    const ex = enumerateBaccarat(8);
    expect(t.total).toBe(ex.total);
    const sum = (f: (h: HandResult) => boolean) => t.cells.filter(f).reduce((s, c) => s + c.weight, 0);
    expect(sum((h) => h.player > h.banker)).toBe(ex.counts.player);
    expect(sum((h) => h.banker > h.player)).toBe(ex.counts.banker);
    expect(sum((h) => h.banker === h.player)).toBe(ex.counts.tie);
    expect(t.cells.every((c) => Number.isSafeInteger(c.weight) && c.weight > 0)).toBe(true);
  });

  it('matches a brute force over every ordering of a tiny 9-card shoe', () => {
    // Point values of the 9 cards (0 = a ten or face). Two tens make the weights carry a multiplicity.
    const values = [0, 0, 1, 3, 4, 5, 6, 7, 9];
    const comp = new Array<number>(10).fill(0);
    for (const v of values) comp[v]++;
    const card = (v: number): Card => ({ rank: (v === 0 ? 10 : v === 1 ? 14 : v) as Rank, suit: 'S' });
    // Heap's algorithm over all 9! orderings; each ordering deals one round from its top.
    const counts = new Map<string, number>();
    const a = values.slice();
    const c = new Array<number>(a.length).fill(0);
    const visit = () => {
      let i = 0;
      const r = dealRound(() => card(a[i++]));
      const k = key({
        player: r.playerTotal,
        banker: r.bankerTotal,
        playerCards: r.player.length as 2 | 3,
        bankerCards: r.banker.length as 2 | 3,
      });
      counts.set(k, (counts.get(k) ?? 0) + 1);
    };
    visit();
    let i = 0;
    while (i < a.length) {
      if (c[i] < i) {
        const j = i % 2 === 0 ? 0 : c[i];
        [a[j], a[i]] = [a[i], a[j]];
        visit();
        c[i]++;
        i = 0;
      } else {
        c[i] = 0;
        i++;
      }
    }
    const t = enumerateHands(comp);
    // 9! orderings; the enumeration's denominator is 9·8·7·6·5·4 = 9!/3!.
    expect(t.total * 6).toBe(362880);
    expect(t.cells.length).toBe(counts.size);
    for (const cell of t.cells) expect(counts.get(key(cell)), key(cell)).toBe(cell.weight * 6);
  });

  it('refuses shoes whose weights would not stay exact', () => {
    expect(() => enumerateHands(shoeComposition(9))).toThrow();
  });
});

describe('priceBet: commission, EZ, Super 6 and the side bets', () => {
  const ex = enumerateBaccarat(8);
  const t = enumerateHands(shoeComposition(8));
  const p = (f: (h: HandResult) => boolean) => t.cells.filter(f).reduce((s, c) => s + c.weight, 0) / t.total;
  const bankerWins = (h: HandResult) => h.banker > h.player;
  const playerWins = (h: HandResult) => h.player > h.banker;
  const b7 = p((h) => bankerWins(h) && h.banker === 7 && h.bankerCards === 3);
  const b6 = p((h) => bankerWins(h) && h.banker === 6);
  const p8 = p((h) => playerWins(h) && h.player === 8 && h.playerCards === 3);

  it('the standard bets match enumerateBaccarat', () => {
    expect(priceBet(BET_RULES.banker).ev).toBeCloseTo(ex.ev.banker, 14);
    expect(priceBet(BET_RULES.player).ev).toBeCloseTo(ex.ev.player, 14);
    expect(priceBet(BET_RULES.tie).ev).toBeCloseTo(ex.ev.tie, 14);
    expect(priceBet(bankerRule(0.05)).ev).toBeCloseTo(ex.ev.banker, 14);
    expect(priceBet(BET_RULES.banker).pWin).toBeCloseTo(ex.probs.banker, 14);
  });

  it('commission: EV = (1 − c)·P(Banker) − P(Player); a fair commission is 1 − P(Player)/P(Banker)', () => {
    for (const c of [0, 0.04, 0.05]) {
      expect(priceBet(bankerRule(c)).ev).toBeCloseTo((1 - c) * ex.probs.banker - ex.probs.player, 14);
    }
    // No commission: Banker's EV is exactly the Player bet's house edge.
    expect(priceBet(bankerRule(0)).ev).toBeCloseTo(ex.houseEdge.player, 14);
    expect(priceBet(bankerRule(1 - ex.probs.player / ex.probs.banker)).ev).toBeCloseTo(0, 14);
  });

  it('EZ Banker: even money, but a Banker win with a three-card 7 pushes', () => {
    expect(priceBet(BET_RULES.ezBanker).ev).toBeCloseTo(ex.probs.banker - b7 - ex.probs.player, 14);
  });

  it('Super 6 Banker: even money, but a winning Banker 6 pays 1 to 2', () => {
    expect(priceBet(BET_RULES.super6Banker).ev).toBeCloseTo(ex.probs.banker - 0.5 * b6 - ex.probs.player, 14);
  });

  it('Dragon 7 (40:1) and Panda 8 (25:1) are priced from their own winning hands', () => {
    const d7 = priceBet(BET_RULES.dragon7);
    expect(d7.pWin).toBeCloseTo(b7, 14);
    expect(d7.ev).toBeCloseTo(41 * b7 - 1, 14);
    const p8bet = priceBet(BET_RULES.panda8);
    expect(p8bet.pWin).toBeCloseTo(p8, 14);
    expect(p8bet.ev).toBeCloseTo(26 * p8 - 1, 14);
    for (const r of [d7, p8bet]) expect(r.outcomes.reduce((s, o) => s + o.p, 0)).toBeCloseTo(1, 14);
  });

  it('agrees with published 8-deck house edges (to 2 decimals)', () => {
    // Reference values from published analyses; the site shows only the engine's numbers.
    expect(pct4(priceBet(BET_RULES.ezBanker).houseEdge)).toBeCloseTo(1.02, 2);
    expect(pct4(priceBet(BET_RULES.super6Banker).houseEdge)).toBeCloseTo(1.46, 2);
    expect(pct4(priceBet(BET_RULES.dragon7).houseEdge)).toBeCloseTo(7.61, 2);
    expect(pct4(priceBet(BET_RULES.panda8).houseEdge)).toBeCloseTo(10.19, 2);
  });
});

describe('effect of removal (exact enumeration on a shoe with cards taken out)', () => {
  it('removing a full deck from 8 decks gives the 7-deck values', () => {
    const deck = { 0: 16, 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4, 8: 4, 9: 4 };
    expect(evAfterRemoving(BET_RULES.banker, deck, 8)).toBeCloseTo(enumerateBaccarat(7).ev.banker, 14);
    expect(evAfterRemoving(BET_RULES.tie, deck, 8)).toBeCloseTo(enumerateBaccarat(7).ev.tie, 14);
  });

  it('one card changes the Banker and Player bets by a hundredth of a percent at most', () => {
    const b = effectOfRemoval(BET_RULES.banker);
    const pl = effectOfRemoval(BET_RULES.player);
    expect(b).toHaveLength(10);
    expect(b[4]).toBeCloseTo(evAfterRemoving(BET_RULES.banker, { 4: 1 }) - priceBet(BET_RULES.banker).ev, 15);
    expect(Math.max(...b.map(Math.abs))).toBeLessThan(0.0002);
    // A card that helps Banker hurts Player by about as much: they draw from the same cards.
    for (let v = 0; v < 10; v++) expect(Math.sign(b[v])).toBe(-Math.sign(pl[v]));
    // Dragon 7 reacts far more strongly to the same cards.
    const d7 = effectOfRemoval(BET_RULES.dragon7);
    expect(Math.max(...d7.map(Math.abs))).toBeGreaterThan(20 * Math.max(...b.map(Math.abs)));
  });
});

describe('session swings', () => {
  const ex = enumerateBaccarat(8);
  const banker = priceBet(BET_RULES.banker).outcomes;

  it('betMoments gives the mean and standard deviation of one bet', () => {
    const m = betMoments(banker);
    expect(m.mean).toBeCloseTo(ex.ev.banker, 14);
    const m2 = 0.95 ** 2 * ex.probs.banker + ex.probs.player;
    expect(m.sd).toBeCloseTo(Math.sqrt(m2 - ex.ev.banker ** 2), 14);
  });

  it('pAheadAfter is exact for small sessions', () => {
    const { banker: pB, tie: pT } = ex.probs;
    expect(pAheadAfter(banker, 1)).toBeCloseTo(pB, 14);
    // Two hands: win–win, or a win and a tie (a win and a loss nets −0.05).
    expect(pAheadAfter(banker, 2)).toBeCloseTo(pB * pB + 2 * pB * pT, 14);
    expect(pAheadAfter(banker, 0)).toBe(0);
  });

  it('pAheadAfter agrees with the bankroll simulator (seeded, 95% CI)', () => {
    const exact = pAheadAfter(banker, 100);
    const sim = simulateBankroll({
      outcomes: banker,
      bet: 1,
      rounds: 100,
      paths: 20_000,
      start: 1000,
      seed: 7,
    });
    const hw = 1.96 * Math.sqrt((exact * (1 - exact)) / 20_000);
    expect(Math.abs(sim.pAhead - exact)).toBeLessThan(hw);
  });
});

describe('following the shoe', () => {
  const ex = enumerateBaccarat(8);

  it('its edge is the mix of the Banker and Player edges, weighted by how often each won last', () => {
    const wB = ex.probs.banker / (ex.probs.banker + ex.probs.player);
    expect(followTheShoeEdge()).toBeCloseTo(wB * ex.houseEdge.banker + (1 - wB) * ex.houseEdge.player, 14);
    expect(followTheShoeEdge()).toBeGreaterThan(ex.houseEdge.banker);
    expect(followTheShoeEdge()).toBeLessThan(ex.houseEdge.player);
  });

  it('in dealt shoes, the hand after a Banker or a Player win goes Banker as often as any hand', () => {
    const s = nextAfterWinner({ shoes: 2000, seed: 3 });
    expect(s.shoes).toBe(2000);
    for (const after of [s.afterBanker, s.afterPlayer]) {
      const n = after.B + after.P + after.T;
      expect(n).toBeGreaterThan(50_000);
      const p = after.B / n;
      const hw = 1.96 * Math.sqrt((p * (1 - p)) / n);
      expect(Math.abs(p - ex.probs.banker)).toBeLessThan(hw * 1.5);
    }
    // Deterministic for a seed.
    expect(nextAfterWinner({ shoes: 50, seed: 3 })).toEqual(nextAfterWinner({ shoes: 50, seed: 3 }));
  });
});
