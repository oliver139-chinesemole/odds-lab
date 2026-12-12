/**
 * Craps: dice probabilities and exact house edges for the common bets (all as fractions),
 * plus a small table state machine for the simulated table.
 */
import { frac, fracAdd, fracDiv, fracMul, fracSub, type Fraction } from '../../core/combinatorics';
import { randInt, type Rng } from '../../core/rng';

/** Number of ways (out of 36) to roll each sum 2..12. */
export const WAYS: Record<number, number> = {
  2: 1,
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  7: 6,
  8: 5,
  9: 4,
  10: 3,
  11: 2,
  12: 1,
};
export const POINTS = [4, 5, 6, 8, 9, 10];
export const pSum = (s: number): Fraction => frac(WAYS[s] ?? 0, 36);

/** P(rolling `point` before a 7) = ways(point) / (ways(point) + 6). */
export const pPointBefore7 = (point: number): Fraction => frac(WAYS[point], WAYS[point] + 6);

export interface BetEdge {
  id: string;
  label: string;
  pays: string;
  /** EV per unit bet (exact). */
  ev: Fraction;
  /** House edge per bet resolved (−EV); for bets that can push, per bet made. */
  note?: string;
}

const ONE = frac(1);

/** Pass line: win on 7/11, lose on 2/3/12, otherwise make the point before a 7. */
export function passWinFraction(): Fraction {
  let p = fracAdd(pSum(7), pSum(11));
  for (const pt of POINTS) p = fracAdd(p, fracMul(pSum(pt), pPointBefore7(pt)));
  return p; // 244/495
}

export function passEV(): Fraction {
  const w = passWinFraction();
  return fracSub(w, fracSub(ONE, w)); // −7/495
}

/** Don't pass (bar 12): win on 2/3, lose on 7/11, push on 12; then 7 before the point. */
export function dontPassEV(): Fraction {
  let win = fracAdd(pSum(2), pSum(3));
  let lose = fracAdd(pSum(7), pSum(11));
  for (const pt of POINTS) {
    win = fracAdd(win, fracMul(pSum(pt), fracSub(ONE, pPointBefore7(pt))));
    lose = fracAdd(lose, fracMul(pSum(pt), pPointBefore7(pt)));
  }
  return fracSub(win, lose); // −3/220 (12 pushes)
}

/** Free odds pay true odds, so their EV is exactly 0. */
export const ODDS_PAYS: Record<number, [number, number]> = {
  4: [2, 1],
  10: [2, 1],
  5: [3, 2],
  9: [3, 2],
  6: [6, 5],
  8: [6, 5],
};
export function oddsEV(point: number): Fraction {
  const [num, den] = ODDS_PAYS[point];
  const p = pPointBefore7(point);
  return fracSub(fracMul(p, frac(num, den)), fracSub(ONE, p));
}

/** Place bets: pay 9:5 on 4/10, 7:5 on 5/9, 7:6 on 6/8. Win if the number comes before a 7. */
export const PLACE_PAYS: Record<number, [number, number]> = {
  4: [9, 5],
  10: [9, 5],
  5: [7, 5],
  9: [7, 5],
  6: [7, 6],
  8: [7, 6],
};
export function placeEV(n: number): Fraction {
  const [num, den] = PLACE_PAYS[n];
  const p = pPointBefore7(n);
  return fracSub(fracMul(p, frac(num, den)), fracSub(ONE, p));
}

/** One-roll field bet: 3, 4, 9, 10, 11 pay 1:1; 2 pays 2:1; 12 pays `twelvePays`:1. */
export function fieldEV(twelvePays = 2): Fraction {
  const win1 = [3, 4, 9, 10, 11].reduce((s, x) => s + WAYS[x], 0);
  const num = win1 * 1 + 1 * 2 + 1 * twelvePays - (36 - win1 - 2);
  return frac(num, 36);
}

/** One-roll proposition bets. */
export function oneRollEV(sums: number[], paysTo1: number): Fraction {
  const ways = sums.reduce((s, x) => s + WAYS[x], 0);
  return frac(ways * paysTo1 - (36 - ways), 36);
}

/** Hard way: the pair (e.g. 4+4) before a 7 or the "easy" way. Pays 9:1 (6, 8) or 7:1 (4, 10). */
export function hardwayEV(n: number): Fraction {
  const pays = n === 6 || n === 8 ? 9 : 7;
  const win = 1;
  const lose = 6 + (WAYS[n] - 1);
  return frac(win * pays - lose, win + lose);
}

/** Big 6 / Big 8: even money if the number comes before a 7. */
export function big6EV(): Fraction {
  const p = pPointBefore7(6);
  return fracSub(p, fracSub(ONE, p));
}

export function allCrapsBets(): BetEdge[] {
  return [
    { id: 'pass', label: 'Pass line', pays: '1:1', ev: passEV() },
    {
      id: 'dontpass',
      label: "Don't pass (bar 12)",
      pays: '1:1',
      ev: dontPassEV(),
      note: 'A 12 on the come-out is a push.',
    },
    {
      id: 'come',
      label: 'Come',
      pays: '1:1',
      ev: passEV(),
      note: 'Same math as the pass line, started on any roll.',
    },
    {
      id: 'odds',
      label: 'Odds (behind the line)',
      pays: 'true odds',
      ev: frac(0),
      note: '2:1 on 4/10, 3:2 on 5/9, 6:5 on 6/8.',
    },
    { id: 'place68', label: 'Place 6 or 8', pays: '7:6', ev: placeEV(6) },
    { id: 'place59', label: 'Place 5 or 9', pays: '7:5', ev: placeEV(5) },
    { id: 'place410', label: 'Place 4 or 10', pays: '9:5', ev: placeEV(4) },
    { id: 'field', label: 'Field (2 and 12 pay 2:1)', pays: '1:1, 2:1', ev: fieldEV(2) },
    { id: 'big6', label: 'Big 6 / Big 8', pays: '1:1', ev: big6EV() },
    { id: 'hard68', label: 'Hard 6 or 8', pays: '9:1', ev: hardwayEV(6) },
    { id: 'hard410', label: 'Hard 4 or 10', pays: '7:1', ev: hardwayEV(4) },
    { id: 'yo', label: 'Yo (11), one roll', pays: '15:1', ev: oneRollEV([11], 15) },
    { id: 'anycraps', label: 'Any craps (2, 3, 12), one roll', pays: '7:1', ev: oneRollEV([2, 3, 12], 7) },
    { id: 'any7', label: 'Any seven, one roll', pays: '4:1', ev: oneRollEV([7], 4) },
  ];
}

// ---- Intermediate and Advanced tiers ------------------------------------------------------

const SEVEN_WAYS = WAYS[7];

/** Expected rolls until `n` or a 7 (a place, buy or hardway bet, or a line bet on its point). */
export const rollsToSettle = (n: number): Fraction => frac(36, WAYS[n] + SEVEN_WAYS);

/** Expected rolls per pass-line decision: the come-out, plus 36/(ways + 6) more when a point is set. */
export function passDecisionRolls(): Fraction {
  let e = ONE;
  for (const pt of POINTS) e = fracAdd(e, fracMul(pSum(pt), rollsToSettle(pt)));
  return e; // 557/165
}

/** EV per roll a bet is up: its EV per decision ÷ the expected rolls a decision takes. */
export const edgePerRoll = (ev: Fraction, rolls: Fraction): Fraction => fracDiv(ev, rolls);

/** Odds (or lay) amount per point, in flat-bet units. */
export type OddsAmounts = Record<number, number>;
/** "3-4-5× odds": 3× on 4/10, 4× on 5/9, 5× on 6/8, so a made point always wins 6 flat bets on the odds. */
export const ODDS_345: OddsAmounts = { 4: 3, 10: 3, 5: 4, 9: 4, 6: 5, 8: 5 };

/** Expected odds (or lay) money per line decision: P(a point is set) × the amount for that point. */
export function oddsAction(amounts: OddsAmounts): Fraction {
  let a = frac(0);
  for (const pt of POINTS) a = fracAdd(a, fracMul(pSum(pt), frac(Math.round((amounts[pt] ?? 0) * 100), 100)));
  return a;
}

/**
 * Combined house edge of a line bet plus odds: odds have EV 0, so the expected loss stays the line
 * bet's; only the money wagered grows. Edge = −EV(line) ÷ (1 + expected odds action), per unit wagered.
 */
export function lineWithOddsEdge(side: 'pass' | 'dontpass', amounts: OddsAmounts): Fraction {
  const ev = side === 'pass' ? passEV() : dontPassEV();
  return fracDiv(frac(-ev.numerator, ev.denominator), fracAdd(ONE, oddsAction(amounts)));
}

/** Laying odds (don't side): risk `num` to win `den` against the point, the true odds reversed. EV 0. */
export function layOddsEV(point: number): Fraction {
  const [num, den] = ODDS_PAYS[point];
  const p = pPointBefore7(point);
  return fracSub(fracMul(fracSub(ONE, p), frac(den, num)), p);
}

/** A come bet is a pass-line bet started on any roll; don't come is don't pass (bar 12). */
export const comeEV = passEV;
export const dontComeEV = dontPassEV;

/** EV of a flat line bet already sitting on `point` (pass/come on the do side, don't pass/come on the don't). */
export function lineOnPointEV(point: number, side: 'do' | 'dont'): Fraction {
  const p = pPointBefore7(point);
  const doEV = fracSub(p, fracSub(ONE, p));
  return side === 'do' ? doEV : frac(-doEV.numerator, doEV.denominator);
}

/** When a buy bet's commission is charged. */
export type Commission = 'onWin' | 'upFront';
export const BUY_COMMISSION = frac(1, 20);

/**
 * Buy bet on `n`: pays true odds, less a commission of 5% of the bet. 'onWin': taken only from a win
 * (EV per unit bet). 'upFront': paid with the bet, win or lose (EV per unit put down, bet + commission).
 */
export function buyEV(n: number, when: Commission): Fraction {
  const [num, den] = ODDS_PAYS[n];
  const p = pPointBefore7(n);
  const lose = fracSub(ONE, p);
  if (when === 'onWin') return fracSub(fracMul(p, fracSub(frac(num, den), BUY_COMMISSION)), lose);
  const betEV = fracSub(fracMul(p, frac(num, den)), lose); // 0: true odds
  return fracDiv(fracSub(betEV, BUY_COMMISSION), fracAdd(ONE, BUY_COMMISSION));
}

/**
 * The Iron Cross with a point on: field + place 5, 6 and 8 (place bets stay up after a win, the field
 * is bet again each roll). Enumerates the 11 sums: the result of one roll with every bet working.
 */
export function ironCross(stakes = { field: 5, place5: 5, place6: 6, place8: 6 }) {
  const place: Record<number, number> = { 5: stakes.place5, 6: stakes.place6, 8: stakes.place8 };
  const staked = stakes.field + stakes.place5 + stakes.place6 + stakes.place8;
  let pWin = frac(0);
  let ev = frac(0);
  let loseOn7 = 0;
  for (let s = 2; s <= 12; s++) {
    // The field: 2 and 12 pay 2:1; 3, 4, 9, 10, 11 pay even money; 5, 6, 7, 8 lose.
    let net =
      s === 2 || s === 12
        ? frac(2 * stakes.field)
        : [3, 4, 9, 10, 11].includes(s)
          ? frac(stakes.field)
          : frac(-stakes.field);
    if (place[s]) {
      const [num, den] = PLACE_PAYS[s];
      net = fracAdd(net, frac(place[s] * num, den));
    }
    if (s === 7) {
      net = fracSub(net, frac(stakes.place5 + stakes.place6 + stakes.place8));
      loseOn7 = -Number(net.numerator);
    }
    if (net.numerator > 0n) pWin = fracAdd(pWin, pSum(s));
    ev = fracAdd(ev, fracMul(pSum(s), net));
  }
  return { staked, pWin, loseOn7, evPerRoll: ev };
}

/** P(a pass-line decision ends in a seven-out): a point is set, then a 7 comes first. */
export function sevenOutPerDecision(): Fraction {
  let p = frac(0);
  for (const pt of POINTS) p = fracAdd(p, fracMul(pSum(pt), fracSub(ONE, pPointBefore7(pt))));
  return p; // 196/495
}

/** Expected rolls in a shooter's hand (until the seven-out): rolls per decision ÷ P(seven-out). */
export const shooterHandRolls = (): Fraction => fracDiv(passDecisionRolls(), sevenOutPerDecision());

/** P(a shooter's hand lasts more than `n` rolls), exact: a walk over come-out and point states. */
export function shooterLastsMoreThan(n: number): Fraction {
  // State key: 0 = come-out, otherwise the point. Values: probability of being there, still alive.
  let states = new Map<number, Fraction>([[0, ONE]]);
  for (let i = 0; i < n; i++) {
    const next = new Map<number, Fraction>();
    const add = (k: number, p: Fraction) => next.set(k, fracAdd(next.get(k) ?? frac(0), p));
    for (const [k, p] of states)
      for (let s = 2; s <= 12; s++) {
        const q = fracMul(p, pSum(s));
        if (k === 0) add(POINTS.includes(s) ? s : 0, q);
        else if (s === 7)
          continue; // seven-out: the hand ends
        else add(s === k ? 0 : k, q);
      }
    states = next;
  }
  return [...states.values()].reduce(fracAdd, frac(0));
}

/** The same walk in floating point for long tails: out[k] = P(a hand lasts more than k rolls). */
export function shooterTail(maxRolls: number): number[] {
  const out = [1];
  let st = new Map<number, number>([[0, 1]]);
  for (let i = 0; i < maxRolls; i++) {
    const next = new Map<number, number>();
    const add = (k: number, p: number) => next.set(k, (next.get(k) ?? 0) + p);
    for (const [k, p] of st)
      for (let s = 2; s <= 12; s++) {
        const q = (p * WAYS[s]) / 36;
        if (k === 0) add(POINTS.includes(s) ? s : 0, q);
        else if (s !== 7) add(s === k ? 0 : k, q);
      }
    st = next;
    out.push([...st.values()].reduce((a, b) => a + b, 0));
  }
  return out;
}

/** Advanced bets, priced alongside the original list in the "price list" drill. */
export function moreCrapsBets(): BetEdge[] {
  return [
    { id: 'dontcome', label: "Don't come (bar 12)", pays: '1:1', ev: dontComeEV() },
    { id: 'lay', label: 'Lay odds (behind don’t)', pays: 'true odds', ev: layOddsEV(4) },
    { id: 'buy410', label: 'Buy 4 or 10 (5% only on a win)', pays: '2:1 less 5%', ev: buyEV(4, 'onWin') },
    {
      id: 'buy410up',
      label: 'Buy 4 or 10 (5% up front)',
      pays: '2:1, 5% paid first',
      ev: buyEV(4, 'upFront'),
    },
    { id: 'buy59', label: 'Buy 5 or 9 (5% only on a win)', pays: '3:2 less 5%', ev: buyEV(5, 'onWin') },
    { id: 'buy68', label: 'Buy 6 or 8 (5% only on a win)', pays: '6:5 less 5%', ev: buyEV(6, 'onWin') },
    { id: 'field3', label: 'Field (12 pays 3:1)', pays: '1:1, 2:1, 3:1', ev: fieldEV(3) },
  ];
}

/** Every priced bet: the original list, then the Advanced ones. */
export const crapsPriceList = (): BetEdge[] => [...allCrapsBets(), ...moreCrapsBets()];

export interface Roll {
  d1: number;
  d2: number;
  sum: number;
}

export function rollDice(rng: Rng): Roll {
  const d1 = randInt(rng, 6) + 1;
  const d2 = randInt(rng, 6) + 1;
  return { d1, d2, sum: d1 + d2 };
}

/** Simulate one pass-line decision (come-out to resolution); value = net units. */
export function passLineTrial(rng: Rng): { key: string; value: number } {
  const first = rollDice(rng).sum;
  if (first === 7 || first === 11) return { key: 'win', value: 1 };
  if (first === 2 || first === 3 || first === 12) return { key: 'lose', value: -1 };
  for (;;) {
    const s = rollDice(rng).sum;
    if (s === first) return { key: 'win', value: 1 };
    if (s === 7) return { key: 'lose', value: -1 };
  }
}

/** Simulate one pass-line decision; value = the number of rolls it took. */
export function passDecisionRollsTrial(rng: Rng): { value: number } {
  const first = rollDice(rng).sum;
  if (!POINTS.includes(first)) return { value: 1 };
  for (let rolls = 2; ; rolls++) {
    const s = rollDice(rng).sum;
    if (s === first || s === 7) return { value: rolls };
  }
}

/** Simulate one shooter's hand; value = rolls until the seven-out. */
export function shooterHandTrial(rng: Rng): { value: number } {
  let point = 0;
  for (let rolls = 1; ; rolls++) {
    const s = rollDice(rng).sum;
    if (!point) {
      if (POINTS.includes(s)) point = s;
    } else if (s === 7) return { value: rolls };
    else if (s === point) point = 0;
  }
}
