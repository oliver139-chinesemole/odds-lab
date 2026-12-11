/** Map scenery per world, lazy-loaded with the route. Worlds without their own use the generic one. */
import { lazy, type ComponentType } from 'react';
import type { WorldId } from '../../../../design/worlds';

export type Scenery = ComponentType<{ height: number }>;

export const SCENERY: Partial<Record<WorldId, Scenery>> = {
  blackjack: lazy(() => import('./blackjack')),
};

export const GenericScenery: Scenery = lazy(() => import('./generic'));
