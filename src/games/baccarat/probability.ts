/**
 * Exact baccarat probabilities by full enumeration of every ordered card sequence from an
 * n-deck shoe (cards counted by point value, without replacement).
 *
 * Counts are integers: every terminal 4- or 5-card sequence is scaled up to the number of
 * 6-card sequences that start with it, so all weights share the denominator
 * N(N−1)(N−2)(N−3)(N−4)(N−5). For 8 decks that is about 4.98e15 < 2^53, so the sums stay exact
 * in ordinary JS numbers.
 */
import { frac, type Fraction } from '../../core/combinatorics';
import type { Rng } from '../../core/rng';
import { bankerDraws, PAYOUTS, playerDraws, type BaccaratBet, type BaccaratOutcome } from './engine';

export interface BaccaratExact {
  decks: number;
  /** Exact integer weights (6-card ordered sequences) per outcome. */
  counts: Record<BaccaratOutcome, number>;
  total: number;
  fractions: Record<BaccaratOutcome, Fraction>;
  probs: Record<BaccaratOutcome, number>;
  /** EV per unit bet for each bet (negative = player loses on average). */
  ev: Record<BaccaratBet, number>;
  /** House edge per unit bet (= −EV). */
  houseEdge: Record<BaccaratBet, number>;
  /** Exact probability that the first two cards of a hand are a pair (same rank). */
  pairProb: Fraction;
}

const cache = new Map<number, BaccaratExact>();

export function enumerateBaccarat(decks = 8): BaccaratExact {
  const hit = cache.get(decks);
  if (hit) return hit;
  const c = new Array<number>(10).fill(4 * decks);
  c[0] = 16 * decks; // 10, J, Q, K
  const N = 52 * decks;
  const counts: Record<BaccaratOutcome, number> = { player: 0, banker: 0, tie: 0 };
  const add = (pt: number, bt: number, w: number) => {
    if (pt > bt) counts.player += w;
    else if (bt > pt) counts.banker += w;
    else counts.tie += w;
  };

  for (let p1 = 0; p1 < 10; p1++) {
    const w1 = c[p1];
    c[p1]--;
    for (let b1 = 0; b1 < 10; b1++) {
      const w2 = w1 * c[b1];
      if (!w2) continue;
      c[b1]--;
      for (let p2 = 0; p2 < 10; p2++) {
        const w3 = w2 * c[p2];
        if (!w3) continue;
        c[p2]--;
        for (let b2 = 0; b2 < 10; b2++) {
          const w4 = w3 * c[b2];
          if (!w4) continue;
          c[b2]--;
          const R = N - 4;
          const pt = (p1 + p2) % 10;
          const bt = (b1 + b2) % 10;
          if (pt >= 8 || bt >= 8) {
            add(pt, bt, w4 * R * (R - 1));
          } else if (playerDraws(pt)) {
            for (let p3 = 0; p3 < 10; p3++) {
              const w5 = w4 * c[p3];
              if (!w5) continue;
              c[p3]--;
              const pt3 = (pt + p3) % 10;
              if (bankerDraws(bt, p3)) {
                for (let b3 = 0; b3 < 10; b3++) {
                  const w6 = w5 * c[b3];
                  if (w6) add(pt3, (bt + b3) % 10, w6);
                }
              } else {
                add(pt3, bt, w5 * (R - 1));
              }
              c[p3]++;
            }
          } else if (bankerDraws(bt, null)) {
            for (let b3 = 0; b3 < 10; b3++) {
              const w5 = w4 * c[b3];
              if (w5) add(pt, (bt + b3) % 10, w5 * (R - 1));
            }
          } else {
            add(pt, bt, w4 * R * (R - 1));
          }
          c[b2]++;
        }
        c[p2]++;
      }
      c[b1]++;
    }
    c[p1]++;
  }

  const total = N * (N - 1) * (N - 2) * (N - 3) * (N - 4) * (N - 5);
  const fractions = {
    player: frac(counts.player, total),
    banker: frac(counts.banker, total),
    tie: frac(counts.tie, total),
  };
  const probs = { player: counts.player / total, banker: counts.banker / total, tie: counts.tie / total };
  // Pair side bet: the hand's first two cards share a rank: (4d − 1) / (52d − 1).
  const pairProb = frac(4 * decks - 1, N - 1);
  const pPair = (4 * decks - 1) / (N - 1);
  const ev: Record<BaccaratBet, number> = {
    banker: PAYOUTS.banker * probs.banker - probs.player,
    player: probs.player - probs.banker,
    tie: PAYOUTS.tie * probs.tie - (1 - probs.tie),
    playerPair: PAYOUTS.playerPair * pPair - (1 - pPair),
    bankerPair: PAYOUTS.bankerPair * pPair - (1 - pPair),
  };
  const houseEdge = Object.fromEntries(Object.entries(ev).map(([k, v]) => [k, -v])) as Record<
    BaccaratBet,
    number
  >;
  const result: BaccaratExact = { decks, counts, total, fractions, probs, ev, houseEdge, pairProb };
  cache.set(decks, result);
  return result;
}

/** Discrete payoff distribution of one bet (per unit), for the bankroll simulator. */
export function baccaratBetOutcomes(bet: BaccaratBet, decks = 8): { p: number; value: number }[] {
  const { probs } = enumerateBaccarat(decks);
  const pPair = (4 * decks - 1) / (52 * decks - 1);
  switch (bet) {
    case 'banker':
      return [
        { p: probs.banker, value: PAYOUTS.banker },
        { p: probs.player, value: -1 },
        { p: probs.tie, value: 0 },
      ];
    case 'player':
      return [
        { p: probs.player, value: 1 },
        { p: probs.banker, value: -1 },
        { p: probs.tie, value: 0 },
      ];
    case 'tie':
      return [
        { p: probs.tie, value: PAYOUTS.tie },
        { p: 1 - probs.tie, value: -1 },
      ];
    default:
      return [
        { p: pPair, value: 11 },
        { p: 1 - pPair, value: -1 },
      ];
  }
}

/**
 * Fast Monte Carlo trial: plays rounds from a continuously dealt shoe (reshuffled at a cut card
 * 14 cards from the end), using point values only. Key = outcome, value = payoff of `bet`.
 */
export function baccaratTrialFactory(params: { decks?: number; bet?: 'player' | 'banker' | 'tie' } = {}) {
  const decks = params.decks ?? 8;
  const bet = params.bet ?? 'banker';
  const shoe = new Uint8Array(52 * decks);
  {
    let i = 0;
    for (let d = 0; d < decks * 4; d++) for (let r = 1; r <= 13; r++) shoe[i++] = r >= 10 ? 0 : r;
  }
  let pos = shoe.length; // forces a shuffle on first use
  const cut = shoe.length - 14;
  const shuffleShoe = (rng: Rng) => {
    for (let i = shoe.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = shoe[i];
      shoe[i] = shoe[j];
      shoe[j] = t;
    }
    pos = 0;
  };
  return (rng: Rng) => {
    if (pos >= cut) shuffleShoe(rng);
    const p1 = shoe[pos++];
    const b1 = shoe[pos++];
    const p2 = shoe[pos++];
    const b2 = shoe[pos++];
    let pt = (p1 + p2) % 10;
    let bt = (b1 + b2) % 10;
    if (pt < 8 && bt < 8) {
      let p3: number | null = null;
      if (pt <= 5) {
        p3 = shoe[pos++];
        pt = (pt + p3) % 10;
      }
      if (bankerDraws(bt, p3)) bt = (bt + shoe[pos++]) % 10;
    }
    const key: BaccaratOutcome = pt > bt ? 'player' : bt > pt ? 'banker' : 'tie';
    const value =
      bet === 'tie'
        ? key === 'tie'
          ? PAYOUTS.tie
          : -1
        : key === 'tie'
          ? 0
          : key === bet
            ? PAYOUTS[bet]
            : -1;
    return { key, value };
  };
}
