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

/** Cards left in a shoe by point value: index 0 = tens and faces, 1 = aces, 2–9 = their value. */
export type Composition = readonly number[];

export function shoeComposition(decks: number): number[] {
  const c = new Array<number>(10).fill(4 * decks);
  c[0] = 16 * decks; // 10, J, Q, K
  return c;
}

/** How a hand ended: both final totals and how many cards each side took. */
export interface HandResult {
  player: number;
  banker: number;
  playerCards: 2 | 3;
  bankerCards: 2 | 3;
}

/** Every way a hand can end, with its exact integer weight out of `total`. */
export interface HandTable {
  total: number;
  cells: (HandResult & { weight: number })[];
}

const handCache = new Map<string, HandTable>();

/**
 * Exact enumeration of one hand dealt from any shoe composition (the full shoe, or one with cards
 * removed), by final totals and card counts. Throws if the shoe is too big for exact weights.
 */
export function enumerateHands(comp: Composition): HandTable {
  const cacheKey = comp.join(',');
  const hit = handCache.get(cacheKey);
  if (hit) return hit;
  const c = comp.slice();
  const N = c.reduce((s, x) => s + x, 0);
  const total = N * (N - 1) * (N - 2) * (N - 3) * (N - 4) * (N - 5);
  if (N < 6 || !Number.isSafeInteger(total))
    throw new RangeError(`A ${N}-card shoe can't be enumerated with exact integer weights`);
  // Index: ((player total · 10 + banker total) · 2 + player 3rd card) · 2 + banker 3rd card.
  const w = new Float64Array(400);
  const add = (pt: number, bt: number, p3: 0 | 1, b3: 0 | 1, x: number) => {
    w[((pt * 10 + bt) * 2 + p3) * 2 + b3] += x;
  };

  for (let p1 = 0; p1 < 10; p1++) {
    const w1 = c[p1];
    if (!w1) continue;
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
            add(pt, bt, 0, 0, w4 * R * (R - 1));
          } else if (playerDraws(pt)) {
            for (let p3 = 0; p3 < 10; p3++) {
              const w5 = w4 * c[p3];
              if (!w5) continue;
              c[p3]--;
              const pt3 = (pt + p3) % 10;
              if (bankerDraws(bt, p3)) {
                for (let b3 = 0; b3 < 10; b3++) {
                  const w6 = w5 * c[b3];
                  if (w6) add(pt3, (bt + b3) % 10, 1, 1, w6);
                }
              } else {
                add(pt3, bt, 1, 0, w5 * (R - 1));
              }
              c[p3]++;
            }
          } else if (bankerDraws(bt, null)) {
            for (let b3 = 0; b3 < 10; b3++) {
              const w5 = w4 * c[b3];
              if (w5) add(pt, (bt + b3) % 10, 0, 1, w5 * (R - 1));
            }
          } else {
            add(pt, bt, 0, 0, w4 * R * (R - 1));
          }
          c[b2]++;
        }
        c[p2]++;
      }
      c[b1]++;
    }
    c[p1]++;
  }

  const cells: HandTable['cells'] = [];
  w.forEach((weight, i) => {
    if (weight)
      cells.push({
        player: Math.floor(i / 40),
        banker: Math.floor(i / 4) % 10,
        playerCards: (2 + ((i >> 1) & 1)) as 2 | 3,
        bankerCards: (2 + (i & 1)) as 2 | 3,
        weight,
      });
  });
  const table = { total, cells };
  handCache.set(cacheKey, table);
  return table;
}

const cache = new Map<number, BaccaratExact>();

export function enumerateBaccarat(decks = 8): BaccaratExact {
  const hit = cache.get(decks);
  if (hit) return hit;
  const N = 52 * decks;
  const { total, cells } = enumerateHands(shoeComposition(decks));
  const counts: Record<BaccaratOutcome, number> = { player: 0, banker: 0, tie: 0 };
  for (const x of cells)
    counts[x.player > x.banker ? 'player' : x.banker > x.player ? 'banker' : 'tie'] += x.weight;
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

// ---- Rule variants and side bets, priced from enumerateHands -------------------------------

/** Net payout per unit bet for a finished hand. */
export type BetRule = (h: HandResult) => number;

/** Published pay tables used as rule inputs (to 1): Dragon 7, Panda 8, and Super 6's Banker 6. */
export const VARIANT_PAYS = { dragon7: 40, panda8: 25, super6: 0.5 } as const;

const bankerWins = (h: HandResult) => h.banker > h.player;
const playerWins = (h: HandResult) => h.player > h.banker;
/** A Banker or Player bet: `win` on a win, −1 on a loss, a push on a tie. */
const mainBet =
  (mine: (h: HandResult) => boolean, theirs: (h: HandResult) => boolean, win: BetRule): BetRule =>
  (h) =>
    mine(h) ? win(h) : theirs(h) ? -1 : 0;

/** Banker with a commission `c` taken from wins (0.05 is the standard game). */
export const bankerRule = (c: number): BetRule => mainBet(bankerWins, playerWins, () => 1 - c);

export const BET_RULES = {
  banker: mainBet(bankerWins, playerWins, () => PAYOUTS.banker),
  player: mainBet(playerWins, bankerWins, () => PAYOUTS.player),
  tie: (h) => (h.player === h.banker ? PAYOUTS.tie : -1),
  /** EZ Baccarat: no commission, but a Banker win with a three-card 7 pushes. */
  ezBanker: mainBet(bankerWins, playerWins, (h) => (h.banker === 7 && h.bankerCards === 3 ? 0 : 1)),
  /** Super 6: no commission, but a winning Banker 6 pays 1 to 2. */
  super6Banker: mainBet(bankerWins, playerWins, (h) => (h.banker === 6 ? VARIANT_PAYS.super6 : 1)),
  /** Banker wins with a three-card 7. */
  dragon7: (h) => (bankerWins(h) && h.banker === 7 && h.bankerCards === 3 ? VARIANT_PAYS.dragon7 : -1),
  /** Player wins with a three-card 8. */
  panda8: (h) => (playerWins(h) && h.player === 8 && h.playerCards === 3 ? VARIANT_PAYS.panda8 : -1),
} satisfies Record<string, BetRule>;

export interface BetPrice {
  ev: number;
  houseEdge: number;
  /** Chance the bet shows a profit. */
  pWin: number;
  /** Net result per unit bet and its exact probability, largest first. */
  outcomes: { p: number; value: number }[];
}

/** Exact price of a bet on a full n-deck shoe or on any composition. */
export function priceBet(rule: BetRule, shoe: number | Composition = 8): BetPrice {
  const { total, cells } = enumerateHands(typeof shoe === 'number' ? shoeComposition(shoe) : shoe);
  const byValue = new Map<number, number>();
  for (const x of cells) {
    const v = rule(x);
    byValue.set(v, (byValue.get(v) ?? 0) + x.weight);
  }
  let ev = 0;
  let pWin = 0;
  const outcomes = [...byValue]
    .sort((a, b) => b[0] - a[0])
    .map(([value, weight]) => {
      ev += (value * weight) / total;
      if (value > 0) pWin += weight / total;
      return { p: weight / total, value };
    });
  return { ev, houseEdge: -ev, pWin, outcomes };
}

/** EV of a bet after `removed` cards (count by point value) leave an n-deck shoe. */
export function evAfterRemoving(rule: BetRule, removed: Partial<Record<number, number>>, decks = 8): number {
  const comp = shoeComposition(decks).map((n, v) => n - (removed[v] ?? 0));
  return priceBet(rule, comp).ev;
}

/** Effect of removal: the change in EV per unit when one card of each point value 0–9 leaves. */
export function effectOfRemoval(rule: BetRule, decks = 8): number[] {
  const base = priceBet(rule, decks).ev;
  return Array.from({ length: 10 }, (_, v) => evAfterRemoving(rule, { [v]: 1 }, decks) - base);
}

// ---- Session swings --------------------------------------------------------------------------

/** Mean and standard deviation of one bet, per unit. */
export function betMoments(outcomes: readonly { p: number; value: number }[]): { mean: number; sd: number } {
  let mean = 0;
  let m2 = 0;
  for (const o of outcomes) {
    mean += o.p * o.value;
    m2 += o.p * o.value * o.value;
  }
  return { mean, sd: Math.sqrt(m2 - mean * mean) };
}

/**
 * Exact chance of being ahead after `hands` independent flat bets with up to three outcomes
 * (multinomial sum in log space).
 */
export function pAheadAfter(outcomes: readonly { p: number; value: number }[], hands: number): number {
  if (outcomes.length > 3) throw new RangeError('pAheadAfter handles up to three outcomes');
  const [a, b, c] = [...outcomes, { p: 0, value: 0 }, { p: 0, value: 0 }];
  const logFact = [0];
  for (let i = 1; i <= hands; i++) logFact[i] = logFact[i - 1] + Math.log(i);
  const term = (k: number, p: number) => (k === 0 ? 0 : p === 0 ? -Infinity : k * Math.log(p));
  let ahead = 0;
  for (let i = 0; i <= hands; i++)
    for (let j = 0; i + j <= hands; j++) {
      const k = hands - i - j;
      if (i * a.value + j * b.value + k * c.value <= 1e-9) continue;
      ahead += Math.exp(
        logFact[hands] - logFact[i] - logFact[j] - logFact[k] + term(i, a.p) + term(j, b.p) + term(k, c.p),
      );
    }
  return ahead;
}

/**
 * "Follow the shoe": bet the side that won the last decided hand. Treating hands as independent,
 * it bets Banker with probability P(Banker) / (P(Banker) + P(Player)), so its edge is that mix of
 * the Banker and Player edges.
 */
export function followTheShoeEdge(decks = 8): number {
  const { probs, houseEdge } = enumerateBaccarat(decks);
  const wB = probs.banker / (probs.banker + probs.player);
  return wB * houseEdge.banker + (1 - wB) * houseEdge.player;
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
