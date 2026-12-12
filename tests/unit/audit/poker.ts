/** Content audit, Hold'em: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import { equity } from '../../../src/games/poker/equity';
import { categoryOf, evaluate, FLUSH, STRAIGHT, STRAIGHT_FLUSH } from '../../../src/games/poker/evaluator';
import { madeTier } from '../../../src/games/poker/bots';
import { getMatchup, matchupEquity, PREFLOP_BOARDS } from '../../../src/games/poker/matchups';
import { pushFoldEV, type PushFoldResult } from '../../../src/games/poker/pushfold';
import { OPENING_RANGES, parseRange, rangeCombos } from '../../../src/games/poker/ranges';
import type { ActionType, HandState } from '../../../src/games/poker/table';
import {
  type AuditTable,
  CLASS_INDEX,
  HAND_RANKINGS,
  PROFILE_BY_ID,
  act,
  arith,
  engine,
  equityVsRanges,
  given,
  grid,
  handCount,
  headsUp,
  hitByRiver,
  hitOnNext,
  lessonSpot,
  mulberry32,
  nCrNumber,
  newHand,
  parseCards,
  pct,
  requiredEquity,
  ruleOf2,
  ruleOf4,
  toInt,
} from './check';

// ---- Hold'em helpers for the Intermediate and Advanced levels ------------------------------

const memo = new Map<string, number>();
const cached = (key: string, f: () => number) => {
  if (!memo.has(key)) memo.set(key, f());
  return memo.get(key)!;
};
const cards = (s: string) => parseCards(s).map(toInt);
const two = (s: string) => cards(s) as [number, number];

/** Exact equity (%) of one known hand against another on a board (every remaining runout). */
const vsHand = (hero: string, villain: string, board: string) =>
  pct(
    equity({ hero: two(hero), villains: [{ kind: 'hand', cards: two(villain) }], board: cards(board) })
      .equity,
  );

/** Equity (%) against a range in notation: Monte Carlo, 200,000 deals, seed 1. */
const vsRange = (hero: string, range: string, board: string) =>
  cached(`range|${hero}|${range}|${board}`, () =>
    pct(
      equity({
        hero: two(hero),
        villains: [{ kind: 'range', labels: parseRange(range) }],
        board: cards(board),
        samples: 200_000,
        seed: 1,
      }).equity,
    ),
  );

/** Hand A's exact preflop equity (%) in a stored matchup. */
const matchupPct = (id: string) => pct(matchupEquity(getMatchup(id)!));

/** Equity (%) of a class against k random hands, from the 169-hand grid. */
const vsRandom = (label: string, k: number) => pct(grid.equity[CLASS_INDEX[label]][k - 1]);

/** A straight or flush draw: no straight or flush yet, and 8+ unseen cards that make one. */
function isDraw(hole: readonly number[], board: readonly number[]): boolean {
  if (categoryOf(evaluate([...hole, ...board])) >= STRAIGHT) return false;
  const seen = new Set([...hole, ...board]);
  let n = 0;
  for (let c = 0; c < 52; c++) {
    if (seen.has(c)) continue;
    const cat = categoryOf(evaluate([...hole, ...board, c]));
    if (cat === STRAIGHT || cat === FLUSH || cat === STRAIGHT_FLUSH) n++;
  }
  return n >= 8;
}

/** Share (%) of an opening range's combos (those the board doesn't block) that pass a test. */
function rangeShare(pos: string, board: string, test: (hole: number[], board: number[]) => boolean) {
  const b = cards(board);
  const combos = rangeCombos(parseRange(OPENING_RANGES[pos].range), b);
  return pct(combos.filter((c) => test(c, b)).length / combos.length);
}
const topPairOrBetter = (hole: number[], b: number[]) => madeTier(hole, b) >= 2;

/**
 * A heads-up spot against a bot, built from its actions like `lessonSpot`. Steps are actions in
 * order ("raise 6", "call", "bet 8") or "board <cards>" to set the board for the next street.
 * Returns equity against the bot's rebuilt range and against random hands (%), 200,000 deals.
 */
function botSpot(profileId: string, heroOnButton: boolean, hero: string, steps: string[]) {
  const key = `bot|${profileId}|${heroOnButton}|${hero}|${steps.join(',')}`;
  const run = (which: 'vsRanges' | 'vsRandom') =>
    cached(`${key}|${which}`, () => {
      let s: HandState = newHand(
        [
          { name: 'You', stack: 200, isHero: true },
          { name: 'Bot', stack: 200, isHero: false, profileId },
        ],
        heroOnButton ? 0 : 1,
        1,
        2,
        mulberry32(5),
      );
      // The bot's own cards never enter its rebuilt range; any two unseen cards do.
      s = { ...s, seats: s.seats.map((x, i) => ({ ...x, hole: cards(i === 0 ? hero : '2s 3s') })) };
      for (const step of steps) {
        const [type, ...rest] = step.split(' ');
        s =
          type === 'board'
            ? { ...s, board: cards(rest.join(' ')) }
            : act(s, type as ActionType, Number(rest[0]) || undefined);
      }
      const r = equityVsRanges(s, 0, 200_000, mulberry32(9));
      memo.set(`${key}|vsRanges`, pct(r.vsRanges));
      memo.set(`${key}|vsRandom`, pct(r.vsRandom));
      return memo.get(`${key}|${which}`)!;
    });
  return { vsRanges: () => run('vsRanges'), vsRandom: () => run('vsRandom') };
}

// The pk-29 spots: you on the button raise to 6 unless Max opens; the bot is the big blind.
const ROCK_1 = botSpot('rock', true, 'Ah Kd', ['raise 6', 'call', 'board Ad Qc 5s', 'bet 8']);
const ROCK_2 = botSpot('rock', true, 'Kh Qd', ['raise 6', 'call', 'board Ks 7d 2c', 'bet 8']);
const MAX_1 = botSpot('maniac', true, 'Ts 9s', ['raise 6', 'call', 'board Kd Th 4c', 'bet 8']);
const MAX_2 = botSpot('maniac', false, 'Kc Jd', ['raise 6', 'call', 'board Kd 8h 4c', 'bet 8', 'raise 26']);
const CAL_1 = botSpot('station', true, 'Ah Jc', [
  'raise 6',
  'call',
  'board Ac 8d 3s',
  'check',
  'bet 8',
  'call',
  'board Ac 8d 3s 6h',
  'check',
  'bet 20',
  'call',
  'board Ac 8d 3s 6h 2c',
  'check',
]);
const CAL_2 = botSpot('station', true, 'Qh Jh', [
  'raise 6',
  'call',
  'board Th 8h 3s',
  'check',
  'bet 8',
  'call',
  'board Th 8h 3s 2c',
  'check',
  'check',
  'board Th 8h 3s 2c 5d',
  'check',
]);

// The pk-30 spots: small blind against the big blind, two calling ranges (seeded Monte Carlo).
const TIGHT_CALLS = '66+, A9s+, ATo+, KQs';
const LOOSE_CALLS = '22+, A2+, K8s+, KTo+, QTs+, QJo, JTs';
const shoves = new Map<string, PushFoldResult>();
function shove(hero: string, stack: number, callRange: string): PushFoldResult {
  const key = `${hero}|${stack}|${callRange}`;
  if (!shoves.has(key)) shoves.set(key, pushFoldEV({ hero: two(hero), stack, callRange }));
  return shoves.get(key)!;
}

export const POKER_AUDIT: AuditTable = {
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

  // ---- Intermediate ----
  'pk-17': {
    // Exact preflop equities from the matchup table (every row re-enumerated in poker-matchups.test.ts).
    '1,712,304': engine(() => nCrNumber(48, 5)),
    '60': given('distractor option'),
    '57': engine(() => matchupPct('QQ-AKo')),
    '85': given('distractor option'),
    '65': given('distractor option'),
    '53': engine(() => matchupPct('22-AKo')),
    '80': engine(() => matchupPct('JJ-77')),
    '26': engine(() => 100 - matchupPct('AKo-AQo')),
    '45': given('distractor option'),
    '50': given('distractor option'),
    '4.6': engine(() => pct(getMatchup('AKo-AQo')!.tie / PREFLOP_BOARDS)),
    '70': engine(() => matchupPct('TT-A5o')),
    '55': given('distractor option'),
    '58': engine(() => matchupPct('AKo-87s')),
    '75': given('distractor option'),
    '42': engine(() => 100 - matchupPct('AKo-87s')),
  },
  'pk-19': {
    // 9♥8♥ on A♥K♣4♥2♠: 9 hearts among 46 unseen; pot 60, bet 30.
    '19.6': engine(() => pct(hitOnNext(9, 46))),
    '25': engine(() => pct(requiredEquity(60 + 30, 30))),
    '0.196': arith(() => 9 / 46),
    '6.5': arith(() => (9 / 46) * 120 - 30),
  },
  'pk-20': {
    '34': arith(() => pct(15 / 44)),
    '14': engine(() => vsHand('9h 8h', 'Ah Kh', 'Qh 7h 2c 3s')),
    '20': engine(() => pct(hitOnNext(9, 46))),
    '17': engine(() => pct(requiredEquity(60 + 15, 15))),
    '23': engine(() => vsHand('7d 6c', 'Qs Jh', 'Ks 9d 8c 2h')),
  },
  'pk-21': {
    '10': given('distractor option'),
    '35': engine(() => rangeShare('UTG', 'Ks 7d 2c', topPairOrBetter)),
    '70': given('distractor option'),
    '22': engine(() => rangeShare('BTN', 'Ks 7d 2c', topPairOrBetter)),
    '15': given('distractor option'),
    '80': given('distractor option'),
    '51': engine(() => rangeShare('UTG', '8h 7h 6s', topPairOrBetter)),
    '21': engine(() => rangeShare('BTN', '8h 7h 6s', isDraw)),
    '12': engine(() => rangeShare('UTG', '8h 7h 6s', isDraw)),
    '88': engine(() => vsRange('Ac Ad', OPENING_RANGES.BTN.range, 'Ks 7d 2c')),
    '74': engine(() => vsRange('Ac Ad', OPENING_RANGES.BTN.range, '8h 7h 6s')),
    '200,000': given('Monte Carlo sample size'),
    '26': engine(() => 100 - vsRange('Ac Ad', OPENING_RANGES.BTN.range, '8h 7h 6s')),
  },

  // ---- Advanced ----
  'pk-24': {
    // Minimum defense frequency against a bet of b pots: 1 − b / (1 + b).
    '0.5': given('half-pot bet, as a fraction of the pot'),
    '1.5': arith(() => 1 + 0.5),
    '33.3': arith(() => pct(0.5 / 1.5)),
    '66.7': arith(() => pct(1 - 0.5 / 1.5)),
    '50': arith(() => pct(1 / (1 + 1))),
    '70': given('assumed fold rate'),
    '0.7': given('assumed fold rate'),
    '0.3': arith(() => 1 - 0.7),
  },
  'pk-25': {
    // Unexploitable bluff share = the caller's price, b / (1 + 2b).
    '33.3': engine(() => pct(requiredEquity(1 + 1, 1))),
    '0.5': given('half-pot bet, as a fraction of the pot'),
    '25': engine(() => pct(requiredEquity(1 + 0.5, 0.5))),
    '40': engine(() => pct(requiredEquity(1 + 2, 2))),
  },
  'pk-26': {
    '85': engine(() => vsRandom('AA', 1)),
    '75': given('distractor option'),
    '63': engine(() => vsRandom('AA', 3)),
    '73': engine(() => vsRandom('AA', 2)),
    '25': arith(() => pct(1 / 4)),
    '2.5': arith(() => 63 / 25),
    '66': engine(() => vsRandom('AKo', 1)),
    '15': given('distractor option'),
    '32': engine(() => vsRandom('AKo', 4)),
    '20': arith(() => pct(1 / 5)),
    '50': arith(() => pct(1 / 2)),
    '45': engine(() => vsRandom('76s', 1)),
    '21': engine(() => vsRandom('76s', 4)),
    '10': given('distractor option'),
    '16.7': engine(() => pct(requiredEquity(30 + 10 + 10, 10))),
    '12.5': arith(() => pct(0.5 ** 3)),
  },
  'pk-28': {
    '0.67': arith(() => 40 / 60),
    '1.5': arith(() => 60 / 40),
    '37.5': engine(() => pct(requiredEquity(40 + 60, 60))),
    '60': given('distractor option'),
    '50': given('distractor option'),
    '73': engine(() => vsRange('As Kd', 'TT+, AK, AQs', 'Kh 8c 3d')),
    '200,000': given('Monte Carlo sample size'),
    '13': engine(() => vsRange('Ks Jd', 'KK, 88, 33, 22, K8, K3, K2, 83, 82, 32', 'Kh 8c 3d 2s')),
  },
  'pk-29': {
    '200,000': given('Monte Carlo sample size'),
    '29': engine(() => pct(requiredEquity(12 + 8, 8))),
    '88': engine(ROCK_1.vsRandom),
    '14': engine(ROCK_1.vsRanges),
    '2': engine(ROCK_2.vsRanges),
    '35': engine(() => pct(PROFILE_BY_ID.maniac.bluff)),
    '42': engine(MAX_1.vsRanges),
    '28': engine(() => pct(requiredEquity(12 + 8 + 26, 26 - 8))),
    '9': engine(() => pct(PROFILE_BY_ID.maniac.bluff / 4)),
    '62': engine(MAX_2.vsRanges),
    '94': engine(CAL_1.vsRanges),
    '10': engine(CAL_2.vsRanges),
  },
  'pk-30': {
    // EV of a shove in big blinds = P(fold) × 1 + P(call) × (equity × 2S − S); folding = −0.5.
    '0.5': [given('the small blind you post'), engine(() => shove('Ks 7d', 10, TIGHT_CALLS).evShove)],
    '200,000': given('Monte Carlo sample size'),
    '9.4': engine(() => pct(shove('Ks 7d', 10, TIGHT_CALLS).pCall)),
    '30': engine(() => pct(shove('Ks 7d', 10, TIGHT_CALLS).equity)),
    '90.6': engine(() => 100 - pct(shove('Ks 7d', 10, TIGHT_CALLS).pCall)),
    '26': engine(() => pct(shove('Ks 7d', 10, LOOSE_CALLS).pCall)),
    '35': engine(() => pct(shove('Ks 7d', 10, LOOSE_CALLS).equity)),
    '0.8': engine(() => shove('Ks 7d', 20, LOOSE_CALLS).evShove),
    '52': engine(() => pct(shove('5s 5d', 20, LOOSE_CALLS).equity)),
    '0.9': engine(() => shove('5s 5d', 20, LOOSE_CALLS).evShove),
    '73': engine(() => 100 - pct(shove('9d 3c', 5, LOOSE_CALLS).pCall)),
    '0.2': engine(() => shove('9d 3c', 5, LOOSE_CALLS).evShove),
    '1.4': engine(() => shove('9d 3c', 20, LOOSE_CALLS).evShove),
  },
};
