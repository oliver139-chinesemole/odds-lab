/** Short-stack push or fold from the small blind (no ICM): EV from fold equity and equity when called. */
import { describe, expect, it } from 'vitest';
import { parseCards } from '../../src/core/cards';
import { equity } from '../../src/games/poker/equity';
import { toInt } from '../../src/games/poker/evaluator';
import { parseRange, rangeCombos } from '../../src/games/poker/ranges';
import { pushFoldEV, SB_HANDS_AGAINST } from '../../src/games/poker/pushfold';

const two = (s: string) => parseCards(s).map(toInt) as [number, number];

describe('pushFoldEV', () => {
  it('there are C(50,2) = 1,225 hands the big blind can hold', () => {
    expect(SB_HANDS_AGAINST).toBe(1225);
  });

  it('P(call) counts his calling combos your cards don’t block', () => {
    expect(pushFoldEV({ hero: two('As Ad'), stack: 10, callRange: 'AA', samples: 2000 }).callCombos).toBe(1);
    expect(pushFoldEV({ hero: two('Ks Kd'), stack: 10, callRange: 'AA', samples: 2000 }).callCombos).toBe(6);
    const r = pushFoldEV({ hero: two('Ks 7d'), stack: 10, callRange: '66+, A9s+, ATo+, KQs', samples: 2000 });
    expect(r.callCombos).toBe(rangeCombos(parseRange('66+, A9s+, ATo+, KQs'), two('Ks 7d')).length);
    expect(r.pCall).toBeCloseTo(r.callCombos / 1225, 12);
  });

  it('EV(shove) = P(fold) × 1 + P(call) × (equity × 2S − S); EV(fold) = −0.5', () => {
    for (const stack of [5, 10, 20]) {
      const r = pushFoldEV({ hero: two('Qh 9d'), stack, callRange: '22+, A2+, K8s+, KTo+', samples: 20_000 });
      expect(r.evFold).toBe(-0.5);
      expect(r.evShove).toBeCloseTo(1 - r.pCall + r.pCall * (r.equity * 2 * stack - stack), 12);
      expect(r.evHalfWidth).toBeCloseTo(r.pCall * 2 * stack * r.halfWidth, 12);
    }
  });

  it('equity when called is the seeded Monte Carlo range equity, with its sample size and CI', () => {
    const labels = parseRange('22+, A2+');
    const r = pushFoldEV({ hero: two('Jh Ts'), stack: 10, callRange: '22+, A2+', samples: 50_000, seed: 3 });
    const mc = equity({
      hero: two('Jh Ts'),
      villains: [{ kind: 'range', labels }],
      board: [],
      samples: 50_000,
      seed: 3,
    });
    expect(r.equity).toBe(mc.equity);
    expect(r.halfWidth).toBe(mc.halfWidth);
    expect(r.samples).toBe(mc.n);
    expect(r.halfWidth).toBeGreaterThan(0);
    // Reproducible.
    expect(
      pushFoldEV({ hero: two('Jh Ts'), stack: 10, callRange: '22+, A2+', samples: 50_000, seed: 3 }),
    ).toEqual(r);
  });

  it('is unbiased: A♠A♦ against KK matches the exact average over the six KK combos', () => {
    const r = pushFoldEV({ hero: two('As Ad'), stack: 10, callRange: 'KK', samples: 200_000, seed: 5 });
    const combos = rangeCombos(['KK'], two('As Ad'));
    expect(combos).toHaveLength(6);
    const exact =
      combos.reduce(
        (s, c) =>
          s + equity({ hero: two('As Ad'), villains: [{ kind: 'hand', cards: c }], board: [] }).equity,
        0,
      ) / combos.length;
    expect(Math.abs(r.equity - exact)).toBeLessThan(r.halfWidth * 1.5);
  });

  it('deeper stacks make a weak shove worse; a wider calling range makes it worse too', () => {
    const at = (stack: number, range: string) =>
      pushFoldEV({ hero: two('Ks 7d'), stack, callRange: range, samples: 50_000, seed: 1 }).evShove;
    const tight = '66+, A9s+, ATo+, KQs';
    const loose = '22+, A2s+, A2o+, K8s+, KTo+, QTs+, QJo, JTs';
    expect(at(20, loose)).toBeLessThan(at(10, loose));
    expect(at(10, loose)).toBeLessThan(at(10, tight));
  });

  it('a calling range your cards block completely means he always folds', () => {
    // Not reachable with two hole cards against a pair range, so check the formula's edge directly.
    const r = pushFoldEV({ hero: two('As Ad'), stack: 10, callRange: '', samples: 1000 });
    expect(r.callCombos).toBe(0);
    expect(r.evShove).toBe(1);
  });
});
