/** Craps Intermediate and Advanced levels: EV losses in the data match the engine; tiers and tables. */
import { describe, expect, it } from 'vitest';
import { fracToNumber as f, type Fraction } from '../../src/core/combinatorics';
import { getLevel, getWorld, tierLevels } from '../../src/features/campaign/levels';
import { DRILL_POOLS } from '../../src/features/trainer/pools';
import { big6EV, fieldEV, passEV, placeEV } from '../../src/games/craps/engine';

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
});

describe('craps tiers', () => {
  const world = getWorld('craps')!;
  it('Intermediate is cr-07…cr-13, hanging off the Beginner boss and ending in its own', () => {
    expect(tierLevels(world, 'intermediate').map((l) => l.id)).toEqual(
      ['07', '08', '09', '10', '11', '12', '13'].map((n) => `cr-${n}`),
    );
    expect(getLevel('cr-07')!.unlock.requires).toEqual(['cr-06']);
    expect(getLevel('cr-13')!.unlock.minTierStars).toBe(12);
    expect(world.tierBadges?.intermediate?.id).toBe('badge-craps-intermediate');
  });
  it('the drill draws from craps-bets', () => {
    expect(getLevel('cr-07')!.setup.spotFilter).toEqual({ pool: 'craps-bets' });
    expect(DRILL_POOLS['craps-bets'].ids!().length).toBeGreaterThan(0);
  });
  it('the checkpoint offers the classic bets with 3-4-5× odds', () => {
    expect(getLevel('cr-13')!.setup.table).toEqual({ minBet: 5, odds: '345' });
  });
});
