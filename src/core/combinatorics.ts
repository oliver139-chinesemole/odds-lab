/**
 * Exact combinatorics. Counts are BigInt so nothing overflows; fractions stay exact
 * as { numerator, denominator } and become decimals only for display.
 */

export interface Fraction {
  numerator: bigint;
  denominator: bigint;
}

export function factorial(n: number): bigint {
  if (n < 0 || !Number.isInteger(n)) throw new Error(`factorial of ${n}`);
  let r = 1n;
  for (let i = 2n; i <= BigInt(n); i++) r *= i;
  return r;
}

/** n choose k, exact. */
export function nCr(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  const kk = Math.min(k, n - k);
  let r = 1n;
  for (let i = 1; i <= kk; i++) {
    r = (r * BigInt(n - kk + i)) / BigInt(i);
  }
  return r;
}

/** n choose k as a plain number, for small cases inside hot loops (exact up to 2^53). */
export function nCrNumber(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const kk = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= kk; i++) r = (r * (n - kk + i)) / i;
  return Math.round(r);
}

function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

function big(x: bigint | number): bigint {
  return typeof x === 'bigint' ? x : BigInt(x);
}

export function frac(numerator: bigint | number, denominator: bigint | number = 1n): Fraction {
  let n = big(numerator);
  let d = big(denominator);
  if (d === 0n) throw new Error('Zero denominator');
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || 1n;
  return { numerator: n / g, denominator: d / g };
}

export const fracAdd = (a: Fraction, b: Fraction): Fraction =>
  frac(a.numerator * b.denominator + b.numerator * a.denominator, a.denominator * b.denominator);
export const fracSub = (a: Fraction, b: Fraction): Fraction =>
  frac(a.numerator * b.denominator - b.numerator * a.denominator, a.denominator * b.denominator);
export const fracMul = (a: Fraction, b: Fraction): Fraction =>
  frac(a.numerator * b.numerator, a.denominator * b.denominator);
export const fracDiv = (a: Fraction, b: Fraction): Fraction =>
  frac(a.numerator * b.denominator, a.denominator * b.numerator);

/** Decimal value. Scales big operands down first so the division keeps precision. */
export function fracToNumber(f: Fraction): number {
  const SCALE = 10n ** 18n;
  const scaled = (f.numerator * SCALE) / f.denominator;
  return Number(scaled) / 1e18;
}

export function fracToString(f: Fraction): string {
  return f.denominator === 1n ? f.numerator.toString() : `${f.numerator}/${f.denominator}`;
}

export function fracEquals(a: Fraction, b: Fraction): boolean {
  return a.numerator * b.denominator === b.numerator * a.denominator;
}
