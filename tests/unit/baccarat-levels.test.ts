/**
 * Baccarat Intermediate and Advanced levels: the EV losses in choice data, the numeric answers,
 * and the plain integers in the text (which the content audit doesn't scan) all match the engine.
 */
import { describe, expect, it } from 'vitest';
import { getLevel, getWorld, tierLevels } from '../../src/features/campaign/levels';
import type { LevelStep } from '../../src/features/campaign/types';
import {
  BET_RULES,
  bankerRule,
  betMoments,
  effectOfRemoval,
  enumerateBaccarat,
  evAfterRemoving,
  followTheShoeEdge,
  priceBet,
} from '../../src/games/baccarat/probability';
import { Z95 } from '../../src/core/stats';

const ex = enumerateBaccarat(8);
const edge = (k: keyof typeof BET_RULES) => priceBet(BET_RULES[k]).houseEdge;
const edge4 = priceBet(bankerRule(0.04)).houseEdge;

const steps = (id: string): LevelStep[] => getLevel(id)!.setup.steps!;
const textOf = (id: string) => JSON.stringify(getLevel(id)!.setup.steps);
function option(id: string, spot: string, label: string) {
  const step = steps(id).find((s) => s.kind === 'choice' && s.spot === spot);
  if (step?.kind !== 'choice') throw new Error(`${id}/${spot} missing`);
  const o = step.options.find((x) => x.label.startsWith(label));
  if (!o) throw new Error(`${id}/${spot}/${label} missing`);
  return o;
}
function numeric(id: string, prompt: string) {
  const step = steps(id).find((s) => s.kind === 'question' && s.q.prompt.includes(prompt));
  if (step?.kind !== 'question' || step.q.kind !== 'numeric') throw new Error(`${id}: ${prompt}`);
  return step.q;
}
const accepts = (q: { answer: number; tolerance: number }, x: number) =>
  Math.abs(x - q.answer) <= q.tolerance;

describe('choice EV losses match the engine (units per unit bet)', () => {
  it('bac-04 top-up: Tie after two ties', () => {
    expect(option('bac-04', 'tie-streak', 'Tie').evLoss).toBeCloseTo(ex.ev.banker - ex.ev.tie, 3);
    const graded = steps('bac-04').filter((s) => s.kind === 'question' || s.kind === 'choice');
    expect(graded).toHaveLength(5);
    expect(numeric('bac-04', 'how many more chips').answer).toBeCloseTo(
      1000 * (ex.houseEdge.player - ex.houseEdge.banker),
      2,
    );
  });
  it('bac-09: a 4% commission table', () => {
    expect(option('bac-09', 'commission-4', 'Player').evLoss).toBeCloseTo(ex.houseEdge.player - edge4, 4);
    expect(option('bac-09', 'commission-4', 'Tie').evLoss).toBeCloseTo(ex.houseEdge.tie - edge4, 4);
  });
  it('bac-12: EZ and Super 6', () => {
    expect(option('bac-12', 'ez-main', 'Player').evLoss).toBeCloseTo(
      ex.houseEdge.player - edge('ezBanker'),
      4,
    );
    expect(option('bac-12', 'ez-main', 'Tie').evLoss).toBeCloseTo(ex.houseEdge.tie - edge('ezBanker'), 4);
    expect(option('bac-12', 'super6-main', 'Banker').evLoss).toBeCloseTo(
      edge('super6Banker') - ex.houseEdge.player,
      4,
    );
    expect(option('bac-12', 'super6-main', 'Tie').evLoss).toBeCloseTo(
      ex.houseEdge.tie - ex.houseEdge.player,
      4,
    );
    // Super 6 is the one table where Player is the cheaper main bet.
    expect(edge('super6Banker')).toBeGreaterThan(ex.houseEdge.player);
  });
  it('bac-13: declining a side bet saves its whole edge', () => {
    expect(option('bac-13', 'dragon7', 'Yes').evLoss).toBeCloseTo(edge('dragon7'), 4);
    expect(option('bac-13', 'panda8', 'Yes').evLoss).toBeCloseTo(edge('panda8'), 4);
    expect(option('bac-13', 'pair-due', 'Yes').evLoss).toBeCloseTo(ex.houseEdge.playerPair, 4);
  });
  it('bac-15: pressing, following and Tie', () => {
    expect(option('bac-15', 'press', 'Yes').evLoss).toBeCloseTo(ex.houseEdge.banker, 4);
    expect(option('bac-15', 'plan', 'Follow').evLoss).toBeCloseTo(
      followTheShoeEdge() - ex.houseEdge.banker,
      4,
    );
    expect(option('bac-15', 'plan', 'Bet Tie').evLoss).toBeCloseTo(ex.houseEdge.tie - ex.houseEdge.banker, 3);
  });
});

describe('numeric answers match the engine, and the tolerance rejects the near-miss', () => {
  it('bac-09', () => {
    expect(numeric('bac-09', 'House edge').answer).toBeCloseTo(100 * ex.houseEdge.banker, 2);
    const q = numeric('bac-09', 'At the 4% table');
    expect(q.answer).toBeCloseTo(1000 * edge4, 2);
    expect(accepts(q, 1000 * ex.houseEdge.banker)).toBe(false);
  });
  it('bac-10', () => {
    expect(numeric('bac-10', '100 Banker bets').answer).toBeCloseTo(1000 * ex.houseEdge.banker, 2);
  });
  it('bac-12', () => {
    const q = numeric('bac-12', 'chips at Super 6');
    expect(q.answer).toBeCloseTo(1000 * edge('super6Banker'), 2);
    expect(accepts(q, 1000 * ex.houseEdge.banker)).toBe(false);
  });
  it('bac-13', () => {
    const q = numeric('bac-13', 'Dragon 7');
    expect(q.answer).toBeCloseTo(400 * edge('dragon7'), 2);
  });
  it('bac-15', () => {
    const q = numeric('bac-15', 'follow the shoe');
    expect(q.answer).toBeCloseTo(800 * followTheShoeEdge(), 2);
    expect(accepts(q, 800 * ex.houseEdge.banker)).toBe(false);
  });
});

describe('plain integers in the text (not scanned by the content audit)', () => {
  const sd = betMoments(priceBet(BET_RULES.banker).outcomes).sd;
  it('bac-10: SD ≈ 88 × the edge; 93 chips; the 95% range −192 to +171; +150 is inside it', () => {
    expect(Math.round(sd / ex.houseEdge.banker)).toBe(88);
    expect(Math.round(10 * Math.sqrt(100) * sd)).toBe(93);
    const mean = -1000 * ex.houseEdge.banker;
    expect(Math.round(mean - Z95 * 100 * sd)).toBe(-192);
    expect(Math.round(mean + Z95 * 100 * sd)).toBe(171);
    expect(150).toBeLessThan(mean + Z95 * 100 * sd);
    expect(textOf('bac-10')).toContain('−192 and +171');
  });
  it('bac-13: the cheapest side bet costs about 7 times Banker', () => {
    expect(Math.round(edge('dragon7') / ex.houseEdge.banker)).toBe(7);
    // …and it really is the cheapest of the menu.
    expect(edge('dragon7')).toBeLessThan(Math.min(edge('panda8'), ex.houseEdge.playerPair, ex.houseEdge.tie));
  });
  it('bac-14: one 8 moves Dragon 7 about 46 times as much as any card moves Banker', () => {
    const b = effectOfRemoval(BET_RULES.banker).map(Math.abs);
    const d7 = effectOfRemoval(BET_RULES.dragon7);
    expect(Math.round(d7[8] / Math.max(...b))).toBe(46);
    // A 4 is the card whose removal helps Banker most.
    expect(effectOfRemoval(BET_RULES.banker).indexOf(Math.max(...effectOfRemoval(BET_RULES.banker)))).toBe(4);
  });
  it('bac-14: Dragon 7 turns positive after the 14th eight leaves (and not before)', () => {
    expect(evAfterRemoving(BET_RULES.dragon7, { 8: 13 })).toBeLessThan(0);
    expect(evAfterRemoving(BET_RULES.dragon7, { 8: 14 })).toBeGreaterThan(0);
    // With every 4 gone, Banker is still a losing bet but beats Player.
    expect(evAfterRemoving(BET_RULES.banker, { 4: 32 })).toBeLessThan(0);
    expect(evAfterRemoving(BET_RULES.banker, { 4: 32 })).toBeGreaterThan(
      evAfterRemoving(BET_RULES.player, { 4: 32 }),
    );
  });
});

describe('baccarat tiers', () => {
  const w = getWorld('baccarat')!;
  it('Intermediate bac-07…bac-11 and Advanced bac-12…bac-16, each ending in its boss', () => {
    expect(tierLevels(w, 'intermediate').map((l) => l.id)).toEqual([
      'bac-07',
      'bac-08',
      'bac-09',
      'bac-10',
      'bac-11',
    ]);
    expect(tierLevels(w, 'advanced').map((l) => l.id)).toEqual([
      'bac-12',
      'bac-13',
      'bac-14',
      'bac-15',
      'bac-16',
    ]);
    expect(getLevel('bac-07')!.unlock.requires).toEqual(['bac-06']);
    expect(getLevel('bac-12')!.unlock.requires).toEqual(['bac-11']);
    expect(getLevel('bac-11')!.unlock.minTierStars).toBe(8);
    expect(getLevel('bac-16')!.unlock.minTierStars).toBe(8);
    expect(w.tierBadges?.intermediate?.id).toBe('badge-baccarat-intermediate');
    expect(w.tierBadges?.advanced?.id).toBe('badge-baccarat-advanced');
  });
  it('the bosses: no overlay, side bets on the felt, a loss limit, events inside the session', () => {
    for (const id of ['bac-11', 'bac-16']) {
      const s = getLevel(id)!.setup;
      expect(s.overlay).toBe(false);
      expect(s.table?.sideBets).toBe(true);
      expect(s.bankroll?.lossLimit).toBeGreaterThan(0);
      const at = (s.events ?? []).map((e) => e.at);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(Math.max(...at)).toBeLessThan(s.rounds!);
    }
    expect(getLevel('bac-16')!.objectives.bonus).toContainEqual({ kind: 'mistakeCostAtMost', value: 0 });
  });
});
