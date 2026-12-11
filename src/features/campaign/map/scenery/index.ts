/** Map scenery per world, lazy-loaded with the route. Every world has its own; generic is a fallback. */
import { lazy, type ComponentType } from 'react';
import type { WorldId } from '../../../../design/worlds';

export type Scenery = ComponentType<{ height: number }>;

export const SCENERY: Record<WorldId, Scenery> = {
  basics: lazy(() => import('./basics')),
  baccarat: lazy(() => import('./baccarat')),
  blackjack: lazy(() => import('./blackjack')),
  poker: lazy(() => import('./poker')),
  roulette: lazy(() => import('./roulette')),
  craps: lazy(() => import('./craps')),
  'casino-night': lazy(() => import('./casino-night')),
};

export const GenericScenery: Scenery = lazy(() => import('./generic'));
