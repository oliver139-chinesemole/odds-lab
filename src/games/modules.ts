/**
 * Which component renders each game tab. Lazy so each game's code loads only when visited.
 * A missing entry falls back to a "being built" placeholder.
 */
import type { ComponentType, LazyExoticComponent } from 'react';
import type { GameId, GameTab } from '../config';

export type TabComponent = LazyExoticComponent<ComponentType>;

export interface GameModule {
  tabs: Partial<Record<GameTab, TabComponent>>;
  /** Headline house edge for house-banked games, computed by the engine (fraction, e.g. 0.0106). */
  houseEdge?: () => { value: number; label: string };
}

export const GAME_MODULES: Record<GameId, GameModule> = {
  blackjack: { tabs: {} },
  poker: { tabs: {} },
  baccarat: { tabs: {} },
  roulette: { tabs: {} },
  craps: { tabs: {} },
};
