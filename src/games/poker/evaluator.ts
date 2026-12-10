/**
 * Fast 5- to 7-card poker hand evaluator using rank bitmasks and rank counts (no lookup tables to ship).
 * Cards are ints 0..51: rank * 4 + suit, rank 0 = deuce … 12 = ace.
 *
 * The score is a single integer: category << 20 | five 4-bit rank nibbles (highest first).
 * Higher score = better hand; equal score = exact tie (kickers included).
 */
import { cardIndex, type Card } from '../../core/cards';

export const HIGH_CARD = 0,
  ONE_PAIR = 1,
  TWO_PAIR = 2,
  THREE_OF_A_KIND = 3,
  STRAIGHT = 4,
  FLUSH = 5,
  FULL_HOUSE = 6,
  FOUR_OF_A_KIND = 7,
  STRAIGHT_FLUSH = 8;

export const CATEGORY_NAMES = [
  'High card',
  'One pair',
  'Two pair',
  'Three of a kind',
  'Straight',
  'Flush',
  'Full house',
  'Four of a kind',
  'Straight flush',
];

/** Our card index (rank-major from core/cards) is (rank-2)*4 + suit, which is exactly this encoding. */
export const toInt = (c: Card): number => cardIndex(c);

const suitMasks = new Uint16Array(4);

function popcount13(x: number): number {
  x = x - ((x >> 1) & 0x5555);
  x = (x & 0x3333) + ((x >> 2) & 0x3333);
  x = (x + (x >> 4)) & 0x0f0f;
  return (x + (x >> 8)) & 0x1f;
}

const topBit = (m: number) => 31 - Math.clz32(m);

/** Highest straight in a 13-bit rank mask: returns the top rank (3 for the wheel), or -1. */
function straightHigh(m: number): number {
  const s = m & (m >> 1) & (m >> 2) & (m >> 3) & (m >> 4);
  if (s) return topBit(s) + 4;
  if ((m & 0x100f) === 0x100f) return 3; // A-2-3-4-5
  return -1;
}

/** The n highest ranks in a mask, packed as 4-bit nibbles (highest first). */
function topBits(m: number, n: number): number {
  let out = 0;
  for (let k = 0; k < n && m; k++) {
    const r = topBit(m);
    out = (out << 4) | r;
    m &= ~(1 << r);
  }
  return out;
}

/**
 * Evaluate 5–7 cards given as ints (0..51). Pairs, trips and quads come straight from the four
 * suit bitmasks (a rank appears in k suits ⇔ k of that rank), so there is no per-rank loop.
 */
export function evaluate(cards: ArrayLike<number>, n = cards.length): number {
  suitMasks[0] = suitMasks[1] = suitMasks[2] = suitMasks[3] = 0;
  for (let i = 0; i < n; i++) {
    const c = cards[i];
    suitMasks[c & 3] |= 1 << (c >> 2);
  }
  const a = suitMasks[0];
  const b = suitMasks[1];
  const c = suitMasks[2];
  const d = suitMasks[3];
  // In 7 cards a flush excludes quads and full houses, so only a straight flush can beat it.
  for (const m of [a, b, c, d]) {
    if (popcount13(m) >= 5) {
      const sf = straightHigh(m);
      return sf >= 0 ? (STRAIGHT_FLUSH << 20) | (sf << 16) : (FLUSH << 20) | topBits(m, 5);
    }
  }
  const any = a | b | c | d;
  const ab = a & b;
  const cd = c & d;
  const quads = ab & cd;
  const twoPlus = ab | (a & c) | (a & d) | (b & c) | (b & d) | cd;
  const threePlus = (ab & (c | d)) | (cd & (a | b));
  if (quads) {
    const q = topBit(quads);
    return (FOUR_OF_A_KIND << 20) | (q << 16) | (topBits(any & ~(1 << q), 1) << 12);
  }
  const trips = threePlus;
  const pairs = twoPlus & ~threePlus;
  if (trips) {
    const t = topBit(trips);
    const rest = (trips & ~(1 << t)) | pairs;
    if (rest) return (FULL_HOUSE << 20) | (t << 16) | (topBit(rest) << 12);
  }
  const st = straightHigh(any);
  if (st >= 0) return (STRAIGHT << 20) | (st << 16);
  if (trips) {
    const t = topBit(trips);
    return (THREE_OF_A_KIND << 20) | (t << 16) | (topBits(any & ~(1 << t), 2) << 8);
  }
  if (pairs) {
    const p1 = topBit(pairs);
    const rest = pairs & ~(1 << p1);
    if (rest) {
      const p2 = topBit(rest);
      return (TWO_PAIR << 20) | (p1 << 16) | (p2 << 12) | (topBits(any & ~(1 << p1) & ~(1 << p2), 1) << 8);
    }
    return (ONE_PAIR << 20) | (p1 << 16) | (topBits(any & ~(1 << p1), 3) << 4);
  }
  return (HIGH_CARD << 20) | topBits(any, 5);
}

export const categoryOf = (score: number): number => score >> 20;

export function evaluateCards(cards: readonly Card[]): number {
  return evaluate(cards.map(toInt));
}

const RANK_WORD = [
  'Twos',
  'Threes',
  'Fours',
  'Fives',
  'Sixes',
  'Sevens',
  'Eights',
  'Nines',
  'Tens',
  'Jacks',
  'Queens',
  'Kings',
  'Aces',
];
const RANK_ONE = [
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Jack',
  'Queen',
  'King',
  'Ace',
];

/** Human-readable hand name, e.g. "Full house, Kings full of Fives". */
export function describeScore(score: number): string {
  const cat = score >> 20;
  const r1 = (score >> 16) & 15;
  const r2 = (score >> 12) & 15;
  switch (cat) {
    case STRAIGHT_FLUSH:
      return r1 === 12 ? 'Royal flush' : `Straight flush, ${RANK_ONE[r1]} high`;
    case FOUR_OF_A_KIND:
      return `Four of a kind, ${RANK_WORD[r1]}`;
    case FULL_HOUSE:
      return `Full house, ${RANK_WORD[r1]} full of ${RANK_WORD[r2]}`;
    case FLUSH:
      return `Flush, ${RANK_ONE[r1]} high`;
    case STRAIGHT:
      return `Straight, ${RANK_ONE[r1]} high`;
    case THREE_OF_A_KIND:
      return `Three of a kind, ${RANK_WORD[r1]}`;
    case TWO_PAIR:
      return `Two pair, ${RANK_WORD[r1]} and ${RANK_WORD[r2]}`;
    case ONE_PAIR:
      return `Pair of ${RANK_WORD[r1]}`;
    default:
      return `High card, ${RANK_ONE[r1]}`;
  }
}
