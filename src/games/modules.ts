/**
 * Which component renders each game tab. Lazy so each game's code loads only when visited.
 * A missing entry falls back to a "being built" placeholder.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { GameId, GameTab } from '../config';
import { enumerateBaccarat } from './baccarat/probability';

export type TabComponent = LazyExoticComponent<ComponentType>;

export interface GameModule {
  tabs: Partial<Record<GameTab, TabComponent>>;
  /** Headline house edge for house-banked games, computed by the engine (fraction, e.g. 0.0106). */
  houseEdge?: () => { value: number; label: string };
}

function tabsFrom<M extends Record<string, unknown>>(loader: () => Promise<M>, names: Partial<Record<GameTab, keyof M>>) {
  const out: Partial<Record<GameTab, TabComponent>> = {};
  for (const [tab, name] of Object.entries(names) as [GameTab, keyof M][]) {
    out[tab] = lazy(async () => ({ default: (await loader())[name] as ComponentType }));
  }
  return out;
}

const baccarat = () => import('./baccarat/tabs');

export const GAME_MODULES: Record<GameId, GameModule> = {
  blackjack: { tabs: {} },
  poker: { tabs: {} },
  baccarat: {
    tabs: tabsFrom(baccarat, { learn: 'LearnTab', odds: 'OddsTab', strategy: 'StrategyTab', train: 'TrainTab', play: 'PlayTab' }),
    houseEdge: () => ({ value: enumerateBaccarat(8).houseEdge.banker, label: 'on Banker (best bet)' }),
  },
  roulette: { tabs: {} },
  craps: { tabs: {} },
};
