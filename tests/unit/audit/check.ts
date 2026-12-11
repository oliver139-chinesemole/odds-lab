/** The content audit's check kinds and the engine helpers its tables use (see content-audit.test.ts). */
import { fracToNumber, nCrNumber, type Fraction } from '../../../src/core/combinatorics';
import { WORLDS } from '../../../src/features/campaign/levels';
import { LESSON_SETS } from '../../../src/features/lessons/registry';
import { PAYOUTS } from '../../../src/games/baccarat/engine';
import { enumerateBaccarat } from '../../../src/games/baccarat/probability';
import { DBUST, dealerTable, insuranceEV } from '../../../src/games/blackjack/probability';
import { DEFAULT_RULES, type RuleConfig } from '../../../src/games/blackjack/rules';
import { buildStrategy, type StrategyTable } from '../../../src/games/blackjack/strategy';
import {
  big6EV,
  dontPassEV,
  hardwayEV,
  oddsEV,
  oneRollEV,
  passEV,
  passWinFraction,
  placeEV,
  pSum,
} from '../../../src/games/craps/engine';
import gridData from '../../../src/games/poker/data/grid.json';
import {
  HAND_RANKINGS,
  hitByRiver,
  hitOnNext,
  requiredEquity,
  ruleOf2,
  ruleOf4,
} from '../../../src/games/poker/probability';
import { CLASS_INDEX } from '../../../src/games/poker/ranges';
import { equityVsRanges, PROFILE_BY_ID } from '../../../src/games/poker/bots';
import { toInt } from '../../../src/games/poker/evaluator';
import { act, newHand } from '../../../src/games/poker/table';
import { parseCards } from '../../../src/core/cards';
import { mulberry32 } from '../../../src/core/rng';
import { betEV, rouletteOutcomes, winFraction, type BetType } from '../../../src/games/roulette/engine';
import type { WheelType } from '../../../src/games/roulette/wheel';

// ---- How a number is checked -------------------------------------------------------------

/** Computed by a game engine (or core combinatorics). Values are in the units shown in the text. */
export type Check = { kind: 'engine' | 'arith'; value: () => number } | { kind: 'given'; reason: string };
export const engine = (value: () => number): Check => ({ kind: 'engine', value });
/** Plain arithmetic on other numbers in the same text (e.g. 4/52, or 80 × 15 × 0.004). */
export const arith = (value: () => number): Check => ({ kind: 'arith', value });
/** An input or illustration, not a result: a sample size, an assumed equity, an answer option. */
export const given = (reason: string): Check => ({ kind: 'given', reason });

// ---- Engine values (display units: percentages as 0–100) ----------------------------------

export const pct = (x: number) => 100 * x;
export const f = (x: Fraction) => fracToNumber(x);
export const bac = () => enumerateBaccarat(8);
export const edge = (r: Partial<RuleConfig> = {}) => pct(-strategy(r).overallEV);
export const strategyCache = new Map<string, StrategyTable>();
export function strategy(r: Partial<RuleConfig>): StrategyTable {
  const key = JSON.stringify(r);
  if (!strategyCache.has(key)) strategyCache.set(key, buildStrategy({ ...DEFAULT_RULES, ...r }));
  return strategyCache.get(key)!;
}
/** Cost of an action vs the best one at this table, in units: evs[a] − evs[b]. */
export const evGap = (cell: { evs: Record<string, number | undefined> }, best: string, other: string) =>
  (cell.evs[best] as number) - (cell.evs[other] as number);
/**
 * Dealer bust chance by upcard (1 = ace). By default as the site's dealer tables show it (before the
 * peek); with `peek`, once a 10 or ace has checked for blackjack and has none, i.e. while you play.
 */
export const bust = (up: number, decks: number | 'infinite' = DEFAULT_RULES.decks, peek = false) =>
  pct(dealerTable(decks, false, peek)[up][DBUST]);
export const rouletteEdge = (bet: BetType, wheel: WheelType) => pct(-f(betEV(bet, wheel)));
export function rouletteMoments(bet: BetType, wheel: WheelType) {
  const o = rouletteOutcomes(bet, wheel);
  const m1 = o.reduce((s, x) => s + x.p * x.value, 0);
  const m2 = o.reduce((s, x) => s + x.p * x.value ** 2, 0);
  return { m2, sd: Math.sqrt(m2 - m1 * m1) };
}
export const crapsEdge = (ev: Fraction) => pct(-f(ev));
export const CENTER_BETS = () => [
  crapsEdge(oneRollEV([7], 4)), // any 7
  crapsEdge(hardwayEV(6)),
  crapsEdge(hardwayEV(8)),
  crapsEdge(hardwayEV(4)),
  crapsEdge(hardwayEV(10)),
  crapsEdge(oneRollEV([11], 15)), // yo
  crapsEdge(oneRollEV([2, 3, 12], 7)), // any craps
];
export const handCount = (name: string) => Number(HAND_RANKINGS.find((r) => r.name === name)!.count);
export const grid = gridData as { equity: number[][] };
export const headsUp = (label: string) => pct(grid.equity[CLASS_INDEX[label]][0]);
/** P(at least k heads in n fair flips). */
export const headsAtLeast = (k: number, n: number) => {
  let ways = 0;
  for (let i = k; i <= n; i++) ways += nCrNumber(n, i);
  return ways / 2 ** n;
};
export const pAA = () => nCrNumber(4, 2) / nCrNumber(52, 2);
/**
 * The "What a bet tells you" spot: you limp K♥Q♦ on the button, the big blind (a bot of this
 * style) checks, then bets 4 into 4 on K♠9♦8♥. Equity against its rebuilt range and against random.
 */
export const lessonSpotCache = new Map<string, { vsRanges: number; vsRandom: number }>();
export function lessonSpot(profileId: string) {
  if (!lessonSpotCache.has(profileId)) {
    const c = (x: string) => parseCards(x).map(toInt);
    let s = newHand(
      [
        { name: 'You', stack: 200, isHero: true },
        { name: 'BB', stack: 200, isHero: false, profileId },
      ],
      0,
      1,
      2,
      mulberry32(5),
    );
    s = { ...s, seats: s.seats.map((x, i) => ({ ...x, hole: c(i === 0 ? 'Kh Qd' : '2c 3c') })) };
    s = act(act(s, 'call'), 'check');
    s = act({ ...s, board: c('Ks 9d 8h') }, 'bet', 4);
    lessonSpotCache.set(profileId, equityVsRanges(s, 0, 200_000, mulberry32(9)));
  }
  return lessonSpotCache.get(profileId)!;
}

export type AuditTable = Record<string, Record<string, Check | Check[]>>;

// Engine functions the world tables call directly.
export {
  CLASS_INDEX,
  DBUST,
  DEFAULT_RULES,
  HAND_RANKINGS,
  LESSON_SETS,
  PAYOUTS,
  PROFILE_BY_ID,
  WORLDS,
  WheelType,
  act,
  betEV,
  big6EV,
  buildStrategy,
  dealerTable,
  dontPassEV,
  enumerateBaccarat,
  equityVsRanges,
  fracToNumber,
  hardwayEV,
  hitByRiver,
  hitOnNext,
  insuranceEV,
  mulberry32,
  nCrNumber,
  newHand,
  oddsEV,
  oneRollEV,
  pSum,
  parseCards,
  passEV,
  passWinFraction,
  placeEV,
  requiredEquity,
  rouletteOutcomes,
  ruleOf2,
  ruleOf4,
  toInt,
  winFraction,
};
export type { BetType, Fraction, RuleConfig, StrategyTable };
