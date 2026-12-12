/**
 * Exact helpers behind the Intermediate and Advanced Probability Basics levels and drills: a bet's
 * moments, the spread of a session, "at least once" (the complement rule), Bayes updates and
 * binomial tails. Probabilities stay exact fractions until a square root or a display needs a decimal.
 */
import { frac, fracAdd, fracDiv, fracMul, fracSub, fracToNumber, type Fraction } from '../core/combinatorics';
import { randInt } from '../core/rng';
import { simulate } from '../core/simulate';
import { confidenceInterval95 } from '../core/stats';

const ONE = frac(1);
const toFrac = (x: number | Fraction): Fraction => (typeof x === 'number' ? frac(x) : x);
const pow = (f: Fraction, n: number): Fraction => frac(f.numerator ** BigInt(n), f.denominator ** BigInt(n));

/** One result of a bet: its exact chance and what it pays, in units (a loss is negative). */
export interface BetOutcome {
  p: Fraction;
  value: Fraction;
}

/** A bet that wins `win` units with probability p and otherwise loses `lose` units. */
export function simpleBet(p: Fraction, win: number | Fraction, lose: number | Fraction = 1): BetOutcome[] {
  return [
    { p, value: toFrac(win) },
    { p: fracSub(ONE, p), value: fracMul(toFrac(lose), frac(-1)) },
  ];
}

/** EV, E[X²] and variance (exact), and the SD per bet. */
export function moments(outcomes: BetOutcome[]): {
  ev: Fraction;
  ex2: Fraction;
  variance: Fraction;
  sd: number;
} {
  let total = frac(0);
  let ev = frac(0);
  let ex2 = frac(0);
  for (const o of outcomes) {
    total = fracAdd(total, o.p);
    ev = fracAdd(ev, fracMul(o.p, o.value));
    ex2 = fracAdd(ex2, fracMul(o.p, fracMul(o.value, o.value)));
  }
  if (total.numerator !== total.denominator) throw new Error('outcome chances must add up to 1');
  const variance = fracSub(ex2, fracMul(ev, ev));
  return { ev, ex2, variance, sd: Math.sqrt(fracToNumber(variance)) };
}

/**
 * The total after n independent bets: mean n·EV and SD √n·σ. `low`–`high` is mean ± 2 SD, the
 * normal approximation's range for roughly 95% of sessions.
 */
export function sessionSpread(outcomes: BetOutcome[], n: number) {
  const m = moments(outcomes);
  const mean = n * fracToNumber(m.ev);
  const sd = Math.sqrt(n) * m.sd;
  return { mean, sd, low: mean - 2 * sd, high: mean + 2 * sd };
}

/** P(at least one success in n independent tries) = 1 − (1 − p)^n, exact. */
export const atLeastOnce = (p: Fraction, n: number): Fraction => fracSub(ONE, pow(fracSub(ONE, p), n));

/** The fewest independent tries that make "at least one success" more likely than `target`. */
export function trialsToBeat(p: Fraction, target: Fraction): number {
  let n = 1;
  while (fracToNumber(fracSub(atLeastOnce(p, n), target)) <= 0) n++;
  return n;
}

/** Bayes: P(H | evidence) from P(H), P(evidence | H) and P(evidence | not H). */
export function posterior(prior: Fraction, pIfTrue: Fraction, pIfFalse: Fraction): Fraction {
  const yes = fracMul(prior, pIfTrue);
  return fracDiv(yes, fracAdd(yes, fracMul(fracSub(ONE, prior), pIfFalse)));
}

/**
 * P(X ≥ k) for X ~ Binomial(n, p): the exact sum of the terms, each built in log space so n in the
 * tens of thousands neither overflows nor underflows.
 */
export function binomialAtLeast(n: number, p: number, k: number): number {
  if (k <= 0 || p >= 1) return k <= n ? 1 : 0;
  if (k > n || p <= 0) return 0;
  const lp = Math.log(p);
  const lq = Math.log1p(-p);
  let logC = 0; // log C(n, i), built up from i = 0
  let sum = 0;
  for (let i = 1; i <= n; i++) {
    logC += Math.log(n - i + 1) - Math.log(i);
    if (i >= k) sum += Math.exp(logC + i * lp + (n - i) * lq);
  }
  return sum;
}

/**
 * A seeded Monte Carlo run of n spins of a European wheel, counting red (18 of 37 pockets): the
 * count, the share and its 95% interval, as the site's simulations report them.
 */
export function redSpins(n: number, seed: number) {
  const r = simulate({ n, seed, trial: (rng) => ({ key: randInt(rng, 37) < 18 ? 'red' : 'other' }) });
  const reds = r.counts.red ?? 0;
  return { reds, share: reds / r.n, ci: confidenceInterval95(reds / r.n, r.n) };
}
