/** World 6: Casino Night, the final exam. Pure data. */
import type { WorldDef } from '../types';

export const CASINO_NIGHT_WORLD: WorldDef = {
  id: 'casino-night',
  title: 'Casino Night',
  subtitle: 'One budget, a full casino floor, and every lesson at once',
  badge: {
    id: 'badge-graduate',
    name: 'Odds Lab Graduate',
    description: 'Finish Casino Night',
    rule: 'all3Star',
  },
  levels: [
    {
      id: 'cn-01',
      world: 'casino-night',
      title: 'Casino Night',
      type: 'boss',
      coach: {
        intro: [
          'This is it: a whole evening at the casino with one budget.',
          'Pick your tables, play a few short sessions, and go home when your plan says so. You’re graded on table choice, every decision, and sticking to your limit.',
        ],
        onMistake: 'Low-edge games, basic strategy, no side bets, and respect the limit.',
        outro: [
          'That’s the whole course: understand the game, pick the cheapest bets, make good decisions, and know when to leave.',
          'Congratulations, graduate!',
        ],
      },
      setup: {
        game: 'casino-night',
        seed: 0x0cafe666,
        rounds: 2,
        bankroll: { start: 1000, lossLimit: 300 },
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'mistakeCostAtMost', value: 2 }],
      },
      unlock: { requires: ['bac-06', 'bj-15', 'pk-15', 'rl-05', 'cr-06'] },
      starText: [
        'Play at least 2 table sessions (or leave at your loss limit)',
        'At least 85% good decisions, including table choices',
        'Respect your loss limit and keep mistake cost ≤ 2 units',
      ],
    },
  ],
};
