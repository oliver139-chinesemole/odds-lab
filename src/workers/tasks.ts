/**
 * Registry of heavy computations that run inside the shared worker (sim.worker.ts).
 * Each task is a pure function: (params, onProgress) => result. Results must be
 * structured-cloneable (plain objects, arrays, numbers, strings).
 */
import { simulate, type Outcome, type SimResult } from '../core/simulate';
import type { Rng } from '../core/rng';
import { simulateBankroll } from '../features/bankroll-sim/simulateBankroll';
import { longestRuns, streakNext } from '../features/lessons/demoTasks';
import { trialFactories } from './trials';
import { baccaratStreakStats } from '../games/baccarat/streaks';

export type ProgressFn = (done: number, total: number) => void;

export interface SimTaskParams {
  trialId: keyof typeof trialFactories;
  trialParams?: unknown;
  n: number;
  seed: number;
}

function runSim(params: SimTaskParams, onProgress: ProgressFn): SimResult {
  const factory = trialFactories[params.trialId] as (p: unknown) => (rng: Rng) => Outcome;
  if (!factory) throw new Error(`Unknown trial: ${String(params.trialId)}`);
  return simulate({ trial: factory(params.trialParams), n: params.n, seed: params.seed, onProgress });
}

export const tasks = {
  sim: runSim,
  bankroll: simulateBankroll,
  streakNext,
  longestRuns,
  baccaratStreakStats,
} satisfies Record<string, (params: never, onProgress: ProgressFn) => unknown>;

export type TaskId = keyof typeof tasks;
export type TaskParams<T extends TaskId> = Parameters<(typeof tasks)[T]>[0];
export type TaskResult<T extends TaskId> = ReturnType<(typeof tasks)[T]>;
