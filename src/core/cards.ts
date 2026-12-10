import { shuffle, type Rng } from './rng';

export type Suit = 'S' | 'H' | 'D' | 'C';
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;
export interface Card {
  rank: Rank;
  suit: Suit;
}

export const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];
export const RANKS: readonly Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

const RANK_NAMES: Record<Rank, string> = {
  2: 'Two',
  3: 'Three',
  4: 'Four',
  5: 'Five',
  6: 'Six',
  7: 'Seven',
  8: 'Eight',
  9: 'Nine',
  10: 'Ten',
  11: 'Jack',
  12: 'Queen',
  13: 'King',
  14: 'Ace',
};
const RANK_LABELS: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};
export const SUIT_NAMES: Record<Suit, string> = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };
export const SUIT_SYMBOLS: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };

export function rankName(rank: Rank): string {
  return RANK_NAMES[rank];
}
export function rankLabel(rank: Rank): string {
  return RANK_LABELS[rank];
}
/** Screen-reader name: "Ace of spades". */
export function cardName(card: Card): string {
  return `${RANK_NAMES[card.rank]} of ${SUIT_NAMES[card.suit]}`;
}
/** Compact form: "A♠". */
export function cardShort(card: Card): string {
  return `${RANK_LABELS[card.rank]}${SUIT_SYMBOLS[card.suit]}`;
}
/** Text code: "As", "Td". Useful for tests and URLs. */
export function cardCode(card: Card): string {
  const r = card.rank === 10 ? 'T' : RANK_LABELS[card.rank];
  return `${r}${card.suit.toLowerCase()}`;
}

const CODE_RANKS: Record<string, Rank> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  T: 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};
/** Parse "As", "Td", "10h" → Card. Throws on bad input. */
export function parseCard(code: string): Card {
  const m = /^(10|[2-9TJQKA])([shdc])$/i.exec(code.trim());
  if (!m) throw new Error(`Bad card code: ${code}`);
  const rank = m[1] === '10' ? 10 : CODE_RANKS[m[1].toUpperCase()];
  return { rank, suit: m[2].toUpperCase() as Suit };
}
/** Parse "As Kd" or "AsKd" → Card[]. */
export function parseCards(text: string): Card[] {
  const tokens = text.trim().match(/(10|[2-9TJQKA])[shdc]/gi) ?? [];
  return tokens.map(parseCard);
}

export function sameCard(a: Card, b: Card): boolean {
  return a.rank === b.rank && a.suit === b.suit;
}

/** 0..51 index, handy for bitmasks and lookup tables. */
export function cardIndex(card: Card): number {
  return (card.rank - 2) * 4 + SUITS.indexOf(card.suit);
}
export function cardFromIndex(i: number): Card {
  return { rank: (Math.floor(i / 4) + 2) as Rank, suit: SUITS[i % 4] };
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) for (const rank of RANKS) deck.push({ rank, suit });
  return deck;
}

export function createShoe(nDecks: number): Card[] {
  const shoe: Card[] = [];
  for (let i = 0; i < nDecks; i++) shoe.push(...createDeck());
  return shoe;
}

/**
 * A shuffled multi-deck shoe with a cut card. Immutable: `drawFromShoe` returns a new state
 * that shares the card array, so it is cheap to copy.
 */
export interface ShoeState {
  cards: readonly Card[];
  /** Index of the next card to deal. */
  next: number;
  /** When `next` reaches this index the cut card has come out: finish the round, then reshuffle. */
  cutIndex: number;
  nDecks: number;
}

/** penetration: fraction of the shoe dealt before the cut card (e.g. 0.75). */
export function newShoe(nDecks: number, rng: Rng, penetration = 0.75): ShoeState {
  const cards = shuffle(createShoe(nDecks), rng);
  const p = Math.min(Math.max(penetration, 0.2), 0.95);
  return { cards, next: 0, cutIndex: Math.floor(cards.length * p), nDecks };
}

export function drawFromShoe(shoe: ShoeState): [Card, ShoeState] {
  if (shoe.next >= shoe.cards.length) throw new Error('Shoe is empty');
  return [shoe.cards[shoe.next], { ...shoe, next: shoe.next + 1 }];
}

export function cutCardReached(shoe: ShoeState): boolean {
  return shoe.next >= shoe.cutIndex;
}

export function cardsRemaining(shoe: ShoeState): number {
  return shoe.cards.length - shoe.next;
}
