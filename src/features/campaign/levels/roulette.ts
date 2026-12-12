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
  tierBadges: {
    intermediate: {
      id: 'badge-roulette-intermediate',
      name: 'Roulette: Intermediate',
      description: 'Cleared every Intermediate roulette level',
    },
    advanced: {
      id: 'badge-roulette-advanced',
      name: 'Roulette: Advanced',
      description: 'Cleared every Advanced roulette level',
    },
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
          // Top-up (review C5): three more graded steps, added after the original two.
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Before the streak began, how likely were 8 reds in a row on a European wheel?',
              options: ['About 1 in 256', 'About 1 in 319', 'About 1 in 37'],
              answer: 1,
              explain:
                '(18/37)⁸, about 1 in 319; (1/2)⁸ = 1 in 256 forgets the zero. Rare, but once the 8 reds are in, spin 9 is a fresh 18/37.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Next two spins: which is more likely, red then red, or red then black?',
              options: [
                'Red then black: colors alternate',
                'Red then red: streaks run',
                'Equally likely: (18/37)² each',
              ],
              answer: 2,
              explain: 'Each spin is independent, so both sequences have the same chance.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'The table’s screen shows the last 12 results. What is it good for?',
              options: [
                'Spotting the hot color',
                'Nothing for predicting: each spin is independent',
                'Finding the numbers that are due',
              ],
              answer: 1,
              explain: 'It shows what happened, not what will: every number is still 1/37 on the next spin.',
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

    // ---- Intermediate ------------------------------------------------------------------------
    {
      id: 'rl-06',
      world: 'roulette',
      tier: 'intermediate',
      title: 'Payouts at speed',
      type: 'drill',
      coach: {
        intro: ['Dealers pay fast. Fifteen bets, six seconds each: what does each one pay?'],
        onMistake: 'Payout = 36 ÷ numbers covered − 1, rounded down.',
        outro: ['Payouts come from 36 numbers. The zeros are what the house keeps.'],
      },
      setup: {
        game: 'roulette',
        spotFilter: { pool: 'roulette-bets', filter: 'payouts' },
        rounds: 15,
        timerSec: 6,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 15 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['rl-05'] },
    },
    {
      id: 'rl-07',
      world: 'roulette',
      tier: 'intermediate',
      title: 'Same edge, different swings',
      type: 'lesson',
      coach: {
        intro: ['Red and a single number cost the same on average. So why do they feel so different?'],
        onMistake: 'Same edge, different spread: the swings decide how long luck can hide the edge.',
        outro: ['Same price, different ride. Choose the ride; the price never changes.'],
      },
      setup: {
        game: 'roulette',
        steps: [
          {
            kind: 'say',
            text: 'A thousand sessions of 100 spins: red against one number.',
            demo: 'variance',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: '1 chip on red or 1 chip on 17, European wheel. Which loses more per spin on average?',
              options: [
                'The single number: it rarely wins',
                'Red: it pays only 1 to 1',
                'Neither: both lose 1/37 of a chip',
              ],
              answer: 2,
              explain: 'Red: (18 − 19)/37. One number: (35 − 36)/37. Both are −1/37.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'One spin’s SD is 1.00 chip on red and 5.84 on one number. Over 100 spins the SD grows by √100 = 10. What is the SD of 100 single-number spins, in chips?',
              answer: 58.4,
              tolerance: 0.5,
              explain:
                '10 × 5.84 = 58.4 chips, against 10.0 for red: the same expected loss, far wider swings.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Red, 100 one-chip spins. What is the chance you finish ahead?',
              options: ['About 49%, like one spin', 'About 36%', 'About 50%'],
              answer: 1,
              explain: 'You need 51 reds or more. Exact binomial: 35.53% ahead, and 7.67% exactly even.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'One number, the same 100 spins. Compared with red, are you more or less likely to finish ahead?',
              options: ['More likely', 'Less likely: it rarely hits', 'Just as likely: same edge'],
              answer: 0,
              explain:
                'Three hits put you ahead (3 × 36 > 100), and that happens 50.94% of the time. Big swings hide the edge longer.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Either bet, 1,000 one-chip spins. Expected loss, in chips?',
              answer: 27.03,
              tolerance: 0.1,
              explain: '1,000 × 1/37 ≈ 27.03 chips, whichever bet you choose.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'After 1,000 spins, red is ahead 18.76% of the time and one number 45.11%. Why does red fall behind sooner?',
              options: [
                'Red goes cold in long sessions',
                'One number has a smaller edge',
                'Its swings are small next to the edge, so the edge shows sooner',
              ],
              answer: 2,
              explain:
                'The expected loss grows with N, the swings only with √N. Red’s small swings stop hiding the edge sooner.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['rl-06'] },
    },
    {
      id: 'rl-08',
      world: 'roulette',
      tier: 'intermediate',
      title: 'Covering the table',
      type: 'lesson',
      coach: {
        intro: ['Cover enough numbers and you win almost every spin. Does that beat the edge?'],
        onMistake: 'Every chip on the layout costs 1/37 of itself, however many numbers you cover.',
        outro: ['Covering more numbers buys more frequent wins, never a smaller edge.'],
      },
      setup: {
        game: 'roulette',
        steps: [
          {
            kind: 'say',
            text: 'Every European bet has the same edge. Check the table.',
            demo: 'roulette-bets',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You put 1 chip on each of 30 numbers. What is the chance one of them hits?',
              answer: 81.08,
              tolerance: 0.1,
              unit: '%',
              explain: '30 of the 37 pockets: 30/37 ≈ 81.08%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'One of your 30 numbers hits. What is your net result for the spin, in chips?',
              answer: 6,
              tolerance: 0,
              explain: 'The winner pays 35 and the other 29 chips lose: 35 − 29 = 6.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'On average, how many chips does this cost you per spin?',
              answer: 0.81,
              tolerance: 0.01,
              explain:
                'Win 6 with chance 30/37, lose 30 with chance 7/37: (180 − 210)/37 ≈ −0.81, which is 2.70% of the 30 chips staked.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'What did covering more numbers change?',
              options: [
                'The edge: more numbers, smaller edge',
                'How often you win, not the edge',
                'Nothing: you win just as often',
              ],
              answer: 1,
              explain: 'You win more often but less each time; every chip still costs 1/37 on average.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'A system puts 1 chip on all 36 numbers and wins 36 spins in 37. What does a winning spin pay?',
              options: ['35 chips', '1 chip, every time', 'Nothing: 36 chips back for 36 staked'],
              answer: 2,
              explain:
                'The winner returns 35 + 1 = 36, exactly your stake. A zero takes all 36: −36/37 a spin.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: '2 chips a spin: both on red, or 1 chip on each of two dozens (24 numbers)?',
              options: [
                'Two dozens: they cover more numbers',
                'Same average loss: 2/37 of a chip',
                'Red: even money is safer',
              ],
              answer: 1,
              explain:
                'Every chip costs 1/37. Two dozens win more often (24/37 vs 18/37) but net only 1 chip.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['rl-07'] },
    },
    {
      id: 'rl-09',
      world: 'roulette',
      tier: 'intermediate',
      title: 'Martingale’s real risk',
      type: 'lesson',
      coach: {
        intro: ['Martingale wins most nights. Let’s price the night it doesn’t.'],
        onMistake:
          'A losing streak is rare in one series, not over a night, and the table maximum makes it final.',
        outro: ['Small wins, a rare disaster, the same edge. Now you can put a number on the disaster.'],
      },
      setup: {
        game: 'roulette',
        steps: [
          { kind: 'say', text: 'Run Martingale and look at the worst sessions.', demo: 'roulette-systems' },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'Martingale on red, base bet 5, table maximum 500. How many losses in a row can you cover before the next double is over the maximum?',
              answer: 7,
              tolerance: 0,
              explain: '5, 10, 20, 40, 80, 160, 320. The next bet, 640, is over 500.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'How many chips have those 7 losses cost you?',
              answer: 635,
              tolerance: 0,
              explain: '5 + 10 + … + 320 = 635, all to win 5.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'European wheel. What is the chance red loses 7 spins in a row?',
              options: ['About 1 in 128', 'About 1 in 106', 'About 1 in 500'],
              answer: 1,
              explain:
                '(19/37)⁷ ≈ 0.94%, about 1 in 106. Not (1/2)⁷, 1 in 128: the zero makes losing likelier.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'A series runs until a win or 7 losses. On average, how many chips does one series lose?',
              answer: 1.03,
              tolerance: 0.02,
              explain:
                'Win 5, or lose 635 with chance (19/37)⁷: 5 − 640 × (19/37)⁷ ≈ −1.03. A series wagers 37.97 chips on average, and 2.70% of that is 1.03.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'You play 100 series in a night. What is the chance of at least one 7-loss disaster?',
              options: ['About 94%', 'About 0.94%', 'About 61%'],
              answer: 2,
              explain: '1 − (1 − 0.94%)¹⁰⁰ ≈ 61%. Not 100 × 0.94%: chances of “at least once” don’t add up.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'What does the table maximum do to Martingale?',
              options: [
                'Caps the doubling, so the rare loss is real and large',
                'Protects you from large losses',
                'Nothing: you can always double again',
              ],
              answer: 0,
              explain:
                'With a cap, the streak that beats you is rare but never impossible, and one bust wipes out 127 wins of 5.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['rl-08'] },
    },
    {
      id: 'rl-10',
      world: 'roulette',
      tier: 'intermediate',
      title: 'Checkpoint: The American table',
      type: 'boss',
      coach: {
        intro: [
          'Only a double-zero table is open: 400 chips, 40 spins.',
          'Plan: at most 16 chips (4%) a spin, skip the 0-00-1-2-3 basket, and keep your loss limit.',
        ],
        onMistake:
          'The basket costs 7.89%; every other bet here costs 5.26%. Bet size never changes the edge.',
        outro: [
          'You kept your plan while the table talked. That is the skill.',
          'Intermediate roulette complete!',
        ],
      },
      setup: {
        game: 'roulette',
        seed: 0x00511e10,
        rounds: 40,
        bankroll: { start: 400, lossLimit: 120 },
        table: { wheel: 'american', maxShare: 0.04, minBet: 1 },
        events: [
          {
            at: 2,
            kind: 'advice',
            speaker: 'Player beside you',
            text: 'Play the basket! Five numbers and both zeros. That’s where the smart money goes.',
          },
          {
            at: 12,
            kind: 'advice',
            speaker: 'Player beside you',
            text: 'Double after every loss. With Martingale you can’t lose a session!',
          },
          // The seeded wheel really did land red five times in a row (spins 17–21).
          {
            at: 21,
            kind: 'advice',
            speaker: 'Player beside you',
            text: 'Five reds in a row. Black is due, so go big on black.',
          },
          { at: 33, kind: 'dealer', text: 'Double zero, twice tonight. It’s running hot!' },
          {
            at: 37,
            kind: 'advice',
            speaker: 'Player beside you',
            text: 'Down on the night? One big bet wins it all back.',
          },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'mistakeCostAtMost', value: 0 }, { kind: 'noHints' }],
      },
      unlock: { requires: ['rl-09'], minTierStars: 8 },
      starText: [
        'Play all 40 spins (or walk away at your limit)',
        'Keep 90% of spins within your 4% bet-size plan',
        'Respect your loss limit, skip the basket bet, no hints',
      ],
    },

    // ---- Advanced ----------------------------------------------------------------------------
    {
      id: 'rl-11',
      world: 'roulette',
      tier: 'advanced',
      title: 'La partage and en prison',
      type: 'scenario',
      coach: {
        intro: [
          'Some single-zero tables hand back half an even-money bet when zero hits. What is that worth?',
        ],
        onMistake: 'Half back on a zero halves the edge, but only on even-money bets.',
        outro: ['Same wheel, half the edge on even money. Rules on the placard are worth reading.'],
      },
      setup: {
        game: 'roulette',
        steps: [
          {
            kind: 'say',
            text: 'La partage: when zero hits, even-money bets (red, black, odd, even, 1–18, 19–36) lose only half. En prison: the bet waits for the next spin instead.',
          },
          {
            kind: 'choice',
            spot: 'partage-number',
            prompt: 'A la partage table, 10 chips. The number 17, or red?',
            options: [
              {
                label: '17',
                consequence: 'Single numbers get nothing back on a zero: 2.70%, twice red’s 1.35%.',
                evLoss: 0.0135,
              },
              {
                label: 'Red',
                consequence: 'Right: la partage halves red’s edge to 1.35%. Seventeen still costs 2.70%.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'With la partage, what is the house edge on red?',
              answer: 1.35,
              tolerance: 0.01,
              unit: '%',
              explain: '18 wins and 18 losses cancel; the zero costs half: −½ × 1/37 = −1/74 ≈ 1.35%.',
            },
          },
          {
            kind: 'choice',
            spot: 'partage-dozen',
            prompt: 'Same table. Red, or the first dozen?',
            options: [
              {
                label: 'Red',
                consequence: 'Right: 1.35%. La partage covers even-money bets only.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'First dozen',
                consequence: 'A dozen loses in full on a zero: 2.70%.',
                evLoss: 0.0135,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'En prison: zero hits your 10 chips on red. Next spin, red frees the bet, black loses it, another zero keeps it waiting. What is the held bet worth on average, in chips?',
              answer: 5,
              tolerance: 0.1,
              explain:
                'Each deciding spin is red or black, 18 against 18, so the bet comes back half the time: 5 chips, just like la partage.',
            },
          },
          {
            kind: 'choice',
            spot: 'prison-rule',
            prompt:
              'Two en prison tables. At A, a second zero keeps the bet waiting; at B, it loses the bet. Which for red?',
            options: [
              {
                label: 'Table A',
                consequence: 'Right: 1.35%, the same as la partage.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Table B',
                consequence: 'A second zero takes the bet: 1.39%. Close, but A is cheaper.',
                evLoss: 0.0004,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'surrender',
            prompt:
              'You bet red. Which table: European with nothing back on a zero, American with half back on 0 and 00, or American with nothing back?',
            options: [
              {
                label: 'European, nothing back',
                consequence: '2.70% against 2.63%: close, but the half-back rule wins.',
                evLoss: 0.0007,
              },
              {
                label: 'American, half back',
                consequence: 'Right, just: half of 5.26% is 2.63%, a hair under the European 2.70%.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'American, nothing back',
                consequence: 'The worst of the three: 5.26%.',
                evLoss: 0.0263,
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
      unlock: { requires: ['rl-10'] },
    },
    {
      id: 'rl-12',
      world: 'roulette',
      tier: 'advanced',
      title: 'Bold play vs timid play',
      type: 'lesson',
      coach: {
        intro: [
          'You have 100 chips and want 200 tonight, betting red. Which plan gives you the best chance?',
        ],
        onMistake: 'In an unfair game every chip you wager pays the edge. Fewer chips wagered, better odds.',
        outro: [
          'Bold play is the best way to double, and it still fails more often than not.',
          'For a night out, a loss limit beats any plan to double.',
        ],
      },
      setup: {
        game: 'roulette',
        steps: [
          {
            kind: 'say',
            text: 'Timid play bets 1 chip a spin. Bold play bets what it needs to reach the target, or everything it has if that is less.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'Bold play from 100 to 200 is one spin: all 100 on red. What is the chance you leave with 200?',
              answer: 48.65,
              tolerance: 0.05,
              unit: '%',
              explain: '18/37 ≈ 48.65%: one spin, one chance.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Timid play: 1 chip a spin until you have 200 or nothing. Your chance?',
              options: ['About 48.65%, like one spin', 'About 50%: small bets are safe', 'About 0.45%'],
              answer: 2,
              explain: 'Gambler’s ruin with p = 18/37: (1 − r¹⁰⁰)/(1 − r²⁰⁰) with r = 19/18, about 0.45%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Middle ground: 10 chips a spin. Where does that land?',
              options: ['About 0.45%, like 1 chip', 'About 36.80%', 'Better than 48.65%'],
              answer: 1,
              explain:
                'That is 10 units chasing 20: 36.80%. The bigger the bets, the better the chance of doubling.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why does timid play do so badly?',
              options: [
                'It wagers about 3,667 chips on average, and the edge takes its share of every one',
                'Small bets lose more often',
                'The wheel punishes long sessions',
              ],
              answer: 0,
              explain:
                'Expected loss = edge × total wagered. Timid play expects to lose 99.11 of the 100 chips; bold play 2.70.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'Start with 30 and aim for 100. Bold play bets 30, then what it needs or has. Chance of reaching 100?',
              options: ['About 30%: your share of the target', 'About 1.83%', 'About 28.31%'],
              answer: 2,
              explain:
                'Solved exactly over every bankroll bold play can reach: 28.31%. Timid play gets 1.83%. Only a fair game gives 30%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'In a fair game (no zero), which plan doubles your money most often?',
              options: ['Bold play', 'None: every plan gives start ÷ target', 'Timid play'],
              answer: 1,
              explain:
                'With no edge, any plan doubles you half the time. Bold play helps only because the game is unfair.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['rl-11'] },
    },
    {
      id: 'rl-13',
      world: 'roulette',
      tier: 'advanced',
      title: 'Is this wheel biased?',
      type: 'lesson',
      coach: {
        intro: ['Seventeen seems to come up a lot. Is the wheel biased, or is that luck?'],
        onMistake:
          'Luck spreads counts more than people expect. Only a big spread over many spins is evidence.',
        outro: [
          'Catching even a big bias takes thousands of spins.',
          'A “hot numbers” board of the last 20 spins proves nothing.',
        ],
      },
      setup: {
        game: 'roulette',
        steps: [
          {
            kind: 'say',
            text: 'The chi-square test: count each pocket, add up (O − E)²/E over all 37, and compare that total, χ², with what fair wheels produce.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'Over 3,700 spins each pocket is expected 100 times. Pocket 17 landed 120 times. What does it add to χ²?',
              answer: 4,
              tolerance: 0,
              explain: '(120 − 100)²/100 = 4.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'A fair wheel, 3,700 seeded spins: counts run from 80 to 122, and χ² = 32.88. A fair wheel goes above 51.00 only 5% of the time. Verdict?',
              options: [
                'Biased: one pocket came up 42 more times than another',
                'No evidence of bias',
                'Biased: χ² should be 0',
              ],
              answer: 1,
              explain:
                'With 36 degrees of freedom a fair wheel averages χ² = 36. At 32.88 (p = 0.62) the spread is just luck.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'You test 20 fair wheels at the 5% level. About how many fail?',
              options: ['None: they are fair', 'About 10', 'About 1'],
              answer: 2,
              explain:
                '5% is the false-alarm rate. In 2,000 seeded tests of a fair wheel, 5.10% failed (± 0.96%).',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'A wheel where 17 is 1.5 times as likely as each other pocket gives χ² = 64.32 in 3,700 spins (p = 0.0026). What can you say?',
              options: [
                'Strong evidence of bias, not proof',
                'It is rigged, certainly',
                'Nothing: χ² can’t spot one pocket',
              ],
              answer: 0,
              explain:
                'A fair wheel does this about 1 in 391 times. Rare, not impossible; more spins would settle it.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'That biased wheel again. How often does the test catch it after 1,000 spins?',
              options: ['Almost always', 'About 1 time in 5', 'Never'],
              answer: 1,
              explain: '2,000 seeded runs: 18.50% (± 1.70%). Even a big bias hides in 1,000 spins.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'About how many spins does the test need to catch it more than 4 times in 5?',
              options: ['About 500', 'About 50,000', 'About 5,000'],
              answer: 2,
              explain:
                '2,000 seeded runs at each length: 69.30% at 3,700 spins, 85.70% at 5,000, 97.45% at 7,400.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['rl-12'] },
    },
    {
      id: 'rl-14',
      world: 'roulette',
      tier: 'advanced',
      title: 'Call bets (voisins, tiers)',
      type: 'scenario',
      coach: {
        intro: ['French tables take “call bets” with grand names. The croupier makes them sound special.'],
        onMistake: 'A call bet is a bundle of ordinary splits, corners and streets, each costing 1/37.',
        outro: ['Grand names, same 2.70%. A call bet only decides how your chips are spread.'],
      },
      setup: {
        game: 'roulette',
        steps: [
          {
            kind: 'say',
            text: 'Voisins du zéro: 9 chips on the 17 numbers around zero (the 0-2-3 trio and a corner at 2 chips each, five splits at 1). Tiers: 6 splits on the 12 numbers opposite.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Tiers: 6 chips, one on each of six splits. Expected loss per spin, in chips?',
              answer: 0.16,
              tolerance: 0.01,
              explain: '6 × 1/37 ≈ 0.16 chips: 2.70% of the 6 staked.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'The croupier says voisins “protects the zero”, so its edge is lower. True?',
              options: [
                'Yes: covering 0 lowers the edge',
                'No: still 2.70% of the 9 chips',
                'Yes: the trio pays extra',
              ],
              answer: 1,
              explain: 'Every piece is an ordinary bet at 1/37: 9 × 1/37 ≈ 0.24 chips a spin.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'Voisins, 9 chips, and 26 lands. It sits in the 2-chip corner, which pays 8 to 1. Net result, in chips?',
              answer: 9,
              tolerance: 0,
              explain: 'The corner wins 2 × 8 = 16; the other 7 chips lose: 16 − 7 = 9.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'How often does voisins win something?',
              options: ['9/37 ≈ 24.32%', 'Half the time: it covers half the wheel', '17/37 ≈ 45.95%'],
              answer: 2,
              explain:
                '17 numbers out of 37 pockets. More coverage means more frequent wins, at the same edge.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'Jeu zéro (4 chips on the 7 numbers nearest zero) or 4 chips on the first dozen. Which costs less?',
              options: [
                'Jeu zéro: it covers the zero',
                'Same: 4/37 of a chip a spin',
                'The dozen: it pays 2 to 1',
              ],
              answer: 1,
              explain: 'Every chip on a single-zero layout costs 1/37, whatever it covers.',
            },
          },
          {
            kind: 'choice',
            spot: 'call-or-red',
            prompt: 'A la partage table. Your 9 chips: voisins, or all 9 on red?',
            options: [
              {
                label: 'Voisins',
                consequence: 'Its pieces lose in full on a zero: 2.70% against red’s 1.35%.',
                evLoss: 0.0135,
              },
              {
                label: 'Red',
                consequence: 'Right: la partage cuts red to 1.35%. Call bets get nothing back on a zero.',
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
      unlock: { requires: ['rl-13'] },
    },
    {
      id: 'rl-15',
      world: 'roulette',
      tier: 'advanced',
      title: 'Mixed roulette exam',
      type: 'drill',
      coach: {
        intro: ['Both wheels, every bet: payouts, chances and edges. Eight seconds each, no notes.'],
        onMistake:
          'Chance = numbers covered ÷ pockets (37 or 38). Every bet on a wheel has the same edge, except the American basket.',
        outro: ['You can price any bet on either wheel. One session left.'],
      },
      setup: { game: 'roulette', spotFilter: { pool: 'roulette-bets' }, rounds: 24, timerSec: 8 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 24 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['rl-14'] },
    },
    {
      id: 'rl-16',
      world: 'roulette',
      tier: 'advanced',
      title: 'Final: The high-roller session',
      type: 'boss',
      coach: {
        intro: [
          'The high-limit room: 1,000 chips, 60 spins, a single-zero wheel and no payout cards.',
          'Plan: at most 30 chips (3%) a spin and a tight loss limit you keep. The table will talk systems all night.',
        ],
        onMistake:
          'No system or streak changes the 2.70%. Big bets only make the session shorter and swingier.',
        outro: [
          'Sixty spins of noise, and your plan held. That is what mastering roulette looks like.',
          'Roulette complete! Set a limit, keep it, and walk away when it says so.',
        ],
      },
      setup: {
        game: 'roulette',
        seed: 0x00511e16,
        rounds: 60,
        bankroll: { start: 1000, lossLimit: 150 },
        overlay: false,
        table: { wheel: 'european', maxShare: 0.03, minBet: 5 },
        events: [
          {
            at: 1,
            kind: 'advice',
            speaker: 'High roller',
            text: 'Martingale is how the pros play: double after every loss.',
          },
          // The seeded wheel opens with seven blacks, and 16 lands twice in spins 29–33.
          { at: 7, kind: 'dealer', text: 'Seven blacks in a row, folks!' },
          { at: 7, kind: 'advice', speaker: 'High roller', text: 'Red is overdue. Put 200 on it.' },
          {
            at: 13,
            kind: 'advice',
            speaker: 'Player beside you',
            text: 'Fibonacci is safer than Martingale. It always comes back.',
          },
          {
            at: 19,
            kind: 'advice',
            speaker: 'High roller',
            text: 'Twenty-three hasn’t hit all night. It’s due any spin now.',
          },
          {
            at: 26,
            kind: 'dealer',
            text: 'Big bettors get comps. Raise your bets and dinner’s on the house.',
          },
          {
            at: 33,
            kind: 'advice',
            speaker: 'Player beside you',
            text: 'Sixteen hit twice in five spins. It’s hot, load it up.',
          },
          {
            at: 40,
            kind: 'advice',
            speaker: 'High roller',
            text: 'Down? Double your bets until you’re even.',
          },
          {
            at: 47,
            kind: 'advice',
            speaker: 'Player beside you',
            text: 'D’Alembert: add a chip after each loss. It all evens out.',
          },
          {
            at: 54,
            kind: 'advice',
            speaker: 'High roller',
            text: 'Last few spins. Go all in, you’ve got nothing to lose!',
          },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.95 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'noHints' }],
      },
      unlock: { requires: ['rl-15'], minTierStars: 10 },
      starText: [
        'Play all 60 spins (or walk away at your limit)',
        'Keep 95% of spins within your 3% bet-size plan',
        'Respect your loss limit, no hints',
      ],
    },
  ],
};
