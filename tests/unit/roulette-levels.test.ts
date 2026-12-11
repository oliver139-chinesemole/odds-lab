/** Roulette Intermediate and Advanced levels: answers, plans and table talk checked against the engines. */
import { describe, expect, it } from 'vitest';
import { fracToNumber } from '../../src/core/combinatorics';
import { mulberry32 } from '../../src/core/rng';
import { getLevel } from '../../src/features/campaign/levels';
import type { LevelDef, LevelStep } from '../../src/features/campaign/types';
import { betEV, winFraction } from '../../src/games/roulette/engine';
import { betMoments, martingaleSeries, sessionOutcome } from '../../src/games/roulette/sessions';
import { colorOf, DOUBLE_ZERO, spinWheel, type WheelType } from '../../src/games/roulette/wheel';

const level = (id: string) => getLevel(id)!;
const questions = (id: string) =>
  level(id).setup.steps!.filter((s): s is Extract<LevelStep, { kind: 'question' }> => s.kind === 'question');
/** The numeric answer of the question whose prompt contains `text`. */
const numeric = (id: string, text: string) => {
  const q = questions(id).find((s) => s.q.prompt.includes(text))!.q;
  if (q.kind !== 'numeric') throw new Error(`${id}: "${text}" is not numeric`);
  return q;
};
const edge = (wheel: WheelType) => -fracToNumber(betEV('red', wheel));
/** The pockets a boss level's seeded wheel lands on, in order. */
const spins = (l: LevelDef) => {
  const rng = mulberry32(l.setup.seed!);
  return Array.from({ length: l.setup.rounds! }, () => spinWheel(rng, l.setup.table!.wheel as WheelType));
};

describe('Roulette Intermediate', () => {
  it('rl-07: spread, the chance of finishing ahead, and the expected loss', () => {
    const sd = numeric('rl-07', 'SD of 100 single-number');
    expect(sd.answer).toBe(Number((10 * betMoments('straight', 'european').sd).toFixed(1)));
    const ahead = (t: 'red' | 'straight', n: number) => fracToNumber(sessionOutcome(t, 'european', n).ahead);
    // "More likely": one number finishes ahead more often than red, at 100 and at 1,000 spins.
    expect(ahead('straight', 100)).toBeGreaterThan(ahead('red', 100));
    expect(ahead('straight', 1000)).toBeGreaterThan(ahead('red', 1000));
    const loss = numeric('rl-07', '1,000 one-chip spins');
    expect(Math.abs(loss.answer - 1000 * edge('european'))).toBeLessThan(0.01);
  });

  it('rl-09: Martingale, base 5 and maximum 500', () => {
    const s = martingaleSeries(5, 500, 'european');
    expect(numeric('rl-09', 'How many losses in a row').answer).toBe(s.bets.length);
    expect(numeric('rl-09', 'cost you').answer).toBe(s.bustLoss);
    const series = numeric('rl-09', 'one series lose');
    expect(Math.abs(series.answer + fracToNumber(s.ev))).toBeLessThan(0.005);
  });

  it('rl-08: covering 30 numbers', () => {
    const chance = numeric('rl-08', 'chance one of them hits');
    expect(chance.answer).toBeCloseTo(100 * 30 * fracToNumber(winFraction('straight', 'european')), 2);
    expect(numeric('rl-08', 'net result').answer).toBe(35 - 29);
    const cost = numeric('rl-08', 'cost you per spin');
    expect(Math.abs(cost.answer - 30 * edge('european'))).toBeLessThanOrEqual(cost.tolerance);
  });

  it('rl-10: the stated plan is the table’s bet-size limit, and the table talk is true of the seeded wheel', () => {
    const l = level('rl-10');
    expect(l.setup.bankroll!.start * (l.setup.table!.maxShare as number)).toBe(16);
    const s = spins(l);
    // "Five reds in a row" before spin 22; "Double zero, twice tonight" before spin 34.
    expect(s.slice(16, 21).every((p) => colorOf(p) === 'red')).toBe(true);
    expect(s.slice(0, 33).filter((p) => p === DOUBLE_ZERO)).toHaveLength(2);
    const at = (text: string) => l.setup.events!.find((e) => 'text' in e && e.text.includes(text))!.at;
    expect(at('Five reds')).toBe(21);
    expect(at('Double zero')).toBe(33);
  });
});

describe('Roulette Advanced', () => {
  it('rl-16: the plan matches the table limit, and the table talk is true of the seeded wheel', () => {
    const l = level('rl-16');
    expect(l.setup.bankroll!.start * (l.setup.table!.maxShare as number)).toBe(30);
    const s = spins(l);
    expect(s.slice(0, 7).every((p) => colorOf(p) === 'black')).toBe(true);
    expect(s.slice(0, 19)).not.toContain(23);
    expect(s.slice(28, 33).filter((p) => p === 16)).toHaveLength(2);
    const at = (text: string) => l.setup.events!.find((e) => 'text' in e && e.text.includes(text))!.at;
    expect(at('Seven blacks')).toBe(7);
    expect(at('Twenty-three')).toBe(19);
    expect(at('Sixteen hit twice')).toBe(33);
  });
});
