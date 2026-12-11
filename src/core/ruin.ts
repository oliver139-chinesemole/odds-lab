/**
 * Gambler's ruin: the chance of reaching `target` units before going broke, starting from `start`,
 * when every bet is one unit at even money and wins with probability p (q = 1 − p, r = q/p):
 *
 *   P = (1 − r^start) / (1 − r^target)   (p ≠ ½),   P = start / target   (p = ½).
 *
 * Computed in log space with expm1, so long or very unfair games neither overflow nor lose
 * precision: for r > 1, P = r^(start−target) · (1 − r^−start) / (1 − r^−target).
 */
export function gamblersRuin(p: number, start: number, target: number): number {
  if (!(p >= 0 && p <= 1)) throw new Error(`p must be a probability, got ${p}`);
  if (!Number.isInteger(start) || !Number.isInteger(target) || target < 1 || start < 0 || start > target)
    throw new Error(`need whole units with 0 ≤ start ≤ target, got ${start} and ${target}`);
  if (start === 0 || start === target) return start / target;
  if (p === 0) return 0;
  if (p === 1) return 1;
  const logR = Math.log((1 - p) / p);
  if (logR === 0) return start / target;
  if (logR < 0) return Math.expm1(start * logR) / Math.expm1(target * logR);
  return (Math.exp((start - target) * logR) * Math.expm1(-start * logR)) / Math.expm1(-target * logR);
}
