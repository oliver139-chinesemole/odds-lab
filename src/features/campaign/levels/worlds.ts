/** Every world with its full level data, in campaign order (also read by scripts/gen-level-meta.ts). */
import type { WorldDef } from '../types';
import { BACCARAT_WORLD } from './baccarat';
import { BASICS_WORLD } from './basics';
import { BLACKJACK_WORLD } from './blackjack';
import { POKER_WORLD } from './poker';
import { ROULETTE_WORLD } from './roulette';
import { CRAPS_WORLD } from './craps';
import { CASINO_NIGHT_WORLD } from './casinoNight';

export const WORLDS: WorldDef[] = [
  BASICS_WORLD,
  BACCARAT_WORLD,
  BLACKJACK_WORLD,
  POKER_WORLD,
  ROULETTE_WORLD,
  CRAPS_WORLD,
  CASINO_NIGHT_WORLD,
];
