// @vitest-environment jsdom
/** The craps table component: classic vs full layout, come bets on the felt, and grading. */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CrapsTable } from '../../src/games/craps/components/CrapsTable';
import { BET_INFO, CLASSIC_BETS, FULL_BETS } from '../../src/games/craps/table';
import type { DecisionLog } from '../../src/features/trainer/types';
import { useApp } from '../../src/store/appStore';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  // No deal delay: each roll settles synchronously.
  useApp.setState((s) => ({ settings: { ...s.settings, reducedMotion: 'on', sound: false } }));
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const spots = () => [...container.querySelectorAll<HTMLButtonElement>('button.bet-spot')];
/** A bet button's label (its first text node, before the hotkey and the payout). */
const labelOf = (b: HTMLButtonElement) => b.querySelector('span')!.firstChild!.textContent;
const spot = (label: string) => spots().find((b) => labelOf(b) === label)!;
const click = (b: HTMLElement) => act(() => b.click());
const rollBtn = () => container.querySelector<HTMLButtonElement>('button[data-roll]')!;
const pointOff = () => [...container.querySelectorAll('*')].some((e) => e.textContent === 'OFF');

function mount(props: Partial<Parameters<typeof CrapsTable>[0]>) {
  const logs: DecisionLog[] = [];
  act(() =>
    root.render(
      createElement(CrapsTable, { seed: 7, start: 300, onDecision: (d) => logs.push(d), ...props }),
    ),
  );
  return logs;
}

describe('CrapsTable layouts', () => {
  it('the classic table shows its ten bets, as before', () => {
    mount({});
    expect(spots().map(labelOf)).toEqual(CLASSIC_BETS.map((id) => BET_INFO[id].label));
    expect(container.textContent).toContain('odds (up to 3× pass)');
  });

  it('the full table offers every bet; come and lay wait for a point', () => {
    mount({ layout: 'full', odds: '345' });
    expect(spots()).toHaveLength(FULL_BETS.length);
    expect(spot(BET_INFO.come.label).disabled).toBe(true);
    expect(spot(BET_INFO.lay.label).disabled).toBe(true);
    expect(spot(BET_INFO.pass.label).disabled).toBe(false);
    expect(container.textContent).toContain('odds (3-4-5×)');
  });

  it('a come bet moves to its number and shows on the felt; bets are graded by edge', () => {
    const logs = mount({ layout: 'full', odds: '345' });
    // Seeded dice: bet the pass line until a point is set.
    for (let i = 0; i < 30 && pointOff(); i++) {
      if (!spot(BET_INFO.pass.label).disabled) click(spot(BET_INFO.pass.label));
      click(rollBtn());
    }
    expect(pointOff()).toBe(false);
    expect(spot(BET_INFO.come.label).disabled).toBe(false);
    // Come bets until one travels to a number.
    for (let i = 0; i < 30 && !container.querySelector('[data-testid="come-bets"]'); i++) {
      if (!spot(BET_INFO.come.label).disabled) click(spot(BET_INFO.come.label));
      if (!spot(BET_INFO.pass.label).disabled) click(spot(BET_INFO.pass.label));
      click(rollBtn());
    }
    expect(container.querySelector('[data-testid="come-bets"]')!.textContent).toMatch(
      /come 5 on (4|5|6|8|9|10)/,
    );
    // A place 5 (4% edge) is graded as a mistake; line and come bets as sound.
    click(spot(BET_INFO.place5.label));
    click(rollBtn());
    expect(logs.find((l) => l.choice === 'place5')?.correct).toBe(false);
    expect(logs.filter((l) => l.choice === 'come' || l.choice === 'pass').every((l) => l.correct)).toBe(true);
  });
});
