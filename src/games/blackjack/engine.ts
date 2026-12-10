/**
 * Blackjack rules engine. Pure functions over plain data: state in, state out.
 * Supports 1–3 seats, splits (with re-splits), doubles, late surrender, insurance,
 * dealer peek / no-peek, S17/H17 and 3:2 or 6:5 naturals.
 */
import { drawFromShoe, type Card, type ShoeState } from '../../core/cards';
import type { RuleConfig } from './rules';

export type Action = 'hit' | 'stand' | 'double' | 'split' | 'surrender';
export const ACTION_LETTER: Record<Action, string> = {
  hit: 'H',
  stand: 'S',
  double: 'D',
  split: 'P',
  surrender: 'R',
};
export const ACTION_LABEL: Record<Action, string> = {
  hit: 'Hit',
  stand: 'Stand',
  double: 'Double',
  split: 'Split',
  surrender: 'Surrender',
};

/** Blackjack value of a card: A = 1 (or 11), faces = 10. */
export function cardValue(c: Card): number {
  if (c.rank === 14) return 1;
  return c.rank >= 10 ? 10 : c.rank;
}

export interface HandValue {
  total: number;
  /** True when an ace is being counted as 11. */
  soft: boolean;
}

export function handValue(cards: readonly Card[]): HandValue {
  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    const v = cardValue(c);
    sum += v;
    if (v === 1) aces++;
  }
  if (aces > 0 && sum + 10 <= 21) return { total: sum + 10, soft: true };
  return { total: sum, soft: false };
}

export const isNatural = (cards: readonly Card[]) => cards.length === 2 && handValue(cards).total === 21;

export function describeHand(cards: readonly Card[]): string {
  const v = handValue(cards);
  if (isNatural(cards)) return 'Blackjack';
  if (v.total > 21) return `Bust (${v.total})`;
  return `${v.soft ? 'Soft' : 'Hard'} ${v.total}`;
}

export interface PlayerHand {
  seat: number;
  cards: Card[];
  bet: number;
  doubled: boolean;
  surrendered: boolean;
  done: boolean;
  fromSplit: boolean;
  /** Split aces: usually one card only. */
  splitAces: boolean;
  /** How many split hands exist for this seat (for re-split limits). */
}

export type Phase = 'insurance' | 'player' | 'dealer' | 'settled';

export interface RoundState {
  rules: RuleConfig;
  shoe: ShoeState;
  dealer: Card[];
  hands: PlayerHand[];
  active: number;
  phase: Phase;
  /** Insurance bet per seat (0 = declined). */
  insurance: number[];
  dealerBlackjack: boolean;
  /** Whether the dealer's hole card has been checked (peek game). */
  peeked: boolean;
}

export interface HandResult {
  seat: number;
  net: number;
  outcome: 'blackjack' | 'win' | 'push' | 'lose' | 'bust' | 'surrender';
}

function draw(s: RoundState): [Card, RoundState] {
  const [c, shoe] = drawFromShoe(s.shoe);
  return [c, { ...s, shoe }];
}

/** Deal a new round: each seat gets two cards, dealer gets an upcard and a hole card. */
export function dealRound(rules: RuleConfig, shoe: ShoeState, bets: number[]): RoundState {
  let s: RoundState = {
    rules,
    shoe,
    dealer: [],
    hands: bets.map((bet, seat) => ({
      seat,
      cards: [],
      bet,
      doubled: false,
      surrendered: false,
      done: false,
      fromSplit: false,
      splitAces: false,
    })),
    active: 0,
    phase: 'player',
    insurance: bets.map(() => 0),
    dealerBlackjack: false,
    peeked: false,
  };
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < s.hands.length; i++) {
      let c: Card;
      [c, s] = draw(s);
      s.hands[i] = { ...s.hands[i], cards: [...s.hands[i].cards, c] };
    }
    let d: Card;
    [d, s] = draw(s);
    s.dealer = [...s.dealer, d];
  }
  s.dealerBlackjack = isNatural(s.dealer);
  // Player naturals are finished hands.
  s.hands = s.hands.map((h) => (isNatural(h.cards) ? { ...h, done: true } : h));
  if (cardValue(s.dealer[0]) === 1) return { ...s, phase: 'insurance' };
  return afterInsurance(s);
}

/** Resolve the peek after insurance decisions (or right away if no ace is showing). */
function afterInsurance(s: RoundState): RoundState {
  const up = cardValue(s.dealer[0]);
  if (s.rules.dealerPeeks && (up === 1 || up === 10)) {
    s = { ...s, peeked: true };
    if (s.dealerBlackjack)
      return { ...s, phase: 'settled', hands: s.hands.map((h) => ({ ...h, done: true })) };
  }
  return advance({ ...s, phase: 'player', active: -1 });
}

export function takeInsurance(s: RoundState, perSeat: number[]): RoundState {
  if (s.phase !== 'insurance') return s;
  return afterInsurance({ ...s, insurance: perSeat });
}

/** Move to the next unfinished hand, or to the dealer when all hands are done. */
function advance(s: RoundState): RoundState {
  for (let i = s.active + 1; i < s.hands.length; i++) {
    if (!s.hands[i].done) return { ...s, active: i };
  }
  return { ...s, active: s.hands.length, phase: 'dealer' };
}

export function activeHand(s: RoundState): PlayerHand | undefined {
  return s.phase === 'player' ? s.hands[s.active] : undefined;
}

export function splitCount(s: RoundState, seat: number): number {
  return s.hands.filter((h) => h.seat === seat).length;
}

export function canDoubleTotal(rules: RuleConfig, cards: readonly Card[]): boolean {
  if (rules.doubleOn === 'any') return true;
  const v = handValue(cards);
  if (v.soft) return false;
  return rules.doubleOn === '9-11' ? v.total >= 9 && v.total <= 11 : v.total >= 10 && v.total <= 11;
}

export function legalActions(s: RoundState): Action[] {
  const h = activeHand(s);
  if (!h) return [];
  const v = handValue(h.cards);
  if (v.total >= 21) return ['stand'];
  if (h.splitAces && !s.rules.hitSplitAces) return ['stand'];
  const out: Action[] = ['hit', 'stand'];
  const two = h.cards.length === 2;
  if (two && (!h.fromSplit || s.rules.doubleAfterSplit) && canDoubleTotal(s.rules, h.cards))
    out.push('double');
  if (
    two &&
    cardValue(h.cards[0]) === cardValue(h.cards[1]) &&
    splitCount(s, h.seat) < s.rules.maxSplitHands
  ) {
    const aces = cardValue(h.cards[0]) === 1;
    if (!aces || !h.fromSplit || s.rules.resplitAces) out.push('split');
  }
  if (two && !h.fromSplit && s.rules.lateSurrender) out.push('surrender');
  return out;
}

export function applyAction(s: RoundState, action: Action): RoundState {
  const h = activeHand(s);
  if (!h || !legalActions(s).includes(action)) throw new Error(`Illegal action ${action}`);
  const hands = s.hands.slice();
  const i = s.active;
  let c: Card;
  switch (action) {
    case 'stand':
      hands[i] = { ...h, done: true };
      return advance({ ...s, hands });
    case 'surrender':
      hands[i] = { ...h, surrendered: true, done: true };
      return advance({ ...s, hands });
    case 'hit': {
      [c, s] = draw(s);
      const cards = [...h.cards, c];
      hands[i] = { ...h, cards, done: handValue(cards).total >= 21 };
      const next = { ...s, hands };
      return hands[i].done ? advance(next) : next;
    }
    case 'double': {
      [c, s] = draw(s);
      hands[i] = { ...h, cards: [...h.cards, c], bet: h.bet * 2, doubled: true, done: true };
      return advance({ ...s, hands });
    }
    case 'split': {
      const aces = cardValue(h.cards[0]) === 1;
      let c1: Card;
      let c2: Card;
      [c1, s] = draw(s);
      [c2, s] = draw(s);
      const a: PlayerHand = { ...h, cards: [h.cards[0], c1], fromSplit: true, splitAces: aces };
      const b: PlayerHand = { ...h, cards: [h.cards[1], c2], fromSplit: true, splitAces: aces };
      const finish = (x: PlayerHand) => {
        const pairAgain = cardValue(x.cards[0]) === cardValue(x.cards[1]);
        // Split aces normally take one card; they stay open only if a re-split is possible.
        const done =
          handValue(x.cards).total === 21 ||
          (aces && !s.rules.hitSplitAces && !(pairAgain && s.rules.resplitAces));
        return { ...x, done };
      };
      hands.splice(i, 1, finish(a), finish(b));
      const next = { ...s, hands, active: i - 1 };
      return advance(next);
    }
  }
}

export function dealerShouldHit(rules: RuleConfig, cards: readonly Card[]): boolean {
  const v = handValue(cards);
  if (v.total < 17) return true;
  return v.total === 17 && v.soft && rules.dealerHitsSoft17;
}

/** Dealer plays out (if any player hand is still live), then the round is settled. */
export function playDealer(s: RoundState): RoundState {
  if (s.phase !== 'dealer') return s;
  const live = s.hands.some(
    (h) => !h.surrendered && handValue(h.cards).total <= 21 && !(isNatural(h.cards) && !h.fromSplit),
  );
  let dealer = s.dealer;
  let st = s;
  if (live) {
    while (dealerShouldHit(s.rules, dealer)) {
      let c: Card;
      [c, st] = draw(st);
      dealer = [...dealer, c];
    }
  }
  return { ...st, dealer, phase: 'settled' };
}

/** Net result for each hand, plus insurance. */
export function settle(s: RoundState): { hands: HandResult[]; insurance: number[] } {
  const dv = handValue(s.dealer);
  const dealerBJ = s.dealerBlackjack;
  const hands = s.hands.map((h): HandResult => {
    const pv = handValue(h.cards);
    const playerBJ = isNatural(h.cards) && !h.fromSplit;
    if (h.surrendered) return { seat: h.seat, net: -h.bet / 2, outcome: 'surrender' };
    if (playerBJ)
      return dealerBJ
        ? { seat: h.seat, net: 0, outcome: 'push' }
        : { seat: h.seat, net: h.bet * s.rules.blackjackPays, outcome: 'blackjack' };
    if (pv.total > 21) return { seat: h.seat, net: -h.bet, outcome: 'bust' };
    if (dealerBJ) return { seat: h.seat, net: -h.bet, outcome: 'lose' }; // no-peek games: dealer natural beats everything
    if (dv.total > 21 || pv.total > dv.total) return { seat: h.seat, net: h.bet, outcome: 'win' };
    if (pv.total === dv.total) return { seat: h.seat, net: 0, outcome: 'push' };
    return { seat: h.seat, net: -h.bet, outcome: 'lose' };
  });
  const insurance = s.insurance.map((bet) => (bet ? (dealerBJ ? bet * 2 : -bet) : 0));
  return { hands, insurance };
}
