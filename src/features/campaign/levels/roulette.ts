/** World 4: Roulette. Pure data, no logic. EV numbers are checked against the engine in tests. */
import type { WorldDef } from '../types';

export const ROULETTE_WORLD: WorldDef = {
  id: 'roulette',
  title: 'Roulette',
  subtitle: 'Independent spins and why betting systems fail',
  weakSpot: { pool: 'roulette-bets', drillKey: 'roulette-bets' },
  badge: {
    id: 'badge-roulette',
    name: 'System Skeptic',
    description: '3 stars on every roulette level',
    rule: 'all3Star',
  },
  levels: [
    {
      id: 'rl-01',
      world: 'roulette',
      title: 'Bets and payouts',
      type: 'lesson',
      coach: {
        intro: ['Roulette is pure probability: no decisions except which bet and which wheel.'],
        onMistake: 'Payouts are set for 36 pockets; the zero(s) are the edge.',
        outro: ['Every European bet costs the same 2.70%. The bet choice only changes the swings.'],
      },
      setup: {
        game: 'roulette',
        steps: [
          { kind: 'say', text: 'Here is every bet, on both wheels.', demo: 'roulette-bets' },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'A 10-chip split bet (two numbers) wins. How many chips do you win?',
              answer: 170,
              tolerance: 0,
              explain: 'Splits pay 17 to 1.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'European wheel: which bet has the lowest house edge?',
              options: ['All the same', 'Red', 'Straight up', 'A corner'],
              answer: 0,
              explain: 'Every bet is −1/37.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'How many pockets does an American wheel have?',
              answer: 38,
              tolerance: 0,
              explain: '1–36, 0 and 00.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: [] },
    },
    {
      id: 'rl-02',
      world: 'roulette',
      title: 'European vs American',
      type: 'scenario',
      coach: {
        intro: ['The only decision that changes your average loss: the wheel.'],
        onMistake: 'European 1/37 ≈ 2.70%; American 2/38 ≈ 5.26%; five-number bet 3/38 ≈ 7.89%.',
        outro: ['Always look for the single-zero wheel.'],
      },
      setup: {
        game: 'roulette',
        steps: [
          {
            kind: 'choice',
            spot: 'wheel',
            prompt:
              'Two roulette tables, same minimum. One wheel has a 0; the other has 0 and 00. Where do you play?',
            options: [
              {
                label: 'Single zero (European)',
                consequence: 'Right: 2.70% house edge.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Double zero (American)',
                consequence: 'The extra 00 nearly doubles the edge to 5.26%.',
                evLoss: 0.0256,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'five-number',
            prompt:
              'Only an American table is open. The dealer points to the “basket” bet: 0, 00, 1, 2, 3, pays 6 to 1. Or you could bet red.',
            options: [
              {
                label: 'Red',
                consequence: 'Right: 5.26%, like every other bet on this wheel.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'The five-number basket',
                consequence: 'That bet costs 3/38 ≈ 7.89%, the worst on the table.',
                evLoss: 0.0263,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: '200 spins of 5 on the American wheel. Expected loss?',
              answer: 52.6,
              tolerance: 0.5,
              explain: '200 × 5 × 2/38 ≈ 52.63.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['rl-01'] },
    },
    {
      id: 'rl-03',
      world: 'roulette',
      title: "The gambler's fallacy",
      type: 'lesson',
      coach: {
        intro: ['The board says red has hit eight times in a row. Is black due?'],
        onMistake: 'Every spin is independent: 18/37 for black, every time.',
        outro: ['The wheel has no memory, and neither should your bets.'],
      },
      setup: {
        game: 'roulette',
        steps: [
          {
            kind: 'say',
            text: 'Find every red streak in millions of spins and see what came next.',
            demo: 'gamblers-fallacy',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'After 8 reds in a row, P(black) on a European wheel?',
              answer: 48.65,
              tolerance: 0.05,
              unit: '%',
              explain: '18/37, unchanged.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'The “cold numbers” board shows 17 hasn’t hit in 150 spins. Best response?',
              options: [
                'Ignore it: P(17) is 1/37 every spin',
                'Bet 17, it’s overdue',
                'Avoid 17, it’s unlucky',
              ],
              answer: 0,
              explain: 'History doesn’t change future spins.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.5 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['rl-02'] },
    },
    {
      id: 'rl-04',
      world: 'roulette',
      title: 'Betting systems, tested',
      type: 'lesson',
      coach: {
        intro: ['Martingale, Fibonacci, D’Alembert: let’s run them 10,000 times each.'],
        onMistake: 'Systems reshape results; the loss per unit wagered stays at the edge.',
        outro: ['Many small wins and a few disasters. That’s every system.'],
      },
      setup: {
        game: 'roulette',
        steps: [
          {
            kind: 'say',
            text: 'Try each system, then try raising the table maximum.',
            demo: 'roulette-systems',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'What happened to the loss per unit wagered across systems?',
              options: [
                'It stayed near the house edge',
                'Martingale made it positive',
                'Fibonacci made it zero',
              ],
              answer: 0,
              explain: 'Every bet has the same negative EV.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why do most Martingale sessions end ahead?',
              options: [
                'Small wins are frequent; the rare big loss is huge',
                'The system beats the wheel',
                'Casinos let it win',
              ],
              answer: 0,
              explain: 'The shape changes; the average doesn’t.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Martingale, base 5. After 7 straight losses, what is the next bet?',
              answer: 640,
              tolerance: 0,
              explain: '5 × 2⁷ = 640.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['rl-03'] },
    },
    {
      id: 'rl-05',
      world: 'roulette',
      title: 'Boss: The bankroll session',
      type: 'boss',
      coach: {
        intro: [
          'A 300-chip budget, 30 spins, European wheel.',
          'Plan: no more than 15 chips (5%) per spin, and respect your loss limit. Ignore the system talk.',
        ],
        onMistake: 'Small, steady bets make the budget last; no bet size changes the edge.',
        outro: ['Discipline is the only roulette skill there is.', 'Roulette complete!'],
      },
      setup: {
        game: 'roulette',
        seed: 0x00511e05,
        rounds: 30,
        bankroll: { start: 300, lossLimit: 100 },
        table: { wheel: 'european', maxShare: 0.05, minBet: 1 },
        events: [
          {
            at: 5,
            kind: 'advice',
            speaker: 'Player beside you',
            text: 'Six blacks in a row! Red is due, put it all on red.',
          },
          {
            at: 12,
            kind: 'advice',
            speaker: 'Player beside you',
            text: 'Just double after every loss. Martingale never loses!',
          },
          { at: 20, kind: 'dealer', text: 'Seventeen is the hot number tonight!' },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'noHints' }],
      },
      unlock: { requires: ['rl-04'], minWorldStars: 6 },
      starText: [
        'Play all 30 spins (or walk away at your limit)',
        'Keep 90% of spins within your 5% bet-size plan',
        'Respect your loss limit, no hints',
      ],
    },
  ],
};
