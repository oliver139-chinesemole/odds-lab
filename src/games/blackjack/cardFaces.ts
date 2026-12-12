/** Turning blackjack card values (1..10, 1 = ace) into cards and labels for drill spots. */
import { SUITS, type Card, type Rank } from '../../core/cards';
import { randInt, type Rng } from '../../core/rng';

export const upLabel = (v: number) => (v === 1 ? 'A' : String(v));

/** A random card of blackjack value v (10 → T/J/Q/K). */
export function cardOfValue(v: number, rng: Rng): Card {
  const suit = SUITS[randInt(rng, 4)];
  if (v === 1) return { rank: 14, suit };
  if (v === 10) return { rank: (10 + randInt(rng, 4)) as Rank, suit };
  return { rank: v as Rank, suit };
}

/** Short face label: A, K, Q, J, 10, 9 … 2. */
export const faceLabel = (c: Card): string =>
  c.rank === 14 ? 'A' : c.rank === 13 ? 'K' : c.rank === 12 ? 'Q' : c.rank === 11 ? 'J' : String(c.rank);

/** A count written the way counters say it: +3, −2, 0. */
export const signedCount = (n: number, digits = 0): string => {
  const s = Math.abs(n).toFixed(digits).replace(/\.0+$/, '');
  return Number(s) === 0 ? '0' : `${n > 0 ? '+' : '−'}${s}`;
};
