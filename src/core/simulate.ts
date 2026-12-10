/**
 * Generic Monte Carlo runner. Pure and synchronous so it can be unit-tested directly;
 * the browser runs it inside a Web Worker (src/workers/sim.worker.ts) so the UI stays responsive.
 */
import { mulberry32, type Rng } from './rng';
import { confidenceInterval95, meanInterval95, type Interval } from './stats';

/** One trial's result: a category (e.g. "banker") and/or a numeric payoff in units. */
export interface Outcome {
  key?: string;
  value?: number;
}

export interface SimResult {
  n: number;
  seed: number;
  counts: Record<string, number>;
  sum: number;
  sumSq: number;
  ms: number;
}

export interface SimulateOptions {
  /** Called once per trial. Must use only the provided rng for randomness. */
  trial: (rng: Rng) => Outcome;
  n: number;
  seed: number;
  /** Called roughly every 1% with the number of completed trials. */
  onProgress?: (done: number, total: number) => void;
  /** Return true to stop early; the partial result is returned. */
  isCancelled?: () => boolean;
}

export function simulate({ trial, n, seed, onProgress, isCancelled }: SimulateOptions): SimResult {
  const rng = mulberry32(seed);
  const counts: Record<string, number> = {};
  let sum = 0;
  let sumSq = 0;
  let done = 0;
  const step = Math.max(1, Math.floor(n / 100));
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  for (let i = 0; i < n; i++) {
    const o = trial(rng);
    if (o.key !== undefined) counts[o.key] = (counts[o.key] ?? 0) + 1;
    if (o.value !== undefined) {
      sum += o.value;
      sumSq += o.value * o.value;
    }
    done++;
    if (done % step === 0) {
      onProgress?.(done, n);
      if (isCancelled?.()) break;
    }
  }
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return { n: done, seed, counts, sum, sumSq, ms: t1 - t0 };
}

/** Proportion of trials with a given key, with its 95% CI. */
export function proportion(result: SimResult, key: string): Interval {
  const p = result.n ? (result.counts[key] ?? 0) / result.n : 0;
  return confidenceInterval95(p, result.n);
}

/** Mean payoff per trial, with its 95% CI. */
export function meanValue(result: SimResult): Interval {
  return meanInterval95(result.sum, result.sumSq, result.n);
}
