import { describe, expect, it } from 'vitest';
import { WORLDS } from '../../src/features/campaign/levels';
import { unlockedVisors, VISOR_BADGES } from '../../src/design/visors';
import { EMPTY_PROGRESS, sanitizeProgress } from '../../src/store/appStore';

describe("Ace's visor wardrobe (aceStyle)", () => {
  it('has one visor per world, unlocked by that world’s mastery badge', () => {
    expect(Object.keys(VISOR_BADGES).sort()).toEqual(WORLDS.map((w) => w.id).sort());
    for (const w of WORLDS) expect(VISOR_BADGES[w.id as keyof typeof VISOR_BADGES]).toBe(w.badge.id);
  });

  it('unlocks only visors whose badge is earned', () => {
    expect(unlockedVisors([])).toEqual([]);
    expect(unlockedVisors(['badge-blackjack', 'badge-graduate'])).toEqual(['blackjack', 'casino-night']);
  });

  it('keeps a valid, earned choice through save and reload', () => {
    const p = {
      ...EMPTY_PROGRESS,
      campaign: { levels: {}, badges: ['badge-poker'] },
      aceStyle: 'poker' as const,
    };
    expect(sanitizeProgress(JSON.parse(JSON.stringify(p))).aceStyle).toBe('poker');
  });

  it('drops a choice that is not earned, unknown, or not a string', () => {
    const base = { ...EMPTY_PROGRESS, campaign: { levels: {}, badges: ['badge-poker'] } };
    expect(sanitizeProgress({ ...base, aceStyle: 'craps' }).aceStyle).toBeUndefined();
    expect(sanitizeProgress({ ...base, aceStyle: 'vegas' }).aceStyle).toBeUndefined();
    expect(sanitizeProgress({ ...base, aceStyle: 7 }).aceStyle).toBeUndefined();
    expect(sanitizeProgress({ ...base, aceStyle: '__proto__' }).aceStyle).toBeUndefined();
    expect('aceStyle' in sanitizeProgress(base)).toBe(false);
  });
});
