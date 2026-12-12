/** Craps Intermediate and Advanced levels: EV losses in the data match the engine; tiers and tables. */
import { describe, expect, it } from 'vitest';
import { fracToNumber as f, type Fraction } from '../../src/core/combinatorics';
import { getLevel, getWorld, tierLevels } from '../../src/features/campaign/levels';
import { DRILL_POOLS } from '../../src/features/trainer/pools';
import {
  big6EV,
  buyEV,
  dontPassEV,
  edgePerRoll,
  fieldEV,
  hardwayEV,
  ironCross,
  lineOnPointEV,
  passDecisionRolls,
  passEV,
  placeEV,
} from '../../src/games/craps/engine';

const edge = (ev: Fraction) => -f(ev);
const passEdge = edge(passEV());
const opt = (levelId: string, spot: string, label: string) => {
  const step = getLevel(levelId)!.setup.steps!.find((s) => s.kind === 'choice' && s.spot === spot);
  if (step?.kind !== 'choice') throw new Error(`${levelId}/${spot} missing`);
  const o = step.options.find((x) => x.label.startsWith(label));
  if (!o) throw new Error(`${levelId}/${spot}/${label} missing`);
  return o.evLoss;
};

describe('craps level EV losses match the engine (per unit of the bet in question)', () => {
  it('Intermediate', () => {
    // 60 flat instead of 10 flat + odds: 50 more units carry the pass edge (per 10-chip line bet).
    expect(opt('cr-09', 'flat-vs-odds', '60 on')).toBeCloseTo(5 * passEdge, 3);
    expect(opt('cr-10', 'field-call', 'The field')).toBeCloseTo(edge(fieldEV(2)) - passEdge, 3);
    expect(opt('cr-10', 'field-3to1', 'Either')).toBeCloseTo(edge(fieldEV(2)) - edge(fieldEV(3)), 3);
    expect(opt('cr-10', 'big8', 'Big 8')).toBeCloseTo(edge(big6EV()) - edge(placeEV(8)), 3);
  });
  it('Advanced', () => {
    expect(opt('cr-14', 'take-down', 'Take it down')).toBeCloseTo(f(lineOnPointEV(4, 'dont')), 3);
    expect(opt('cr-15', 'lay-or-raise', '70 on')).toBeCloseTo(6 * edge(dontPassEV()), 3);
    expect(opt('cr-16', 'buy-or-place-10', 'Place')).toBeCloseTo(
      edge(placeEV(10)) - edge(buyEV(10, 'onWin')),
      3,
    );
    const ic = ironCross();
    const crossPerRollPerChip = -f(ic.evPerRoll) / ic.staked;
    const passPerRoll = -f(edgePerRoll(passEV(), passDecisionRolls()));
    expect(opt('cr-17', 'iron-cross-or-line', 'Play')).toBeCloseTo(crossPerRollPerChip - passPerRoll, 3);
    expect(opt('cr-19', 'press-it', 'Press')).toBeCloseTo(edge(placeEV(6)), 3);
    expect(opt('cr-19', 'hot-hardway', 'Bet')).toBeCloseTo(edge(hardwayEV(8)) - passEdge, 3);
    expect(opt('cr-19', 'cold-table', 'Double')).toBeCloseTo(edge(dontPassEV()), 3);
  });
});

describe('craps tiers', () => {
  const world = getWorld('craps')!;
  it('Intermediate is cr-07…cr-13 and Advanced is cr-14…cr-20, each ending in its boss', () => {
    expect(tierLevels(world, 'intermediate').map((l) => l.id)).toEqual(
      ['07', '08', '09', '10', '11', '12', '13'].map((n) => `cr-${n}`),
    );
    expect(tierLevels(world, 'advanced').map((l) => l.id)).toEqual(
      ['14', '15', '16', '17', '18', '19', '20'].map((n) => `cr-${n}`),
    );
    expect(getLevel('cr-07')!.unlock.requires).toEqual(['cr-06']);
    expect(getLevel('cr-14')!.unlock.requires).toEqual(['cr-13']);
    expect(getLevel('cr-13')!.unlock.minTierStars).toBe(12);
    expect(getLevel('cr-20')!.unlock.minTierStars).toBe(12);
    expect(world.tierBadges?.intermediate?.id).toBe('badge-craps-intermediate');
    expect(world.tierBadges?.advanced?.id).toBe('badge-craps-advanced');
  });
  it('the drills draw from craps-bets: the original list, then the price list', () => {
    const pool = DRILL_POOLS['craps-bets'];
    expect(getLevel('cr-07')!.setup.spotFilter).toEqual({ pool: 'craps-bets' });
    expect(getLevel('cr-18')!.setup.spotFilter).toEqual({ pool: 'craps-bets', filter: 'price-list' });
    expect(pool.ids!('price-list').length).toBeGreaterThan(0);
  });
  it('the checkpoint offers the classic bets with 3-4-5× odds; the final opens every bet', () => {
    expect(getLevel('cr-13')!.setup.table).toEqual({ minBet: 5, odds: '345' });
    expect(getLevel('cr-20')!.setup.table).toEqual({ minBet: 5, bets: 'full', odds: '345' });
  });
});
