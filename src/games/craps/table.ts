/**
 * Craps table rules and settlement, as pure functions: which bets a table offers, when each can be
 * made, odds and lay limits, and what one roll does to every bet. CrapsTable renders this.
 */
import { frac, fracToNumber, type Fraction } from '../../core/combinatorics';
import {
  big6EV,
  buyEV,
  comeEV,
  dontComeEV,
  dontPassEV,
  fieldEV,
  hardwayEV,
  layOddsEV,
  ODDS_345,
  ODDS_PAYS,
  oneRollEV,
  passEV,
  placeEV,
  PLACE_PAYS,
  POINTS,
  type Roll,
} from './engine';

export type BetId =
  | 'pass'
  | 'dontpass'
  | 'odds'
  | 'lay'
  | 'come'
  | 'dontcome'
  | 'place4'
  | 'place5'
  | 'place6'
  | 'place8'
  | 'place9'
  | 'place10'
  | 'buy4'
  | 'buy10'
  | 'field'
  | 'big8'
  | 'hard8'
  | 'any7'
  | 'yo';

export interface BetInfo {
  label: string;
  pays: string;
  /** Exact EV per unit bet (buy bets: commission taken only from a win). */
  ev: Fraction;
  hotkey?: string;
}

const place = (n: number, pays: string): BetInfo => ({ label: `Place ${n}`, pays, ev: placeEV(n) });

export const BET_INFO: Record<BetId, BetInfo> = {
  pass: { label: 'Pass line', pays: '1:1', ev: passEV(), hotkey: 'p' },
  dontpass: { label: "Don't pass", pays: '1:1', ev: dontPassEV(), hotkey: 'd' },
  odds: { label: 'Odds (behind pass)', pays: 'true odds', ev: frac(0), hotkey: 'o' },
  lay: { label: 'Lay odds (behind don’t)', pays: 'true odds', ev: layOddsEV(4), hotkey: 'l' },
  come: { label: 'Come', pays: '1:1', ev: comeEV(), hotkey: 'c' },
  dontcome: { label: "Don't come", pays: '1:1', ev: dontComeEV() },
  place4: place(4, '9:5'),
  place5: place(5, '7:5'),
  place6: place(6, '7:6'),
  place8: place(8, '7:6'),
  place9: place(9, '7:5'),
  place10: place(10, '9:5'),
  buy4: { label: 'Buy 4', pays: '2:1, less 5% of the bet on a win', ev: buyEV(4, 'onWin') },
  buy10: { label: 'Buy 10', pays: '2:1, less 5% of the bet on a win', ev: buyEV(10, 'onWin') },
  field: { label: 'Field', pays: '1:1 (2, 12: 2:1)', ev: fieldEV(2) },
  big8: { label: 'Big 8', pays: '1:1', ev: big6EV() },
  hard8: { label: 'Hard 8', pays: '9:1', ev: hardwayEV(8) },
  any7: { label: 'Any seven', pays: '4:1', ev: oneRollEV([7], 4) },
  yo: { label: 'Yo (11)', pays: '15:1', ev: oneRollEV([11], 15) },
};

/** The original table (the Play tab, Casino Night and the Beginner boss). */
export const CLASSIC_BETS: BetId[] = [
  'pass',
  'dontpass',
  'odds',
  'place6',
  'place8',
  'field',
  'big8',
  'hard8',
  'any7',
  'yo',
];
/** Every bet, for tables with `bets: 'full'`. */
export const FULL_BETS: BetId[] = [
  'pass',
  'dontpass',
  'odds',
  'lay',
  'come',
  'dontcome',
  'place4',
  'place5',
  'place6',
  'place8',
  'place9',
  'place10',
  'buy4',
  'buy10',
  'field',
  'big8',
  'hard8',
  'any7',
  'yo',
];

/** House edge per unit bet (positive = the house's). */
export const betEdge = (id: BetId): number => -fracToNumber(BET_INFO[id].ev);
/** A bet counts as sound when its house edge is under 2%: line and come bets, odds, place 6/8, buy 4/10. */
export const SOUND_EDGE = 0.02;
export const isSound = (id: BetId): boolean => betEdge(id) < SOUND_EDGE;

/** Odds limit: a flat multiple of the line bet (the classic table: 3×) or 3-4-5×. */
export type OddsRule = number | '345';
export const oddsCap = (rule: OddsRule, point: number, flat: number): number =>
  (rule === '345' ? ODDS_345[point] : rule) * flat;
/** The don't side may lay enough to win what the do side may bet (3-4-5×: 6× on every point). */
export function layCap(rule: OddsRule, point: number, flat: number): number {
  const [num, den] = ODDS_PAYS[point];
  return (oddsCap(rule, point, flat) * num) / den;
}

export interface ComeBet {
  side: 'do' | 'dont';
  point: number;
  amount: number;
}
export interface TableState {
  point: number | null;
  /** Chips in each betting area. Come bets that moved to a number are in `come`. */
  bets: Partial<Record<BetId, number>>;
  come: ComeBet[];
}

/** How much more can go on `id` right now (0 = not allowed). */
export function room(id: BetId, s: TableState, rule: OddsRule = 3): number {
  const amt = (x: BetId) => s.bets[x] ?? 0;
  if (id === 'pass' || id === 'dontpass') return s.point === null ? Infinity : 0;
  if (id === 'come' || id === 'dontcome') return s.point !== null ? Infinity : 0;
  if (id === 'odds')
    return s.point !== null ? Math.max(0, oddsCap(rule, s.point, amt('pass')) - amt('odds')) : 0;
  if (id === 'lay')
    return s.point !== null ? Math.max(0, layCap(rule, s.point, amt('dontpass')) - amt('lay')) : 0;
  return Infinity;
}
export const canPlace = (id: BetId, s: TableState, rule: OddsRule = 3): boolean => room(id, s, rule) > 0;

export interface BetResult {
  /** A bet id, or "come@6" / "dontcome@6" for a come bet on a number. */
  bet: string;
  result: 'win' | 'lose' | 'push' | 'move';
  net: number;
}
export interface Settlement {
  state: TableState;
  net: number;
  text: string;
  results: BetResult[];
  /** Betting areas that emptied (won, lost or moved), so new chips there are graded again. */
  off: BetId[];
}

const PLACE_IDS = POINTS.map((n) => `place${n}` as BetId);

/** Settle one roll. Pure: returns the next table state and the net result in chips. */
export function settleRoll(state: TableState, r: Roll): Settlement {
  const bets = { ...state.bets };
  const results: BetResult[] = [];
  const off: BetId[] = [];
  const extra: string[] = [];
  let net = 0;
  const has = (id: BetId) => (bets[id] ?? 0) > 0;
  const record = (bet: string, result: BetResult['result'], x: number) => {
    net += x;
    results.push({ bet, result, net: x });
  };
  /** Resolve a bet: it wins `mult` per chip (−1 = loses) and comes off the table. */
  const pay = (id: BetId, mult: number) => {
    const a = bets[id] ?? 0;
    if (!a) return;
    record(id, mult < 0 ? 'lose' : 'win', a * mult);
    delete bets[id];
    off.push(id);
  };
  const lose = (id: BetId) => pay(id, -1);
  /** A win that leaves the bet up (place and buy bets). */
  const keepWin = (id: BetId, amount: number) => {
    if (has(id)) record(id, 'win', amount);
  };
  const s = r.sum;

  // One-roll bets.
  if (has('field')) {
    if (s === 2 || s === 12) pay('field', 2);
    else if ([3, 4, 9, 10, 11].includes(s)) pay('field', 1);
    else lose('field');
  }
  if (has('any7')) pay('any7', s === 7 ? 4 : -1);
  if (has('yo')) pay('yo', s === 11 ? 15 : -1);
  // Hard 8 and big 8 work on every roll.
  if (has('hard8')) {
    if (s === 8 && r.d1 === 4) pay('hard8', 9);
    else if (s === 8 || s === 7) lose('hard8');
  }
  if (has('big8')) {
    if (s === 8) pay('big8', 1);
    else if (s === 7) lose('big8');
  }

  // Come bets on a number (flat bets work on every roll, the come-out included).
  const come: ComeBet[] = [];
  for (const c of state.come) {
    const name = c.side === 'do' ? 'Come' : 'Don’t come';
    const won = c.side === 'do' ? s === c.point : s === 7;
    const lost = c.side === 'do' ? s === 7 : s === c.point;
    const key = `${c.side === 'do' ? 'come' : 'dontcome'}@${c.point}`;
    if (won || lost) {
      record(key, won ? 'win' : 'lose', won ? c.amount : -c.amount);
      extra.push(`${name} bet on ${c.point} ${won ? 'wins' : 'loses'}.`);
    } else come.push(c);
  }
  // New come and don't come bets: this roll is their come-out.
  const move = (id: 'come' | 'dontcome') => {
    come.push({ side: id === 'come' ? 'do' : 'dont', point: s, amount: bets[id]! });
    results.push({ bet: id, result: 'move', net: 0 });
    delete bets[id];
    off.push(id);
    extra.push(`${id === 'come' ? 'Come' : 'Don’t come'} bet moves to ${s}.`);
  };
  if (has('come')) {
    if (s === 7 || s === 11) pay('come', 1);
    else if (s === 2 || s === 3 || s === 12) lose('come');
    else move('come');
  }
  if (has('dontcome')) {
    if (s === 2 || s === 3) pay('dontcome', 1);
    else if (s === 12) results.push({ bet: 'dontcome', result: 'push', net: 0 });
    else if (s === 7 || s === 11) lose('dontcome');
    else move('dontcome');
  }

  // The line.
  let point = state.point;
  let text: string;
  if (point === null) {
    if (s === 7 || s === 11) {
      pay('pass', 1);
      lose('dontpass');
      text = `${s} on the come-out: pass wins.`;
    } else if (s === 2 || s === 3 || s === 12) {
      lose('pass');
      if (s === 12) {
        if (has('dontpass')) results.push({ bet: 'dontpass', result: 'push', net: 0 });
        text = '12: craps. Pass loses, don’t pass pushes.';
      } else {
        pay('dontpass', 1);
        text = `${s}: craps. Pass loses, don’t pass wins.`;
      }
    } else {
      point = s;
      text = `The point is ${s}.`;
    }
    // Place and buy bets are off on the come-out roll.
  } else {
    const [num, den] = ODDS_PAYS[point];
    if (s === point) {
      pay('pass', 1);
      pay('odds', num / den);
      lose('dontpass');
      lose('lay');
      point = null;
      text = `${s}: point made! Pass and odds win.`;
    } else if (s === 7) {
      lose('pass');
      lose('odds');
      pay('dontpass', 1);
      pay('lay', den / num);
      for (const id of [...PLACE_IDS, 'buy4', 'buy10'] as BetId[]) lose(id);
      point = null;
      text = '7: seven out. Pass, odds and place bets lose; don’t pass wins.';
    } else text = `${s}: no decision on the line.`;
    if (s !== 7 && POINTS.includes(s)) {
      const id = `place${s}` as BetId;
      const [a, b] = PLACE_PAYS[s];
      keepWin(id, ((bets[id] ?? 0) * a) / b);
      if (s === 4 || s === 10) {
        const buy = `buy${s}` as BetId;
        const amt = bets[buy] ?? 0;
        // True odds (2:1), less a commission of 5% of the bet, taken from the win.
        keepWin(buy, 2 * amt - amt / 20);
      }
    }
  }

  return {
    state: { point, bets, come },
    net,
    text: extra.length ? `${text} ${extra.join(' ')}` : text,
    results,
    off,
  };
}
