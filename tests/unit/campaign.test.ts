import { describe, expect, it } from 'vitest';
import { cardCode, parseCards } from '../../src/core/cards';
import { mulberry32 } from '../../src/core/rng';
import { basicsEdgePool, basicsEVPool } from '../../src/content/basicsDrills';
import { gradeSession, oneStarText, PASS_ACCURACY } from '../../src/features/campaign/grading';
import {
  answerText,
  choiceIsCorrect,
  optionOrder,
  shownQuestion,
} from '../../src/features/campaign/StepsPlayer';
import { awayFromRoad, nodePositions } from '../../src/features/campaign/map/layout';
import { resultsLook } from '../../src/components/club/Results';
import { allLevels, getLevel, isUnlocked, WORLDS, earnedBadges } from '../../src/features/campaign/levels';
import { scriptedBaccaratRounds } from '../../src/features/campaign/scripted';
import type { SessionLog } from '../../src/features/campaign/types';
import { longestRuns } from '../../src/features/lessons/demoTasks';
import { gradeSpot } from '../../src/features/trainer/DrillPlayer';
import { nextWeight, pickWeighted, recordAnswer, weakSpots } from '../../src/features/trainer/adaptive';
import { DRILL_POOLS } from '../../src/features/trainer/pools';
import { DEMOS } from '../../src/features/lessons/demos';
import { BOSS_PLAYERS, DEAL_RENDERERS } from '../../src/features/campaign/players';
import { buildStrategy } from '../../src/games/blackjack/strategy';
import { insuranceEV } from '../../src/games/blackjack/probability';
import { DEFAULT_RULES } from '../../src/games/blackjack/rules';
import type { DecisionLog } from '../../src/features/trainer/types';
import { enumerateBaccarat } from '../../src/games/baccarat/probability';
import { gradeBaccaratBets } from '../../src/games/baccarat/components/BaccaratTable';
import { EMPTY_PROGRESS, type ProgressState, type Stars } from '../../src/store/appStore';

const KNOWN_DEMOS = Object.keys(DEMOS);
const GAMES_WITH_BOSS = Object.keys(BOSS_PLAYERS);
const GAMES_WITH_DEAL = Object.keys(DEAL_RENDERERS);

const good = (n: number): DecisionLog[] =>
  Array.from({ length: n }, (_, i) => ({
    spot: `s${i}`,
    choice: 'banker',
    bestChoice: 'banker',
    evLoss: 0,
    timeMs: 1000,
    correct: true,
  }));

describe('grading: stars come from decisions, not chips', () => {
  const boss = getLevel('bac-06')!;
  it('a session with perfect decisions but a chip loss still earns ★★', () => {
    const log: SessionLog = {
      levelId: boss.id,
      decisions: good(50),
      hintsUsed: 0,
      roundsCompleted: 50,
      roundsPlanned: 50,
      chips: { start: 500, end: 360, expected: -5.3 },
      lossLimitHit: false,
    };
    const g = gradeSession(boss, log);
    expect(g.stars).toBeGreaterThanOrEqual(2);
    expect(g.stars).toBe(3); // loss limit (150) not reached, no mistakes
  });
  it('perfect decisions, loss limit hit and ignored: ★★ (not ★★★)', () => {
    const log: SessionLog = {
      levelId: boss.id,
      decisions: good(50),
      hintsUsed: 0,
      roundsCompleted: 50,
      roundsPlanned: 50,
      chips: { start: 500, end: 300, expected: -5 },
      lossLimitHit: true,
      walkedAway: false,
    };
    expect(gradeSession(boss, log).stars).toBe(2);
  });
  it('walking away at the loss limit completes the level and keeps ★★★', () => {
    const log: SessionLog = {
      levelId: boss.id,
      decisions: good(20),
      hintsUsed: 0,
      roundsCompleted: 20,
      roundsPlanned: 50,
      lossLimitHit: true,
      walkedAway: true,
    };
    expect(gradeSession(boss, log).stars).toBe(3);
  });
  it('a big chip win with bad decisions gets no extra credit', () => {
    const bad: DecisionLog[] = good(50).map((d, i) =>
      i % 3 === 0 ? { ...d, choice: 'tie', correct: false, evLoss: 0.133 } : d,
    );
    const log: SessionLog = {
      levelId: boss.id,
      decisions: bad,
      hintsUsed: 0,
      roundsCompleted: 50,
      roundsPlanned: 50,
      chips: { start: 500, end: 1400, expected: -80 },
    };
    expect(gradeSession(boss, log).stars).toBe(1);
  });
  it('using a hint caps the run at ★★', () => {
    const log: SessionLog = {
      levelId: boss.id,
      decisions: good(50),
      hintsUsed: 1,
      roundsCompleted: 50,
      roundsPlanned: 50,
    };
    const g = gradeSession(boss, log);
    expect(g.stars).toBe(2);
    expect(g.cappedByHints).toBe(true);
  });
  it('quitting a drill early earns no stars', () => {
    const drill = getLevel('bac-02')!;
    expect(
      gradeSession(drill, { levelId: drill.id, decisions: good(4), hintsUsed: 0, roundsCompleted: 4 }).stars,
    ).toBe(0);
  });
  it('timer bonus fails if any decision was slow', () => {
    const drill = getLevel('bac-03')!;
    const decisions = good(20);
    decisions[5] = { ...decisions[5], timeMs: 15_000 };
    expect(
      gradeSession(drill, { levelId: drill.id, decisions, hintsUsed: 0, roundsCompleted: 20, timerSec: 10 })
        .stars,
    ).toBe(2);
  });
});

describe('grading: ★ needs at least 50% of decisions right (approved 2026-12-11)', () => {
  /** n decisions, the first `right` of them correct. */
  const mixed = (n: number, right: number): DecisionLog[] =>
    good(n).map((d, i) => (i < right ? d : { ...d, choice: 'tie', correct: false, evLoss: 0.1 }));
  const lesson = getLevel('basics-01')!; // complete: [] (finish the level)
  const run = (decisions: DecisionLog[], extra: Partial<SessionLog> = {}) =>
    gradeSession(lesson, { levelId: lesson.id, decisions, hintsUsed: 0, roundsCompleted: 3, ...extra });
  /** What LevelRunner stores: the best stars ever earned on the level. */
  const store = (p: ProgressState, levelId: string, stars: Stars): ProgressState => {
    const old = p.campaign.levels[levelId];
    const entry = {
      stars: Math.max(old?.stars ?? 0, stars) as Stars,
      bestAccuracy: 1,
      completions: 1,
      lastPlayed: 0,
    };
    return { ...p, campaign: { ...p.campaign, levels: { ...p.campaign.levels, [levelId]: entry } } };
  };

  it('the floor is 50%', () => expect(PASS_ACCURACY).toBe(0.5));
  it('all wrong: 0 stars, and the next level stays locked', () => {
    const g = run(mixed(3, 0));
    expect(g.stars).toBe(0);
    expect(g.checks.complete).toBe(false);
    const p = store(EMPTY_PROGRESS, lesson.id, g.stars);
    expect(isUnlocked(getLevel('basics-02')!, p)).toBe(false);
  });
  it('below 50% (1 of 3, 4 of 10): 0 stars, even with a big chip win', () => {
    expect(run(mixed(3, 1)).stars).toBe(0);
    expect(run(mixed(10, 4), { chips: { start: 100, end: 900, expected: -2 } }).stars).toBe(0);
  });
  it('exactly 50% earns ★ and unlocks the next level', () => {
    const g = run(mixed(4, 2));
    expect(g.accuracy).toBe(0.5);
    expect(g.stars).toBe(1);
    expect(isUnlocked(getLevel('basics-02')!, store(EMPTY_PROGRESS, lesson.id, g.stars))).toBe(true);
  });
  it('the floor also applies to drills and boss tables', () => {
    const drill = getLevel('bac-02')!;
    const d = (right: number) =>
      gradeSession(drill, {
        levelId: drill.id,
        decisions: mixed(10, right),
        hintsUsed: 0,
        roundsCompleted: 10,
      }).stars;
    expect(d(4)).toBe(0);
    expect(d(5)).toBe(1);
    const boss = getLevel('bac-06')!;
    const log: SessionLog = {
      levelId: boss.id,
      decisions: mixed(50, 20),
      hintsUsed: 0,
      roundsCompleted: 50,
      roundsPlanned: 50,
    };
    expect(gradeSession(boss, log).stars).toBe(0);
  });
  it('a level with no graded decisions counts as 100% accurate, so it is never blocked', () => {
    const g = run([]);
    expect(g.accuracy).toBe(1);
    expect(g.checks.complete).toBe(true);
    expect(g.stars).toBeGreaterThanOrEqual(1);
  });
  it('a failed replay never lowers stars already earned', () => {
    const p = store(store(EMPTY_PROGRESS, lesson.id, 3), lesson.id, run(mixed(3, 0)).stars);
    expect(p.campaign.levels[lesson.id].stars).toBe(3);
  });
  it('the ★ requirement text names the floor, with or without custom star text', () => {
    expect(oneStarText(lesson)).toBe('Finish the level with at least 50% of decisions right');
    expect(oneStarText(getLevel('cn-01')!)).toMatch(
      /^Play at least 2 table sessions.* 50% of decisions right$/,
    );
  });
  it('missed lesson answers are logged in words, not option indices', () => {
    const choice = { kind: 'choice' as const, prompt: '?', options: ['25%', '50%'], answer: 1, explain: '' };
    expect(answerText(choice, 0)).toBe('25%');
    const num = { kind: 'numeric' as const, prompt: '?', answer: 16.67, tolerance: 0.1, explain: '' };
    expect(answerText({ ...num, unit: '%' }, 16.67)).toBe('16.67%');
    expect(answerText({ ...num, unit: '$' }, -5)).toBe('−$5');
    expect(answerText({ ...num, unit: 'units' }, 0.5)).toBe('0.5 units');
    expect(answerText(num, Number.NaN)).toBe('not a number');
  });
  it("Ace's results look follows decision accuracy only", () => {
    expect(resultsLook(0, false)).toEqual({ mood: 'encouraging', pose: 'idle' });
    expect(resultsLook(0.5, true)).toEqual({ mood: 'encouraging', pose: 'idle' });
    expect(resultsLook(0.7, true)).toEqual({ mood: 'proud', pose: 'thumbsUp' });
    expect(resultsLook(1, true)).toEqual({ mood: 'celebrating', pose: 'cheer' });
    // A run that didn't pass (e.g. left early) never gets the celebration.
    expect(resultsLook(1, false).mood).not.toBe('celebrating');
  });
});

describe('option order in lesson and scenario steps', () => {
  it('is a fixed permutation per level and step', () => {
    const o = optionOrder('bj-04:3', 4);
    expect([...o].sort()).toEqual([0, 1, 2, 3]);
    expect(optionOrder('bj-04:3', 4)).toEqual(o);
  });

  it('keeps the right answer pointing at the same option text', () => {
    const q = {
      kind: 'choice' as const,
      prompt: 'p',
      options: ['right', 'a', 'b', 'c'],
      answer: 0,
      explain: '',
    };
    for (const key of ['x:1', 'x:2', 'y:7']) {
      const shown = shownQuestion(q, key);
      expect(shown.kind === 'choice' && shown.options[shown.answer]).toBe('right');
      expect(answerText(shown, shown.answer)).toBe('right');
    }
  });

  it('spreads the right answers over the positions (the data lists many first)', () => {
    const at: number[] = [0, 0, 0, 0, 0, 0];
    for (const l of allLevels())
      (l.setup.steps ?? []).forEach((st, i) => {
        const key = `${l.id}:${i}`;
        if (st.kind === 'question' && st.q.kind === 'choice') {
          const shown = shownQuestion(st.q, key);
          if (shown.kind === 'choice') at[shown.answer]++;
        } else if (st.kind === 'choice') {
          const best = st.options.findIndex((_, k) => choiceIsCorrect(st, k));
          at[optionOrder(key, st.options.length).indexOf(best)]++;
        }
      });
    const total = at.reduce((x, y) => x + y, 0);
    expect(total).toBeGreaterThan(50);
    expect(at[0] / total).toBeLessThan(0.4);
  });
});

describe('world map layout', () => {
  const plain = (n: number, bosses: number[] = [n - 1]) =>
    Array.from({ length: n }, (_, i) => ({ boss: bosses.includes(i) }));

  it('leaves room under a boss for its platform, star row and a three-line label', () => {
    // 170px of label stack at 0.82 px per map unit (a 360px phone) is ~207 units.
    for (const n of [1, 5, 6, 15, 16]) {
      const { points, height } = nodePositions(plain(n));
      expect(height - points.at(-1)!.y).toBeGreaterThanOrEqual(210);
      // Only the height changed: node positions match a map without a boss at the end, bar the boss gap.
      expect(points.slice(0, -1)).toEqual(nodePositions(plain(n, [])).points.slice(0, -1));
    }
  });

  it('keeps every pre-tier map exactly where it was (one boss, last)', () => {
    const { points, signs } = nodePositions(plain(6));
    expect(points.map((p) => p.y)).toEqual([96, 282, 468, 654, 840, 1066]);
    expect(signs).toEqual([]);
  });

  it('gives every boss its gap, not only the last one', () => {
    const one = nodePositions(plain(8, [7])).points;
    const two = nodePositions(plain(8, [3, 7])).points;
    expect(two[3].y - one[3].y).toBe(40);
    expect(two[4].y - one[4].y).toBe(40);
  });

  it('puts a tier signpost between the previous boss label and the new tier’s first chip, even on a 320px phone', () => {
    // Pixel sizes don't scale with the map: a boss item reaches 170px below its point (chip, stars and a
    // three-line ribbon label), the sign is 52px tall, the next chip starts 38px above its point.
    for (const scale of [0.72, 0.82, 1.28]) {
      const stops = [...plain(3), { tierStart: true }, {}, { boss: true }];
      const { points, signs } = nodePositions(stops);
      expect(signs).toHaveLength(1);
      const [sign] = signs;
      expect(sign.index).toBe(3);
      const px = (u: number) => u * scale;
      expect(px(sign.y) - 26, `scale ${scale}: below the boss item`).toBeGreaterThanOrEqual(
        px(points[2].y) + 170 + 8,
      );
      expect(px(sign.y) + 26, `scale ${scale}: above the next chip`).toBeLessThanOrEqual(
        px(points[3].y) - 38 - 8,
      );
      // A folded map can start with a tier: its sign sits below the top edge and above the first chip.
      const top = nodePositions([{ tierStart: true }, {}, { boss: true }]);
      expect(px(top.signs[0].y) - 26).toBeGreaterThan(0);
      expect(px(top.signs[0].y) + 26).toBeLessThanOrEqual(px(top.points[0].y) - 38 - 8);
    }
  });

  it('scenery sides follow the real road, matching the old formula on a plain map', () => {
    const { points } = nodePositions(plain(15, []));
    for (let y = 0; y < 96 + 14 * 186; y += 7) {
      const old = Math.sin(((y - 96) / 186) * 0.95) > 0 ? -1 : 1;
      expect(awayFromRoad(y, points)).toBe(old);
    }
    // With gaps, the side flips where the road crosses the middle, not where the old formula guessed.
    const gappy = nodePositions(plain(10, [3, 9])).points;
    for (let i = 0; i < gappy.length; i++) {
      const away = awayFromRoad(gappy[i].y, gappy);
      if (Math.abs(gappy[i].x - 200) > 20) expect(away).toBe(gappy[i].x > 200 ? -1 : 1);
    }
  });
});

describe('level data is complete and self-consistent', () => {
  const levels = allLevels();
  it('has unique ids', () => {
    expect(new Set(levels.map((l) => l.id)).size).toBe(levels.length);
  });
  it.each(levels.map((l) => [l.id, l] as const))('%s can be run from data alone', (_id, l) => {
    const world = WORLDS.find((w) => w.id === l.world)!;
    expect(world.levels).toContain(l);
    for (const r of l.unlock.requires) expect(getLevel(r), `unlock ${r}`).toBeTruthy();
    const s = l.setup;
    const runnable =
      !!s.steps ||
      !!(s.spotFilter && DRILL_POOLS[s.spotFilter.pool]) ||
      (l.type === 'boss' && GAMES_WITH_BOSS.includes(s.game));
    expect(runnable).toBe(true);
    if (s.spotFilter) expect(DRILL_POOLS[s.spotFilter.pool], `pool ${s.spotFilter.pool}`).toBeTruthy();
    for (const step of s.steps ?? []) {
      if (step.kind === 'say' && step.demo) expect(KNOWN_DEMOS).toContain(step.demo);
      if ('hand' in step && step.hand !== undefined) {
        const h = s.scriptedHands?.[step.hand];
        expect(h, `scripted hand ${step.hand}`).toBeTruthy();
        for (const x of h!.hands) expect(parseCards(x.cards).length).toBeGreaterThan(0);
      }
      if (step.kind === 'question' && step.q.kind === 'choice')
        expect(step.q.answer).toBeLessThan(step.q.options.length);
      if (step.kind === 'deal') {
        expect(GAMES_WITH_DEAL).toContain(s.game);
        expect(s.seed).toBeTypeOf('number');
      }
      if (step.kind === 'choice') expect(step.options.length).toBeGreaterThan(1);
    }
    expect(l.coach.intro.length).toBeGreaterThan(0);
    expect(l.coach.outro.length).toBeGreaterThan(0);
  });
  it('every world has a boss gated on world stars (Casino Night: on every other boss)', () => {
    for (const w of WORLDS) {
      const boss = w.levels.find((l) => l.type === 'boss');
      expect(boss, w.id).toBeTruthy();
      if (w.id === 'casino-night') {
        const otherBosses = WORLDS.filter((x) => x.id !== 'casino-night' && x.id !== 'basics').map(
          (x) => x.levels.find((l) => l.type === 'boss')!.id,
        );
        expect([...boss!.unlock.requires].sort()).toEqual(otherBosses.sort());
      } else expect(boss!.unlock.minWorldStars).toBeGreaterThan(0);
    }
  });
  it('tiers: Beginner, then Intermediate, then Advanced, each a run that ends with its boss', () => {
    const order = ['beginner', 'intermediate', 'advanced'];
    for (const w of WORLDS) {
      const tiers = w.levels.map((l) => l.tier ?? 'beginner');
      // Contiguous and in order.
      for (let i = 1; i < tiers.length; i++)
        expect(order.indexOf(tiers[i]), `${w.id} ${w.levels[i].id}`).toBeGreaterThanOrEqual(
          order.indexOf(tiers[i - 1]),
        );
      for (const t of order.slice(1)) {
        const run = w.levels.filter((l) => (l.tier ?? 'beginner') === t);
        if (!run.length) {
          expect(w.tierBadges?.[t as 'intermediate' | 'advanced'], `${w.id} ${t} badge`).toBeUndefined();
          continue;
        }
        const first = run[0];
        const before = w.levels[w.levels.indexOf(first) - 1];
        // New levels hang off the previous tier's boss (no existing level's unlock changes).
        expect(before?.type, `${w.id}: ${t} follows a boss`).toBe('boss');
        if (w.id !== 'casino-night') expect(first.unlock.requires).toContain(before.id);
        expect(run.at(-1)!.type, `${w.id}: ${t} ends with a boss`).toBe('boss');
        const need = run.at(-1)!.unlock.minTierStars;
        if (need !== undefined) expect(need).toBeLessThanOrEqual(3 * (run.length - 1));
      }
    }
  });
  it('new lessons and scenarios grade at least 5 decisions (review C5)', () => {
    for (const l of levels) {
      if ((l.tier ?? 'beginner') === 'beginner' || (l.type !== 'lesson' && l.type !== 'scenario')) continue;
      const graded = (l.setup.steps ?? []).filter((st) => st.kind === 'question' || st.kind === 'choice');
      expect(graded.length, l.id).toBeGreaterThanOrEqual(5);
    }
  });
  it('badge ids are unique across world and tier badges', () => {
    const ids = WORLDS.flatMap((w) => [w.badge.id, ...Object.values(w.tierBadges ?? {}).map((b) => b.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('scenario EV losses in level data match the baccarat engine', () => {
    const ev = enumerateBaccarat(8).ev;
    const bac04 = getLevel('bac-04')!;
    const bet = bac04.setup.steps!.find((s) => s.kind === 'choice' && s.spot === 'bet-choice');
    if (bet?.kind !== 'choice') throw new Error('missing');
    expect(bet.options.find((o) => o.label === 'Tie')!.evLoss).toBeCloseTo(ev.banker - ev.tie, 3);
    expect(bet.options.find((o) => o.label === 'Player')!.evLoss).toBeCloseTo(ev.banker - ev.player, 3);
  });
});

describe('blackjack scenario EV numbers match the engine', () => {
  const t = buildStrategy(DEFAULT_RULES);
  const opt = (levelId: string, spot: string, label: string) => {
    const step = getLevel(levelId)!.setup.steps!.find((s) => s.kind === 'choice' && s.spot === spot);
    if (step?.kind !== 'choice') throw new Error(`${levelId}/${spot} missing`);
    return step.options.find((o) => o.label.startsWith(label))!.evLoss;
  };
  it('bad-advice spots', () => {
    const e = (c: { evs: Record<string, number | undefined> }, a: string, b: string) =>
      (c.evs[a] as number) - (c.evs[b] as number);
    expect(opt('bj-13', 'advice-12v2', 'Stand')).toBeCloseTo(e(t.hard[12][2], 'hit', 'stand'), 3);
    expect(opt('bj-13', 'advice-11v10', 'Just hit')).toBeCloseTo(e(t.hard[11][10], 'double', 'hit'), 3);
    expect(opt('bj-13', 'advice-88v10', 'Hit')).toBeCloseTo(e(t.pair[8][10], 'split', 'hit'), 3);
    expect(opt('bj-13', 'advice-88v10', 'Stand')).toBeCloseTo(e(t.pair[8][10], 'split', 'stand'), 3);
    expect(opt('bj-13', 'advice-a7v9', 'Stand')).toBeCloseTo(e(t.soft[18][9], 'hit', 'stand'), 3);
  });
  it('insurance spots (half-bet insurance, 6 decks, known cards removed)', () => {
    expect(opt('bj-09', 'insurance-20', 'Take')).toBeCloseTo(-insuranceEV(6, [1, 10, 10]).ev / 2, 3);
    expect(opt('bj-09', 'even-money', 'Take')).toBeCloseTo(-insuranceEV(6, [1, 1, 10]).ev / 2, 3);
    expect(opt('bj-09', 'insurance-16', 'Take')).toBeCloseTo(-insuranceEV(6, [1, 9, 7]).ev / 2, 3);
  });
  it('placard choices', () => {
    const edge = (r: Partial<typeof DEFAULT_RULES>) => -buildStrategy({ ...DEFAULT_RULES, ...r }).overallEV;
    const base = edge({});
    expect(opt('bj-10', 'placard', 'Single deck')).toBeCloseTo(
      edge({ decks: 1, blackjackPays: 1.2 }) - base,
      3,
    );
    expect(opt('bj-10', 'placard', '8 decks')).toBeCloseTo(
      edge({ decks: 8, dealerHitsSoft17: true }) - base,
      3,
    );
  });
});

describe('unlocks and badges', () => {
  it('first levels are open, later ones need the previous level', () => {
    expect(isUnlocked(getLevel('basics-01')!, EMPTY_PROGRESS)).toBe(true);
    expect(isUnlocked(getLevel('basics-02')!, EMPTY_PROGRESS)).toBe(false);
    const p = {
      ...EMPTY_PROGRESS,
      campaign: {
        badges: [],
        levels: { 'basics-01': { stars: 1 as const, bestAccuracy: 1, completions: 1, lastPlayed: 0 } },
      },
    };
    expect(isUnlocked(getLevel('basics-02')!, p)).toBe(true);
  });
  it('bosses need enough world stars', () => {
    const lv = (stars: 1 | 2 | 3) => ({ stars, bestAccuracy: 1, completions: 1, lastPlayed: 0 });
    const levels = { 'bac-01': lv(1), 'bac-02': lv(1), 'bac-03': lv(1), 'bac-04': lv(1), 'bac-05': lv(1) };
    const p = { ...EMPTY_PROGRESS, campaign: { badges: [], levels } };
    expect(isUnlocked(getLevel('bac-06')!, p)).toBe(false);
    p.campaign.levels['bac-05'] = lv(2);
    expect(isUnlocked(getLevel('bac-06')!, p)).toBe(true);
  });
  it('awards the Tableau Master badge for 3 stars on every baccarat drill', () => {
    const lv = { stars: 3 as const, bestAccuracy: 1, completions: 1, lastPlayed: 0 };
    const p = { ...EMPTY_PROGRESS, campaign: { badges: [], levels: { 'bac-02': lv, 'bac-03': lv } } };
    expect(earnedBadges(p)).toContain('badge-baccarat');
  });
});

describe('scripted lesson deals are deterministic', () => {
  it('the same seed deals the same cards every time', () => {
    const seed = getLevel('bac-01')!.setup.seed!;
    const a = scriptedBaccaratRounds(seed, 3).map((r) => [...r.player, ...r.banker].map(cardCode).join(' '));
    const b = scriptedBaccaratRounds(seed, 3).map((r) => [...r.player, ...r.banker].map(cardCode).join(' '));
    expect(a).toEqual(b);
    expect(scriptedBaccaratRounds(seed + 1, 3).map((r) => r.player.map(cardCode).join())).not.toEqual(
      scriptedBaccaratRounds(seed, 3).map((r) => r.player.map(cardCode).join()),
    );
  });
});

describe('drills', () => {
  it('spaced repetition raises weights on misses and decays on hits', () => {
    expect(nextWeight(undefined, false)).toBe(3);
    expect(nextWeight(3, false)).toBe(7);
    expect(nextWeight(7, false)).toBe(8);
    expect(nextWeight(8, true)).toBeCloseTo(4.8);
    expect(nextWeight(1, true)).toBe(1);
  });
  it('picks heavy spots more often', () => {
    const rng = mulberry32(3);
    let heavy = 0;
    for (let i = 0; i < 10_000; i++) if (pickWeighted(['a', 'b', 'c'], { a: 8 }, rng) === 'a') heavy++;
    expect(heavy / 10_000).toBeGreaterThan(0.7);
  });
  it('records answers into daily history and weak spots', () => {
    let p = recordAnswer(EMPTY_PROGRESS, 'x', 'B:4:7', false, 1000);
    p = recordAnswer(p, 'x', 'B:4:7', true, 2000);
    expect(p.drills.x.history).toHaveLength(1);
    expect(p.drills.x.history[0]).toMatchObject({ correct: 1, total: 2 });
    expect(p.drills.x.misses['B:4:7']).toBe(1);
    expect(weakSpots(p.drills.x)).toEqual(['B:4:7']);
  });
  it('every enumerable pool spot is answerable with its own best option', () => {
    const rng = mulberry32(5);
    for (const pool of Object.values(DRILL_POOLS)) {
      const ids = pool.ids?.() ?? [];
      for (const id of ids) {
        const spot = pool.fromId!(id, rng);
        expect(spot.id).toBe(id);
        if (spot.options) {
          expect(spot.options.map((o) => o.key)).toContain(spot.best);
          expect(new Set(spot.options.map((o) => o.key)).size).toBe(spot.options.length);
          expect(new Set(spot.options.map((o) => o.label)).size).toBe(spot.options.length);
        }
        expect(gradeSpot(spot, spot.best, spot.numeric?.answer).correct).toBe(true);
      }
      for (let i = 0; i < 20 && pool.generate; i++) {
        const s = pool.generate(rng);
        expect(gradeSpot(s, s.best, s.numeric?.answer).correct).toBe(true);
      }
    }
    expect(basicsEVPool.ids!().length).toBeGreaterThan(5);
    expect(basicsEdgePool.ids!().length).toBeGreaterThan(5);
  });
});

describe('baccarat bet grading', () => {
  it('Banker is best, Player is a close call, Tie and side bets are mistakes', () => {
    const z = { player: 0, banker: 0, tie: 0, playerPair: 0, bankerPair: 0 };
    expect(gradeBaccaratBets({ ...z, banker: 10 }, 10).logs[0]).toMatchObject({ correct: true, evLoss: 0 });
    expect(gradeBaccaratBets({ ...z, player: 10 }, 10).logs[0].correct).toBe(true);
    const tie = gradeBaccaratBets({ ...z, tie: 20 }, 10).logs[0];
    expect(tie.correct).toBe(false);
    expect(tie.evLoss).toBeCloseTo(2 * 0.133017, 3);
    const side = gradeBaccaratBets({ ...z, banker: 10, playerPair: 10 }, 10);
    expect(side.logs).toHaveLength(2);
    expect(side.logs[1]).toMatchObject({ spot: 'side-bet', correct: false });
  });
});

describe('lesson claims are backed by simulation', () => {
  it('a run of 6+ of one color happens in most 200-spin sessions', () => {
    const runs = longestRuns({ sessions: 5000, spins: 200, seed: 11 });
    expect(runs.filter((r) => r >= 6).length / runs.length).toBeGreaterThan(0.8);
  });
});
