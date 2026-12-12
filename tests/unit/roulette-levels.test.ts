/** Roulette Intermediate and Advanced levels: answers, plans and table talk checked against the engines. */
import { describe, expect, it } from 'vitest';
import { frac, fracToNumber } from '../../src/core/combinatorics';
import { mulberry32 } from '../../src/core/rng';
import { getLevel } from '../../src/features/campaign/levels';
import type { LevelDef, LevelStep } from '../../src/features/campaign/types';
import { BIAS_LESSON, detectionRate, spinCounts } from '../../src/games/roulette/bias';
import { boldPlay } from '../../src/games/roulette/bold';
import { bundleEV, bundleNet, CALL_BETS } from '../../src/games/roulette/callBets';
import { betEV, evenMoneyEV, winFraction } from '../../src/games/roulette/engine';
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
/** The evLoss of the option starting with `label` in a choice step. */
const option = (id: string, spot: string, label: string) => {
  const step = level(id).setup.steps!.find((s) => s.kind === 'choice' && s.spot === spot);
  if (step?.kind !== 'choice') throw new Error(`${id}: no choice ${spot}`);
  return step.options.find((o) => o.label.startsWith(label))!.evLoss;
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
    expect(JSON.stringify(level('rl-09').setup.steps)).toContain(`wipes out ${s.bustLoss / 5} wins of 5`);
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
  it('rl-11: zero rules, priced by the engine', () => {
    const lp = (w: WheelType) => -fracToNumber(evenMoneyEV(w, 'laPartage'));
    expect(numeric('rl-11', 'house edge on red').answer).toBeCloseTo(100 * lp('european'), 2);
    // En prison's EV is (1/37)·V, V the held bet's net value per unit; a held 10-chip bet returns 10·(1 + V).
    const v = fracToNumber(evenMoneyEV('european', 'enPrison')) * 37;
    expect(numeric('rl-11', 'held bet worth').answer).toBeCloseTo(10 * (1 + v), 9);
    expect(option('rl-11', 'partage-number', '17')).toBeCloseTo(edge('european') - lp('european'), 4);
    expect(option('rl-11', 'partage-dozen', 'First dozen')).toBeCloseTo(edge('european') - lp('european'), 4);
    const once = -fracToNumber(evenMoneyEV('european', 'enPrisonOnce'));
    expect(option('rl-11', 'prison-rule', 'Table B')).toBeCloseTo(once - lp('european'), 4);
    expect(option('rl-11', 'surrender', 'European')).toBeCloseTo(edge('european') - lp('american'), 4);
    expect(option('rl-11', 'surrender', 'American, nothing')).toBeCloseTo(
      edge('american') - lp('american'),
      4,
    );
  });

  it('rl-12: bold play doubles 100 chips with one spin', () => {
    expect(numeric('rl-12', 'all 100 on red').answer).toBeCloseTo(
      100 * fracToNumber(boldPlay(frac(18, 37), 100, 200)),
      2,
    );
  });

  it('rl-13: the seeded wheels behind the chi-square lesson', () => {
    const fair = spinCounts(BIAS_LESSON.fairSeed, BIAS_LESSON.spins);
    expect(BIAS_LESSON.spins / 37).toBe(100);
    const prompt = questions('rl-13').find((s) => s.q.prompt.includes('counts run from'))!.q;
    const [lo, hi] = [Math.min(...fair), Math.max(...fair)];
    expect(prompt.prompt).toContain(`counts run from ${lo} to ${hi}`);
    expect(prompt.kind === 'choice' && prompt.options.join(' ')).toContain(`${hi - lo} more times`);
    expect(numeric('rl-13', 'What does it add').answer).toBe((120 - 100) ** 2 / 100);
    // "More than 4 times in 5": 5,000 spins clears 80%, 3,700 does not.
    const rate = (spins: number) =>
      detectionRate({ spins, bias: BIAS_LESSON.bias, trials: BIAS_LESSON.trials, seed: BIAS_LESSON.seed });
    expect(rate(5000).low).toBeGreaterThan(0.8);
    expect(rate(BIAS_LESSON.spins).high).toBeLessThan(0.8);
  });

  it('rl-14: call bets priced by enumerating the wheel', () => {
    const tiers = numeric('rl-14', 'Tiers');
    expect(Math.abs(tiers.answer + fracToNumber(bundleEV(CALL_BETS.tiers.bets)))).toBeLessThan(0.005);
    expect(numeric('rl-14', '26 lands').answer).toBe(bundleNet(CALL_BETS.voisins.bets, 26));
    const chips = (k: keyof typeof CALL_BETS) => CALL_BETS[k].bets.reduce((s, b) => s + b.chips, 0);
    expect([chips('voisins'), chips('tiers'), chips('jeuZero')]).toEqual([9, 6, 4]);
    expect([CALL_BETS.voisins.covers.length, CALL_BETS.tiers.covers.length]).toEqual([17, 12]);
    expect(CALL_BETS.jeuZero.covers).toHaveLength(7);
    const lp = -fracToNumber(evenMoneyEV('european', 'laPartage'));
    expect(option('rl-14', 'call-or-red', 'Voisins')).toBeCloseTo(edge('european') - lp, 4);
  });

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
