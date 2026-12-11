/** Content audit, Craps: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import {
  type AuditTable,
  CENTER_BETS,
  big6EV,
  crapsEdge,
  dontPassEV,
  engine,
  f,
  hardwayEV,
  oddsEV,
  oneRollEV,
  pSum,
  passEV,
  passWinFraction,
  pct,
  placeEV,
} from './check';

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
};
