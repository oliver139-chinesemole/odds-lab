/**
 * Blackjack probabilities: naturals, the dealer's final-total distribution (exact recursion over
 * the remaining shoe, or the infinite-deck approximation), and bust-if-hit.
 *
 * Card values are indexed 1..10 (1 = ace, 10 = any ten-value card). A composition is an array of
 * length 11 holding how many cards of each value remain (index 0 unused).
 */
import { frac, fracMul, type Fraction } from '../../core/combinatorics';

export type Comp = number[];

export function fullShoe(decks: number): Comp {
  const c = new Array(11).fill(4 * decks);
  c[0] = 0;
  c[10] = 16 * decks;
  return c;
}

export const compTotal = (c: Comp) => c.reduce((a, b) => a + b, 0);

export function removeCards(c: Comp, values: number[]): Comp {
  const out = c.slice();
  for (const v of values) {
    if (out[v] <= 0) throw new Error(`No ${v} left to remove`);
    out[v]--;
  }
  return out;
}

/** Exact chance of a natural from a fresh n-deck shoe: 2 · P(ace) · P(ten | ace). */
export function naturalFraction(decks: number): Fraction {
  const n = 52 * decks;
  return fracMul(frac(2 * 4 * decks, n), frac(16 * decks, n - 1));
}

/** Indices into a dealer distribution. */
export const D17 = 0,
  D18 = 1,
  D19 = 2,
  D20 = 3,
  D21 = 4,
  DBJ = 5,
  DBUST = 6;
export const DEALER_LABELS = ['17', '18', '19', '20', '21', 'Blackjack', 'Bust'];
export type DealerDist = number[];

export interface DealerOptions {
  h17: boolean;
  /** Draw probabilities stay fixed (no depletion): the infinite-deck model. */
  infinite?: boolean;
  /** Condition on the dealer not having blackjack (after a peek with A or 10 up). */
  peek?: boolean;
}

/**
 * Distribution of the dealer's final result given the upcard and the cards still in the shoe
 * (the upcard must already be removed from `comp`).
 */
export function dealerDistribution(up: number, comp: Comp, opts: DealerOptions): DealerDist {
  const memo = new Map<string, DealerDist>();
  const work = comp.slice();
  let remaining = compTotal(work);

  const rec = (hard: number, hasAce: boolean, n: number): DealerDist => {
    const total = hasAce && hard + 10 <= 21 ? hard + 10 : hard;
    const soft = hasAce && hard + 10 <= 21;
    const out = [0, 0, 0, 0, 0, 0, 0];
    if (n === 2 && total === 21) {
      out[DBJ] = 1;
      return out;
    }
    if (total > 21) {
      out[DBUST] = 1;
      return out;
    }
    if (total >= 18 || (total === 17 && !(soft && opts.h17))) {
      out[total - 17] = 1;
      return out;
    }
    const key = opts.infinite ? `${hard}|${hasAce}|${n}` : `${hard}|${hasAce}|${n}|${work.join(',')}`;
    const hit = memo.get(key);
    if (hit) return hit;
    // The hole card can't complete a natural if the dealer peeked and found none.
    const banned = n === 1 && opts.peek ? (up === 1 ? 10 : up === 10 ? 1 : 0) : 0;
    let denom = opts.infinite ? compTotal(comp) : remaining;
    if (banned) denom -= opts.infinite ? comp[banned] : work[banned];
    for (let v = 1; v <= 10; v++) {
      if (v === banned) continue;
      const cnt = opts.infinite ? comp[v] : work[v];
      if (cnt <= 0) continue;
      const p = cnt / denom;
      if (!opts.infinite) {
        work[v]--;
        remaining--;
      }
      const sub = rec(hard + v, hasAce || v === 1, n + 1);
      if (!opts.infinite) {
        work[v]++;
        remaining++;
      }
      for (let k = 0; k < 7; k++) out[k] += p * sub[k];
    }
    memo.set(key, out);
    return out;
  };
  return rec(up, up === 1, 1);
}

/** Dealer distribution for every upcard 1..10 (index 0 unused). */
export function dealerTable(decks: number | 'infinite', h17: boolean, peek = false): DealerDist[] {
  const out: DealerDist[] = [[]];
  for (let up = 1; up <= 10; up++) {
    if (decks === 'infinite') out.push(dealerDistribution(up, fullShoe(1), { h17, infinite: true, peek }));
    else out.push(dealerDistribution(up, removeCards(fullShoe(decks), [up]), { h17, peek }));
  }
  return out;
}

/**
 * Chance that one more card busts a hand. Soft hands can't bust on one card.
 * `known` lists card values already out of the shoe (your cards and the dealer's upcard).
 */
export function bustIfHit(
  total: number,
  soft: boolean,
  decks: number | 'infinite',
  known: number[] = [],
): number {
  if (soft || total <= 11) return 0;
  const comp = decks === 'infinite' ? fullShoe(1) : removeCards(fullShoe(decks), known);
  const n = compTotal(comp);
  let bust = 0;
  for (let v = 1; v <= 10; v++) if (total + v > 21) bust += comp[v];
  return bust / n;
}

/** Insurance pays 2:1 when the hole card is a ten. EV = 3·P(ten) − 1. */
export function insuranceEV(decks: number | 'infinite', known: number[] = [1]): { pTen: number; ev: number } {
  return insuranceEVFrom(decks === 'infinite' ? fullShoe(1) : removeCards(fullShoe(decks), known));
}

/**
 * Insurance EV (per unit insured) from the cards the player hasn't seen, with the dealer's ace
 * already removed: the hole card is one of them. Breaks even when a third of them are tens.
 */
export function insuranceEVFrom(unseen: Comp): { pTen: number; ev: number } {
  const pTen = unseen[10] / compTotal(unseen);
  return { pTen, ev: 3 * pTen - 1 };
}

/**
 * Exact extra cost of a 6:5 payout versus 3:2: a natural pays 0.3 units less, and it only
 * gets paid when the dealer doesn't also have one.
 */
export function sixFiveCost(decks: number): number {
  const n = 52 * decks;
  const pBJ = (2 * 4 * decks * 16 * decks) / (n * (n - 1));
  // Given the player holds A+T, the dealer's two cards come from n−2 cards with 4d−1 aces and 16d−1 tens.
  const m = n - 2;
  const pDealerBJ = (2 * (4 * decks - 1) * (16 * decks - 1)) / (m * (m - 1));
  return pBJ * (1 - pDealerBJ) * 0.3;
}
