/**
 * Content audit: every derived number in lesson text (lessons, quizzes, derivations, campaign
 * coach lines, steps and choices) is either recomputed from its engine and compared at the
 * precision shown, or explicitly marked as a given input/illustration.
 *
 * "Derived" numbers are decimals, percentages, "1 in N" and comma-grouped counts. Plain small
 * integers are rule constants (17, 37 pockets, 6 decks) and out of scope.
 *
 * The test fails when a lesson gains a number with no audit entry, when an audited number
 * disappears from the text, or when the engine no longer agrees with the text.
 */
import { describe, expect, it } from 'vitest';
import { fracToNumber, nCrNumber, type Fraction } from '../../src/core/combinatorics';
import { WORLDS } from '../../src/features/campaign/levels';
import { LESSON_SETS } from '../../src/features/lessons/registry';
import { PAYOUTS } from '../../src/games/baccarat/engine';
import { enumerateBaccarat } from '../../src/games/baccarat/probability';
import { DBUST, dealerTable, insuranceEV } from '../../src/games/blackjack/probability';
import { DEFAULT_RULES, type RuleConfig } from '../../src/games/blackjack/rules';
import { buildStrategy, type StrategyTable } from '../../src/games/blackjack/strategy';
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
} from '../../src/games/craps/engine';
import gridData from '../../src/games/poker/data/grid.json';
import {
  HAND_RANKINGS,
  hitByRiver,
  hitOnNext,
  requiredEquity,
  ruleOf2,
  ruleOf4,
} from '../../src/games/poker/probability';
import { CLASS_INDEX } from '../../src/games/poker/ranges';
import { equityVsRanges, PROFILE_BY_ID } from '../../src/games/poker/bots';
import { toInt } from '../../src/games/poker/evaluator';
import { act, newHand } from '../../src/games/poker/table';
import { parseCards } from '../../src/core/cards';
import { mulberry32 } from '../../src/core/rng';
import { betEV, rouletteOutcomes, winFraction, type BetType } from '../../src/games/roulette/engine';
import type { WheelType } from '../../src/games/roulette/wheel';

// ---- How a number is checked -------------------------------------------------------------

/** Computed by a game engine (or core combinatorics). Values are in the units shown in the text. */
type Check = { kind: 'engine' | 'arith'; value: () => number } | { kind: 'given'; reason: string };
const engine = (value: () => number): Check => ({ kind: 'engine', value });
/** Plain arithmetic on other numbers in the same text (e.g. 4/52, or 80 × 15 × 0.004). */
const arith = (value: () => number): Check => ({ kind: 'arith', value });
/** An input or illustration, not a result: a sample size, an assumed equity, an answer option. */
const given = (reason: string): Check => ({ kind: 'given', reason });

// ---- Engine values (display units: percentages as 0–100) ----------------------------------

const pct = (x: number) => 100 * x;
const f = (x: Fraction) => fracToNumber(x);
const bac = () => enumerateBaccarat(8);
const edge = (r: Partial<RuleConfig> = {}) => pct(-strategy(r).overallEV);
const strategyCache = new Map<string, StrategyTable>();
function strategy(r: Partial<RuleConfig>): StrategyTable {
  const key = JSON.stringify(r);
  if (!strategyCache.has(key)) strategyCache.set(key, buildStrategy({ ...DEFAULT_RULES, ...r }));
  return strategyCache.get(key)!;
}
/** Cost of an action vs the best one at this table, in units: evs[a] − evs[b]. */
const evGap = (cell: { evs: Record<string, number | undefined> }, best: string, other: string) =>
  (cell.evs[best] as number) - (cell.evs[other] as number);
/**
 * Dealer bust chance by upcard (1 = ace). By default as the site's dealer tables show it (before the
 * peek); with `peek`, once a 10 or ace has checked for blackjack and has none, i.e. while you play.
 */
const bust = (up: number, decks: number | 'infinite' = DEFAULT_RULES.decks, peek = false) =>
  pct(dealerTable(decks, false, peek)[up][DBUST]);
const rouletteEdge = (bet: BetType, wheel: WheelType) => pct(-f(betEV(bet, wheel)));
function rouletteMoments(bet: BetType, wheel: WheelType) {
  const o = rouletteOutcomes(bet, wheel);
  const m1 = o.reduce((s, x) => s + x.p * x.value, 0);
  const m2 = o.reduce((s, x) => s + x.p * x.value ** 2, 0);
  return { m2, sd: Math.sqrt(m2 - m1 * m1) };
}
const crapsEdge = (ev: Fraction) => pct(-f(ev));
const CENTER_BETS = () => [
  crapsEdge(oneRollEV([7], 4)), // any 7
  crapsEdge(hardwayEV(6)),
  crapsEdge(hardwayEV(8)),
  crapsEdge(hardwayEV(4)),
  crapsEdge(hardwayEV(10)),
  crapsEdge(oneRollEV([11], 15)), // yo
  crapsEdge(oneRollEV([2, 3, 12], 7)), // any craps
];
const handCount = (name: string) => Number(HAND_RANKINGS.find((r) => r.name === name)!.count);
const grid = gridData as { equity: number[][] };
const headsUp = (label: string) => pct(grid.equity[CLASS_INDEX[label]][0]);
/** P(at least k heads in n fair flips). */
const headsAtLeast = (k: number, n: number) => {
  let ways = 0;
  for (let i = k; i <= n; i++) ways += nCrNumber(n, i);
  return ways / 2 ** n;
};
const pAA = () => nCrNumber(4, 2) / nCrNumber(52, 2);
/**
 * The "What a bet tells you" spot: you limp K♥Q♦ on the button, the big blind (a bot of this
 * style) checks, then bets 4 into 4 on K♠9♦8♥. Equity against its rebuilt range and against random.
 */
const lessonSpotCache = new Map<string, { vsRanges: number; vsRandom: number }>();
function lessonSpot(profileId: string) {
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

// ---- The audit table: lesson or level id → number as written (without "%") → check ---------

const AUDIT: Record<string, Record<string, Check | Check[]>> = {
  // Probability Basics lessons
  'basics-probability': {
    '0.25': given('example of a probability written as a decimal'),
    '25': arith(() => pct(13 / 52)),
    '16.67': arith(() => pct(1 / 6)),
    '0.1667': arith(() => 1 / 6),
    '10,000': given('number of flips in the coin demo'),
    '50': given('a fair coin'),
    '1 in 4': arith(() => 1 / (13 / 52)),
    '17.2': engine(() => pct(headsAtLeast(7, 10))),
    '17': engine(() => pct(headsAtLeast(7, 10))),
  },
  'basics-independence': {
    '0.452': engine(() => pct(pAA())),
    '9.5': arith(() => pct(4 / 42)),
    '7.7': arith(() => pct(4 / 52)),
  },
  'basics-combinations': {
    '0.0240': engine(() => pct(handCount('Four of a kind') / nCrNumber(52, 5))),
    '1 in 4,165': engine(() => nCrNumber(52, 5) / handCount('Four of a kind')),
    '2,598,960': engine(() => nCrNumber(52, 5)),
    '1,326': engine(() => nCrNumber(52, 2)),
  },
  'basics-ev': {
    '0.027': engine(() => -f(betEV('straight', 'european'))),
    '0.0270': engine(() => -f(betEV('straight', 'european'))),
    '0.5': arith(() => 2 * 0.5 - 1 * 0.5),
    '0.05': given('answer-format hint in the prompt'),
    '0.0526': engine(() => -f(betEV('straight', 'american'))),
    '0.01': given('hypothetical EV in the question'),
    '1': given('answer option'),
    '99': given('answer option'),
  },
  'basics-house-edge': {
    '1': given('example edge'),
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '0.010579': engine(() => bac().houseEdge.banker),
    '10.58': engine(() => 10 * 100 * bac().houseEdge.banker),
    '14.4': engine(() => pct(bac().houseEdge.tie)),
    '2.70': engine(() => rouletteEdge('red', 'european')),
    '0.027': engine(() => rouletteEdge('red', 'european') / 100),
    '27.03': engine(() => 200 * 5 * (rouletteEdge('red', 'european') / 100)),
    '1.24': engine(() => pct(bac().houseEdge.player)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
    '10.36': engine(() => pct(bac().houseEdge.playerPair)),
  },
  'basics-variance': {
    '5.84': engine(() => rouletteMoments('straight', 'european').sd),
    '34.08': engine(() => rouletteMoments('straight', 'european').m2),
    '1.00': engine(() => rouletteMoments('red', 'european').sd),
  },
  'basics-lln': {
    '3.5': arith(() => (1 + 2 + 3 + 4 + 5 + 6) / 6),
    '4.2': given('hypothetical average after 20 rolls'),
  },
  'basics-gamblers-fallacy': {
    '48.65': engine(() => pct(f(winFraction('black', 'european')))),
    '0.0743': engine(() => pct(f(winFraction('red', 'european')) ** 10)),
  },

  // Baccarat lessons
  'baccarat-how': { '5': engine(() => pct(1 - PAYOUTS.banker)) },
  'baccarat-bet-choice': {
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '5': engine(() => pct(1 - PAYOUTS.banker)),
    '1.24': engine(() => pct(bac().houseEdge.player)),
    '9.5': engine(() => pct(bac().probs.tie)),
    '14.4': engine(() => pct(bac().houseEdge.tie)),
    '10.4': engine(() => pct(bac().houseEdge.playerPair)),
    '0.458597': engine(() => bac().probs.banker),
    '0.95': engine(() => PAYOUTS.banker),
    '0.446247': engine(() => bac().probs.player),
    '0.010579': engine(() => bac().houseEdge.banker),
    '0.095156': engine(() => bac().probs.tie),
    '0.904844': engine(() => 1 - bac().probs.tie),
    '0.143596': engine(() => bac().houseEdge.tie),
    '7.47': engine(() => pct(f(bac().pairProb))),
    '10.36': engine(() => pct(bac().houseEdge.playerPair)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
    '0.1436': engine(() => bac().houseEdge.tie),
    '143.60': engine(() => 100 * 10 * bac().houseEdge.tie),
  },
  'baccarat-scoreboard': { '10,000': given('number of simulated shoes') },

  // Blackjack lessons
  'bj-round': { '1.5': engine(() => DEFAULT_RULES.blackjackPays) },
  'bj-upcard': {
    '42': [engine(() => bust(6)), engine(() => bust(5))],
    '23': engine(() => bust(10, DEFAULT_RULES.decks, DEFAULT_RULES.dealerPeeks)), // after the peek
  },
  'bj-insurance': {
    '30.8': engine(() => pct(insuranceEV('infinite').pTen)),
    '7.7': engine(() => pct(-insuranceEV('infinite').ev)),
    '7.69': engine(() => pct(-insuranceEV('infinite').ev)),
  },

  // Hold'em lessons
  'poker-rankings': {
    '2,598,960': engine(() => HAND_RANKINGS.reduce((s, r) => s + Number(r.count), 0)),
    '5,108': engine(() => handCount('Flush')),
    '10,200': engine(() => handCount('Straight')),
  },
  'poker-potodds': {
    '25': engine(() => pct(requiredEquity(60 + 30, 30))),
    '33.3': engine(() => pct(requiredEquity(100 + 100, 100))),
    '33': engine(() => pct(requiredEquity(100 + 100, 100))),
    '35': engine(() => pct(hitByRiver(9))), // a flush draw on the flop
  },
  'poker-starting': {
    '1,326': engine(() => nCrNumber(52, 2)),
    '85': engine(() => headsUp('AA')),
    '34': engine(() => headsUp('72o')),
  },
  'poker-bluffing': {
    '0.5': given('half-pot bet, as a fraction of the pot'),
    '1.5': arith(() => 1 + 0.5),
    '50': arith(() => pct(1 / (1 + 1))),
    '33.3': arith(() => pct(50 / (100 + 50))),
    '60': given('assumed fold rate'),
    '0.6': given('assumed fold rate'),
    '0.4': arith(() => 1 - 0.6),
  },

  // Roulette lessons
  'roulette-rules': {
    '2.70': engine(() => rouletteEdge('straight', 'european')),
    '5.26': engine(() => rouletteEdge('straight', 'american')),
    '7.89': engine(() => rouletteEdge('fiveNumber', 'american')),
  },
  'roulette-wheels': {
    '5.26': engine(() => rouletteEdge('red', 'american')),
    '2.70': engine(() => rouletteEdge('red', 'european')),
    '52.63': engine(() => 100 * 10 * (rouletteEdge('red', 'american') / 100)),
  },
  'roulette-systems': { '1,024': arith(() => 2 ** 10) },
  'roulette-fallacy': { '48.65': engine(() => pct(f(winFraction('black', 'european')))) },

  // Craps lessons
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

  // Campaign: World 0 (Basics)
  'basics-01': {
    '25': given('answer option'),
    '50': given('answer option (a fair coin)'),
    '75': given('answer option'),
    '16.67': arith(() => pct(1 / 6)),
    '17': engine(() => pct(headsAtLeast(7, 10))),
  },
  'basics-02': {
    '16.67': engine(() => pct(f(pSum(7)))),
    '2.78': engine(() => pct(f(pSum(2)))),
    '27.78': engine(() => pct(f(pSum(6)) + f(pSum(8)))),
  },
  'basics-03': {
    '7.69': arith(() => pct(4 / 52)),
    '0.452': engine(() => pct(pAA())),
    '1,326': engine(() => nCrNumber(52, 2)),
  },
  'basics-06': {
    '50': given('answer options about a fair coin'),
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '1.24': engine(() => pct(bac().houseEdge.player)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
  },

  // Campaign: World 1 (Baccarat)
  'bac-04': {
    '1.06': engine(() => pct(bac().houseEdge.banker)),
    '1.24': engine(() => pct(bac().houseEdge.player)),
    '14.36': engine(() => pct(bac().houseEdge.tie)),
    '10.36': engine(() => pct(bac().houseEdge.playerPair)),
    '9.5': engine(() => pct(bac().probs.tie)),
    '7.5': engine(() => pct(f(bac().pairProb))),
    '12.4': engine(() => (1 - f(bac().pairProb)) / f(bac().pairProb)), // fair payout, to 1
    '1.0579': engine(() => pct(bac().houseEdge.banker)),
    '6.35': engine(() => 60 * 10 * bac().houseEdge.banker),
  },
  'bac-05': { '10,000': given('number of simulated shoes') },

  // Campaign: World 2 (Blackjack)
  'bj-04': {
    '40': engine(() => bust(4)),
    '42': [engine(() => bust(5)), engine(() => bust(6))],
    '21': engine(() => bust(10)), // before the peek, as the upcard chart shows
    '21.2': engine(() => bust(10, 'infinite')),
    '23': engine(() => bust(10, DEFAULT_RULES.decks, DEFAULT_RULES.dealerPeeks)), // after the peek
    '50': given('distractor option'),
    '5': given('distractor option'),
  },
  'bj-09': {
    // Half-bet insurance in a 6-deck shoe with the known cards removed (as the level's EV test does).
    '4.4': engine(() => pct(-insuranceEV(6, [1, 10, 10]).ev / 2)),
    '8.7': engine(() => pct(-insuranceEV(6, [1, 10, 10]).ev)),
    '3.9': engine(() => pct(-insuranceEV(6, [1, 1, 10]).ev / 2)),
  },
  'bj-10': {
    '0.41': engine(() => edge()),
    '1.23': engine(() => edge({ decks: 1, blackjackPays: 1.2, doubleAfterSplit: true })), // placard says DAS
    '0.65': engine(() => edge({ decks: 8, dealerHitsSoft17: true })),
    '1.2': arith(() => 6 / 5),
  },
  'bj-13': {
    '0.04': engine(() => evGap(strategy({}).hard[12][2], 'hit', 'stand')),
    '0.06': [
      engine(() => evGap(strategy({}).hard[11][10], 'double', 'hit')),
      engine(() => evGap(strategy({}).pair[8][10], 'split', 'hit')),
      engine(() => evGap(strategy({}).pair[8][10], 'split', 'stand')),
    ],
    '0.08': engine(() => evGap(strategy({}).soft[18][9], 'hit', 'stand')),
  },
  'bj-14': {
    '0.4': engine(() => edge()),
    '0.004': arith(() => 0.4 / 100),
    '4.80': arith(() => 80 * 15 * 0.004),
  },

  // Campaign: World 3 (Hold'em)
  'pk-01': {
    '5,108': engine(() => handCount('Flush')),
    '10,200': engine(() => handCount('Straight')),
  },
  'pk-04': {
    '1,326': engine(() => nCrNumber(52, 2)),
    '85': engine(() => headsUp('AA')),
  },
  'pk-07': {
    '4': engine(() => pct(ruleOf4(1))),
    '2': engine(() => pct(ruleOf2(1))),
    '36': engine(() => pct(ruleOf4(9))),
    '34.97': engine(() => pct(hitByRiver(9))),
    '0.6503': engine(() => 1 - hitByRiver(9)), // chance to miss twice: (38/47)(37/46)
    '17.39': engine(() => pct(hitOnNext(8, 46))),
    '16': engine(() => pct(ruleOf2(8))),
    '60': engine(() => pct(ruleOf4(15))),
    '54': engine(() => pct(hitByRiver(15))),
    '70': given('distractor option'),
    '54.1': engine(() => pct(hitByRiver(15))),
  },
  'pk-08': {
    '25': engine(() => pct(requiredEquity(80 + 40, 40))),
    '40': engine(() => pct(requiredEquity(100 + 50, 100))),
    '30': given('assumed equity in the question'),
    '0.30': given('assumed equity in the question'),
  },
  'pk-11': {
    // Price to call a bet of b pots: b / (1 + 2b).
    '20': engine(() => pct(requiredEquity(1 + 1 / 3, 1 / 3))),
    '0.5': given('half-pot bet size'),
    '25': engine(() => pct(requiredEquity(1 + 0.5, 0.5))),
    '33.3': engine(() => pct(requiredEquity(1 + 1, 1))),
    '40': engine(() => pct(requiredEquity(1 + 2, 2))),
  },
  'pk-ranges': {
    '84': [engine(() => pct(lessonSpot('rock').vsRandom)), engine(() => pct(lessonSpot('maniac').vsRanges))],
    '24': engine(() => pct(lessonSpot('rock').vsRanges)),
    '33': engine(() => pct(requiredEquity(4 + 4, 4))),
    '35': engine(() => pct(PROFILE_BY_ID.maniac.bluff)),
  },
  'pk-13': {
    '33.3': arith(() => pct(50 / (100 + 50))), // a bluff of B into P needs folds B / (P + B)
    '40': given('assumed fold rate'),
    '0.4': given('assumed fold rate'),
    '0.6': arith(() => 1 - 0.4),
  },

  // Campaign: World 4 (Roulette)
  'rl-01': { '2.70': engine(() => rouletteEdge('red', 'european')) },
  'rl-02': {
    '2.70': engine(() => rouletteEdge('straight', 'european')),
    '5.26': engine(() => rouletteEdge('straight', 'american')),
    '7.89': engine(() => rouletteEdge('fiveNumber', 'american')),
    '52.63': engine(() => 200 * 5 * (rouletteEdge('red', 'american') / 100)),
  },
  'rl-04': { '10,000': given('number of simulated sessions') },
  'rl-05': { '5': arith(() => pct(15 / 300)) },

  // Campaign: World 5 (Craps)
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

// ---- Collect the text ----------------------------------------------------------------------

const TOKEN = /\d[\d,]*\.\d+\s*%?|\d+(?:\.\d+)?\s*%|\b1 in [\d,]+|\b\d{1,3}(?:,\d{3})+\b/g;

/** Every string inside an object (lesson bodies, quizzes, derivations, coach lines, steps…). */
function strings(x: unknown): string[] {
  if (typeof x === 'string') return [x];
  if (Array.isArray(x)) return x.flatMap(strings);
  if (x && typeof x === 'object') return Object.values(x).flatMap(strings);
  return [];
}

/** Numbers as written, without "%" or a trailing comma: "1.06", "2,598,960", "1 in 4,165". */
const tokensIn = (texts: string[]) =>
  new Set(
    texts.flatMap((t) =>
      [...t.matchAll(TOKEN)].map((m) =>
        m[0]
          .replace(/[\s%]+/g, ' ')
          .trim()
          .replace(/,$/, ''),
      ),
    ),
  );

const UNITS = [
  ...LESSON_SETS.flatMap((s) => s.lessons.map((l) => ({ id: l.id, texts: strings(l) }))),
  ...WORLDS.flatMap((w) =>
    w.levels.map((l) => ({ id: l.id, texts: strings({ title: l.title, coach: l.coach, setup: l.setup }) })),
  ),
];

/** The token's value and how many decimals it shows. */
function shown(token: string) {
  const digits = token.replace(/^1 in /, '').replace(/,/g, '');
  return { value: Number(digits), decimals: digits.split('.')[1]?.length ?? 0 };
}

// ---- Tests ----------------------------------------------------------------------------------

describe('content audit: numbers in lesson text match their engines', () => {
  it('lesson and level ids are unique, and every audited id exists', () => {
    const ids = UNITS.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(AUDIT).filter((id) => !ids.includes(id))).toEqual([]);
  });

  it.each(UNITS.map((u) => [u.id, u] as const))('%s', (_id, unit) => {
    const found = tokensIn(unit.texts);
    const audit = AUDIT[unit.id] ?? {};
    expect(
      [...found].filter((t) => !(t in audit)),
      'numbers in the text with no audit entry',
    ).toEqual([]);
    expect(
      Object.keys(audit).filter((t) => !found.has(t)),
      'audited numbers no longer in the text',
    ).toEqual([]);
    for (const [token, entry] of Object.entries(audit)) {
      const { value, decimals } = shown(token);
      for (const check of [entry].flat()) {
        if (check.kind === 'given') continue;
        const computed = Math.abs(check.value());
        expect(Number(computed.toFixed(decimals)), `"${token}" in ${unit.id} (computed ${computed})`).toBe(
          value,
        );
      }
    }
  });
});
