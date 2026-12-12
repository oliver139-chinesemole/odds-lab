// @vitest-environment jsdom
/**
 * The counting boss table (bj-30): what a player at the table can count, how index plays and
 * insurance are graded at a true count, the between-hands count check-in, and the flow in the DOM.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { newShoe, parseCards, type ShoeState } from '../../src/core/cards';
import { mulberry32 } from '../../src/core/rng';
import type { DecisionLog } from '../../src/features/trainer/types';
import { BlackjackTable, gradeAction } from '../../src/games/blackjack/components/BlackjackTable';
import {
  applyIndex,
  decksShown,
  gradeCountCheck,
  gradeCountedInsurance,
  indexDecision,
  tableCount,
} from '../../src/games/blackjack/countTable';
import { applyAction, cardValue, dealRound, takeInsurance } from '../../src/games/blackjack/engine';
import { DEFAULT_RULES, type RuleConfig } from '../../src/games/blackjack/rules';
import { indexTableSync, strategySync } from '../../src/games/blackjack/strategyClient';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const rules: RuleConfig = { ...DEFAULT_RULES };
const chart = strategySync(rules);
const idx = indexTableSync(rules);
const play = (id: string) => idx.plays.find((p) => p.play.id === id)!;

/** A shoe whose next cards are exactly `codes`, then a normal shoe. */
function stacked(codes: string): ShoeState {
  const filler = newShoe(6, mulberry32(3)).cards;
  return { cards: [...parseCards(codes), ...filler], next: 0, cutIndex: 1000, nDecks: 6 };
}

describe('what a player at the table can count', () => {
  it('reads decks left off the tray to the nearest half deck', () => {
    expect([156, 130, 143, 10, 0].map(decksShown)).toEqual([3, 2.5, 3, 0.5, 0.5]);
  });
  it('counts every dealt card except the face-down hole card', () => {
    const shoe = { ...stacked('Ks 5d 3c Ah 9s 2h'), next: 6 };
    const hole = shoe.cards[3];
    const c = tableCount(shoe, [hole]);
    expect(c.running).toBe(2); // K −1, 5 +1, 3 +1, 9 0, 2 +1 (the ace is still face down)
    expect(c.unseen).toBe(shoe.cards.length - 6 + 1);
    expect(tableCount(shoe).running).toBe(1);
    expect(c.trueCount).toBeCloseTo(2 / decksShown(c.unseen), 12);
  });
});

describe('index decisions at a true count', () => {
  it('16 vs 10 (index 0, rising): stand from 0, hit below −1, either in between', () => {
    const r = play('h16v10');
    expect(indexDecision(r, 0.3)).toMatchObject({ best: 'stand', acceptable: ['stand'] });
    expect(indexDecision(r, -0.5).acceptable.sort()).toEqual(['hit', 'stand']);
    expect(indexDecision(r, -1.2)).toMatchObject({ best: 'hit', acceptable: ['hit'] });
  });
  it('12 vs 4 (falling): hit at its index or lower, stand a whole count above', () => {
    const r = play('h12v4');
    const i = r.index!;
    expect(indexDecision(r, i - 0.5).best).toBe('hit');
    expect(indexDecision(r, i + 1.2)).toMatchObject({ best: 'stand', acceptable: ['stand'] });
  });
  it('the gap is the engine’s EV difference, interpolated between whole counts', () => {
    const r = play('h16v10');
    const at = (tc: number) => r.evs.find((e) => e.tc === tc)!;
    expect(indexDecision(r, 2).gap).toBeCloseTo(at(2).deviation - at(2).basic, 12);
    const mid = (at(2).deviation - at(2).basic + at(3).deviation - at(3).basic) / 2;
    expect(indexDecision(r, 2.5).gap).toBeCloseTo(mid, 12);
  });
});

describe('grading a hand at the counting table', () => {
  const grade = (codes: string, action: 'hit' | 'stand' | 'double' | 'split', tc: number, hits = 0) => {
    // Deal order: player, dealer up, player, dealer hole.
    let r = dealRound(rules, stacked(codes), [10]);
    if (r.phase === 'insurance') r = takeInsurance(r, [0]);
    for (let i = 0; i < hits; i++) r = applyAction(r, 'hit');
    const values = r.hands[r.active].cards.map(cardValue);
    return applyIndex(gradeAction(chart, r, action), idx, values, cardValue(r.dealer[0]), action, tc);
  };
  it('16 vs 10: standing is right at a high count and costs EV at a low one', () => {
    expect(grade('Ts Th 6d 9c', 'stand', 2.4)).toMatchObject({ best: 'stand', correct: true, evLoss: 0 });
    const hit = grade('Ts Th 6d 9c', 'hit', 2.4);
    expect(hit.correct).toBe(false);
    expect(hit.evLoss).toBeCloseTo(indexDecision(play('h16v10'), 2.4).gap, 12);
    expect(grade('Ts Th 6d 9c', 'hit', -2.5)).toMatchObject({ best: 'hit', correct: true });
  });
  it('a splittable pair is not an index play: 8,8 vs 10 still splits', () => {
    expect(grade('8s Th 8d 9c', 'split', 3).best).toBe('split');
  });
  it('a three-card 11 vs A can’t double, so the chart’s hit stands', () => {
    // 5, 4 then a 2: hard 11 on three cards against an ace (the dealer peeked: no blackjack).
    const g = grade('5s Ah 4d 9c 2h', 'hit', 4, 1);
    expect(g.best).toBe('hit');
    expect(g.correct).toBe(true);
  });
  it('insurance follows the insurance index', () => {
    const r = play('ins');
    expect(gradeCountedInsurance(idx, r.index! + 0.4, true)).toMatchObject({ best: 'take', correct: true });
    expect(gradeCountedInsurance(idx, 0, true)).toMatchObject({ best: 'decline', correct: false });
    expect(gradeCountedInsurance(idx, 0, true).evLoss).toBeGreaterThan(0);
    expect(gradeCountedInsurance(idx, r.index! - 0.5, false).correct).toBe(true);
  });
});

describe('the count check-in', () => {
  it('needs the exact running count and a true count within half a point', () => {
    const c = { running: 5, unseen: 104, decksLeft: 2, trueCount: 2.5 };
    expect(gradeCountCheck(c, 5, 2.5)).toEqual({ runningOk: true, trueOk: true });
    expect(gradeCountCheck(c, 4, 3)).toEqual({ runningOk: false, trueOk: true });
    expect(gradeCountCheck(c, 5, 3.1)).toEqual({ runningOk: true, trueOk: false });
  });
});

describe('the counting table in the DOM', () => {
  let container: HTMLDivElement;
  beforeAll(() => vi.useFakeTimers());
  afterEach(() => container?.remove());

  const click = (text: RegExp) => {
    const b = [...container.querySelectorAll('button')].find((x) => text.test(x.textContent ?? ''));
    if (!b) throw new Error(`No button ${text}: ${container.textContent}`);
    act(() => b.click());
  };
  const has = (text: RegExp) =>
    [...container.querySelectorAll('button')].some((x) => text.test(x.textContent ?? ''));

  it('asks for the count between hands and logs both answers', () => {
    const decisions: DecisionLog[] = [];
    container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    act(() =>
      root.render(
        <BlackjackTable
          rules={rules}
          seed={11}
          start={500}
          rounds={3}
          count={{ checkEvery: 1 }}
          onDecision={(d) => decisions.push(d)}
          onFinish={() => {}}
        />,
      ),
    );
    click(/^Deal/);
    for (let i = 0; i < 6 && (has(/No insurance/) || has(/^Stand/)); i++) {
      if (has(/No insurance/)) click(/No insurance/);
      else click(/^Stand/);
    }
    act(() => vi.advanceTimersByTime(10_000));
    click(/Next round/);
    expect(container.textContent).toContain('Count check');
    const inputs = container.querySelectorAll('input');
    expect(inputs).toHaveLength(2);
    const set = (el: HTMLInputElement, v: string) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      act(() => {
        setter.call(el, v);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
    };
    set(inputs[0], '0');
    set(inputs[1], '0');
    click(/^Check/);
    const checks = decisions.filter((d) => d.spot === 'running-count' || d.spot === 'true-count');
    expect(checks.map((d) => d.spot)).toEqual(['running-count', 'true-count']);
    expect(checks[0].correct).toBe(checks[0].bestChoice === '0');
    expect(has(/^Deal/)).toBe(true);
    act(() => root.unmount());
  });
});
