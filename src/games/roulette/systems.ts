/**
 * Betting-system simulator: even-money bets on red with flat, Martingale, Fibonacci or
 * D'Alembert sizing, over many independent sessions. Shows that systems change the shape of
 * results (many small wins, rare large losses) but not the expected value per unit wagered.
 */
import { mulberry32 } from '../../core/rng';
import { colorOf, spinWheel, type WheelType } from './wheel';

export type System = 'flat' | 'martingale' | 'fibonacci' | 'dalembert';

export const SYSTEM_INFO: Record<System, { label: string; rule: string }> = {
  flat: { label: 'Flat betting', rule: 'Bet the same amount every spin.' },
  martingale: {
    label: 'Martingale',
    rule: 'Double the bet after every loss; go back to the base bet after a win.',
  },
  fibonacci: {
    label: 'Fibonacci',
    rule: 'After a loss move one step up 1, 1, 2, 3, 5, 8…; after a win move two steps back.',
  },
  dalembert: { label: "D'Alembert", rule: 'Add one unit after a loss, remove one after a win.' },
};

export interface SystemParams {
  system: System;
  wheel: WheelType;
  base: number;
  bankroll: number;
  spins: number;
  tableMax: number;
  sessions: number;
  seed: number;
}

export interface SystemResult {
  finals: number[];
  meanNet: number;
  meanWagered: number;
  /** Realized loss per unit wagered across all sessions (should be close to the house edge). */
  lossPerUnit: number;
  pAhead: number;
  pBroke: number;
  worst: number;
  best: number;
  edge: number;
}

const FIB = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584, 4181, 6765];

export function simulateSystem(p: SystemParams, onProgress?: (d: number, t: number) => void): SystemResult {
  const rng = mulberry32(p.seed);
  const finals: number[] = [];
  let totalWagered = 0;
  let broke = 0;
  const step = Math.max(1, Math.floor(p.sessions / 100));
  for (let s = 0; s < p.sessions; s++) {
    let bank = p.bankroll;
    let units = 1; // D'Alembert
    let fibIdx = 0;
    let bet = p.base;
    let wasBroke = false;
    for (let i = 0; i < p.spins; i++) {
      const want =
        p.system === 'flat'
          ? p.base
          : p.system === 'martingale'
            ? bet
            : p.system === 'fibonacci'
              ? p.base * FIB[Math.min(fibIdx, FIB.length - 1)]
              : p.base * units;
      const stake = Math.min(want, p.tableMax, bank);
      if (stake < p.base) {
        wasBroke = true;
        break;
      }
      totalWagered += stake;
      const win = colorOf(spinWheel(rng, p.wheel)) === 'red';
      bank += win ? stake : -stake;
      if (p.system === 'martingale') bet = win ? p.base : Math.min(stake * 2, p.tableMax);
      if (p.system === 'fibonacci') fibIdx = win ? Math.max(0, fibIdx - 2) : fibIdx + 1;
      if (p.system === 'dalembert') units = win ? Math.max(1, units - 1) : units + 1;
    }
    if (wasBroke) broke++;
    finals.push(bank - p.bankroll);
    if (onProgress && s % step === 0) onProgress(s, p.sessions);
  }
  const sum = finals.reduce((a, b) => a + b, 0);
  return {
    finals: finals.sort((a, b) => a - b),
    meanNet: sum / p.sessions,
    meanWagered: totalWagered / p.sessions,
    lossPerUnit: -sum / totalWagered,
    pAhead: finals.filter((f) => f > 0).length / p.sessions,
    pBroke: broke / p.sessions,
    worst: finals[0],
    best: finals[finals.length - 1],
    edge: p.wheel === 'european' ? 1 / 37 : 2 / 38,
  };
}
