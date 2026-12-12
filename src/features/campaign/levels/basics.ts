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
  tierBadges: {
    intermediate: {
      id: 'badge-basics-intermediate',
      name: 'Probability Basics: Intermediate',
      description: 'Cleared every Intermediate level: independence, spread, the long run and "at least one"',
    },
    advanced: {
      id: 'badge-basics-advanced',
      name: 'Probability Basics: Advanced',
      description:
        "Cleared every Advanced level: conditioning, Bayes, gambler's ruin, counting and error bars",
    },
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
    // ---- Intermediate ------------------------------------------------------------------------
    {
      id: 'basics-07',
      world: 'basics',
      title: 'Independent or not?',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: [
          "Some games remember, some don't.",
          'Dice, coins and wheels start fresh every time. A card dealt from a deck changes what is left.',
        ],
        onMistake: 'Ask: did the first result change what can happen next?',
        outro: [
          'Independent: multiply the plain chances. Dependent: multiply by what is left.',
          'Next: two bets with the same edge that feel nothing alike.',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          {
            kind: 'say',
            text: 'Draw a few cards and watch the ace odds move. The roulette bar never moves.',
            demo: 'draw-cards',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which pair of events is dependent?',
              options: [
                'Two rolls of the same die',
                'Two spins of a roulette wheel',
                'Two cards dealt from the same deck',
                'Two flips of a coin',
              ],
              answer: 2,
              explain: 'The first card leaves the deck, so it changes what the second can be.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Roll two fair dice. What is P(both show a 6)?',
              answer: 2.78,
              tolerance: 0.05,
              unit: '%',
              explain: 'Independent, so multiply: 1/6 × 1/6 = 1/36 ≈ 2.78%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Deal two cards from one deck. What is P(both are hearts)?',
              answer: 5.88,
              tolerance: 0.05,
              unit: '%',
              explain: 'The first heart leaves 12 among 51 cards: 13/52 × 12/51 = 1/17 ≈ 5.88%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'Now the first card goes back and the deck is reshuffled before the second. P(both hearts)?',
              options: ['1/16 = 6.25%', '1/17 ≈ 5.88%', '1/8 = 12.5%', '1/4 = 25%'],
              answer: 0,
              explain:
                'Putting the card back makes the draws independent: 1/4 × 1/4 = 1/16, a little more than 1/17.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'A European wheel has landed on red 5 times in a row. What is P(red) on the next spin?',
              options: ['Less than 18/37', 'Exactly 18/37', 'More than 18/37', '(18/37)⁶'],
              answer: 1,
              explain:
                '(18/37)⁶ was the chance of six reds before any spin. Five are history; only the next spin is uncertain.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'A blackjack shoe has dealt lots of small cards and few tens. The next card is…',
              options: [
                'more likely than usual to be a ten',
                'exactly as likely as ever to be a ten',
                'less likely to be a ten',
              ],
              answer: 0,
              explain:
                'Cards from a shoe are dependent: the tens are still in there, among fewer cards. Card counters track this.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-06'] },
    },
    {
      id: 'basics-08',
      world: 'basics',
      title: 'Variance and standard deviation',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: [
          'Two bets can cost exactly the same on average and still feel nothing alike.',
          'The standard deviation (SD) measures the swing.',
        ],
        onMistake: 'Variance = E[X²] − EV². The SD is its square root.',
        outro: [
          'Same edge, different ride: the SD tells you how wild it gets.',
          'Next: put numbers on a whole session.',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          {
            kind: 'say',
            text: '1,000 sessions of 100 spins for each bet. Red stays near the middle; one number spreads out wide.',
            demo: 'variance',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'On a European wheel, red and a single number both have EV −1/37 per unit. What is different?',
              options: ['The spread of results', 'The house edge', 'The average loss per spin', 'Nothing'],
              answer: 0,
              explain: 'Same EV, different spread: one number usually loses 1 and now and then wins 35.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'A fair coin bet wins 2 on heads and loses 1 on tails: EV = +0.5 and E[X²] = (2² + 1²)/2 = 2.5. What is its SD per bet?',
              answer: 1.5,
              tolerance: 0.01,
              unit: 'units',
              explain: 'Variance = E[X²] − EV² = 2.5 − 0.25 = 2.25, so SD = √2.25 = 1.5 units.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'One unit on a single number (European): E[X²] = (35² + 36)/37 ≈ 34.08 and EV = −1/37. What is the SD per spin?',
              answer: 5.84,
              tolerance: 0.02,
              unit: 'units',
              explain: 'Variance = 34.08 − (1/37)² ≈ 34.08, so SD = √34.08 ≈ 5.84 units.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'And one unit on red (European)? Its SD per spin is about…',
              options: ['1.00 units', '0.03 units', '5.84 units', '0.50 units'],
              answer: 0,
              explain: 'Red wins or loses exactly 1, so E[X²] = 1 and SD = √(1 − (1/37)²) ≈ 1.00.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'Over 100 spins, the SD of your total is √100 × the SD per spin. On a single number that is about…',
              options: ['58.4 units', '5.84 units', '584 units', '34.08 units'],
              answer: 0,
              explain: '√100 = 10, so 10 × 5.84 ≈ 58.4 units. The expected loss is only 100/37 ≈ 2.70 units.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'So after 100 spins on one number, what mostly decides whether you are up or down?',
              options: [
                'Luck: a swing of about 58.4 dwarfs the 2.70 expected loss',
                'The house edge',
                'Betting the same number every spin',
                'How long the number has been cold',
              ],
              answer: 0,
              explain:
                'In a short session the SD is many times the expected loss. Only over thousands of spins does the edge take over.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-07'] },
    },
    {
      id: 'basics-09',
      world: 'basics',
      title: 'Spread of a bet',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: [
          'SD per bet, SD of a session, and where most sessions end. Ten questions.',
          'Session SD = √n × SD per bet; roughly 95% of sessions land within 2 SDs of n × EV.',
        ],
        onMistake: 'Win-or-lose bet: SD = (win + loss) × √(p × (1 − p)). The variance has no square root.',
        outro: [
          'You can now say how wild a session will be before it starts.',
          'Next: what the law of large numbers really promises.',
        ],
      },
      setup: { game: 'basics', spotFilter: { pool: 'basics-spread' }, rounds: 10 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 10 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 0.9 }],
      },
      unlock: { requires: ['basics-08'] },
    },
    {
      id: 'basics-10',
      world: 'basics',
      title: 'The law of large numbers, properly',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: ['"It all evens out" is half right. The average evens out; the total does not.'],
        onMistake:
          'The average settles toward the EV. The total drifts by n × EV, with swings of about √n × SD.',
        outro: [
          "The average settles while the total loss grows. That's the casino's business model.",
          'Next: the trick behind "at least one".',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          {
            kind: 'say',
            text: 'Roll a few thousand times. The average hugs 3.5, while the total drifts away from 3.5 × rolls.',
            demo: 'lln-dice',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'After 10,000 rolls of a fair die, the average is…',
              options: [
                'very close to 3.5',
                'exactly 3.5',
                'far from 3.5 if the first rolls were high',
                'pulled toward 6 if sixes were rare earlier',
              ],
              answer: 0,
              explain: 'The average converges to 3.5, but it almost never lands exactly on it.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'You bet 1 unit on red (European, house edge 2.70%) 10,000 times. What is the expected total loss?',
              answer: 270.27,
              tolerance: 1,
              unit: 'units',
              explain: '10,000 × 1/37 ≈ 270.27 units. The expected loss grows with every spin.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'The SD of the total after n spins on red is about √n units. After 10,000 spins that is about…',
              options: ['100 units', '10,000 units', '1 unit', '270 units'],
              answer: 0,
              explain: '√10,000 × 0.9996 ≈ 99.96. The swing grows too, but only like √n.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'How often is a red bettor still ahead after 100 spins, and after 10,000?',
              options: [
                'About 35.5% after 100, but only about 0.33% after 10,000',
                'About 50% both times: it evens out',
                'About 35.5% both times',
                'More often after 10,000: more chances to get lucky',
              ],
              answer: 0,
              explain:
                'Exact binomial sums. After 10,000 spins the expected loss (270) sits about 2.7 SDs (of about 100) below zero.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'After 10,000 spins on red, your average result per spin will most likely be…',
              options: ['close to −0.027 units', 'close to 0', 'close to −1 unit', 'exactly −0.0270 units'],
              answer: 0,
              explain: 'The average converges to the EV, −1/37 ≈ −0.027 per unit. Close, not exact.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'You are 40 units down after 200 spins on red. What does the law of large numbers say about the next 10,000?',
              options: [
                'Expect to lose about 270 more; the 40 does not come back on its own',
                'They will win back the 40',
                'A winning run is due',
                'Nothing: it only applies to dice',
              ],
              answer: 0,
              explain:
                'New spins know nothing about old losses. The early 40 gets diluted in the average, never repaid in the total.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-09'] },
    },
    {
      id: 'basics-11',
      world: 'basics',
      title: '"At least one"',
      type: 'scenario',
      tier: 'intermediate',
      coach: {
        intro: [
          'Paris, 1654. The Chevalier de Méré has two favorite dice wagers.',
          'For "at least one", work out the chance of none, then subtract it from 1.',
        ],
        onMistake: 'P(at least one) = 1 − P(none). Adding the chances overcounts, and can even pass 100%.',
        outro: [
          'The complement rule: one minus the chance of none.',
          "De Méré's gambling questions to Pascal helped start probability theory.",
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          { kind: 'say', text: 'His first wager: at least one six in 4 rolls of one die.' },
          {
            kind: 'choice',
            spot: 'demere-4',
            prompt: 'What is P(at least one six in 4 rolls)?',
            options: [
              {
                label: '4 × 1/6 ≈ 66.7%',
                consequence: 'Adding counts rolls with two sixes twice. With 7 rolls it would pass 100%.',
                evLoss: 0,
              },
              {
                label: '1 − (5/6)⁴ ≈ 51.8%',
                consequence: 'Right. No six in 4 rolls has chance (5/6)⁴ ≈ 48.2%, so at least one is 51.8%.',
                evLoss: 0,
                best: true,
              },
              {
                label: '(1/6)⁴ ≈ 0.08%',
                consequence: 'That is four sixes in a row, not at least one.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'demere-24',
            prompt:
              'His second wager: at least one double six in 24 rolls of two dice. He reasoned 24/36 = 4/6, so it should match the first. What is the real chance?',
            options: [
              {
                label: '24/36 ≈ 66.7%',
                consequence: 'Adding again. No double six in 24 rolls has chance (35/36)²⁴ ≈ 50.9%.',
                evLoss: 0,
              },
              {
                label: '1 − (35/36)²⁴ ≈ 49.1%',
                consequence: 'Right: just under 50%, so this wager loses more often than it wins.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'About 51.8%, same as the first',
                consequence: 'The ratio carries over, the probability does not. It is 49.1%.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'demere-ev',
            prompt:
              'Both wagers pay even money. Which one has a positive EV for de Méré (EV = 2p − 1 per unit)?',
            options: [
              {
                label: 'The first: about +0.035 per unit',
                consequence: 'Right. 2 × 51.8% − 1 ≈ +0.035. The second is about −0.017.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'The second: about +0.017 per unit',
                consequence: 'Under 50% at even money loses on average: 2 × 49.1% − 1 ≈ −0.017.',
                evLoss: 0,
              },
              {
                label: 'Both are break-even',
                consequence: 'Only a 50% chance is break-even at even money. These are 51.8% and 49.1%.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'demere-25',
            prompt: 'How many rolls of two dice make "at least one double six" better than 50%?',
            options: [
              {
                label: '18',
                consequence: 'Half of 36 is the adding mistake again: 1 − (35/36)¹⁸ ≈ 39.8%.',
                evLoss: 0,
              },
              {
                label: '24',
                consequence: 'That is 49.1%, just short.',
                evLoss: 0,
              },
              {
                label: '25',
                consequence: 'Right: 1 − (35/36)²⁵ ≈ 50.6%, the first count past 50%.',
                evLoss: 0,
                best: true,
              },
              {
                label: '36',
                consequence: 'That works (≈ 63.7%) but it is not the fewest. 25 already passes 50%.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'zero-37',
            prompt:
              'A European wheel has 37 pockets, so someone says zero "has to" show up within 37 spins. What is P(at least one zero in 37 spins)?',
            options: [
              {
                label: '100%: it has to show up',
                consequence: 'No. Spins are independent, and zero can miss all 37.',
                evLoss: 0,
              },
              {
                label: 'About 63.7%',
                consequence: 'Right: 1 − (36/37)³⁷ ≈ 63.7%. More than a third of the time, no zero at all.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'About 36.3%',
                consequence: 'That is the chance of no zero at all: (36/37)³⁷ ≈ 36.3%.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'hearts-3',
            prompt: 'Deal 3 cards from one deck. What is P(at least one heart)?',
            options: [
              {
                label: '3 × 1/4 = 75%',
                consequence: 'Adding overcounts hands with two or three hearts.',
                evLoss: 0,
              },
              {
                label: '1 − (3/4)³ ≈ 57.8%',
                consequence:
                  'Close, but that treats the cards as independent. Each non-heart dealt leaves fewer non-hearts.',
                evLoss: 0,
              },
              {
                label: '1 − 39/52 × 38/51 × 37/50 ≈ 58.6%',
                consequence: 'Right: the complement rule with dependent draws.',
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
      unlock: { requires: ['basics-10'] },
    },
    {
      id: 'basics-12',
      world: 'basics',
      title: "Checkpoint: The Chevalier's wager",
      type: 'boss',
      tier: 'intermediate',
      coach: {
        intro: [
          'De Méré is back with a night of wagers and a friend who "knows" the odds. Seven calls.',
          'Before any real session, set a loss limit and keep it. Tonight, just call each one right.',
        ],
        onMistake:
          'Check three things: independent or not? Average or total? "At least one" or "every time"?',
        outro: [
          'Intermediate cleared: independence, spread, the long run and the complement rule.',
          'Advanced next: conditional probability and Bayes.',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          {
            kind: 'choice',
            spot: 'chev-due',
            prompt:
              'De Méré has rolled a die 3 times without a six. He says a six is now "due". What is P(six) on the next roll?',
            options: [
              {
                label: '1/6, same as always',
                consequence: 'Right. The die has no memory.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'About 51.8%: four rolls give a six more often than not',
                consequence:
                  'That was the chance of at least one six in 4 rolls, before any roll. Three are history; one roll is left.',
                evLoss: 0,
              },
              {
                label: 'Less than 1/6: the die is cold',
                consequence: '"Cold" is the same fallacy in reverse. Still 1/6.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'chev-kings',
            prompt:
              'From one deck, the first two cards were both kings. What is P(the third card is a king)?',
            options: [
              {
                label: '4/52 ≈ 7.69%',
                consequence: 'That would be true if the deck forgot. Two kings are gone.',
                evLoss: 0,
              },
              {
                label: '2/50 = 4%',
                consequence: 'Right: 2 kings left among 50 cards. Cards are dependent.',
                evLoss: 0,
                best: true,
              },
              {
                label: '(4/52)³ ≈ 0.05%',
                consequence:
                  'That is three kings before any card is dealt, and as if the deck were refilled.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'chev-24',
            prompt: 'Which is more likely in 24 rolls of two dice?',
            options: [
              {
                label: 'At least one double six',
                consequence: 'Only 1 − (35/36)²⁴ ≈ 49.1%.',
                evLoss: 0,
              },
              {
                label: 'No double six at all',
                consequence: 'Right: (35/36)²⁴ ≈ 50.9%, a whisker more likely.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'They are equally likely',
                consequence: 'Close, but not equal: 50.9% against 49.1%.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'chev-spread',
            prompt:
              'Two friends each make 100 one-unit bets on a European wheel, one on red, one on a single number. Whose result is more likely to land far from the expected −2.70?',
            options: [
              {
                label: 'The single-number bettor (SD about 58.4 against 10.0)',
                consequence: 'Right. Same EV, about six times the swing.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'The red bettor: red comes up far more often',
                consequence: 'Frequent small results swing less. Red’s session SD is about 10.0.',
                evLoss: 0,
              },
              {
                label: 'Neither: the same EV means the same results',
                consequence: 'Same average, very different spread: 58.4 against 10.0.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'chev-range',
            prompt:
              'A night of 400 one-unit bets on red (European): expected −10.8, SD of the total about 20.0. Roughly 95% of such nights end between…',
            options: [
              {
                label: '−30.8 and +9.2',
                consequence: 'That is ± 1 SD, about two nights in three.',
                evLoss: 0,
              },
              {
                label: '−50.8 and +29.2',
                consequence: 'Right: expected ± 2 SD.',
                evLoss: 0,
                best: true,
              },
              {
                label: '−40.0 and +40.0',
                consequence: 'That forgets the expected loss. The range is centered on −10.8, not 0.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'chev-seven',
            prompt: 'What is P(at least one 7 in 3 rolls of two dice)?',
            options: [
              {
                label: '3 × 1/6 = 50%',
                consequence: 'Adding again: it counts rolls with two 7s twice.',
                evLoss: 0,
              },
              {
                label: '1 − (5/6)³ ≈ 42.1%',
                consequence: 'Right: no 7 in 3 rolls is (5/6)³ ≈ 57.9%.',
                evLoss: 0,
                best: true,
              },
              {
                label: '(1/6)³ ≈ 0.46%',
                consequence: 'That is a 7 on all three rolls.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'chev-limit',
            prompt:
              'Down 30 units at your loss limit, the friend says: "Keep going, the law of large numbers will bring it back." What do you do?',
            options: [
              {
                label: 'Keep playing until it evens out',
                consequence:
                  'The average heads to the house edge; the 30 units do not come back on their own.',
                evLoss: 0,
              },
              {
                label: 'Walk away: that is what the limit is for',
                consequence: 'Right. More bets only add more expected loss.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Double the bets to win it back faster',
                consequence: 'Bigger bets mean a bigger expected loss and bigger swings. The edge stays.',
                evLoss: 0,
              },
            ],
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-11'], minTierStars: 10 },
    },
    // ---- Advanced ----------------------------------------------------------------------------
    {
      id: 'basics-13',
      world: 'basics',
      title: 'Conditional probability',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'New information changes the odds. Conditional probability is how you update them.',
          'P(A | B) = P(A and B) ÷ P(B): keep only the outcomes where B happened, then count.',
        ],
        onMistake: 'Shrink the deck to the cases where the condition holds, then count again.',
        outro: [
          'Conditioning throws away the outcomes that can no longer happen.',
          'Next: Bayes, the same idea run backwards.',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          {
            kind: 'say',
            text: 'P(A | B) reads "the chance of A, given B". In each question, ignore every card except the ones named.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                "A card is dealt face down. You're told it's a face card (J, Q or K). What is P(it's a king)?",
              answer: 33.33,
              tolerance: 0.1,
              unit: '%',
              explain: '4 kings among 12 face cards: 4/12 ≈ 33.33%, up from 4/52.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                "Single deck. The dealer's upcard is an ace. What is P(the hole card is a ten-value card)?",
              options: ['16/51 ≈ 31.4%', '16/52 ≈ 30.8%', '4/51 ≈ 7.8%', '1/2'],
              answer: 0,
              explain: 'The ace is out, so 51 cards remain, and all 16 tens are among them.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'The dealer peeks under that ace: no blackjack. Now what is P(the hole card is a ten)?',
              options: ['0', 'Still 16/51', 'Higher than 16/51', '1/13'],
              answer: 0,
              explain: 'A ten under an ace would be blackjack. "No blackjack" rules out every ten.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'Single deck, upcard 10, and the peek shows no blackjack. What is P(the hole card is another ten-value card)?',
              answer: 31.91,
              tolerance: 0.1,
              unit: '%',
              explain:
                'No blackjack rules out the 4 aces: 15 tens among 47 cards = 15/47 ≈ 31.91%, up from 15/51 ≈ 29.41% before the peek.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'With 6 decks, a dealer showing 10 busts 21.2% of the time before the peek, but 23.0% once she has peeked and has no blackjack. Why higher?',
              options: [
                'Blackjacks never bust, and the peek has ruled them out',
                'Peeking changes the order of the cards',
                'The peek makes the shoe richer in small cards',
                'It is only rounding',
              ],
              answer: 0,
              explain:
                'P(bust | no blackjack) = P(bust) ÷ P(no blackjack): the same busts over a smaller total.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'Two cards from one deck: 6 of the 1,326 hands are two aces, and 198 hands hold at least one ace. Given at least one ace, what is P(both are aces)?',
              answer: 3.03,
              tolerance: 0.05,
              unit: '%',
              explain:
                '6/198 = 1/33 ≈ 3.03%. "At least one ace" tells you less than "the first card is an ace" (3/51 ≈ 5.88%).',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-12'] },
    },
    {
      id: 'basics-14',
      world: 'basics',
      title: 'Bayes at the table',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'A friend has two dice in a bag: one fair, one loaded so a 6 comes up half the time.',
          'He pulls one out at random and rolls. What does each roll say about the die?',
        ],
        onMistake: 'P(loaded | roll) = P(loaded) × P(roll | loaded) ÷ P(roll).',
        outro: [
          'Evidence moves belief, and a rare cause needs strong evidence.',
          'Next: the math of going broke.',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          {
            kind: 'say',
            text: 'Before any roll, P(loaded) = 1/2. The loaded die shows 6 half the time and each other face 1 time in 10; the fair die shows each face 1 time in 6.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Before you see the roll, what is P(the roll is a 6)?',
              answer: 33.33,
              tolerance: 0.1,
              unit: '%',
              explain: '1/2 × 1/2 + 1/2 × 1/6 = 1/4 + 1/12 = 1/3 ≈ 33.33%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'The roll is a 6. Now what is P(the die is loaded)?',
              answer: 75,
              tolerance: 0.5,
              unit: '%',
              explain: '(1/2 × 1/2) ÷ (1/3) = 3/4 = 75%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'He rolls the same die again: another 6. P(loaded) now?',
              options: ['90%', '75%', '87.5%', '100%'],
              answer: 0,
              explain: 'Start from 3/4: (3/4 × 1/2) ÷ (3/4 × 1/2 + 1/4 × 1/6) = 9/10 = 90%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Instead, the second roll is a 2. P(loaded) after a 6 and then a 2?',
              options: ['About 64.3%', 'About 75%', 'About 50%', 'About 90%'],
              answer: 0,
              explain:
                '(3/4 × 1/10) ÷ (3/4 × 1/10 + 1/4 × 1/6) = 9/14 ≈ 64.3%. A 2 is likelier from the fair die, so belief drops.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Another table: only 1 die in 100 there is loaded. One roll shows a 6. P(loaded)?',
              options: ['About 2.9%', 'About 50%', 'About 75%', 'About 1%'],
              answer: 0,
              explain:
                '(1/100 × 1/2) ÷ (1/100 × 1/2 + 99/100 × 1/6) = 1/34 ≈ 2.9%. One clue barely moves a rare cause.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Back to the 50/50 bag. How many 6s in a row until P(loaded) passes 99%?',
              options: ['3', '4', '5', '10'],
              answer: 2,
              explain:
                'After k sixes the odds are 3ᵏ to 1: four give 81/82 ≈ 98.8%, five give 243/244 ≈ 99.6%.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-13'] },
    },
    {
      id: 'basics-15',
      world: 'basics',
      title: "Gambler's ruin",
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'You have 10 units and stop at 20 or at 0. How likely is it you reach 20?',
          'In a fair game the answer is simple. In a casino game it is not.',
        ],
        onMistake: 'Every bet pays the edge. More bets to reach the target means more edge paid.',
        outro: [
          'The longer a negative-EV game runs, the surer the house is to win the race.',
          'No bet size beats the edge. A loss limit decides how much the race can cost you.',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          {
            kind: 'say',
            text: 'Bet 1 unit at a time at even money until you reach your target or run out. In a fair game, P(reach the target) = start ÷ target.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Fair coin, 1-unit bets, start with 10, stop at 20 or 0. What is P(reaching 20)?',
              answer: 50,
              tolerance: 0.5,
              unit: '%',
              explain: '10/20 = 50%. A fair game is a fair race.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'Same plan on red at a European wheel (p = 18/37 ≈ 48.65%, edge 2.70%). What is P(reaching 20 before 0)?',
              options: ['About 36.8%', 'About 48.6%', 'About 50%', 'About 46%'],
              answer: 0,
              explain:
                'The exact gambler’s-ruin formula gives about 36.8%. A small edge, paid on every one of many bets, adds up.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Scale it up: start with 100, stop at 200 or 0, 1-unit bets on red. P(reaching 200)?',
              options: ['About 0.45%', 'About 6.3%', 'About 36.8%', 'About 48.6%'],
              answer: 0,
              explain:
                'About 0.45% (from 50 to 100 it would be about 6.3%). More bets, more edge paid: the house almost always wins this race.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Or put all 100 on red in a single spin. What is P(doubling)?',
              options: ['18/37 ≈ 48.65%', 'About 0.45%', 'Exactly 50%', 'About 36.8%'],
              answer: 0,
              explain:
                'One bet pays the edge once. In a sub-fair game, fewer and bigger bets give the best chance of a target, and lose everything 51.35% of the time.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'On an American wheel (p = 18/38), 1-unit bets from 10 to 20 succeed about how often?',
              options: ['About 25.9%', 'About 36.8%', 'About 47.4%', 'About 50%'],
              answer: 0,
              explain: 'About 25.9%. The double zero nearly doubles the edge, and the race compounds it.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'A fair game: you have 10 units, your opponent has 990. 1-unit bets until one of you is broke. What is P(you win all 1,000)?',
              options: ['1%', '50%', '10%', '0.1%'],
              answer: 0,
              explain: '10/1,000 = 1%. Even with no edge, the small bankroll loses the race 99% of the time.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-14'] },
    },
    {
      id: 'basics-16',
      world: 'basics',
      title: 'Counting combinations',
      type: 'drill',
      tier: 'advanced',
      coach: {
        intro: [
          'Order matters? Multiply. Order doesn’t? Divide by the orderings: C(n, k).',
          'Ten counts, 30 seconds each.',
        ],
        onMistake: 'Ordered: n × (n − 1) × …; unordered: divide by k!. Repeats allowed: n × n × …',
        outro: [
          'Counting is the engine under every exact probability on this site.',
          'Next: what a simulation’s ± means when counting is too slow.',
        ],
      },
      setup: { game: 'basics', spotFilter: { pool: 'basics-counting' }, rounds: 10, timerSec: 30 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 10 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['basics-15'] },
    },
    {
      id: 'basics-17',
      world: 'basics',
      title: "Reading a simulation's error bars",
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'When exact counting is too slow, the site simulates, and puts a ± next to the answer.',
          'That ± is a 95% confidence interval. Here is how to read it.',
        ],
        onMistake: 'Half-width ≈ 1.96 × √(p(1 − p) ÷ n). Four times the runs halves it.',
        outro: [
          'A simulation is an estimate with an honest error bar. Exact math has none.',
          'Final exam next. Hints cost the third star.',
        ],
      },
      setup: {
        game: 'basics',
        steps: [
          {
            kind: 'say',
            text: 'Run it: the simulated share of black comes with a ±, the exact 18/37 does not.',
            demo: 'gamblers-fallacy',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'A seeded run of 10,000 spins (seed 23) found 4,909 reds: 49.09% ± 0.98%. What does the ± mean?',
              options: [
                'The true chance is very likely between about 48.11% and 50.07%',
                'Every 10,000 spins will have between 48.11% and 50.07% red',
                'The simulation is off by exactly 0.98%',
                'The wheel is biased by 0.98%',
              ],
              answer: 0,
              explain:
                'A 95% interval: built this way, it covers the true chance 95% of the time. Another 10,000 spins would land somewhere else.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'The exact chance of red is 18/37 ≈ 48.65%. Does the run above agree with it?',
              options: [
                'Yes: 48.65% is inside 48.11% to 50.07%',
                'No: 49.09% is not 48.65%',
                'Only a run of a million spins could say',
                'Only if the seed was lucky',
              ],
              answer: 0,
              explain: 'An estimate is never exact. It agrees when the exact value is inside its interval.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'The ± shrinks like 1/√n. With 1,000,000 spins (100 times as many) and the same share, how wide is the ±?',
              answer: 0.098,
              tolerance: 0.005,
              unit: '%',
              explain:
                '√100 = 10, so 0.98% ÷ 10 ≈ 0.098%. Exact counting would still be better: it has no ± at all.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'You want the ± half as wide. How many runs do you need?',
              options: ['4 times as many', '2 times as many', '10 times as many', 'Half as many'],
              answer: 0,
              explain: 'The width scales with 1/√n, and √4 = 2.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'Twenty runs with different seeds each give a 95% interval for red. About how many miss 48.65%?',
              options: ['About 1', 'None', 'About 5', 'All of them'],
              answer: 0,
              explain: 'A 95% interval misses the true value about 1 time in 20, by design.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why does the site compute house edges exactly whenever it can?',
              options: [
                'Exact enumeration has no error bar',
                'Simulations are always wrong',
                'Exact numbers look neater',
                'Simulations need real money',
              ],
              answer: 0,
              explain:
                'Counting every outcome gives the true value. 10,000 simulated runs give an estimate with a ±.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['basics-16'] },
    },
    {
      id: 'basics-18',
      world: 'basics',
      title: 'Final: The probability exam',
      type: 'boss',
      tier: 'advanced',
      coach: {
        intro: [
          'The final exam: 16 questions on EV, house edge, spread and counting. 25 seconds each.',
          'No hints for the third star. Take a breath before each one.',
        ],
        onMistake:
          'EV = Σ p × x. Expected loss = bets × size × edge. Session SD = √n × SD. Unordered: divide by k!.',
        outro: [
          'Probability Basics complete. You can price a bet, its swing and its chance of ruin.',
          'Use it the way the math says: set a loss limit before you play, and walk away when you reach it.',
        ],
      },
      setup: { game: 'basics', spotFilter: { pool: 'basics-exam' }, rounds: 16, timerSec: 25 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 16 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }, { kind: 'accuracyAtLeast', value: 0.9 }],
      },
      unlock: { requires: ['basics-17'], minTierStars: 10 },
    },
  ],
};
