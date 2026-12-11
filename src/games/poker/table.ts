/**
 * No-limit Texas Hold'em hand engine (2–6 seats). Pure functions: state in, state out.
 * Handles blinds, betting rounds, minimum raises, all-ins, side pots and showdowns.
 */
import { shuffle, type Rng } from '../../core/rng';
import { describeScore, evaluate } from './evaluator';

export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'done';
export type ActionType = 'fold' | 'check' | 'call' | 'bet' | 'raise';

export interface Seat {
  name: string;
  stack: number;
  hole: number[];
  folded: boolean;
  allIn: boolean;
  /** Chips put in on the current street. */
  bet: number;
  /** Chips put in this hand. */
  total: number;
  /** Has acted since the last bet or raise. */
  acted: boolean;
  isHero: boolean;
  profileId?: string;
}

/** One action and the situation it was taken in, so a player's range can be rebuilt later. */
export interface ActionRecord {
  seat: number;
  street: Street;
  type: ActionType;
  toCall: number;
  canRaise: boolean;
  /** Whether someone had already raised preflop when this action was taken. */
  preflopRaised: boolean;
}

export interface HandState {
  seats: Seat[];
  button: number;
  sb: number;
  bb: number;
  street: Street;
  board: number[];
  deck: number[];
  toAct: number;
  currentBet: number;
  minRaise: number;
  /** Whether anyone has raised preflop (beyond the big blind). */
  preflopRaised: boolean;
  log: string[];
  actions: ActionRecord[];
  result?: { winners: { seat: number; amount: number; hand: string }[]; showdown: boolean };
}

export interface Legal {
  canCheck: boolean;
  toCall: number;
  canRaise: boolean;
  /** Min and max "raise to" (or bet) amounts, in total chips on this street. */
  minTo: number;
  maxTo: number;
}

const nextIdx = (s: HandState, from: number, pred: (x: Seat) => boolean) => {
  const n = s.seats.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    if (pred(s.seats[i])) return i;
  }
  return -1;
};

const canAct = (x: Seat) => !x.folded && !x.allIn;
export const potSize = (s: HandState) => s.seats.reduce((a, x) => a + x.total, 0);
const live = (s: HandState) => s.seats.filter((x) => !x.folded);

function put(seat: Seat, amount: number): Seat {
  const a = Math.min(amount, seat.stack);
  return {
    ...seat,
    stack: seat.stack - a,
    bet: seat.bet + a,
    total: seat.total + a,
    allIn: seat.stack - a === 0,
  };
}

/** Start a hand. Seats with no chips are skipped by the caller. */
export function newHand(
  players: { name: string; stack: number; isHero: boolean; profileId?: string }[],
  button: number,
  sb: number,
  bb: number,
  rng: Rng,
): HandState {
  const deck = shuffle(
    Array.from({ length: 52 }, (_, i) => i),
    rng,
  );
  let seats: Seat[] = players.map((p) => ({
    ...p,
    hole: [],
    folded: false,
    allIn: false,
    bet: 0,
    total: 0,
    acted: false,
  }));
  const n = seats.length;
  for (let r = 0; r < 2; r++) for (let k = 1; k <= n; k++) seats[(button + k) % n].hole.push(deck.pop()!);
  const heads = n === 2;
  const sbSeat = heads ? button : (button + 1) % n;
  const bbSeat = heads ? (button + 1) % n : (button + 2) % n;
  seats = seats.map((x, i) => (i === sbSeat ? put(x, sb) : i === bbSeat ? put(x, bb) : x));
  const s: HandState = {
    seats,
    button,
    sb,
    bb,
    street: 'preflop',
    board: [],
    deck,
    toAct: 0,
    currentBet: bb,
    minRaise: bb,
    preflopRaised: false,
    log: [],
    actions: [],
  };
  s.log.push(`${seats[sbSeat].name} posts ${sb}, ${seats[bbSeat].name} posts ${bb}.`);
  s.toAct = nextIdx(s, bbSeat, canAct);
  return s.toAct < 0 ? runOut(s) : s;
}

export function legal(s: HandState): Legal {
  const x = s.seats[s.toAct];
  const toCall = Math.min(s.currentBet - x.bet, x.stack);
  const maxTo = x.bet + x.stack;
  const minTo = Math.min(s.currentBet + s.minRaise, maxTo);
  const others = s.seats.some((o, i) => i !== s.toAct && canAct(o));
  // Short all-ins don't reopen betting (TDA Rule 43): a player who already acted may raise again only
  // if the increase they now face, counting several short all-ins together, is at least a full raise.
  const reopenedForMe = !x.acted || s.currentBet - x.bet >= s.minRaise;
  return {
    canCheck: toCall === 0,
    toCall,
    canRaise: maxTo > s.currentBet && (others || toCall > 0) && x.stack > toCall && reopenedForMe,
    minTo,
    maxTo,
  };
}

export function act(s: HandState, type: ActionType, to = 0): HandState {
  if (s.street === 'done') return s;
  const i = s.toAct;
  let x = s.seats[i];
  const L = legal(s);
  let { currentBet, minRaise, preflopRaised } = s;
  let reopened = false;
  let text = '';
  switch (type) {
    case 'fold':
      x = { ...x, folded: true };
      text = 'folds';
      break;
    case 'check':
      if (!L.canCheck) throw new Error('Cannot check');
      text = 'checks';
      break;
    case 'call':
      x = put(x, L.toCall);
      text = x.allIn ? `calls ${L.toCall} (all-in)` : `calls ${L.toCall}`;
      break;
    case 'bet':
    case 'raise': {
      if (!L.canRaise) throw new Error('Cannot raise');
      const target = Math.max(L.minTo, Math.min(to, L.maxTo));
      const raiseBy = target - currentBet;
      x = put(x, target - x.bet);
      // A full raise reopens betting for everyone. A short all-in raise doesn't: players who already
      // acted must still call the extra or fold (their bet is now below currentBet), but can't re-raise.
      if (raiseBy >= minRaise) {
        minRaise = raiseBy;
        reopened = true;
      }
      currentBet = Math.max(currentBet, x.bet);
      if (s.street === 'preflop') preflopRaised = true;
      text = `${s.currentBet === 0 ? 'bets' : 'raises to'} ${x.bet}${x.allIn ? ' (all-in)' : ''}`;
      break;
    }
  }
  x = { ...x, acted: true };
  let seats = s.seats.slice();
  seats[i] = x;
  if (reopened) seats = seats.map((o, k) => (k === i ? o : { ...o, acted: false }));
  const next: HandState = {
    ...s,
    seats,
    currentBet,
    minRaise,
    preflopRaised,
    log: [...s.log, `${x.name} ${text}.`],
    actions: [
      ...s.actions,
      {
        seat: i,
        street: s.street,
        type,
        toCall: L.toCall,
        canRaise: L.canRaise,
        preflopRaised: s.preflopRaised,
      },
    ],
  };
  if (live(next).length === 1) return awardUncontested(next);
  const roundDone = next.seats.every((o) => !canAct(o) || (o.acted && o.bet === next.currentBet));
  if (!roundDone) {
    next.toAct = nextIdx(next, i, canAct);
    return next;
  }
  return nextStreet(next);
}

function awardUncontested(s: HandState): HandState {
  const w = s.seats.findIndex((x) => !x.folded);
  const pot = potSize(s);
  const seats = s.seats.map((x, i) => (i === w ? { ...x, stack: x.stack + pot } : x));
  return {
    ...s,
    seats,
    street: 'done',
    result: { winners: [{ seat: w, amount: pot, hand: 'everyone else folded' }], showdown: false },
    log: [...s.log, `${s.seats[w].name} wins ${pot}.`],
  };
}

function deal(s: HandState, n: number): HandState {
  const deck = s.deck.slice();
  const board = [...s.board];
  for (let k = 0; k < n; k++) board.push(deck.pop()!);
  return { ...s, deck, board };
}

function nextStreet(s: HandState): HandState {
  const order: Street[] = ['preflop', 'flop', 'turn', 'river', 'done'];
  const street = order[order.indexOf(s.street) + 1];
  if (street === 'done') return showdown(s);
  let next = deal({ ...s, street }, street === 'flop' ? 3 : 1);
  next = {
    ...next,
    currentBet: 0,
    minRaise: s.bb,
    seats: next.seats.map((x) => ({ ...x, bet: 0, acted: false })),
  };
  next.log = [...next.log, `${street[0].toUpperCase()}${street.slice(1)}.`];
  const actors = next.seats.filter(canAct).length;
  if (actors <= 1) return runOut(next);
  next.toAct = nextIdx(next, next.button, canAct);
  return next;
}

/** Nobody (or only one player) can act: deal the rest of the board and show down. */
function runOut(s: HandState): HandState {
  let next = s;
  if (next.board.length < 5) next = deal(next, 5 - next.board.length);
  return showdown(next);
}

/** Side pots: layers of contributions, each eligible to the live players who reached that level. */
export function sidePots(seats: Seat[]): { amount: number; eligible: number[] }[] {
  const levels = [...new Set(seats.filter((x) => !x.folded).map((x) => x.total))].sort((a, b) => a - b);
  const pots: { amount: number; eligible: number[] }[] = [];
  let prev = 0;
  for (const L of levels) {
    const amount = seats.reduce((a, x) => a + Math.min(x.total, L) - Math.min(x.total, prev), 0);
    const eligible = seats.map((x, i) => (!x.folded && x.total >= L ? i : -1)).filter((i) => i >= 0);
    if (amount > 0) pots.push({ amount, eligible });
    prev = L;
  }
  return pots;
}

function showdown(s: HandState): HandState {
  const scores = s.seats.map((x) => (x.folded ? -1 : evaluate([...x.hole, ...s.board])));
  const stacks = s.seats.map((x) => x.stack);
  const won = new Map<number, number>();
  for (const pot of sidePots(s.seats)) {
    const best = Math.max(...pot.eligible.map((i) => scores[i]));
    const winners = pot.eligible.filter((i) => scores[i] === best);
    // Order winners clockwise from the button for odd chips.
    winners.sort(
      (a, b) =>
        ((a - s.button + s.seats.length) % s.seats.length) -
        ((b - s.button + s.seats.length) % s.seats.length),
    );
    const share = Math.floor(pot.amount / winners.length);
    let odd = pot.amount - share * winners.length;
    for (const w of winners) {
      const amt = share + (odd-- > 0 ? 1 : 0);
      stacks[w] += amt;
      won.set(w, (won.get(w) ?? 0) + amt);
    }
  }
  const seats = s.seats.map((x, i) => ({ ...x, stack: stacks[i] }));
  const winners = [...won.entries()].map(([seat, amount]) => ({
    seat,
    amount,
    hand: describeScore(scores[seat]),
  }));
  return {
    ...s,
    seats,
    street: 'done',
    result: { winners, showdown: true },
    log: [
      ...s.log,
      ...winners.map((w) => `${s.seats[w.seat].name} wins ${w.amount} with ${w.hand.toLowerCase()}.`),
    ],
  };
}

/** Position name for a seat (6-max naming). */
export function positionOf(seat: number, button: number, n: number): string {
  if (n === 2) return seat === button ? 'BTN' : 'BB';
  const rel = (seat - button + n) % n;
  const names6 = ['BTN', 'SB', 'BB', 'UTG', 'MP', 'CO'];
  if (n === 6) return names6[rel];
  const late = ['BTN', 'SB', 'BB'];
  if (rel < 3) return late[rel];
  return rel === n - 1 ? 'CO' : rel === 3 ? 'UTG' : 'MP';
}
