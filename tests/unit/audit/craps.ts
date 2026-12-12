/** Content audit, Craps: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import {
  type AuditTable,
  type Fraction,
  CENTER_BETS,
  big6EV,
  crapsEdge,
  dontPassEV,
  engine,
  f,
  given,
  hardwayEV,
  oddsEV,
  oneRollEV,
  pSum,
  passEV,
  passWinFraction,
  pct,
  placeEV,
} from './check';
import { frac } from '../../../src/core/combinatorics';
import {
  buyEV,
  dontComeEV,
  edgePerRoll,
  fieldEV,
  ironCross,
  layOddsEV,
  lineOnPointEV,
  lineWithOddsEdge,
  ODDS_345,
  passDecisionRolls,
  POINTS,
  pPointBefore7,
  rollsToSettle,
  shooterHandRolls,
  shooterLastsMoreThan,
} from '../../../src/games/craps/engine';
import { betEdge, CLASSIC_BETS, isSound } from '../../../src/games/craps/table';

// Helpers for the Intermediate and Advanced levels (display units: % as 0–100).
const passEdge = () => crapsEdge(passEV());
const dpEdge = () => crapsEdge(dontPassEV());
const fieldEdge = () => crapsEdge(fieldEV(2));
/** Odds (or lay) of `x` times the line bet on every point. */
const every = (x: number) => Object.fromEntries(POINTS.map((p) => [p, x]));
const withOdds = (side: 'pass' | 'dontpass', amounts: Record<number, number>) =>
  pct(f(lineWithOddsEdge(side, amounts)));
const perRoll = (ev: Fraction, rolls: Fraction) => pct(f(edgePerRoll(ev, rolls)));
const FIELD_WINS = [2, 3, 4, 9, 10, 11, 12];

export const CRAPS_AUDIT: AuditTable = {
  'craps-dice': { '16.67': engine(() => pct(f(pSum(7)))) },
  'craps-pass': {
    '49.29': engine(() => pct(f(passWinFraction()))),
    '1.41': engine(() => crapsEdge(passEV())),
    '1.414': engine(() => crapsEdge(passEV())),
    '1.36': engine(() => crapsEdge(dontPassEV())),
  },
  'craps-odds': {
    '0': engine(() => crapsEdge(oddsEV(6))),
    '1.41': engine(() => crapsEdge(passEV())),
    '9': engine(() => Math.min(...CENTER_BETS())),
    '17': engine(() => Math.max(...CENTER_BETS())),
    '16.7': engine(() => crapsEdge(oneRollEV([7], 4))),
    '1.5': engine(() => crapsEdge(placeEV(6))),
    '1.4': engine(() => crapsEdge(passEV())),
  },
  'cr-02': {
    '1.41': engine(() => crapsEdge(passEV())),
    '1.414': engine(() => crapsEdge(passEV())),
  },
  'cr-03': {
    '0': engine(() => crapsEdge(oddsEV(6))),
    '1.52': engine(() => crapsEdge(placeEV(6))),
  },
  'cr-04': {
    '1.5': engine(() => crapsEdge(placeEV(6))),
    '1.52': engine(() => crapsEdge(placeEV(8))),
    '4': engine(() => crapsEdge(placeEV(5))),
    '6.7': engine(() => crapsEdge(placeEV(4))),
    '6.67': engine(() => crapsEdge(placeEV(10))),
    '9.09': engine(() => crapsEdge(big6EV())),
  },
  'cr-05': {
    '9': engine(() => Math.min(...CENTER_BETS())),
    '17': engine(() => Math.max(...CENTER_BETS())),
    '16.7': engine(() => crapsEdge(oneRollEV([7], 4))),
    '9.09': engine(() => crapsEdge(hardwayEV(8))),
    '11.1': engine(() => crapsEdge(oneRollEV([11], 15))),
  },
  // ---- Intermediate ------------------------------------------------------------------------
  'cr-08': {
    '1.36': engine(dpEdge),
    '1.41': engine(passEdge),
    '2.78': engine(() => pct(f(pSum(12)))),
    '0.05': engine(() => passEdge() - dpEdge()),
  },
  'cr-09': {
    '0.85': engine(() => withOdds('pass', every(1))),
    '0.37': engine(() => withOdds('pass', ODDS_345)),
    '1.41': engine(passEdge),
  },
  'cr-10': {
    '1.41': engine(passEdge),
    '5.56': engine(fieldEdge),
    '44.44': engine(() => pct(FIELD_WINS.reduce((s, x) => s + f(pSum(x)), 0))),
    '2.78': engine(() => crapsEdge(fieldEV(3))),
    '1.52': engine(() => crapsEdge(placeEV(8))),
    '9.09': engine(() => crapsEdge(big6EV())),
    '45.45': engine(() => pct(f(pPointBefore7(8)))),
  },
  'cr-11': {
    '9.09': engine(() => crapsEdge(hardwayEV(8))),
    '11.11': engine(() => crapsEdge(hardwayEV(4))),
    '1.41': engine(passEdge),
    '6.4': engine(() => crapsEdge(hardwayEV(8)) / passEdge()),
  },
  'cr-12': {
    '0.42': engine(() => perRoll(passEV(), passDecisionRolls())),
    '5.56': engine(fieldEdge),
    '3.27': engine(() => f(rollsToSettle(6))),
    '3.38': engine(() => f(passDecisionRolls())),
    '1.41': engine(passEdge),
    '13.3': engine(() => perRoll(fieldEV(2), frac(1)) / perRoll(passEV(), passDecisionRolls())),
    '1.52': engine(() => crapsEdge(placeEV(6))),
    '0.46': engine(() => perRoll(placeEV(6), rollsToSettle(6))),
    // 100 rolls an hour is an assumed pace; the decisions are 100 ÷ the exact rolls per decision.
    '29.6': engine(() => 100 / f(passDecisionRolls())),
  },
  'cr-13': {
    // The cheapest unsound bet at the classic boss table (the field).
    '5.56': engine(() => Math.min(...CLASSIC_BETS.filter((b) => !isSound(b)).map((b) => 100 * betEdge(b)))),
  },
  // ---- Advanced ----------------------------------------------------------------------------
  'cr-14': {
    '1.41': engine(passEdge),
    '1.36': engine(() => crapsEdge(dontComeEV())),
    '33.33': engine(() => pct(f(lineOnPointEV(4, 'dont')))),
  },
  'cr-15': {
    '1.36': engine(dpEdge),
    '0.27': engine(() => withOdds('dontpass', every(6))),
  },
  'cr-16': {
    '4': engine(() => crapsEdge(placeEV(5))),
    '6.67': engine(() => crapsEdge(placeEV(4))),
    '5': given('the commission rule modeled: 5% of the bet'),
    '1.67': engine(() => crapsEdge(buyEV(4, 'onWin'))),
    '4.76': engine(() => crapsEdge(buyEV(4, 'upFront'))),
    '2.27': engine(() => crapsEdge(buyEV(6, 'onWin'))),
    '1.52': engine(() => crapsEdge(placeEV(6))),
  },
  'cr-17': {
    '83.33': engine(() => pct(f(ironCross().pWin))),
    '0.39': engine(() => f(ironCross().evPerRoll)),
    '5.56': engine(fieldEdge),
    '0.28': engine(() => 5 * f(fieldEV(2))),
    '0.03': engine(() => 6 * f(edgePerRoll(placeEV(6), rollsToSettle(6)))),
    '0.85': engine(() => withOdds('pass', every(1))),
    '1.77': engine(() => pct(f(ironCross().evPerRoll) / ironCross().staked)),
  },
  'cr-18': {
    '0': [engine(() => crapsEdge(oddsEV(4))), engine(() => crapsEdge(layOddsEV(4)))],
    '1.4': [engine(passEdge), engine(dpEdge)],
    '1.67': engine(() => crapsEdge(buyEV(4, 'onWin'))),
  },
  'cr-19': {
    '49.29': engine(() => pct(f(passWinFraction()))),
    '16.15': engine(() => pct((1 - f(pSum(7))) ** 10)),
    '8.5': engine(() => f(shooterHandRolls())),
    '8.53': engine(() => f(shooterHandRolls())),
    '6.28': engine(() => pct(f(shooterLastsMoreThan(20)))),
    '1 in 16': engine(() => 1 / f(shooterLastsMoreThan(20))),
    '1.52': engine(() => crapsEdge(placeEV(6))),
    '9.09': engine(() => crapsEdge(hardwayEV(8))),
    '1.36': engine(dpEdge),
  },
  'cr-20': {
    '4': engine(() => crapsEdge(placeEV(5))),
    '6.67': engine(() => crapsEdge(placeEV(4))),
  },
};
