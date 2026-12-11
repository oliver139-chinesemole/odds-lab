/** Content audit, Hold'em: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import {
  type AuditTable,
  HAND_RANKINGS,
  PROFILE_BY_ID,
  arith,
  engine,
  given,
  handCount,
  headsUp,
  hitByRiver,
  hitOnNext,
  lessonSpot,
  nCrNumber,
  pct,
  requiredEquity,
  ruleOf2,
  ruleOf4,
} from './check';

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
};
