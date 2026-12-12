/**
 * Campaign tiers (review Part C, Phase 1): minTierStars, tier badges, the Beginner-only world badge,
 * tier-by-tier "Continue", and ranks that never drop when tiers are added. Uses a fixture world put
 * first in WORLD_META (this file's own module copy; vitest isolates test files).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import {
  badgeById,
  earnedBadges,
  isUnlocked,
  lockReason,
  nextLevel,
  tierOf,
  tierStars,
  WORLD_META,
} from '../../src/features/campaign/levels';
import type { LevelDef, Tier, WorldDef, WorldId } from '../../src/features/campaign/types';
import { rankOf } from '../../src/design/worlds';
import { EMPTY_PROGRESS, type ProgressState, type Stars } from '../../src/store/appStore';

const W = 'tier-test' as WorldId;
const lv = (
  id: string,
  type: LevelDef['type'],
  tier: Tier | undefined,
  unlock: LevelDef['unlock'],
): LevelDef => ({
  id,
  world: W,
  title: id.toUpperCase(),
  type,
  ...(tier ? { tier } : {}),
  coach: { intro: ['hi'], outro: ['bye'] },
  setup: { game: 'basics', steps: [] },
  objectives: { complete: [], accuracy: [], bonus: [] },
  unlock,
});

const FIXTURE: WorldDef = {
  id: W,
  title: 'Tier test',
  subtitle: '',
  badge: { id: 'badge-t', name: 'World badge', description: '', rule: 'all3Star' },
  tierBadges: {
    intermediate: { id: 'badge-t-int', name: 'Tier test: Intermediate', description: '' },
    advanced: { id: 'badge-t-adv', name: 'Tier test: Advanced', description: '' },
  },
  levels: [
    lv('t-b1', 'lesson', undefined, { requires: [] }),
    lv('t-b2', 'boss', undefined, { requires: ['t-b1'], minWorldStars: 2 }),
    lv('t-i1', 'lesson', 'intermediate', { requires: ['t-b2'] }),
    lv('t-i2', 'drill', 'intermediate', { requires: ['t-i1'] }),
    lv('t-i3', 'boss', 'intermediate', { requires: ['t-i2'], minTierStars: 5 }),
    lv('t-a1', 'lesson', 'advanced', { requires: ['t-i3'] }),
    lv('t-a2', 'boss', 'advanced', { requires: ['t-a1'], minTierStars: 2 }),
  ],
};

const withStars = (stars: Record<string, Stars>): ProgressState => ({
  ...EMPTY_PROGRESS,
  campaign: {
    ...EMPTY_PROGRESS.campaign,
    levels: Object.fromEntries(
      Object.entries(stars).map(([id, s]) => [
        id,
        { stars: s, bestAccuracy: 1, completions: 1, lastPlayed: 0 },
      ]),
    ),
  },
});
const level = (id: string) => FIXTURE.levels.find((l) => l.id === id)!;

beforeAll(() => {
  WORLD_META.unshift(FIXTURE); // the rules read the metadata
});

describe('tiers', () => {
  it('a level without a tier is Beginner', () => {
    expect(tierOf(level('t-b1'))).toBe('beginner');
    expect(tierOf(level('t-i1'))).toBe('intermediate');
  });

  it('tierStars counts only that tier', () => {
    const p = withStars({ 't-b1': 3, 't-b2': 3, 't-i1': 2, 't-a1': 1 });
    expect(tierStars(p, W, 'beginner')).toBe(6);
    expect(tierStars(p, W, 'intermediate')).toBe(2);
    expect(tierStars(p, FIXTURE, 'advanced')).toBe(1);
  });

  it('minTierStars ignores stars from other tiers', () => {
    const boss = level('t-i3');
    const short = withStars({ 't-b1': 3, 't-b2': 3, 't-i1': 2, 't-i2': 2 }); // 4 Intermediate stars
    expect(isUnlocked(boss, short)).toBe(false);
    expect(lockReason(boss, short)).toBe('Needs 5 stars in this world’s Intermediate levels (you have 4).');
    const enough = withStars({ 't-b1': 1, 't-b2': 1, 't-i1': 3, 't-i2': 2 });
    expect(isUnlocked(boss, enough)).toBe(true);
    expect(lockReason(boss, enough)).toBeNull();
  });

  it('requires still comes first in the lock reason', () => {
    expect(lockReason(level('t-i3'), withStars({}))).toBe('Finish “T-I2” first.');
  });
});

describe('badges', () => {
  it('the world badge counts Beginner levels only, so new tiers never take it away', () => {
    const p = withStars({ 't-b1': 3, 't-b2': 3 });
    expect(earnedBadges(p)).toContain('badge-t');
    expect(earnedBadges(p)).not.toContain('badge-t-int');
  });

  it('a tier badge needs every level of the tier cleared (★ or better)', () => {
    const almost = withStars({ 't-b1': 1, 't-b2': 1, 't-i1': 1, 't-i2': 3 });
    expect(earnedBadges(almost)).not.toContain('badge-t-int');
    const done = withStars({ 't-b1': 1, 't-b2': 1, 't-i1': 1, 't-i2': 1, 't-i3': 1 });
    expect(earnedBadges(done)).toContain('badge-t-int');
    expect(earnedBadges(done)).not.toContain('badge-t'); // world badge still needs ★★★ on Beginner
    expect(earnedBadges(done)).not.toContain('badge-t-adv');
  });

  it('badgeById finds tier badges', () => {
    expect(badgeById('badge-t-adv')?.name).toBe('Tier test: Advanced');
    expect(badgeById('badge-t')?.name).toBe('World badge');
  });
});

describe('Continue campaign goes tier by tier', () => {
  it('a Beginner level in a later world comes before an Intermediate level in an earlier one', () => {
    // The fixture is the first world; its Intermediate tier is open, but Basics (Beginner) is not done.
    const p = withStars({ 't-b1': 1, 't-b2': 1 });
    expect(isUnlocked(level('t-i1'), p)).toBe(true);
    expect(nextLevel(p)?.id).toBe('basics-01');
  });

  it('once every Beginner level is done, Intermediate is next', () => {
    const beginner = Object.fromEntries(
      WORLD_META.flatMap((w) =>
        w.levels.filter((l) => tierOf(l) === 'beginner').map((l) => [l.id, 1 as Stars]),
      ),
    );
    expect(nextLevel(withStars(beginner))?.id).toBe('t-i1');
  });
});

describe('ranks never drop when tiers are added', () => {
  it('thresholds come from Beginner stars; Intermediate stars still count toward them', () => {
    const beginnerMax = WORLD_META.reduce((s, w) => s + w.levels.filter((l) => !l.tier).length * 3, 0);
    const sharpAt = Math.ceil(0.35 * beginnerMax);
    // Exactly the Sharp threshold, made of Beginner stars only (spread over real levels).
    const ids = WORLD_META.flatMap((w) => w.levels.filter((l) => !l.tier).map((l) => l.id));
    const stars: Record<string, Stars> = {};
    let left = sharpAt;
    for (const id of ids) {
      if (left <= 0) break;
      stars[id] = Math.min(3, left) as Stars;
      left -= stars[id];
    }
    expect(rankOf(withStars(stars)).title).toBe('Sharp');
    // One star short is Regular; an Intermediate star makes up the difference.
    const [lastId] = Object.keys(stars).slice(-1);
    const short = { ...stars, [lastId]: (stars[lastId] - 1) as Stars };
    expect(rankOf(withStars(short)).title).toBe('Regular');
    expect(rankOf(withStars({ ...short, 't-i1': 1 })).title).toBe('Sharp');
  });
});
