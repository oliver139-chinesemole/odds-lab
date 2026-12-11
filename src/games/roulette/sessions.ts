/**
 * Exact session math for flat bets and Martingale series. Everything is a BigInt fraction: a session
 * of N spins of one bet is binomial (wins W ~ Bin(N, k/n)), so its results are enumerated exactly.
 */
import { frac, fracAdd, fracMul, fracSub, fracToNumber, nCr, type Fraction } from '../../core/combinatorics';
import { BET_INFO, betEV, type BetType } from './engine';
import { pocketCount, type WheelType } from './wheel';

/** Mean and variance of one 1-unit bet (exact), and its SD. */
export function betMoments(
  type: BetType,
  wheel: WheelType,
): { mean: Fraction; variance: Fraction; sd: number } {
  const n = pocketCount(wheel);
  const { pays, covers: k } = BET_INFO[type];
  const mean = betEV(type, wheel);
  const m2 = frac(k * pays * pays + (n - k), n);
  const variance = fracSub(m2, fracMul(mean, mean));
  return { mean, variance, sd: Math.sqrt(fracToNumber(variance)) };
}

/** Every possible net result of N one-unit spins of a bet, with its exact probability. */
export function sessionNets(type: BetType, wheel: WheelType, spins: number): { net: number; p: Fraction }[] {
  const n = BigInt(pocketCount(wheel));
  const { pays, covers } = BET_INFO[type];
  const k = BigInt(covers);
  const total = n ** BigInt(spins);
  const out: { net: number; p: Fraction }[] = [];
  for (let w = 0; w <= spins; w++) {
    const ways = nCr(spins, w) * k ** BigInt(w) * (n - k) ** BigInt(spins - w);
    out.push({ net: pays * w - (spins - w), p: frac(ways, total) });
  }
  return out;
}

/** Exact chances of being ahead, exactly even, or behind after N one-unit spins. */
export function sessionOutcome(
  type: BetType,
  wheel: WheelType,
  spins: number,
): { ahead: Fraction; even: Fraction; behind: Fraction } {
  const n = BigInt(pocketCount(wheel));
  const total = n ** BigInt(spins);
  const ways = { ahead: 0n, even: 0n, behind: 0n };
  for (const { net, p } of sessionNets(type, wheel, spins)) {
    // Back to a count of pocket sequences over the common denominator n^N.
    const count = (p.numerator * total) / p.denominator;
    ways[net > 0 ? 'ahead' : net < 0 ? 'behind' : 'even'] += count;
  }
  return { ahead: frac(ways.ahead, total), even: frac(ways.even, total), behind: frac(ways.behind, total) };
}

/** Chance an even-money bet loses k spins in a row: (losing pockets ÷ pockets)^k. */
export function lossStreak(k: number, wheel: WheelType): Fraction {
  const n = pocketCount(wheel);
  return frac(BigInt(n - 18) ** BigInt(k), BigInt(n) ** BigInt(k));
}

/** Chance something with probability p per try happens at least once in `times` tries. */
export function atLeastOnce(p: Fraction, times: number): Fraction {
  const q = fracSub(frac(1), p);
  return fracSub(frac(1), frac(q.numerator ** BigInt(times), q.denominator ** BigInt(times)));
}

export interface MartingaleSeries {
  /** The doubling bets the table allows: base, 2·base, … up to the table maximum. */
  bets: number[];
  /** Chance every bet loses (the series busts). */
  bust: Fraction;
  /** Chips lost when it busts: the sum of all the bets. */
  bustLoss: number;
  /** Expected result of one series (it wins the base unless it busts). */
  ev: Fraction;
  /** Expected chips wagered in one series. */
  wagered: Fraction;
}

/**
 * One Martingale series on red: bet the base, double after each loss, stop at the first win or when
 * the next double would exceed the table maximum. With m bets and q = P(loss):
 * EV = base·(1 − q^m) − (2^m − 1)·base·q^m = base·(1 − (2q)^m).
 */
export function martingaleSeries(base: number, tableMax: number, wheel: WheelType): MartingaleSeries {
  if (!(base > 0 && base <= tableMax)) throw new Error(`need 0 < base ≤ table maximum, got ${base}`);
  const bets: number[] = [];
  for (let b = base; b <= tableMax; b *= 2) bets.push(b);
  const bust = lossStreak(bets.length, wheel);
  const bustLoss = bets.reduce((s, b) => s + b, 0);
  const ev = fracSub(fracMul(frac(base), fracSub(frac(1), bust)), fracMul(frac(bustLoss), bust));
  // Bet i is placed only if the first i bets all lost.
  const wagered = bets.reduce((s, b, i) => fracAdd(s, fracMul(frac(b), lossStreak(i, wheel))), frac(0));
  return { bets, bust, bustLoss, ev, wagered };
}
