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
  tierBadges: {
    intermediate: {
      id: 'badge-casino-night-intermediate',
      name: 'Casino Night: High Limit',
      description: 'Clear the high-limit evening',
    },
    advanced: {
      id: 'badge-casino-night-advanced',
      name: 'Odds Lab Advanced Graduate',
      description: 'Clear the Grand Final',
    },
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
    {
      id: 'cn-02',
      world: 'casino-night',
      title: 'Casino Night: High Limit',
      type: 'boss',
      tier: 'intermediate',
      coach: {
        intro: [
          'The high-limit room: bigger minimums, one more session, and a sign that says single deck.',
          'At five times the stakes, a gap in the house edge you could shrug at costs real chips. Read every placard.',
        ],
        onMistake: 'Check the blackjack payout before the deck count: 6:5 costs more than one deck saves.',
        outro: [
          'Same math, bigger chips: the cheapest table and good decisions still decide the evening.',
          'Stakes went up; the plan didn’t change. That’s the skill.',
        ],
      },
      setup: {
        game: 'casino-night',
        seed: 0x0cafe777,
        rounds: 2,
        bankroll: { start: 5000, lossLimit: 1500 },
        table: {
          tables: ['bj-good', 'bj-single-65', 'bj-bad', 'baccarat', 'roulette-eu', 'roulette-us', 'craps'],
          sessions: 4,
          stakes: 5,
          goodMargin: 0.008,
        },
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.88 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'mistakeCostAtMost', value: 1.5 }],
      },
      unlock: { requires: ['cn-01', 'basics-12', 'bac-11', 'bj-23', 'pk-23', 'rl-10', 'cr-13'] },
      starText: [
        'Play at least 2 table sessions (or leave at your loss limit)',
        'At least 88% good decisions, including table choices',
        'Respect your loss limit and keep mistake cost ≤ 1.5 units',
      ],
    },
    {
      id: 'cn-03',
      world: 'casino-night',
      title: 'The Grand Final',
      type: 'boss',
      tier: 'advanced',
      coach: {
        intro: [
          'The Grand Final: the whole floor, the highest stakes, and only the very best games count as a good choice.',
          'Every world you’ve cleared is in this room. Pick the cheapest game, play it perfectly, and keep to your limit.',
        ],
        onMistake: 'Compare the full placard: deck count, soft 17, surrender and the blackjack payout.',
        outro: [
          'That’s everything: you can price a game, play it well, and leave on your own terms.',
          'Congratulations, Advanced Graduate!',
        ],
      },
      setup: {
        game: 'casino-night',
        seed: 0x0cafe888,
        rounds: 3,
        bankroll: { start: 10000, lossLimit: 2500 },
        table: {
          tables: [
            'bj-surrender',
            'bj-single-65',
            'bj-good',
            'bj-double-h17',
            'bj-bad',
            'baccarat',
            'roulette-eu',
            'roulette-us',
            'craps',
          ],
          sessions: 5,
          stakes: 10,
          goodMargin: 0.005,
        },
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'mistakeCostAtMost', value: 1 }, { kind: 'noHints' }],
      },
      unlock: { requires: ['cn-02', 'basics-18', 'bac-16', 'bj-30', 'pk-31', 'rl-16', 'cr-20'] },
      starText: [
        'Play at least 3 table sessions (or leave at your loss limit)',
        'At least 90% good decisions, including table choices',
        'No hints, respect your loss limit, and keep mistake cost ≤ 1 unit',
      ],
    },
  ],
};
