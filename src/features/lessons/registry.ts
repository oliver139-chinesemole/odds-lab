/** Every lesson set on the site, for the progress dashboard. Later phases append to this list. */
import { BASICS_LESSONS } from '../../content/basics';
import { BACCARAT_LEARN, BACCARAT_STRATEGY } from '../../games/baccarat/content';
import { BJ_LEARN, BJ_STRATEGY } from '../../games/blackjack/content';
import { POKER_LEARN, POKER_STRATEGY } from '../../games/poker/content';
import { ROULETTE_LEARN, ROULETTE_STRATEGY } from '../../games/roulette/content';
import { CRAPS_LEARN, CRAPS_STRATEGY } from '../../games/craps/content';
import type { LessonDef } from './types';

export interface LessonSet {
  id: string;
  title: string;
  href: string;
  lessons: LessonDef[];
}

export const LESSON_SETS: LessonSet[] = [
  { id: 'basics', title: 'Probability Basics', href: '/basics', lessons: BASICS_LESSONS },
  {
    id: 'baccarat',
    title: 'Baccarat',
    href: '/baccarat',
    lessons: [...BACCARAT_LEARN, ...BACCARAT_STRATEGY],
  },
  { id: 'blackjack', title: 'Blackjack', href: '/blackjack', lessons: [...BJ_LEARN, ...BJ_STRATEGY] },
  { id: 'poker', title: "Texas Hold'em", href: '/poker', lessons: [...POKER_LEARN, ...POKER_STRATEGY] },
  {
    id: 'roulette',
    title: 'Roulette',
    href: '/roulette',
    lessons: [...ROULETTE_LEARN, ...ROULETTE_STRATEGY],
  },
  { id: 'craps', title: 'Craps', href: '/craps', lessons: [...CRAPS_LEARN, ...CRAPS_STRATEGY] },
];

export function registerLessonSet(set: LessonSet): void {
  if (!LESSON_SETS.some((s) => s.id === set.id)) LESSON_SETS.push(set);
}
