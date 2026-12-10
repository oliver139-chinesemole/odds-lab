import type { Card } from '../../core/cards';
import type { Rng } from '../../core/rng';

/** One graded decision. This is the unit of the campaign's session log (spec §7.6). */
export interface DecisionLog {
  spot: string;
  choice: string;
  bestChoice: string;
  /** EV given up versus the best choice, in betting units (0 when correct). */
  evLoss: number;
  timeMs: number;
  /** Explicit grade when "close enough" choices also count as correct. */
  correct?: boolean;
}

export const isDecisionCorrect = (d: DecisionLog): boolean => d.correct ?? d.choice === d.bestChoice;

export interface DrillOption {
  key: string;
  label: string;
  /** Single-character keyboard shortcut (shown on the button). */
  hotkey?: string;
}

/** A single practice situation, rendered by the generic DrillPlayer. */
export interface DrillSpot {
  /** Stable id for spaced repetition, e.g. "B:4:7" (banker 4, player third card 7). */
  id: string;
  prompt: string;
  cards?: { label: string; cards: Card[]; hideFirst?: boolean }[];
  /** Extra context line (e.g. pot size) shown under the cards. */
  context?: string;
  options?: DrillOption[];
  /** Numeric answer instead of options. */
  numeric?: { answer: number; tolerance: number; unit?: string };
  best: string;
  /** Option keys that also count as correct (close calls). */
  acceptable?: string[];
  /** EV per option in units (shown by hints and feedback). */
  ev?: Record<string, number>;
  explain: string;
}

export interface DrillPool {
  id: string;
  title: string;
  /** Key in progress.drills where weights and history are stored. */
  drillKey: string;
  /** Every spot id in the pool (optionally filtered). Required for adaptive picking. */
  ids?: (filter?: string, context?: DrillContext) => string[];
  /** Build a concrete spot from its id. `rng` picks cosmetic details such as suits. */
  fromId?: (id: string, rng: Rng, context?: DrillContext) => DrillSpot;
  /** Human-readable name of a spot id (for "weakest spots"). */
  label?: (id: string) => string;
  /** For pools too large to enumerate: generate a random spot. */
  generate?: (rng: Rng, filter?: string, context?: DrillContext) => DrillSpot;
  /** Async setup (e.g. computing a strategy table in the worker) before the first spot. */
  prepare?: (context?: DrillContext) => Promise<void>;
}

/** Game-specific settings passed through to a pool (e.g. blackjack rules). */
export type DrillContext = Record<string, unknown>;
