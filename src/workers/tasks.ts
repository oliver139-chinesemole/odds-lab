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
import { buildStrategy } from '../games/blackjack/strategy';
import { BlackjackSim, blackjackTrialFactory, countEdge } from '../games/blackjack/simulate';
import { indexTable } from '../games/blackjack/indices';
import { mulberry32 } from '../core/rng';
import type { RuleConfig } from '../games/blackjack/rules';
import { equity as pokerEquity } from '../games/poker/equity';
import { simulateSystem } from '../games/roulette/systems';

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

function bjEdge(p: { rules: RuleConfig; n: number; seed: number }, onProgress: ProgressFn): SimResult {
  return simulate({ trial: blackjackTrialFactory(p.rules), n: p.n, seed: p.seed, onProgress });
}

/** Per-hand payoff distribution of basic strategy (for the bankroll simulator). */
function bjDistribution(
  p: { rules: RuleConfig; n: number; seed: number },
  onProgress: ProgressFn,
): { p: number; value: number }[] {
  const sim = new BlackjackSim(p.rules);
  const rng = mulberry32(p.seed);
  const counts = new Map<number, number>();
  const step = Math.max(1, Math.floor(p.n / 100));
  for (let i = 0; i < p.n; i++) {
    const v = sim.playRound(rng);
    counts.set(v, (counts.get(v) ?? 0) + 1);
    if (i % step === 0) onProgress(i, p.n);
  }
  return [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([value, c]) => ({ value, p: c / p.n }));
}

export const tasks = {
  sim: runSim,
  bankroll: simulateBankroll,
  streakNext,
  longestRuns,
  baccaratStreakStats,
  bjStrategy: (rules: RuleConfig) => buildStrategy(rules),
  bjEdge,
  bjCount: countEdge,
  bjIndexPlays: indexTable,
  bjDistribution,
  pokerEquity,
  rouletteSystems: simulateSystem,
} satisfies Record<string, (params: never, onProgress: ProgressFn) => unknown>;

export type TaskId = keyof typeof tasks;
export type TaskParams<T extends TaskId> = Parameters<(typeof tasks)[T]>[0];
export type TaskResult<T extends TaskId> = ReturnType<(typeof tasks)[T]>;
