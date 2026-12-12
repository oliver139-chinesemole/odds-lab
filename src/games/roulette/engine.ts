/** Roulette bets, payouts and settlement. Probabilities are exact: pockets covered ÷ pockets. */
import { frac, fracMul, type Fraction } from '../../core/combinatorics';
import { DOUBLE_ZERO, pocketCount, RED_NUMBERS, type WheelType } from './wheel';

export type BetType =
  | 'straight'
  | 'split'
  | 'street'
  | 'corner'
  | 'fiveNumber'
  | 'sixLine'
  | 'column'
  | 'dozen'
  | 'red'
  | 'black'
  | 'odd'
  | 'even'
  | 'low'
  | 'high';

export const BET_INFO: Record<
  BetType,
  { label: string; pays: number; covers: number; americanOnly?: boolean; example: string }
> = {
  straight: { label: 'Straight up (one number)', pays: 35, covers: 1, example: '17' },
  split: { label: 'Split (two numbers)', pays: 17, covers: 2, example: '17–18' },
  street: { label: 'Street (three numbers)', pays: 11, covers: 3, example: '16–17–18' },
  corner: { label: 'Corner (four numbers)', pays: 8, covers: 4, example: '17–18–20–21' },
  fiveNumber: {
    label: 'Five-number (0, 00, 1, 2, 3)',
    pays: 6,
    covers: 5,
    americanOnly: true,
    example: '0–00–1–2–3',
  },
  sixLine: { label: 'Six line (six numbers)', pays: 5, covers: 6, example: '13–18' },
  column: { label: 'Column', pays: 2, covers: 12, example: '1st column' },
  dozen: { label: 'Dozen', pays: 2, covers: 12, example: '1–12' },
  red: { label: 'Red', pays: 1, covers: 18, example: 'red' },
  black: { label: 'Black', pays: 1, covers: 18, example: 'black' },
  odd: { label: 'Odd', pays: 1, covers: 18, example: 'odd' },
  even: { label: 'Even', pays: 1, covers: 18, example: 'even' },
  low: { label: 'Low (1–18)', pays: 1, covers: 18, example: '1–18' },
  high: { label: 'High (19–36)', pays: 1, covers: 18, example: '19–36' },
};

/** Exact win probability of a bet type on a wheel. */
export function winFraction(type: BetType, wheel: WheelType): Fraction {
  return frac(BET_INFO[type].covers, pocketCount(wheel));
}

/** Exact EV per unit: (pays + 1) · P(win) − 1. */
export function betEV(type: BetType, wheel: WheelType): Fraction {
  const n = pocketCount(wheel);
  const k = BET_INFO[type].covers;
  return frac((BET_INFO[type].pays + 1) * k - n, n);
}

/**
 * Zero rules for even-money bets (red, black, odd, even, low, high):
 * - `laPartage`: a zero (or 00) takes only half the bet (on an American wheel this is "surrender");
 * - `enPrison`: a zero holds the bet for the next spin: its color frees it (no win), the other color
 *   loses it, and another zero keeps it waiting;
 * - `enPrisonOnce`: the same, but a second zero loses it.
 */
export type EvenMoneyRule = 'standard' | 'laPartage' | 'enPrison' | 'enPrisonOnce';

/**
 * Exact EV per unit of an even-money bet under a zero rule. With n pockets, z zeros, 18 winning and
 * 18 losing pockets, a held bet is worth V (net) where V = (18·0 − 18 + z·V′)/n; for `enPrison`
 * V′ = V, so V = −18/(n − z) = −½; for `enPrisonOnce` V′ = −1.
 */
export function evenMoneyEV(wheel: WheelType, rule: EvenMoneyRule): Fraction {
  const n = pocketCount(wheel);
  const z = n - 36;
  const onZero = {
    standard: frac(-1),
    laPartage: frac(-1, 2),
    enPrison: frac(-18, n - z),
    enPrisonOnce: frac(-18 - z, n),
  }[rule];
  // 18 wins (+1), 18 losses (−1) cancel; the zeros decide the edge.
  return fracMul(frac(z, n), onZero);
}

export interface PlacedBet {
  type: BetType;
  /** Pockets covered (37 = 00). */
  numbers: number[];
  amount: number;
  label: string;
}

export function outsideNumbers(type: BetType, index = 0): number[] {
  const all = Array.from({ length: 36 }, (_, i) => i + 1);
  switch (type) {
    case 'red':
      return all.filter((n) => RED_NUMBERS.has(n));
    case 'black':
      return all.filter((n) => !RED_NUMBERS.has(n));
    case 'odd':
      return all.filter((n) => n % 2 === 1);
    case 'even':
      return all.filter((n) => n % 2 === 0);
    case 'low':
      return all.slice(0, 18);
    case 'high':
      return all.slice(18);
    case 'dozen':
      return all.slice(index * 12, index * 12 + 12);
    case 'column':
      return all.filter((n) => (n - 1) % 3 === index);
    case 'fiveNumber':
      return [0, DOUBLE_ZERO, 1, 2, 3];
    default:
      return [];
  }
}

/** Net result of a bet after a spin. */
export function settle(bet: PlacedBet, pocket: number): number {
  return bet.numbers.includes(pocket) ? bet.amount * BET_INFO[bet.type].pays : -bet.amount;
}

/** Discrete payoff distribution per unit (for the bankroll simulator). */
export function rouletteOutcomes(type: BetType, wheel: WheelType): { p: number; value: number }[] {
  const n = pocketCount(wheel);
  const k = BET_INFO[type].covers;
  return [
    { p: k / n, value: BET_INFO[type].pays },
    { p: 1 - k / n, value: -1 },
  ];
}
