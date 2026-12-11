/**
 * Which component renders each game tab. Lazy so each game's code loads only when visited.
 * A missing entry falls back to a "being built" placeholder.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { GameId, GameTab } from '../config';
import { enumerateBaccarat } from './baccarat/probability';
import { loadStrategy } from './blackjack/strategyClient';
import { passEV } from './craps/engine';
import { betEV } from './roulette/engine';
import { fracToNumber } from '../core/combinatorics';
import { useApp } from '../store/appStore';

export type TabComponent = LazyExoticComponent<ComponentType>;
export interface HouseEdge {
  /** Shown immediately (static), so the banner's text doesn't change when the value arrives. */
  label: string;
  /** Computed by the engine (fraction, e.g. 0.0106); may be async (blackjack uses the worker). */
  value: () => number | Promise<number>;
}

export interface GameModule {
  tabs: Partial<Record<GameTab, TabComponent>>;
  /** Headline house edge for house-banked games. */
  houseEdge?: HouseEdge;
}

function tabsFrom<M extends Record<string, unknown>>(
  loader: () => Promise<M>,
  names: Partial<Record<GameTab, keyof M>>,
) {
  const out: Partial<Record<GameTab, TabComponent>> = {};
  for (const [tab, name] of Object.entries(names) as [GameTab, keyof M][]) {
    out[tab] = lazy(async () => ({ default: (await loader())[name] as ComponentType }));
  }
  return out;
}

const baccarat = () => import('./baccarat/tabs');
const blackjack = () => import('./blackjack/tabs');
const poker = () => import('./poker/tabs');
const roulette = () => import('./roulette/tabs');
const craps = () => import('./craps/tabs');

export const GAME_MODULES: Record<GameId, GameModule> = {
  blackjack: {
    tabs: tabsFrom(blackjack, {
      learn: 'LearnTab',
      odds: 'OddsTab',
      strategy: 'StrategyTab',
      train: 'TrainTab',
      play: 'PlayTab',
    }),
    houseEdge: {
      label: 'with basic strategy, your rules',
      value: async () => -(await loadStrategy(useApp.getState().settings.bjRules)).overallEV,
    },
  },
  poker: {
    tabs: tabsFrom(poker, {
      learn: 'LearnTab',
      odds: 'OddsTab',
      strategy: 'StrategyTab',
      train: 'TrainTab',
      play: 'PlayTab',
    }),
  },
  baccarat: {
    tabs: tabsFrom(baccarat, {
      learn: 'LearnTab',
      odds: 'OddsTab',
      strategy: 'StrategyTab',
      train: 'TrainTab',
      play: 'PlayTab',
    }),
    houseEdge: { label: 'on Banker (best bet)', value: () => enumerateBaccarat(8).houseEdge.banker },
  },
  roulette: {
    tabs: tabsFrom(roulette, {
      learn: 'LearnTab',
      odds: 'OddsTab',
      strategy: 'StrategyTab',
      train: 'TrainTab',
      play: 'PlayTab',
    }),
    houseEdge: {
      label: 'European wheel (American: 5.26%)',
      value: () => -fracToNumber(betEV('red', 'european')),
    },
  },
  craps: {
    tabs: tabsFrom(craps, {
      learn: 'LearnTab',
      odds: 'OddsTab',
      strategy: 'StrategyTab',
      train: 'TrainTab',
      play: 'PlayTab',
    }),
    houseEdge: { label: 'on the pass line (odds bet: 0%)', value: () => -fracToNumber(passEV()) },
  },
};
