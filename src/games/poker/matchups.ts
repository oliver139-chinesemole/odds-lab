/**
 * Classic preflop matchups with exact equities. Hand vs hand before the flop means every one of
 * the C(48,5) = 1,712,304 boards, about a third of a second per matchup: too slow to run while a
 * drill waits, so the counts are stored here. They were produced by `equity()` (exact
 * enumeration with the evaluator), and tests/unit/poker-matchups.test.ts re-enumerates every row.
 */
import { parseCards } from '../../core/cards';
import { toInt } from './evaluator';
import { classOf } from './ranges';

export type MatchupKind =
  | 'pair-vs-overcards'
  | 'pair-vs-underpair'
  | 'pair-vs-one-over'
  | 'pair-vs-undercards'
  | 'dominated'
  | 'overs-vs-unders'
  | 'crossed';

export interface Matchup {
  /** Hand A and hand B as card codes, e.g. "Qs Qh". */
  a: string;
  b: string;
  kind: MatchupKind;
  /** Boards (of PREFLOP_BOARDS) where A wins outright, and where the two hands tie. */
  win: number;
  tie: number;
}

/** C(48,5): the boards left once two hands are known. */
export const PREFLOP_BOARDS = 1_712_304;

export const MATCHUP_KINDS: Record<MatchupKind, { name: string; note: string }> = {
  'pair-vs-overcards': {
    name: 'pair vs two overcards',
    note: 'A pair against two higher cards is close to a coin flip, with the pair a little ahead.',
  },
  'pair-vs-underpair': {
    name: 'pair vs a smaller pair',
    note: 'A pair against a smaller pair is a big favorite: the smaller pair mostly needs one of its two set cards.',
  },
  'pair-vs-one-over': {
    name: 'pair vs one overcard',
    note: 'A pair against one higher and one lower card: only the higher card’s three outs pair above it.',
  },
  'pair-vs-undercards': {
    name: 'pair vs two undercards',
    note: 'A pair against two lower cards: even suited connectors need a lot of help.',
  },
  dominated: {
    name: 'dominated hand',
    note: 'The hands share a card, so pairing it usually helps the better kicker: the dominated hand needs its other card.',
  },
  'overs-vs-unders': {
    name: 'two overcards vs two undercards',
    note: 'Two higher cards against two lower ones: the lower hand needs to pair or make a straight or flush.',
  },
  crossed: {
    name: 'high card vs two middle cards',
    note: 'One hand has the highest card, the other has both middle cards: the high card is a small favorite.',
  },
};

export const MATCHUPS: Matchup[] = [
  { a: 'Qs Qh', b: 'Ac Kd', kind: 'pair-vs-overcards', win: 975909, tie: 5854 },
  { a: '2s 2h', b: 'Ac Kd', kind: 'pair-vs-overcards', win: 903239, tie: 9946 },
  { a: 'Ts Th', b: 'Ac Qd', kind: 'pair-vs-overcards', win: 979380, tie: 5217 },
  { a: '7s 7d', b: 'Jh Tc', kind: 'pair-vs-overcards', win: 889859, tie: 7215 },
  { a: '5c 5d', b: 'Ah Kh', kind: 'pair-vs-overcards', win: 882908, tie: 7441 },
  { a: 'Js Jh', b: 'Ac Kc', kind: 'pair-vs-overcards', win: 919198, tie: 6488 },
  { a: 'As Ad', b: 'Kh Kc', kind: 'pair-vs-underpair', win: 1388072, tie: 6538 },
  { a: 'Jh Js', b: '7d 7c', kind: 'pair-vs-underpair', win: 1371300, tie: 5432 },
  { a: 'Qc Qd', b: '5s 5h', kind: 'pair-vs-underpair', win: 1364690, tie: 5638 },
  { a: '9s 9h', b: '4c 4d', kind: 'pair-vs-underpair', win: 1375310, tie: 11044 },
  { a: 'Ts Td', b: 'Ah 5c', kind: 'pair-vs-one-over', win: 1201227, tie: 5321 },
  { a: '8s 8c', b: 'Kd 4h', kind: 'pair-vs-one-over', win: 1204325, tie: 6974 },
  { a: 'Kh Kd', b: 'As 2c', kind: 'pair-vs-one-over', win: 1215213, tie: 7255 },
  { a: 'As Ad', b: '8h 7h', kind: 'pair-vs-undercards', win: 1315602, tie: 5030 },
  { a: 'Ah Kd', b: 'As Qc', kind: 'dominated', win: 1228082, tie: 78598 },
  { a: 'Ac Kd', b: 'Kh Qs', kind: 'dominated', win: 1260737, tie: 18491 },
  { a: 'Ah Qd', b: 'Ac Js', kind: 'dominated', win: 1210363, tie: 97474 },
  { a: 'Kh Qc', b: 'Ks Jd', kind: 'dominated', win: 1212801, tie: 94456 },
  { a: 'As Kh', b: 'Ad 5c', kind: 'dominated', win: 1196904, tie: 80024 },
  { a: 'Ah Kd', b: '8s 7s', kind: 'overs-vs-unders', win: 991623, tie: 6453 },
  { a: 'Qh Jc', b: '6d 5d', kind: 'overs-vs-unders', win: 1003174, tie: 14592 },
  { a: 'Ah Kc', b: 'Jd Ts', kind: 'overs-vs-unders', win: 1068961, tie: 6256 },
  { a: 'Ah 7c', b: 'Ks Qd', kind: 'crossed', win: 981453, tie: 5853 },
  { a: 'Ah Td', b: 'Kc Qs', kind: 'crossed', win: 1020190, tie: 6423 },
];

/** The two hands as card ints. */
export const matchupCards = (m: Matchup): [number[], number[]] => [
  parseCards(m.a).map(toInt),
  parseCards(m.b).map(toInt),
];

/** "QQ-AKo": both hands' classes. */
export function matchupId(m: Matchup): string {
  const [a, b] = matchupCards(m);
  return `${classOf(a[0], a[1]).label}-${classOf(b[0], b[1]).label}`;
}

const BY_ID = new Map(MATCHUPS.map((m) => [matchupId(m), m]));
export const getMatchup = (id: string): Matchup | undefined => BY_ID.get(id);

/** Hand A's share of the pot: wins plus half the ties. */
export const matchupEquity = (m: Matchup): number => (m.win + m.tie / 2) / PREFLOP_BOARDS;
