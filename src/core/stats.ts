/** Descriptive statistics and confidence intervals for simulated results. */

export const Z95 = 1.959963984540054;

export function mean(xs: readonly number[]): number {
  if (xs.length === 0) return NaN;
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

/** Sample variance (n − 1). */
export function variance(xs: readonly number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) * (x - m);
  return s / (xs.length - 1);
}

export function stdDev(xs: readonly number[]): number {
  return Math.sqrt(variance(xs));
}

export interface Interval {
  estimate: number;
  low: number;
  high: number;
  halfWidth: number;
  n: number;
}

/**
 * 95% CI for a proportion p observed over n trials. Uses the Wilson score interval, which
 * behaves well near 0 and 1; `halfWidth` is the normal-approximation half-width for "±" display.
 */
export function confidenceInterval95(p: number, n: number): Interval {
  if (n <= 0) return { estimate: p, low: 0, high: 1, halfWidth: Infinity, n };
  const z2 = Z95 * Z95;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const spread = (Z95 * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return {
    estimate: p,
    low: Math.max(0, center - spread),
    high: Math.min(1, center + spread),
    halfWidth: Z95 * Math.sqrt((p * (1 - p)) / n),
    n,
  };
}

/** 95% CI for a mean, from running sums (sum, sum of squares, n). */
export function meanInterval95(sum: number, sumSq: number, n: number): Interval {
  if (n < 2) return { estimate: n ? sum / n : NaN, low: -Infinity, high: Infinity, halfWidth: Infinity, n };
  const m = sum / n;
  const v = Math.max(0, (sumSq - n * m * m) / (n - 1));
  const hw = Z95 * Math.sqrt(v / n);
  return { estimate: m, low: m - hw, high: m + hw, halfWidth: hw, n };
}

/** Expected value of a discrete distribution: Σ p·x. */
export function expectedValue(outcomes: readonly { p: number; value: number }[]): number {
  let s = 0;
  for (const o of outcomes) s += o.p * o.value;
  return s;
}

/** Expected loss after N bets of size `bet` at a given house edge (edge as a fraction, e.g. 0.0106). */
export function expectedLoss(bet: number, rounds: number, houseEdge: number): number {
  return bet * rounds * houseEdge;
}

/** Percentile of a sorted array (linear interpolation). q in [0,1]. */
export function percentileSorted(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function intervalsOverlap(
  a: { low: number; high: number },
  b: { low: number; high: number },
): boolean {
  return a.low <= b.high && b.low <= a.high;
}
