import { describe, expect, it } from 'vitest';
import { parseCards } from '../../src/core/cards';
import { fracToNumber } from '../../src/core/combinatorics';
import { toInt } from '../../src/games/poker/evaluator';
import { equity } from '../../src/games/poker/equity';
import { FLUSH, STRAIGHT } from '../../src/games/poker/evaluator';
import {
  HAND_RANKINGS,
  hitByRiver,
  outsFor,
  PREFLOP_FACTS,
  rankingFraction,
  requiredEquity,
  callEV,
} from '../../src/games/poker/probability';
import {
  ALL_CLASSES,
  classOf,
  combosOf,
  parseRange,
  rangeCombos,
  rangePercent,
} from '../../src/games/poker/ranges';

const ints = (s: string) => parseCards(s).map(toInt);
const pct = (x: number, d: number) => Math.round(x * 100 * 10 ** d) / 10 ** d;

describe('§11 hand counts from formulas', () => {
  it('match the reference table and sum to C(52,5)', () => {
    expect(HAND_RANKINGS.map((r) => Number(r.count))).toEqual([
      4, 36, 624, 3744, 5108, 10200, 54912, 123552, 1098240, 1302540,
    ]);
    expect(HAND_RANKINGS.reduce((s, r) => s + r.count, 0n)).toBe(2_598_960n);
    expect(pct(fracToNumber(rankingFraction(HAND_RANKINGS[0])), 6)).toBe(0.000154);
    expect(pct(fracToNumber(rankingFraction(HAND_RANKINGS[3])), 4)).toBe(0.1441);
    expect(pct(fracToNumber(rankingFraction(HAND_RANKINGS[9])), 4)).toBe(50.1177);
  });
});

describe('§11 Hold’em facts', () => {
  it('preflop', () => {
    const f = (label: string) => fracToNumber(PREFLOP_FACTS.find((x) => x.label.startsWith(label))!.frac);
    expect(pct(f('Any pocket pair'), 2)).toBe(5.88);
    expect(pct(f('A specific pair'), 3)).toBe(0.452);
    expect(pct(f('Suited hole cards'), 2)).toBe(23.53);
  });
  it('draws: formula and exact enumeration agree', () => {
    expect(pct(hitByRiver(9), 2)).toBe(34.97);
    expect(pct(hitByRiver(8), 2)).toBe(31.45);
    const fd = outsFor(ints('Ah Kh'), ints('7h 2h 9c'), FLUSH);
    expect(fd.outs).toHaveLength(9);
    expect(pct(fd.pByRiver, 2)).toBe(34.97);
    const oesd = outsFor(ints('8c 9d'), ints('Ts Jh 2c'), STRAIGHT);
    expect(oesd.outs).toHaveLength(8);
    expect(pct(oesd.pByRiver, 2)).toBe(31.45);
  });
  it('pot odds', () => {
    expect(requiredEquity(150, 50)).toBeCloseTo(0.25, 12); // pot 100 + bet 50, call 50
    expect(callEV(0.3, 150, 50)).toBeCloseTo(10, 12);
  });
});

describe('equity', () => {
  it('AA vs KK preflop is about 81–82% (Monte Carlo CI overlaps)', () => {
    const r = equity({
      hero: ints('Ah As') as [number, number],
      villains: [{ kind: 'hand', cards: ints('Kd Kc') as [number, number] }],
      board: [],
      exactLimit: 0,
      samples: 200_000,
      seed: 3,
    });
    expect(r.exact).toBe(false);
    expect(r.equity - r.halfWidth).toBeLessThanOrEqual(0.82);
    expect(r.equity + r.halfWidth).toBeGreaterThanOrEqual(0.81);
  });
  it('hand vs hand on a flop is exact and fast', () => {
    const r = equity({
      hero: ints('Ah Kh') as [number, number],
      villains: [{ kind: 'hand', cards: ints('Qs Qd') as [number, number] }],
      board: ints('7h 2h 9c'),
    });
    expect(r.exact).toBe(true);
    expect(r.n).toBe(990);
    expect(r.ms).toBeLessThan(2000);
    expect(r.win + r.tie + r.lose).toBeCloseTo(1, 12);
  });
  it('splits ties', () => {
    const r = equity({
      hero: ints('2c 3d') as [number, number],
      villains: [{ kind: 'hand', cards: ints('2h 3s') as [number, number] }],
      board: ints('Ah Kh Qh Jh Th'),
    });
    expect(r.equity).toBe(0.5);
    expect(r.tie).toBe(1);
  });
  it('handles ranges and random hands with Monte Carlo', () => {
    const r = equity({
      hero: ints('Ah Ad') as [number, number],
      villains: [{ kind: 'range', labels: parseRange('QQ+, AK') }, { kind: 'random' }],
      board: [],
      samples: 20_000,
      seed: 1,
    });
    expect(r.equity).toBeGreaterThan(0.5);
    expect(r.halfWidth).toBeGreaterThan(0);
  });
});

describe('ranges', () => {
  it('has 169 classes covering 1,326 combos', () => {
    expect(ALL_CLASSES).toHaveLength(169);
    expect(ALL_CLASSES.reduce((s, c) => s + c.combos, 0)).toBe(1326);
    for (const c of ALL_CLASSES) expect(combosOf(c)).toHaveLength(c.combos);
  });
  it('classifies hole cards', () => {
    const [a, b] = ints('Ah Kh');
    expect(classOf(a, b).label).toBe('AKs');
    const [c, d] = ints('7c 7d');
    expect(classOf(c, d).label).toBe('77');
  });
  it('parses range notation', () => {
    expect(parseRange('QQ+').sort()).toEqual(['AA', 'KK', 'QQ']);
    expect(parseRange('ATs+').sort()).toEqual(['AJs', 'AKs', 'AQs', 'ATs']);
    expect(parseRange('AK')).toEqual(['AKs', 'AKo']);
    expect(parseRange('22-44').sort()).toEqual(['22', '33', '44']);
    expect(parseRange('A2s-A4s').sort()).toEqual(['A2s', 'A3s', 'A4s']);
    expect(parseRange('random')).toHaveLength(169);
    expect(() => parseRange('ZZ')).toThrow();
    expect(rangeCombos(['AA'], ints('Ah'))).toHaveLength(3);
    expect(rangePercent(parseRange('random'))).toBe(1);
  });
});

import { act, legal, newHand, sidePots, positionOf, type Seat } from '../../src/games/poker/table';
import { botAct, preflopEquity, strengthPercentile } from '../../src/games/poker/bots';
import { mulberry32 } from '../../src/core/rng';

describe('hold’em table engine', () => {
  const players = (n: number, stack = 200) =>
    Array.from({ length: n }, (_, i) => ({ name: `P${i}`, stack, isHero: i === 0, profileId: 'shark' }));
  it('posts blinds and deals two cards each', () => {
    const s = newHand(players(6), 0, 1, 2, mulberry32(1));
    expect(s.seats.map((x) => x.hole.length)).toEqual([2, 2, 2, 2, 2, 2]);
    expect(s.seats[1].bet).toBe(1);
    expect(s.seats[2].bet).toBe(2);
    expect(s.toAct).toBe(3); // UTG
    expect(positionOf(3, 0, 6)).toBe('UTG');
  });
  it('heads-up: button posts small blind and acts first preflop', () => {
    const s = newHand(players(2), 0, 1, 2, mulberry32(1));
    expect(s.seats[0].bet).toBe(1);
    expect(s.toAct).toBe(0);
  });
  it('chips are conserved through a full hand of bots', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = mulberry32(seed);
      let s = newHand(players(6, 100 + seed), seed % 6, 1, 2, rng);
      const total = 6 * (100 + seed);
      let guard = 0;
      while (s.street !== 'done' && guard++ < 200) s = botAct(s, rng);
      expect(s.street).toBe('done');
      expect(s.seats.reduce((a, x) => a + x.stack, 0)).toBe(total);
    }
  });
  it('the big blind gets the option after limps', () => {
    let s = newHand(players(3), 0, 1, 2, mulberry32(2));
    s = act(s, 'call'); // BTN limps
    s = act(s, 'call'); // SB completes
    expect(s.street).toBe('preflop');
    expect(s.toAct).toBe(2);
    expect(legal(s).canCheck).toBe(true);
  });
  it('builds side pots for all-ins of different sizes', () => {
    const seat = (total: number, folded = false): Seat => ({
      name: '',
      stack: 0,
      hole: [],
      folded,
      allIn: true,
      bet: 0,
      total,
      acted: true,
      isHero: false,
    });
    const pots = sidePots([seat(50), seat(100), seat(300), seat(100, true)]);
    expect(pots).toEqual([
      { amount: 200, eligible: [0, 1, 2] },
      { amount: 150, eligible: [1, 2] },
      { amount: 200, eligible: [2] },
    ]);
  });
  it('preflop strength uses the precomputed grid', () => {
    const [a, b] = ints('Ah As');
    const [c, d] = ints('7h 2c');
    expect(preflopEquity([a, b], 1)).toBeGreaterThan(0.84);
    expect(strengthPercentile([a, b])).toBe(0);
    expect(strengthPercentile([c, d])).toBeGreaterThan(0.95);
  });
});

describe('short all-in raises (TDA Rule 43)', () => {
  const seats = (stacks: number[]) => stacks.map((stack, i) => ({ name: `P${i}`, stack, isHero: i === 0 }));
  /** Everyone calls preflop and the big blind checks, reaching the flop. */
  const toFlop = (stacks: number[], button = 0) => {
    let s = newHand(seats(stacks), button, 1, 2, mulberry32(9));
    let guard = 0;
    while (s.street === 'preflop' && guard++ < 20) s = act(s, legal(s).canCheck ? 'check' : 'call');
    expect(s.street).toBe('flop');
    return s;
  };

  it('heads-up: a short all-in raise lets the bettor only call or fold', () => {
    let s = toFlop([1000, 27]); // after the 2-chip preflop, BB has 25 behind
    expect(s.toAct).toBe(1); // big blind acts first after the flop heads-up
    s = act(s, 'check');
    s = act(s, 'bet', 20);
    s = act(s, 'raise', 25); // all-in: raises by 5, less than the 20 needed for a full raise
    expect(s.seats[1].allIn).toBe(true);
    expect(s.toAct).toBe(0);
    const L = legal(s);
    expect(L.toCall).toBe(5);
    expect(L.canRaise).toBe(false);
    s = act(s, 'call');
    expect(s.street).toBe('done'); // runs out the board to showdown
  });

  it('three-way: players who already acted can only call or fold; the player yet to act can raise', () => {
    let s = toFlop([1000, 1000, 152]); // P2 (BB) has 150 behind on the flop
    expect(s.toAct).toBe(1);
    s = act(s, 'bet', 100); // P1 bets 100
    s = act(s, 'raise', 150); // P2 all-in for 150: +50, a short raise
    expect(s.toAct).toBe(0);
    expect(legal(s).canRaise).toBe(true); // P0 hasn't acted on this street
    s = act(s, 'call');
    expect(s.toAct).toBe(1);
    const L = legal(s);
    expect(L.canRaise).toBe(false); // P1 already acted and faces only +50
    expect(L.toCall).toBe(50);
    expect(() => act(s, 'raise', 400)).toThrow();
    s = act(s, 'call');
    expect(s.street).toBe('turn');
  });

  it('a full all-in raise reopens betting for everyone', () => {
    let s = toFlop([1000, 1000, 302]);
    s = act(s, 'bet', 100);
    s = act(s, 'raise', 300); // +200: a full raise
    s = act(s, 'call'); // P0
    expect(s.toAct).toBe(1);
    expect(legal(s).canRaise).toBe(true);
  });

  it('several short all-ins that add up to a full raise reopen betting', () => {
    let s = toFlop([1000, 1000, 152, 212], 0); // P2 has 150 behind, P3 has 210
    expect(s.toAct).toBe(1);
    s = act(s, 'bet', 100); // P1
    s = act(s, 'raise', 150); // P2 all-in, +50 (short)
    s = act(s, 'raise', 210); // P3 all-in, +60 (short), but P1 now faces +110 ≥ 100
    expect(s.toAct).toBe(0);
    s = act(s, 'call'); // P0 hasn't acted: may call or raise
    expect(s.toAct).toBe(1);
    expect(legal(s).canRaise).toBe(true);
  });

  it('chips are still conserved with short all-ins in bot play', () => {
    for (let seed = 100; seed < 140; seed++) {
      const rng = mulberry32(seed);
      const stacks = [400, 35, 90, 400, 17, 250];
      let s = newHand(
        seats(stacks).map((p) => ({ ...p, profileId: 'maniac' })),
        seed % 6,
        1,
        2,
        rng,
      );
      let guard = 0;
      while (s.street !== 'done' && guard++ < 300) s = botAct(s, rng);
      expect(s.street).toBe('done');
      expect(s.seats.reduce((a, x) => a + x.stack, 0)).toBe(stacks.reduce((a, b) => a + b, 0));
    }
  });
});

import { BOT_PROFILES, equityVsRanges, madeTier, representedRange } from '../../src/games/poker/bots';
import { gradePokerDecision } from '../../src/games/poker/components/PokerTable';
import type { HandState } from '../../src/games/poker/table';

describe('bot ranges: grading uses the range a bot really plays', () => {
  const c = (s: string) => parseCards(s).map(toInt);
  it('classifies made hands by how they use the hole cards', () => {
    expect(madeTier(c('Qs Qd'), c('Jh 7c 2d'))).toBe(2); // overpair
    expect(madeTier(c('Ks Td'), c('Kh 7c 2d'))).toBe(2); // top pair
    expect(madeTier(c('7s 6d'), c('Kh 7c 2d'))).toBe(1); // second pair
    expect(madeTier(c('4s 4d'), c('Kh 7c 2d'))).toBe(1); // underpair
    expect(madeTier(c('Ks 7d'), c('Kh 7c 2d'))).toBe(3); // two pair
    expect(madeTier(c('7s 7d'), c('Kh 7c 2d'))).toBe(4); // set
    expect(madeTier(c('9s 8d'), c('Th 7c 6d'))).toBe(5); // straight
    expect(madeTier(c('As 3d'), c('Kh Kc 2d'))).toBe(0); // the pair is on the board
    expect(madeTier(c('2s 3d'), c('9h Tc Jd Qs Kh'))).toBe(0); // the straight is the board's, not theirs
  });

  it("a bot's real hand is always inside the range rebuilt from its actions", () => {
    const ids = BOT_PROFILES.map((p) => p.id);
    let checks = 0;
    for (let seed = 1; seed <= 150; seed++) {
      const rng = mulberry32(seed);
      const table = Array.from({ length: 6 }, (_, i) => ({
        name: `P${i}`,
        stack: 200,
        isHero: false,
        profileId: ids[(seed + i) % ids.length],
      }));
      let s = newHand(table, seed % 6, 1, 2, rng);
      let guard = 0;
      while (s.street !== 'done' && guard++ < 200) {
        for (const [i, x] of s.seats.entries()) {
          if (x.folded) continue;
          const r = representedRange(s, i, s.board);
          const k = r.combos.findIndex(
            (cb) =>
              (cb[0] === x.hole[0] && cb[1] === x.hole[1]) || (cb[0] === x.hole[1] && cb[1] === x.hole[0]),
          );
          expect(k, `seed ${seed}, seat ${i}, ${s.street}`).toBeGreaterThanOrEqual(0);
          expect(r.weights[k]).toBeGreaterThan(0);
          checks++;
        }
        s = botAct(s, rng);
      }
    }
    expect(checks).toBeGreaterThan(3000);
  });

  // Heads-up: hero (button) limps, Rocky checks his option, then Rocky bets the K-9-8 flop.
  const rockyBetsTheFlop = (hero: string): HandState => {
    let s = newHand(
      [
        { name: 'You', stack: 200, isHero: true },
        { name: 'Rocky', stack: 200, isHero: false, profileId: 'rock' },
      ],
      0,
      1,
      2,
      mulberry32(5),
    );
    s = {
      ...s,
      seats: s.seats.map((x, i) => (i === 0 ? { ...x, hole: c(hero) } : { ...x, hole: c('9c 8c') })),
    };
    s = act(s, 'call');
    s = act(s, 'check');
    expect(s.street).toBe('flop');
    s = { ...s, board: c('Ks 9d 8h') };
    return act(s, 'bet', 4);
  };

  it("against a tight player's bet, top pair is far weaker than it looks against random hands", () => {
    const s = rockyBetsTheFlop('Kh Qd');
    expect(s.toAct).toBe(0);
    const { vsRanges, vsRandom } = equityVsRanges(s, 0, 20_000, mulberry32(1));
    expect(vsRandom).toBeGreaterThan(0.7);
    expect(vsRanges).toBeLessThan(0.3); // Rocky never bluffs: his bet is two pair or better
  });

  it('pot odds then say fold, although random-hand equity says call', () => {
    const s = rockyBetsTheFlop('Kh Qd');
    const g = gradePokerDecision(s, 0, 'call', mulberry32(2))!;
    expect(g.need).toBeCloseTo(4 / 12, 6);
    expect(g.vsRandom!).toBeGreaterThan(g.need!);
    expect(g.log).toMatchObject({ bestChoice: 'fold', correct: false });
  });

  it('the call is graded against the range, and the random-hand number is reported for comparison', () => {
    const s = rockyBetsTheFlop('Kh Qd');
    const g = gradePokerDecision(s, 0, 'call', mulberry32(2))!;
    expect(g.vsRandom).toBeGreaterThan(g.equity);
    expect(g.text).toMatch(/Rocky bets with two pair or better, and never bluffs\./);
    expect(g.text).toMatch(/against random hands/);
    expect(g.log.bestChoice).toBe(g.equity >= g.need! ? 'call' : 'fold');
  });

  it("bots' ranges only rule hands out: a bot that has not acted can hold anything", () => {
    const s = newHand(
      Array.from({ length: 3 }, (_, i) => ({
        name: `P${i}`,
        stack: 200,
        isHero: i === 0,
        profileId: 'rock',
      })),
      0,
      1,
      2,
      mulberry32(3),
    );
    expect(representedRange(s, 2, []).combos).toHaveLength(1326);
  });
});
