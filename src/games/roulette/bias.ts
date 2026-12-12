/**
 * Is this wheel biased? Pearson's chi-square test on pocket counts from a single-zero wheel
 * (37 pockets, 36 degrees of freedom), with seeded simulated spins.
 *
 * - chiSquare: Σ (O − E)² / E against equal expected counts.
 * - chiSquareSurvival: P(χ² ≥ x). For even df = 2k it has the closed form e^(−x/2) Σ_{i<k} (x/2)^i / i!.
 * - detectionRate: seeded Monte Carlo of how often the test flags a wheel, with its 95% CI.
 */
import { deriveSeed, mulberry32 } from '../../core/rng';
import { confidenceInterval95, type Interval } from '../../core/stats';
import { pocketCount, spinWheel } from './wheel';

const POCKETS = pocketCount('european');
export const WHEEL_DF = POCKETS - 1;

/** The seeded examples in the campaign lesson rl-13 ("Is this wheel biased?"). */
export const BIAS_LESSON = {
  spins: 3700,
  fairSeed: 2026,
  biasedSeed: 14,
  bias: { pocket: 17, factor: 1.5 },
  /** Monte Carlo runs per session length, and their seed. */
  trials: 2000,
  seed: 7,
} as const;

/** One pocket `factor` times as likely as each of the others. */
export interface WheelBias {
  pocket: number;
  factor: number;
}

/** How often each pocket (0–36) lands in `spins` seeded spins, optionally of a biased wheel. */
export function spinCounts(seed: number, spins: number, bias?: WheelBias): number[] {
  const rng = mulberry32(seed);
  const counts = new Array<number>(POCKETS).fill(0);
  for (let i = 0; i < spins; i++) {
    if (!bias) {
      counts[spinWheel(rng, 'european')]++;
      continue;
    }
    // Weights: `factor` for the biased pocket, 1 for each of the other 36.
    const u = rng() * (POCKETS - 1 + bias.factor);
    if (u < bias.factor) counts[bias.pocket]++;
    else {
      const k = Math.floor(u - bias.factor);
      counts[k < bias.pocket ? k : k + 1]++;
    }
  }
  return counts;
}

/** Pearson's statistic against equal expected counts. */
export function chiSquare(counts: readonly number[]): number {
  const expected = counts.reduce((s, x) => s + x, 0) / counts.length;
  return counts.reduce((s, o) => s + (o - expected) ** 2 / expected, 0);
}

/** P(χ² ≥ x) with an even number of degrees of freedom (closed form). */
export function chiSquareSurvival(x: number, df: number): number {
  if (!Number.isInteger(df) || df < 2 || df % 2) throw new Error(`even degrees of freedom only, got ${df}`);
  if (x <= 0) return 1;
  const half = x / 2;
  let term = Math.exp(-half);
  let sum = term;
  for (let i = 1; i < df / 2; i++) {
    term *= half / i;
    sum += term;
  }
  return Math.min(1, sum);
}

/** The value a χ² statistic exceeds with probability alpha (bisection). */
export function chiSquareCritical(alpha: number, df: number): number {
  let lo = 0;
  let hi = df;
  while (chiSquareSurvival(hi, df) > alpha) hi *= 2;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (chiSquareSurvival(mid, df) > alpha) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Seeded Monte Carlo: the share of `trials` sessions of `spins` spins in which the test at level
 * `alpha` flags the wheel, with its 95% Wilson interval. Without a bias this is the false-alarm rate.
 */
export function detectionRate(opts: {
  spins: number;
  trials: number;
  seed: number;
  bias?: WheelBias;
  alpha?: number;
}): Interval {
  const critical = chiSquareCritical(opts.alpha ?? 0.05, WHEEL_DF);
  let flagged = 0;
  for (let t = 0; t < opts.trials; t++)
    if (chiSquare(spinCounts(deriveSeed(opts.seed, t), opts.spins, opts.bias)) > critical) flagged++;
  return confidenceInterval95(flagged / opts.trials, opts.trials);
}
