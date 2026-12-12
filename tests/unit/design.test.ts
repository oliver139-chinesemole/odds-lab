import { describe, expect, it } from 'vitest';
import { blackjackFeltText } from '../../src/components/club/GamePieces';
import { rankOf, RANKS, totalStars, type WorldId } from '../../src/design/worlds';
import { WORLDS } from '../../src/features/campaign/levels';
import { SCENERY } from '../../src/features/campaign/map/scenery';
import { DEFAULT_RULES } from '../../src/games/blackjack/rules';
import { EMPTY_PROGRESS, type ProgressState } from '../../src/store/appStore';

const withStars = (n: number): ProgressState => {
  const levels: ProgressState['campaign']['levels'] = {};
  let left = n;
  for (const l of WORLDS.flatMap((w) => w.levels)) {
    if (left <= 0) break;
    const s = Math.min(3, left) as 1 | 2 | 3;
    levels[l.id] = { stars: s, bestAccuracy: 1, completions: 1, lastPlayed: 0 };
    left -= s;
  }
  return { ...EMPTY_PROGRESS, campaign: { levels, badges: [] } };
};

describe('player rank (computed from stars, never stored)', () => {
  it('starts at Rookie and reaches Odds Master with most of the stars', () => {
    const { max } = totalStars(EMPTY_PROGRESS);
    expect(rankOf(EMPTY_PROGRESS)).toMatchObject({ title: 'Rookie', stars: 0 });
    expect(rankOf(withStars(max)).title).toBe('Odds Master');
    expect(rankOf(withStars(max)).toNext).toBeNull();
  });
  it('climbs one rank at a time, and toNext counts the stars still needed', () => {
    const { max } = totalStars(EMPTY_PROGRESS);
    let seen = 0;
    for (let n = 0; n <= max; n++) {
      const r = rankOf(withStars(n));
      const i = RANKS.indexOf(r.title);
      expect(i === seen || i === seen + 1).toBe(true);
      seen = i;
      if (r.toNext !== null) expect(RANKS.indexOf(rankOf(withStars(n + r.toNext)).title)).toBe(i + 1);
    }
    expect(seen).toBe(RANKS.length - 1);
  });
});

describe('felt text is printed from the active rules', () => {
  it('follows the payout and the soft-17 rule', () => {
    expect(blackjackFeltText(DEFAULT_RULES)).toEqual([
      'BLACKJACK PAYS 3 TO 2',
      'DEALER STANDS ON SOFT 17',
      'INSURANCE PAYS 2 TO 1',
    ]);
    const t = blackjackFeltText({ ...DEFAULT_RULES, blackjackPays: 1.2, dealerHitsSoft17: true });
    expect(t.slice(0, 2)).toEqual(['BLACKJACK PAYS 6 TO 5', 'DEALER HITS SOFT 17']);
  });
});

describe('world map scenery', () => {
  it('every world has its own scenery', () => {
    const ids: WorldId[] = ['basics', 'baccarat', 'blackjack', 'poker', 'roulette', 'craps', 'casino-night'];
    for (const id of ids) expect(SCENERY[id], id).toBeDefined();
    for (const w of WORLDS) expect(SCENERY[w.id as WorldId], w.id).toBeDefined();
  });
});

import { LEARNING_PATH } from '../../src/pages/homePath';

describe("Home's learning path follows the campaign worlds", () => {
  it('lists every world except the Casino Night finale, in world order', () => {
    expect(LEARNING_PATH.map((s) => s.world)).toEqual(
      WORLDS.filter((w) => w.id !== 'casino-night').map((w) => w.id),
    );
    expect(LEARNING_PATH.map((s) => s.world)).toContain('craps');
    for (const s of LEARNING_PATH) expect(s.note.length).toBeGreaterThan(5);
  });
});
