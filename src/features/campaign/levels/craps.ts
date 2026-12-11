/** World 5: Craps. Pure data, no logic. EV numbers are checked against the engine in tests. */
import type { WorldDef } from '../types';

export const CRAPS_WORLD: WorldDef = {
  id: 'craps',
  title: 'Craps',
  subtitle: 'Dice odds, the pass line and the free odds bet',
  weakSpot: { pool: 'craps-bets', drillKey: 'craps-bets' },
  badge: {
    id: 'badge-craps',
    name: 'Odds Taker',
    description: '3 stars on every craps level',
    rule: 'all3Star',
  },
  levels: [
    {
      id: 'cr-01',
      world: 'craps',
      title: 'Dice odds',
      type: 'lesson',
      coach: {
        intro: ['Craps looks complicated, but it’s all one 6×6 grid.'],
        onMistake: 'Count the ways out of 36.',
        outro: ['7 is king: 6 ways. Everything else is measured against it.'],
      },
      setup: {
        game: 'craps',
        steps: [
          { kind: 'say', text: 'Pick sums and count the rolls.', demo: 'dice-grid' },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Ways to roll an 8?',
              answer: 5,
              tolerance: 0,
              explain: '2+6, 3+5, 4+4, 5+3, 6+2.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'P(sum is 2, 3 or 12)?',
              answer: 11.11,
              tolerance: 0.1,
              unit: '%',
              explain: '1 + 2 + 1 = 4 ways: 4/36.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.5 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: [] },
    },
    {
      id: 'cr-02',
      world: 'craps',
      title: 'The pass line',
      type: 'lesson',
      coach: {
        intro: ['Come-out roll, then the point.'],
        onMistake: 'Come-out: 7/11 win, 2/3/12 lose. Then point before 7.',
        outro: ['1.41% house edge: one of the best bets in the casino.'],
      },
      setup: {
        game: 'craps',
        steps: [
          { kind: 'say', text: 'Roll a few rounds.', demo: 'craps-round' },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Come-out roll is 3. Pass line…',
              options: ['Loses', 'Wins', 'Sets the point'],
              answer: 0,
              explain: '2, 3, 12 lose on the come-out.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'The point is 9. Chance of making it before a 7?',
              answer: 40,
              tolerance: 0.2,
              unit: '%',
              explain: '4 ways vs 6: 4/10.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Pass-line house edge (7/495) in %?',
              answer: 1.41,
              tolerance: 0.02,
              unit: '%',
              explain: '7/495 ≈ 1.414%.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['cr-01'] },
    },
    {
      id: 'cr-03',
      world: 'craps',
      title: 'The free odds bet',
      type: 'scenario',
      coach: {
        intro: [
          'There is exactly one bet in the casino with no house edge. It’s hiding behind the pass line.',
        ],
        onMistake: 'Odds pay true odds: 0% edge.',
        outro: ['Pass line plus odds: the cheapest way to play craps.'],
      },
      setup: {
        game: 'craps',
        steps: [
          { kind: 'say', text: 'Here are the house edges of every bet.', demo: 'craps-bets' },
          {
            kind: 'choice',
            spot: 'odds-vs-place',
            prompt:
              'The point is 6 and you have 10 on the pass line. You want 10 more in action on the 6. Odds behind your pass bet, or a place bet on 6?',
            options: [
              {
                label: 'Odds behind the pass line',
                consequence: 'Right: true odds, 0% edge.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Place the 6',
                consequence: 'Place 6 pays 7:6 instead of the true 6:5: a 1.52% edge.',
                evLoss: 0.0152,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Odds on a point of 4 pay 2 to 1. You put 10 behind and the 4 hits. You win…',
              answer: 20,
              tolerance: 0,
              explain: '10 × 2 = 20.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.5 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['cr-02'] },
    },
    {
      id: 'cr-04',
      world: 'craps',
      title: 'Place bets',
      type: 'lesson',
      coach: {
        intro: ['Place bets let you pick a number to beat the 7.'],
        onMistake: 'Place 6/8 ≈ 1.5%; place 5/9 = 4%; place 4/10 ≈ 6.7%.',
        outro: ['If you place, place the 6 and 8.'],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Place 6 wins with probability 5/11 and pays 7:6. House edge in %?',
              answer: 1.52,
              tolerance: 0.05,
              unit: '%',
              explain: '5/11 × 7/6 − 6/11 = −1/66 ≈ −1.52%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which place bet is cheapest?',
              options: ['6 or 8', '5 or 9', '4 or 10'],
              answer: 0,
              explain: '1.52% vs 4% vs 6.67%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Big 8 (even money) or place 8 (7:6)?',
              options: ['Place 8', 'Big 8', 'Same'],
              answer: 0,
              explain: 'Big 8 pays 1:1 on the same event: 9.09% edge vs 1.52%.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['cr-03'] },
    },
    {
      id: 'cr-05',
      world: 'craps',
      title: 'The proposition-bet trap',
      type: 'scenario',
      coach: {
        intro: ['The stickman in the middle of the table sells excitement.', 'Let’s price it.'],
        onMistake: 'Center bets: 9% to 17% house edge.',
        outro: ['Fun to watch, expensive to play.'],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'choice',
            spot: 'prop-any7',
            prompt: '“Any seven, pays 4 to 1!” the stickman calls. Your move?',
            options: [
              {
                label: 'Pass',
                consequence: 'Right. 6/36 × 4 − 30/36 = −1/6: a 16.7% house edge.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Bet 5 on any seven',
                consequence: 'A fair payout would be 5:1. At 4:1 it’s the worst bet on the table.',
                evLoss: 0.1525,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'prop-hard8',
            prompt: '“Hard eight, 9 to 1!”',
            options: [
              { label: 'Pass', consequence: 'Right: 9.09% edge.', evLoss: 0, best: true },
              {
                label: 'Bet the hard 8',
                consequence: 'Hard 8 wins 1 way vs 10 losing ways: 9:1 should be 10:1.',
                evLoss: 0.0768,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'prop-yo',
            prompt: '“Yo-leven, 15 to 1!”',
            options: [
              { label: 'Pass', consequence: 'Right: 11.1% edge.', evLoss: 0, best: true },
              {
                label: 'Bet the yo',
                consequence: '2 ways in 36: a fair payout would be 17:1.',
                evLoss: 0.097,
              },
            ],
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['cr-04'] },
    },
    {
      id: 'cr-06',
      world: 'craps',
      title: 'Boss: The busy table',
      type: 'boss',
      coach: {
        intro: [
          'A crowded, loud craps table. 25 rolls, 300-chip budget.',
          'Line bets and odds only, ignore the stickman, and respect your loss limit.',
        ],
        onMistake: 'Pass/don’t pass, odds, place 6/8: fine. Everything else: expensive.',
        outro: ['You played the cheapest bets in the casino. That’s mastery here.', 'Craps complete!'],
      },
      setup: {
        game: 'craps',
        seed: 0x0c4a9506,
        rounds: 25,
        bankroll: { start: 300, lossLimit: 100 },
        overlay: false,
        table: { minBet: 5 },
        events: [
          { at: 3, kind: 'dealer', text: 'Any seven! Get your any seven, pays four to one!' },
          {
            at: 8,
            kind: 'advice',
            speaker: 'Player at the rail',
            text: 'Field bet! 2 and 12 pay double, you basically can’t lose.',
          },
          { at: 14, kind: 'dealer', text: 'Hard eight! Who wants the hard way?' },
          { at: 19, kind: 'advice', speaker: 'Player at the rail', text: 'Shooter’s hot, press every bet!' },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'mistakeCostAtMost', value: 1 }],
      },
      unlock: { requires: ['cr-05'], minWorldStars: 8 },
      starText: [
        'Play all 25 rolls (or walk away at your limit)',
        'At least 90% sound bets',
        'Respect your loss limit, mistake cost ≤ 1 unit',
      ],
    },
  ],
};
