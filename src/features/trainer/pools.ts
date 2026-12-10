/** All drill pools by id. Campaign levels and the weak-spot button look pools up here. */
import { basicsEdgePool, basicsEVPool } from '../../content/basicsDrills';
import {
  baccaratBankerPool,
  baccaratPlayerPool,
  baccaratScorePool,
  baccaratTableauPool,
} from '../../games/baccarat/drills';
import { blackjackPool } from '../../games/blackjack/drills';
import { POKER_POOLS } from '../../games/poker/drills';
import { roulettePool } from '../../games/roulette/drills';
import { crapsPool } from '../../games/craps/drills';
import type { DrillPool } from './types';

export const DRILL_POOLS: Record<string, DrillPool> = {};

export function registerPools(pools: DrillPool[]): void {
  for (const p of pools) DRILL_POOLS[p.id] = p;
}

registerPools([
  basicsEVPool,
  basicsEdgePool,
  baccaratPlayerPool,
  baccaratBankerPool,
  baccaratTableauPool,
  baccaratScorePool,
  blackjackPool,
  ...POKER_POOLS,
  roulettePool,
  crapsPool,
]);
