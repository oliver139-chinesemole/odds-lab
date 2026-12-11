/** Content audit, Baccarat: its lessons and campaign levels, keyed by id (see content-audit.test.ts). */
import { type AuditTable, PAYOUTS, bac, engine, f, given, pct } from './check';

export const BACCARAT_AUDIT: AuditTable = {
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
};
