import { describe, expect, it } from 'vitest';
import { getLevel, isUnlocked, nextLevel } from '../../src/features/campaign/levels';
import { PLACEMENT_QUESTIONS, scorePlacement, SKIP_TO } from '../../src/features/placement/placement';
import { DEFAULT_RULES } from '../../src/games/blackjack/rules';
import { buildStrategy } from '../../src/games/blackjack/strategy';
import { EMPTY_PROGRESS, sanitizeProgress, type ProgressState } from '../../src/store/appStore';

const ctx = { strategy: buildStrategy(DEFAULT_RULES) };

describe('placement check', () => {
  it('every answer is computed from an engine and is one of the options', () => {
    const answers = Object.fromEntries(PLACEMENT_QUESTIONS.map((q) => [q.id, q.options[q.answer(ctx)]]));
    expect(answers).toEqual({
      'basics-dice': '1 in 3',
      'basics-ev': '−$2',
      'bac-score': '5',
      'bac-bet': 'Banker',
      'bj-12v4': 'Stand',
      'bj-bust6': 'About 42%',
      'pk-potodds': '25%',
      'pk-outs': 'About 35%',
      'rl-edge': '2.70%',
      'cr-odds': 'The odds bet behind the pass line',
    });
    for (const q of PLACEMENT_QUESTIONS) expect(q.explain(ctx).length).toBeGreaterThan(10);
  });

  it('suggests skipping ahead only in worlds where every question was right', () => {
    const right = PLACEMENT_QUESTIONS.map((q) => q.answer(ctx));
    const all = scorePlacement(right, ctx);
    expect(all.worlds.every((w) => w.skipTo === SKIP_TO[w.world])).toBe(true);
    const blackjackMiss = right.map((a, i) => (PLACEMENT_QUESTIONS[i].id === 'bj-bust6' ? null : a));
    const some = scorePlacement(blackjackMiss, ctx);
    expect(some.worlds.find((w) => w.world === 'blackjack')).toMatchObject({ right: 1, skipTo: null });
    expect(some.worlds.find((w) => w.world === 'poker')!.skipTo).toBe('pk-09');
    const none = scorePlacement(
      PLACEMENT_QUESTIONS.map(() => null),
      ctx,
    );
    expect(none.worlds.every((w) => w.skipTo === null)).toBe(true);
  });

  it('suggested starts are real, non-boss levels in their own world', () => {
    for (const [world, id] of Object.entries(SKIP_TO)) {
      expect(getLevel(id)).toMatchObject({ world });
      expect(getLevel(id)!.type).not.toBe('boss');
    }
  });
});

describe('levels opened by the placement check', () => {
  const opened: ProgressState = {
    ...EMPTY_PROGRESS,
    campaign: { levels: {}, badges: [], openedTo: { blackjack: 'bj-05', basics: 'basics-04' } },
  };
  it('opens levels up to the suggested start, never past it and never a boss', () => {
    expect(isUnlocked(getLevel('bj-05')!, EMPTY_PROGRESS)).toBe(false);
    expect(isUnlocked(getLevel('bj-02')!, opened)).toBe(true);
    expect(isUnlocked(getLevel('bj-05')!, opened)).toBe(true);
    expect(isUnlocked(getLevel('bj-06')!, opened)).toBe(false);
    expect(isUnlocked(getLevel('basics-06')!, opened)).toBe(false); // boss: still needs world stars
  });
  it('gives no stars, and "Continue" goes to the suggested start', () => {
    expect(opened.campaign.levels).toEqual({});
    expect(nextLevel(opened)!.id).toBe('basics-04');
  });
  it('survives a save and reload, and junk is dropped', () => {
    expect(sanitizeProgress(JSON.parse(JSON.stringify(opened))).campaign.openedTo).toEqual({
      blackjack: 'bj-05',
      basics: 'basics-04',
    });
    const junk = sanitizeProgress({ campaign: { levels: {}, badges: [], openedTo: { poker: 7, x: null } } });
    expect(junk.campaign.openedTo).toBeUndefined();
  });
});
