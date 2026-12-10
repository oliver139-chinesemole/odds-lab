/** World 0: Probability Basics. Pure data, no logic. */
import type { WorldDef } from '../types';

export const BASICS_WORLD: WorldDef = {
  id: 'basics',
  title: 'Probability Basics',
  subtitle: 'Chance, expected value and the house edge',
  weakSpot: { pool: 'basics-edge', drillKey: 'basics-edge' },
  badge: {
    id: 'badge-basics',
    name: 'Probability Graduate',
    description: '3 stars on every Probability Basics level',
    rule: 'all3Star',
  },
  levels: [
    {
      id: 'basics-01',
      world: 'basics',
      title: 'Coin flips and the long run',
      type: 'lesson',
      coach: {
        intro: [
          "Hi, I'm Ace, your coach. No real money here, just real math.",
          'First idea, and the most important one: probability describes the long run, not the next flip.',
        ],
        outro: [
          'Short runs can look like anything. Long runs settle down.',
          'Keep that in mind every time someone says a result is "due".',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          {
            kind: 'say',
            text: 'Flip some coins. Watch how jumpy the share of heads is at first, and how it settles as the flips pile up.',
            demo: 'coin-flip',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'What is the probability of heads on a fair coin?',
              options: ['25%', '50%', '75%', 'It depends on the last flip'],
              answer: 1,
              explain: 'One of two equally likely sides: 1/2.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'What is the probability of rolling a 6 on one fair die?',
              answer: 16.67,
              tolerance: 0.1,
              unit: '%',
              explain: '1 of 6 faces: 1/6 ≈ 16.67%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'You flip a fair coin 10 times and get 7 heads. What is most reasonable?',
              options: [
                'The coin is rigged',
                'That happens fairly often by chance',
                'Tails is due next',
                'Heads is hot',
              ],
              answer: 1,
              explain: 'P(7 or more heads in 10 flips) = 176/1024 ≈ 17%. Not unusual.',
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
      id: 'basics-02',
      world: 'basics',
      title: 'Dice sums',
      type: 'lesson',
      coach: {
        intro: [
          'Two dice, 36 equally likely rolls.',
          "Craps is built entirely on this grid, so let's count.",
        ],
        onMistake: 'Count the matching cells in the 6×6 grid and divide by 36.',
        outro: [
          'Seven is the most common sum: 6 ways out of 36.',
          'Counting equally likely outcomes is half of casino math.',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          { kind: 'say', text: 'Pick a sum and count how many of the 36 rolls make it.', demo: 'dice-grid' },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which sum of two dice is most likely?',
              options: ['2', '6', '7', '12'],
              answer: 2,
              explain: 'Seven can be made 6 ways (1+6, 2+5, 3+4, 4+3, 5+2, 6+1).',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'What is P(sum = 7)?',
              answer: 16.67,
              tolerance: 0.1,
              unit: '%',
              explain: '6/36 = 1/6 ≈ 16.67%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'What is P(sum = 2)?',
              answer: 2.78,
              tolerance: 0.05,
              unit: '%',
              explain: 'Only 1+1: 1/36 ≈ 2.78%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'What is P(sum is 6 or 8)?',
              answer: 27.78,
              tolerance: 0.1,
              unit: '%',
              explain: '5 ways for 6 plus 5 ways for 8 = 10/36 ≈ 27.78%.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-01'] },
    },
    {
      id: 'basics-03',
      world: 'basics',
      title: 'Cards and combinations',
      type: 'lesson',
      coach: {
        intro: [
          'Cards are different from dice: once a card is dealt, it is gone.',
          'That makes card events dependent, and counting gets interesting.',
        ],
        onMistake: 'Ask: how many good cards are left, out of how many cards left?',
        outro: [
          'Dependent events: multiply by the chance given what already happened.',
          'You just computed the odds of pocket aces. Poker players will be jealous.',
        ],
      },
      setup: {
        game: 'basics',
        scriptedHands: [
          { hands: [{ label: 'First card', cards: 'As' }] },
          { hands: [{ label: 'Your two cards', cards: 'Ah Ad' }] },
        ],
        steps: [
          {
            kind: 'say',
            text: 'Draw cards and watch the chance of an ace change as the deck shrinks.',
            demo: 'draw-cards',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'From a full deck, what is P(first card is an ace)?',
              answer: 7.69,
              tolerance: 0.05,
              unit: '%',
              explain: '4/52 ≈ 7.69%.',
            },
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt: 'The first card was an ace. Now what is P(second card is an ace)?',
              options: ['4/52', '3/51', '4/51', '3/52'],
              answer: 1,
              explain: '3 aces left among 51 cards.',
            },
          },
          {
            kind: 'question',
            hand: 1,
            q: {
              kind: 'numeric',
              prompt: 'So what is P(both of your first two cards are aces)?',
              answer: 0.452,
              tolerance: 0.01,
              unit: '%',
              explain: '4/52 × 3/51 = 1/221 ≈ 0.452%.',
            },
          },
          { kind: 'say', text: 'When order does not matter, count combinations.', demo: 'combinations' },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'How many different 2-card hands can come from a 52-card deck?',
              answer: 1326,
              tolerance: 0,
              explain: 'C(52, 2) = 52 × 51 / 2 = 1,326.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-02'] },
    },
    {
      id: 'basics-04',
      world: 'basics',
      title: 'Expected value',
      type: 'drill',
      coach: {
        intro: [
          'EV is the average result per bet if you repeated it forever.',
          'Multiply each result by its chance and add them up. Eight bets, go!',
        ],
        onMistake: 'EV = P(win) × win − P(lose) × loss.',
        outro: [
          'Almost every casino bet has a negative EV. That is the house edge.',
          'Next: what that edge costs you per evening.',
        ],
      },
      setup: { game: 'basics', spotFilter: { pool: 'basics-ev' }, rounds: 8 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 8 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['basics-03'] },
    },
    {
      id: 'basics-05',
      world: 'basics',
      title: 'The house edge',
      type: 'drill',
      coach: {
        intro: [
          'Expected loss = bets × bet size × house edge.',
          'And between two bets, pick the smaller edge. Eight questions.',
        ],
        onMistake: 'Lower edge = lower average cost. Same edge can still mean very different swings.',
        outro: [
          'You can now price any casino bet.',
          'One more test: can you resist the most common gambling myth?',
        ],
      },
      setup: { game: 'basics', spotFilter: { pool: 'basics-edge' }, rounds: 8, timerSec: 30 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 8 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['basics-04'] },
    },
    {
      id: 'basics-06',
      world: 'basics',
      title: "Boss: Spot the gambler's fallacy",
      type: 'boss',
      coach: {
        intro: [
          "Six situations. Each one has someone convinced they've found a pattern.",
          'Your job: spot the fallacy every time.',
        ],
        onMistake:
          'Independent events have no memory. Systems change the shape of results, never the average.',
        outro: [
          'World 0 complete. You know more probability than most people at a casino.',
          'Next stop: baccarat, the simplest table game.',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          {
            kind: 'choice',
            spot: 'fallacy-roulette',
            prompt:
              'The roulette board shows 8 reds in a row on a European wheel. Your friend says: "Black is due. Bet big!" What is the chance of black on the next spin?',
            options: [
              {
                label: 'Higher than usual: black is due',
                consequence: 'No. The wheel has no memory. P(black) is still 18/37.',
                evLoss: 0,
              },
              {
                label: 'Exactly the same as always: 18/37',
                consequence: 'Right. Past spins do not change future spins.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Lower: red is hot',
                consequence: 'No. "Hot" is the same fallacy in reverse. Still 18/37.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'fallacy-martingale',
            prompt:
              'You lost 5 hands in a row. Someone at the table says: "Double your bet each time you lose. You can\'t lose forever!" Does doubling up improve your expected result?',
            options: [
              {
                label: 'Yes, it locks in a small profit',
                consequence:
                  'No. It wins small amounts often and loses huge amounts occasionally. Every bet still has the same negative EV, and you bet more in total, so you lose more on average.',
                evLoss: 0,
              },
              {
                label: 'No: every bet still has the same negative EV',
                consequence: 'Right. Betting systems change the shape of results, never the average.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'fallacy-coin',
            prompt: 'A fair coin has landed heads 6 times in a row. What is P(heads) on the next flip?',
            options: [
              { label: 'Less than 50%', consequence: 'No. Each flip is still 50/50.', evLoss: 0 },
              {
                label: 'Exactly 50%',
                consequence: 'Right. The coin does not remember.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'More than 50%',
                consequence: 'Only if the coin is rigged. A fair coin is still 50/50.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'fallacy-baccarat',
            prompt:
              'At a baccarat table, the scoreboard shows Banker has won 7 straight. Which bet has the lowest house edge on the next hand?',
            options: [
              {
                label: 'Banker, same as always',
                consequence: 'Right. The scoreboard changes nothing meaningful. Banker is still about 1.06%.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Player, because the streak must end',
                consequence: 'The streak tells you nothing. Player is still 1.24% and Banker 1.06%.',
                evLoss: 0.0018,
              },
              {
                label: 'Tie, because things are unusual',
                consequence: 'Tie has a 14.36% edge every hand, streak or no streak.',
                evLoss: 0.133,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'fallacy-system',
            prompt:
              'A website sells a "roulette system" that it says beats the wheel by tracking past numbers. What does the math say?',
            options: [
              {
                label: 'It might work if the tracking is clever enough',
                consequence:
                  "No. Every spin is independent and every bet has negative EV. Tracking can't change that.",
                evLoss: 0,
              },
              {
                label: 'No system can turn a negative-EV bet into a positive one',
                consequence: 'Right. Sums of negative-EV bets are negative EV.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'fallacy-lln',
            prompt:
              'You are down 200 chips after an hour. A friend says: "The law of large numbers means you\'ll win it back if you keep playing." True?',
            options: [
              {
                label: 'True: results even out',
                consequence:
                  'No. The law of large numbers is about averages, and your average moves toward the negative EV. Playing longer means losing more on average.',
                evLoss: 0,
              },
              {
                label: 'False: the average moves toward the house edge, not back to zero',
                consequence: 'Right. Nothing pays back past losses.',
                evLoss: 0,
                best: true,
              },
            ],
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-05'], minWorldStars: 6 },
    },
  ],
};
