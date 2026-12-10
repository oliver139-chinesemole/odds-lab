/**
 * Game-specific pieces the LevelRunner plugs in. Each game registers once; after that,
 * new levels for that game are pure data.
 */
import { lazy, type ComponentType } from 'react';
import type { DecisionLog } from '../trainer/types';
import type { CampaignGame, LevelDef } from './types';

export interface BossResult {
  roundsCompleted: number;
  chips?: { start: number; end: number; expected: number };
  lossLimitHit?: boolean;
  walkedAway?: boolean;
}

export interface BossPlayerProps {
  level: LevelDef;
  seed: number;
  /** Budget and loss limit chosen by the player before sitting down. */
  bankroll?: { start: number; lossLimit?: number };
  hints: { remaining: number; onUse: () => void };
  onDecision: (d: DecisionLog) => void;
  onFinish: (r: BossResult) => void;
}

export interface DealRendererProps {
  seed: number;
  rounds: number;
  onDone: () => void;
}

export const BOSS_PLAYERS: Partial<Record<CampaignGame, ComponentType<BossPlayerProps>>> = {
  baccarat: lazy(() => import('../../games/baccarat/components/BaccaratBoss')),
  blackjack: lazy(() => import('../../games/blackjack/components/BlackjackBoss')),
  poker: lazy(() => import('../../games/poker/components/PokerBoss')),
  roulette: lazy(() => import('../../games/roulette/components/RouletteBoss')),
  craps: lazy(() => import('../../games/craps/components/CrapsBoss')),
  'casino-night': lazy(() => import('./CasinoNight')),
};

export const DEAL_RENDERERS: Partial<Record<CampaignGame, ComponentType<DealRendererProps>>> = {
  baccarat: lazy(async () => ({
    default: (await import('../../games/baccarat/components/BaccaratDeal')).BaccaratDeal,
  })),
  blackjack: lazy(async () => ({
    default: (await import('../../games/blackjack/components/BlackjackDeal')).BlackjackDeal,
  })),
};

export function registerBossPlayer(game: CampaignGame, c: ComponentType<BossPlayerProps>): void {
  BOSS_PLAYERS[game] = c;
}
export function registerDealRenderer(game: CampaignGame, c: ComponentType<DealRendererProps>): void {
  DEAL_RENDERERS[game] = c;
}
