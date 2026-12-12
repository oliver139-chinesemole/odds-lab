/**
 * Hi-Lo card counting: card tags, the running and true counts, and the average shoe at a true
 * count. Card values are 1..10 (1 = ace, 10 = any ten-value card), as in probability.ts.
 */
import { fullShoe, type Comp } from './probability';

/** Hi-Lo tag by card value (index 0 unused): 2–6 are +1, 7–9 are 0, tens and aces are −1. */
export const HI_LO: readonly number[] = [0, -1, 1, 1, 1, 1, 1, 0, 0, 0, -1];

export const hiLoTag = (value: number): number => HI_LO[value];

/** Running count after seeing these card values, starting from `start`. */
export const runningCount = (values: readonly number[], start = 0): number =>
  values.reduce((s, v) => s + HI_LO[v], start);

/** True count: the running count per deck still to be dealt. */
export const trueCount = (running: number, decksLeft: number): number => running / decksLeft;

/**
 * The average composition of the unseen cards at a Hi-Lo true count `tc`, with `decksLeft` decks
 * to go. The running count is R = tc × decksLeft, so the dealt cards held R more low cards (2–6)
 * than high ones (tens and aces). Spread evenly over the ranks of each group (high cards split
 * 4:1 between tens and aces, as in a full deck), the unseen cards are `decksLeft` fresh decks with
 * R/2 low cards swapped for R/2 high cards. Counts can be fractional: this is an average shoe.
 */
export function shoeAtTrueCount(decksLeft: number, tc: number): Comp {
  const r = tc * decksLeft;
  const comp = fullShoe(decksLeft);
  if (!r) return comp;
  for (let v = 2; v <= 6; v++) comp[v] -= r / 10;
  comp[10] += 0.4 * r;
  comp[1] += 0.1 * r;
  return comp;
}
