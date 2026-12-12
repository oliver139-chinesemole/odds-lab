/**
 * Home's "Recommended learning path", built from the campaign worlds so the two can't drift
 * apart (review A1). Casino Night is the finale, not a step.
 */
import { WORLD_META as WORLDS } from '../features/campaign/levels/rules';

const NOTES: Record<string, string> = {
  basics: 'Chance, expected value, house edge',
  baccarat: 'No decisions, only bet choice',
  blackjack: 'Decisions that change the edge',
  poker: 'Outs, pot odds and equity',
  roulette: 'Independent spins, betting systems',
  craps: 'Dice odds, the pass line and the free odds bet',
};

export interface PathStep {
  to: string;
  title: string;
  /** Lesson id prefix used to tell whether the step has been started. */
  lesson: string;
  world: string;
  note: string;
}

export const LEARNING_PATH: PathStep[] = WORLDS.filter((w) => w.id !== 'casino-night').map((w) => ({
  to: `/${w.id}`,
  title: w.title,
  lesson: w.id,
  world: w.id,
  note: NOTES[w.id] ?? w.subtitle,
}));
