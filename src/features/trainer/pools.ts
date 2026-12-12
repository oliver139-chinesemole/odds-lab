/** All drill pools by id. Campaign levels and the weak-spot button look pools up here. */
// Each game lists its own pools, so adding a pool never touches this file.
import { BASICS_POOLS } from '../../content/basicsDrills';
import { BACCARAT_POOLS } from '../../games/baccarat/drills';
import { BLACKJACK_POOLS } from '../../games/blackjack/drills';
import { POKER_POOLS } from '../../games/poker/drills';
import { ROULETTE_POOLS } from '../../games/roulette/drills';
import { CRAPS_POOLS } from '../../games/craps/drills';
import type { DrillPool } from './types';

export const DRILL_POOLS: Record<string, DrillPool> = {};

export function registerPools(pools: DrillPool[]): void {
  for (const p of pools) DRILL_POOLS[p.id] = p;
}

registerPools([
  ...BASICS_POOLS,
  ...BACCARAT_POOLS,
  ...BLACKJACK_POOLS,
  ...POKER_POOLS,
  ...ROULETTE_POOLS,
  ...CRAPS_POOLS,
]);
