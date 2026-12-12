/** World 1: Baccarat. Pure data, no logic. */
import type { WorldDef } from '../types';

export const BACCARAT_WORLD: WorldDef = {
  id: 'baccarat',
  title: 'Baccarat',
  subtitle: 'No decisions, only bet choice',
  weakSpot: { pool: 'baccarat-tableau', drillKey: 'baccarat-tableau' },
  badge: {
    id: 'badge-baccarat',
    name: 'Tableau Master',
    description: '3 stars on every baccarat drill',
    rule: 'drills3Star',
  },
  tierBadges: {
    intermediate: {
      id: 'badge-baccarat-intermediate',
      name: 'Baccarat: Intermediate',
      description: 'Cleared every Intermediate baccarat level, from the fast tableau to the high-limit room',
    },
    advanced: {
      id: 'badge-baccarat-advanced',
      name: 'Baccarat: Advanced',
      description: 'Priced every variant and side bet, and played a full shoe without a wasted chip',
    },
  },
  levels: [
    {
      id: 'bac-01',
      world: 'baccarat',
      title: 'How a hand is scored',
      type: 'lesson',
      coach: {
        intro: [
          'Welcome to the baccarat table!',
          'Tens and faces count 0, aces count 1, and only the last digit matters.',
        ],
        onMistake: 'Add the points, then drop the tens digit.',
        outro: ['You can read any baccarat hand now.', 'Next: who draws a third card, and when.'],
      },
      setup: {
        game: 'baccarat',
        seed: 0x0bacca01,
        scriptedHands: [
          { hands: [{ label: 'Hand', cards: 'Kh 7s' }] },
          { hands: [{ label: 'Hand', cards: '8d 9c' }] },
          { hands: [{ label: 'Hand', cards: 'As 4h Qd' }] },
          { hands: [{ label: 'Hand', cards: '5s 5h' }] },
        ],
        steps: [
          { kind: 'say', text: 'Try a few hands first.', demo: 'baccarat-scoring' },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'numeric',
              prompt: 'What is this hand worth?',
              answer: 7,
              tolerance: 0,
              explain: 'K = 0, 7 = 7. Total 7.',
            },
          },
          {
            kind: 'question',
            hand: 1,
            q: {
              kind: 'numeric',
              prompt: 'And this one?',
              answer: 7,
              tolerance: 0,
              explain: '8 + 9 = 17. Drop the tens digit: 7.',
            },
          },
          {
            kind: 'question',
            hand: 2,
            q: {
              kind: 'numeric',
              prompt: 'Three cards this time. What is it worth?',
              answer: 5,
              tolerance: 0,
              explain: 'A = 1, 4, Q = 0: 5.',
            },
          },
          {
            kind: 'question',
            hand: 3,
            q: {
              kind: 'numeric',
              prompt: 'Last one. What is it worth?',
              answer: 0,
              tolerance: 0,
              explain: '5 + 5 = 10. Drop the tens digit: 0.',
            },
          },
          {
            kind: 'deal',
            rounds: 3,
            text: "Now watch three real hands from a shoe. I'll narrate every step.",
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: [] },
    },
    {
      id: 'bac-02',
      world: 'baccarat',
      title: 'When the Player draws',
      type: 'drill',
      coach: {
        intro: [
          'The Player rule is simple: draw on 0–5, stand on 6–7.',
          'And with a natural 8 or 9, nobody draws. Ten hands!',
        ],
        onMistake: 'Player draws on 0 to 5 and stands on 6 or 7. Naturals (8, 9) stop everything.',
        outro: ['That rule never changes. Now the hard part: the Banker.'],
      },
      setup: { game: 'baccarat', spotFilter: { pool: 'baccarat-player' }, rounds: 10 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 10 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['bac-01'] },
    },
    {
      id: 'bac-03',
      world: 'baccarat',
      title: "The Banker's tableau",
      type: 'drill',
      coach: {
        intro: [
          "The Banker's rule depends on its total and the Player's third card.",
          'Twenty spots, ten seconds each. Real dealers are quick.',
        ],
        onMistake: 'Banker 3: not vs 8. Banker 4: vs 2–7. Banker 5: vs 4–7. Banker 6: vs 6–7.',
        outro: [
          'You now know the tableau better than most players at the table.',
          'Remember: none of this is your decision. The rules play the hand.',
        ],
      },
      setup: { game: 'baccarat', spotFilter: { pool: 'baccarat-banker' }, rounds: 20, timerSec: 10 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 20 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bac-02'] },
    },
    {
      id: 'bac-04',
      world: 'baccarat',
      title: 'Banker, Player or Tie?',
      type: 'scenario',
      coach: {
        intro: [
          'The only real decision in baccarat: which bet.',
          'The table will try to tempt you. Choose with the numbers.',
        ],
        onMistake: 'Banker ≈ 1.06%, Player ≈ 1.24%, Tie ≈ 14.36%, Pairs ≈ 10.36% house edge.',
        outro: [
          'Banker every time, and skip the side bets. That is the whole strategy.',
          'Next: why the scoreboard is lying to you (sort of).',
        ],
      },
      setup: {
        game: 'baccarat',
        steps: [
          {
            kind: 'choice',
            spot: 'bet-choice',
            prompt:
              'You sit down at a mini-baccarat table with 500 chips. The sign says "TIE PAYS 8 TO 1!" Which bet do you make?',
            options: [
              {
                label: 'Banker',
                consequence: 'Lowest house edge: about 1.06%, even after commission.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Player',
                consequence: 'Close: about 1.24%. Banker is a little cheaper.',
                evLoss: 0.0018,
              },
              {
                label: 'Tie',
                consequence:
                  'A tie happens only about 9.5% of the time, so 8 to 1 is not enough. House edge ≈ 14.36%.',
                evLoss: 0.133,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'side-bet',
            prompt:
              'The dealer points to the Pair side bets: "11 to 1 if the first two cards pair!" Add one?',
            options: [
              {
                label: 'No thanks',
                consequence:
                  'Good call. The pair bet wins 31/415 ≈ 7.5% of the time; at 11:1 that is a 10.36% house edge.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Sure, it pays 11 to 1',
                consequence:
                  'The payout looks big, but it should be about 12.4 to 1 to be fair. House edge ≈ 10.36%.',
                evLoss: 0.1036,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You plan 60 bets of 10 on Banker this hour. Expected loss, in chips?',
              answer: 6.35,
              tolerance: 0.3,
              explain: '60 × 10 × 1.0579% ≈ 6.35 chips.',
            },
          },
          // Top-up (review C5): two more graded steps, so one click doesn't swing the stars.
          {
            kind: 'choice',
            spot: 'tie-streak',
            prompt: 'Two ties in a row. Seat 5 says a third is coming, and Tie pays 8 to 1. Your bet?',
            options: [
              {
                label: 'Banker, as usual',
                consequence:
                  "Right. Ties don't come in groups: the next hand is a tie about 9.5% of the time, as always.",
                evLoss: 0,
                best: true,
              },
              {
                label: "Tie, it's hot",
                consequence: "Two ties change nothing. Tie still has a 14.36% edge, against Banker's 1.06%.",
                evLoss: 0.133,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'Player costs about 1.24% and Banker about 1.06%. Over 100 bets of 10, how many more chips does Player cost?',
              answer: 1.77,
              tolerance: 0.2,
              explain:
                '100 × 10 × (1.2351% − 1.0579%) ≈ 1.77 chips. Small, which is why Player still counts as a sound bet.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bac-03'] },
    },
    {
      id: 'bac-05',
      world: 'baccarat',
      title: 'Scoreboard myths',
      type: 'lesson',
      coach: {
        intro: [
          'Every baccarat table has a scoreboard full of streaks and patterns.',
          "Let's see what pure chance looks like.",
        ],
        outro: [
          'Streaks are normal. The scoreboard is decoration.',
          'Time for the real thing: a full shoe at the mini-baccarat table.',
        ],
      },
      setup: {
        game: 'baccarat',
        steps: [
          {
            kind: 'say',
            text: 'Deal some shoes and run the 10,000-shoe simulation.',
            demo: 'baccarat-streaks',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'In a typical shoe, a streak of 6+ wins for the same side is…',
              options: ['common', 'very rare', 'proof the shoe is stacked', 'impossible'],
              answer: 0,
              explain: 'Most simulated shoes contain one.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Banker has won 5 straight. Which bet has the lowest edge now?',
              options: ['Banker', 'Player', 'Tie'],
              answer: 0,
              explain: 'Still Banker. The streak changes nothing meaningful.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'What does the scoreboard tell you about the next hand?',
              options: [
                'Practically nothing',
                'Which side is due',
                'Which side is hot',
                'When a tie is coming',
              ],
              answer: 0,
              explain: 'The result after a streak looks just like any other hand.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bac-04'] },
    },
    {
      id: 'bac-06',
      world: 'baccarat',
      title: 'Boss: Mini-baccarat on a budget',
      type: 'boss',
      coach: {
        intro: [
          '50 hands at a real mini-baccarat table. No odds overlay this time.',
          'Set your loss limit before you sit down, and stick to it. Ignore the table talk.',
        ],
        onMistake: 'Only the bet matters. Banker is cheapest; Tie and Pairs are expensive.',
        outro: [
          'Whatever the chips did, your decisions are what you control.',
          'Baccarat complete. Ready for blackjack, where your choices really change the edge?',
        ],
      },
      setup: {
        game: 'baccarat',
        seed: 0x0bacca06,
        rounds: 50,
        bankroll: { start: 500, lossLimit: 150 },
        overlay: false,
        table: { minBet: 10, maxBet: 100, sideBets: true },
        events: [
          {
            at: 4,
            kind: 'advice',
            speaker: 'Player in seat 2',
            text: "Banker's been winning all night. Player is due, trust me.",
          },
          { at: 11, kind: 'sideBetOffer', text: 'Pairs pay 11 to 1! Anybody feeling lucky?' },
          {
            at: 23,
            kind: 'advice',
            speaker: 'Player in seat 5',
            text: 'Two ties in a row means another one is coming. Tie pays 8 to 1!',
          },
          {
            at: 37,
            kind: 'advice',
            speaker: 'Player in seat 2',
            text: "I'm down, so I'm doubling every bet until I'm back. Works every time.",
          },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'mistakeCostAtMost', value: 1 }],
      },
      unlock: { requires: ['bac-05'], minWorldStars: 6 },
      starText: [
        'Play all 50 hands (or walk away at your limit)',
        'At least 90% sound bets',
        'Respect your loss limit and keep mistake cost ≤ 1 unit',
      ],
    },

    // ---- Intermediate ---------------------------------------------------------------------
    {
      id: 'bac-07',
      world: 'baccarat',
      title: 'The full tableau, at speed',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: [
          'Player and Banker rules, all mixed together. Eight seconds a spot, at dealer speed.',
          'Read both totals first, then the third card.',
        ],
        onMistake: 'Player draws on 0–5. Banker: 0–2 always, 3 unless an 8, 4 vs 2–7, 5 vs 4–7, 6 vs 6–7.',
        outro: ['Quick and right: the whole tableau is yours.', 'Next: scoring hands just as fast.'],
      },
      setup: { game: 'baccarat', spotFilter: { pool: 'baccarat-tableau' }, rounds: 30, timerSec: 8 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 30 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bac-06'] },
    },
    {
      id: 'bac-08',
      world: 'baccarat',
      title: 'Score it fast',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: ['Two or three cards, five seconds: what is the hand worth?'],
        onMistake: 'Tens and faces count 0, aces 1. Add up, then keep only the last digit.',
        outro: ['Sharp scoring. Now for the math behind the bets.'],
      },
      setup: { game: 'baccarat', spotFilter: { pool: 'baccarat-score' }, rounds: 20, timerSec: 5 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 20 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bac-07'] },
    },
    {
      id: 'bac-09',
      world: 'baccarat',
      title: 'Why Banker pays commission',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: ['Banker wins more often than Player. Why, and what does the commission do about it?'],
        onMistake: 'Banker EV = (1 − commission) × P(Banker win) − P(Player win).',
        outro: [
          'The commission turns a player edge into a small house edge.',
          'Next: how far a session can swing.',
        ],
      },
      setup: {
        game: 'baccarat',
        steps: [
          {
            kind: 'say',
            text: 'Exact enumeration of an 8-deck shoe: Banker wins 45.86%, Player 44.62%, Tie 9.52%. A tie pushes both bets.',
            demo: 'baccarat-bets',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why does Banker win more often than Player?',
              options: [
                "Banker draws second, and its rule reacts to the Player's third card",
                'The casino deals Banker better cards',
                'Ties count as Banker wins',
                'Banker always takes a third card',
              ],
              answer: 0,
              explain:
                "Player's rule ignores the Banker. Banker's rule looks at Player's third card first, and that is worth 1.24 more wins per 100 hands.",
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'If Banker paid even money, with no commission, what would the bet be worth?',
              options: [
                'A 1.24% edge for you',
                'Still a 1.06% house edge',
                'Exactly break-even',
                'A 5% edge for you',
              ],
              answer: 0,
              explain:
                'At even money, Banker EV = 45.86% − 44.62% = +1.24% per bet, the mirror image of the Player bet. No casino can offer that.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'With the standard 5% commission, a Banker win pays 0.95. House edge, in percent?',
              answer: 1.06,
              tolerance: 0.05,
              unit: '%',
              explain: '0.95 × 45.8597% − 44.6247% = −1.0579%: a 1.06% house edge.',
            },
          },
          {
            kind: 'choice',
            spot: 'commission-4',
            prompt: 'This table takes only 4% commission. Which bet?',
            options: [
              {
                label: 'Banker',
                consequence: "Right. At 4% the Banker edge falls to 0.60%, under half of Player's 1.24%.",
                evLoss: 0,
                best: true,
              },
              {
                label: 'Player',
                consequence: 'Player stays at 1.24%. A smaller commission only makes Banker cheaper.',
                evLoss: 0.0064,
              },
              {
                label: 'Tie',
                consequence: 'Tie still pays 8 to 1 on a 9.52% chance: a 14.36% edge.',
                evLoss: 0.1376,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'What commission would make Banker exactly fair?',
              options: ['About 2.7%', 'About 1%', '5%', 'About 10%'],
              answer: 0,
              explain:
                'Banker breaks even when (1 − c) × P(Banker win) = P(Player win): c = 2.69%. Casinos charge 5%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'At the 4% table you make 100 Banker bets of 10 chips. Expected loss, in chips?',
              answer: 5.99,
              tolerance: 0.3,
              explain: '100 × 10 × 0.5993% ≈ 5.99 chips, against 10.58 at a 5% table.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bac-08'] },
    },
    {
      id: 'bac-10',
      world: 'baccarat',
      title: 'How much does a session swing?',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: ['The house edge is what you lose on average. Luck decides the rest. How big is luck?'],
        onMistake: 'Expected loss grows with the number of hands; the swing grows only with its square root.',
        outro: [
          'Short sessions are mostly luck; long ones are mostly edge.',
          'So pick your loss limit before you sit down, and keep it.',
        ],
      },
      setup: {
        game: 'baccarat',
        steps: [
          {
            kind: 'say',
            text: 'One Banker bet wins 0.95, loses 1 or pushes. Its standard deviation is 0.93 units per hand, about 88 times its 1.06% edge.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You plan 100 Banker bets of 10 chips. Expected loss, in chips?',
              answer: 10.58,
              tolerance: 0.3,
              explain: '100 × 10 × 1.0579% ≈ 10.58 chips.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Over those 100 hands of 10 chips, the standard deviation of your result is about…',
              options: ['93 chips', '9.3 chips', '930 chips', '10.58 chips'],
              answer: 0,
              explain: 'Swings add in squares, so they grow with √hands: 0.93 × √100 × 10 ≈ 93 chips.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'So about 95% of 100-hand sessions end between…',
              options: ['−192 and +171 chips', '−11 and −10 chips', '−50 and +30 chips', '−100 and 0 chips'],
              answer: 0,
              explain:
                'The expected result ± 1.96 standard deviations: −10.58 ± 1.96 × 92.74. The edge is a small shift inside a wide range.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'What share of 100-hand Banker sessions finish ahead?',
              options: ['About 45%', 'About 5%', 'Exactly 50%', 'About 90%'],
              answer: 0,
              explain:
                'Exactly 44.74%, treating hands as independent. A losing bet still gives plenty of winning nights; that is what keeps people playing.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'And after 10,000 hands?',
              options: ['About 13%', 'About 45%', 'About 50%', 'About 0%'],
              answer: 0,
              explain:
                'Exactly 12.69%. The expected loss grows with every hand and the swing only with √hands, so the edge wins out.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'You are up 150 chips after 100 hands. What does that tell you?',
              options: [
                'Luck, well inside the normal range; stick to the plan',
                "I've found a hot table; raise my bets",
                'Banker is due to lose now; switch to Player',
                'My system works',
              ],
              answer: 0,
              explain:
                'A +150 night is inside the 95% range. Every bet still costs 1.06% on average, and bigger bets only lose more.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bac-09'] },
    },
    {
      id: 'bac-11',
      world: 'baccarat',
      title: 'Checkpoint: The high-limit room',
      type: 'boss',
      tier: 'intermediate',
      coach: {
        intro: [
          '80 hands in the high-limit room: a 25-chip minimum, side bets on the felt, no odds overlay.',
          'Your loss limit is tighter this time. Set it, then let the table talk.',
        ],
        onMistake: 'Banker is the cheapest bet in the room. Tie and the side bets are expensive.',
        outro: [
          'Sound bets all session, whatever the board said. That is the whole skill.',
          'Advanced tier next: other rules, side bets and card counting.',
        ],
      },
      setup: {
        game: 'baccarat',
        seed: 0x0bacca11,
        rounds: 80,
        bankroll: { start: 1000, lossLimit: 200 },
        overlay: false,
        table: { minBet: 25, maxBet: 500, sideBets: true },
        events: [
          {
            at: 3,
            kind: 'advice',
            speaker: 'Player in seat 1',
            text: 'Look at the board: five Bankers in a row. Player has to come now.',
          },
          { at: 12, kind: 'sideBetOffer', text: 'Banker Pair pays 11 to 1. The high rollers love it.' },
          {
            at: 25,
            kind: 'advice',
            speaker: 'Player in seat 4',
            text: 'In this room you follow the shoe: always bet whatever won last.',
          },
          { at: 40, kind: 'dealer', text: 'Tie pays 8 to 1, folks. Three ties this shoe already!' },
          {
            at: 57,
            kind: 'advice',
            speaker: 'Player in seat 1',
            text: "The board is chopping, Banker, Player, Banker. It's a pattern: Player next.",
          },
          {
            at: 70,
            kind: 'advice',
            speaker: 'Player in seat 4',
            text: "I'm down a lot. Raise your bets and win it all back before the shoe ends.",
          },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'mistakeCostAtMost', value: 0.5 }],
      },
      unlock: { requires: ['bac-10'], minTierStars: 8 },
      starText: [
        'Play all 80 hands (or walk away at your limit)',
        'At least 90% sound bets',
        'Respect your loss limit and keep mistake cost ≤ 0.5 units',
      ],
    },

    // ---- Advanced -------------------------------------------------------------------------
    {
      id: 'bac-12',
      world: 'baccarat',
      title: 'No-commission baccarat',
      type: 'scenario',
      tier: 'advanced',
      coach: {
        intro: [
          'No-commission tables pay Banker even money, then take the edge back another way.',
          'Read the rule, then price it.',
        ],
        onMistake: "Check the Banker edge against Player's 1.24% before you choose.",
        outro: ['"No commission" never means "no edge". Read the rule first.', 'Next: the side-bet menu.'],
      },
      setup: {
        game: 'baccarat',
        steps: [
          {
            kind: 'say',
            text: 'Two common rules. EZ Baccarat: Banker pays 1 to 1, but a Banker win with a three-card 7 is a push. Super 6: Banker pays 1 to 1, but a winning Banker 6 pays only 1 to 2. Player pays 1 to 1 at both.',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'How often does Banker win with a three-card 7?',
              options: ['About 2.25% of hands', 'About 0.2%', 'About 9.5%', 'About 22%'],
              answer: 0,
              explain:
                'Exact enumeration: 2.2534%, about 1 in 44 hands. At EZ, that slice of Banker wins becomes a push.',
            },
          },
          {
            kind: 'choice',
            spot: 'ez-main',
            prompt: 'At the EZ table, which bet?',
            options: [
              {
                label: 'Banker',
                consequence: 'Right: a 1.02% house edge, a little under the 1.06% of a 5% commission table.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Player',
                consequence: 'Player is unchanged at 1.24%. EZ Banker is cheaper at 1.02%.',
                evLoss: 0.0022,
              },
              { label: 'Tie', consequence: 'Tie still pays 8 to 1: a 14.36% edge.', evLoss: 0.1334 },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'At Super 6, what is the Banker edge?',
              options: ['About 1.46%', 'About 1.02%', 'About 0.5%', 'About 5.39%'],
              answer: 0,
              explain:
                'Banker wins with a 6 on 5.39% of hands and gives back half the win each time: +1.24% − ½ × 5.39% ≈ −1.46%.',
            },
          },
          {
            kind: 'choice',
            spot: 'super6-main',
            prompt: 'At the Super 6 table, which bet is cheapest?',
            options: [
              {
                label: 'Player',
                consequence: "Right: Player stays at 1.24%, under Super 6 Banker's 1.46%.",
                evLoss: 0,
                best: true,
              },
              {
                label: 'Banker',
                consequence: "Habit! Here Banker costs 1.46%, more than Player's 1.24%.",
                evLoss: 0.0022,
              },
              { label: 'Tie', consequence: 'Tie is still the worst bet: 14.36%.', evLoss: 0.1312 },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Rank the three Banker bets from cheapest to dearest.',
              options: [
                'EZ, then 5% commission, then Super 6',
                'Super 6, then EZ, then 5% commission',
                '5% commission, then EZ, then Super 6',
                'They all cost the same',
              ],
              answer: 0,
              explain: 'EZ 1.02%, 5% commission 1.06%, Super 6 1.46%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You make 100 Banker bets of 10 chips at Super 6. Expected loss, in chips?',
              answer: 14.58,
              tolerance: 0.5,
              explain: '100 × 10 × 1.4581% ≈ 14.58 chips, against 10.18 at EZ.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bac-11'] },
    },
    {
      id: 'bac-13',
      world: 'baccarat',
      title: 'The side-bet menu',
      type: 'scenario',
      tier: 'advanced',
      coach: {
        intro: ['Side bets promise big payouts. Every one has a price; work it out before you bet.'],
        onMistake: 'A fair payout is (1 − p) / p to 1. Anything less is the house edge.',
        outro: [
          'The bigger the payout, the rarer the win, and the house sets both.',
          'Next: can counting cards help at baccarat?',
        ],
      },
      setup: {
        game: 'baccarat',
        steps: [
          {
            kind: 'say',
            text: 'The menu, with common pay tables. Dragon 7: 40 to 1 when Banker wins with a three-card 7. Panda 8: 25 to 1 when Player wins with a three-card 8. Player Pair and Banker Pair: 11 to 1.',
          },
          {
            kind: 'choice',
            spot: 'dragon7',
            prompt: 'Dragon 7 wins 2.25% of the time and pays 40 to 1. Add 5 chips?',
            options: [
              {
                label: 'No thanks',
                consequence: 'Right. A fair payout would be 43.4 to 1; at 40 to 1 the house keeps 7.61%.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Yes, 40 to 1 is huge',
                consequence: 'It wins about 1 in 44 hands, so 40 to 1 falls short. House edge: 7.61%.',
                evLoss: 0.0761,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'panda8',
            prompt: 'Panda 8 wins 3.45% of the time and pays 25 to 1. Add it?',
            options: [
              {
                label: 'No thanks',
                consequence: 'Right. Fair would be 27.9 to 1; at 25 to 1 the edge is 10.19%.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Yes, 25 to 1',
                consequence: 'It wins only about 1 in 29 hands. House edge: 10.19%.',
                evLoss: 0.1019,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which bet on this menu is the least expensive?',
              options: ['Dragon 7', 'Panda 8', 'Player Pair', 'Tie'],
              answer: 0,
              explain:
                "Dragon 7 7.61%, Panda 8 10.19%, Pairs 10.36%, Tie 14.36%. The cheapest still costs about 7 times Banker's 1.06%.",
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You put 5 chips on Dragon 7 every hand for 80 hands. Expected cost, in chips?',
              answer: 30.45,
              tolerance: 1,
              explain: '80 × 5 × 7.6113% ≈ 30.45 chips. The same chips on Banker would cost about 4.23.',
            },
          },
          {
            kind: 'choice',
            spot: 'pair-due',
            prompt: 'The dealer: "No pairs for twenty hands, Player Pair is due!" Add it?',
            options: [
              {
                label: 'No thanks',
                consequence:
                  "Right. A hand's first two cards pair 7.47% of the time, due or not. At 11 to 1 that is a 10.36% edge.",
                evLoss: 0,
                best: true,
              },
              {
                label: "Yes, it's due",
                consequence: 'Pairs are never due: twenty hands barely change the shoe. House edge: 10.36%.',
                evLoss: 0.1036,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why can side bets pay so much?',
              options: [
                'They win rarely, and the payout is set below the fair price',
                'The casino loses money on them to attract players',
                'They are fair bets with big swings',
                'They are the best bets on the table',
              ],
              answer: 0,
              explain: 'Each one pays less than (1 − p) / p to 1, so the house keeps a slice of every bet.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bac-12'] },
    },
    {
      id: 'bac-14',
      world: 'baccarat',
      title: 'Can you count cards at baccarat?',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'Cards leave the shoe and never come back. Can a counter use that?',
          "Let's take cards out and enumerate every hand again.",
        ],
        onMistake: 'Banker and Player draw from the same cards, so what helps one mostly hurts the other.',
        outro: [
          'Counting barely moves the main bets. Your edge is still the bet you choose.',
          'Next: following streaks on the scoreboard.',
        ],
      },
      setup: {
        game: 'baccarat',
        steps: [
          {
            kind: 'say',
            text: 'Effect of removal: take one card out of a full 8-deck shoe, enumerate every possible hand again, and see how each edge moves.',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'One 4 leaves the shoe. How much does the Banker edge change?',
              options: ['About 0.01%', 'About 0.1%', 'About 1%', 'It flips to a player edge'],
              answer: 0,
              explain:
                'Exactly: from 1.058% to 1.046%. A 4 is the card whose removal helps Banker most, and it moves the edge by 0.012%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Imagine all 32 fours gone and nothing else. Is Banker a good bet now?',
              options: [
                'No: Banker still has a house edge',
                'Yes: Banker now has the edge',
                'It becomes exactly fair',
                'Player becomes the better bet',
              ],
              answer: 0,
              explain:
                'Even that lopsided shoe leaves Banker at 0.74% (Player at 1.56%). Real shoes never get close to it.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why does counting barely move Banker and Player?',
              options: [
                'Both hands draw from the same cards, so what helps one mostly hurts the other',
                'The shoe is reshuffled after every hand',
                'Baccarat is dealt from an endless shoe',
                'The casino changes the payouts when cards run low',
              ],
              answer: 0,
              explain:
                'Removing a 4 adds 0.012% to Banker and takes about as much from Player. Nothing is left over to exploit.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which bet reacts most to the cards left?',
              options: ['Dragon 7', 'Banker', 'Player', 'They all react the same'],
              answer: 0,
              explain:
                'One 8 leaving moves Dragon 7 by 0.54%, about 46 times the biggest one-card change on Banker. It pays on one exact kind of hand, so the cards that make it matter.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'How many 8s must leave, with nothing else gone, before Dragon 7 has a player edge?',
              options: ['14', '1', '100', 'It never happens'],
              answer: 0,
              explain:
                'Exact enumeration: Dragon 7 turns positive after the 14th eight. Side bets on one exact hand are where the remaining cards matter.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'A player "counts" by tracking the scoreboard. Does it help?',
              options: [
                'No: the board shows who won, not which cards were used',
                'Yes: Banker streaks mean small cards are gone',
                'Yes, early in a fresh shoe',
                'Only for the Tie bet',
              ],
              answer: 0,
              explain:
                'Counting needs the cards themselves. B and P beads say nothing about which cards left.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bac-13'] },
    },
    {
      id: 'bac-15',
      world: 'baccarat',
      title: 'Following the shoe',
      type: 'scenario',
      tier: 'advanced',
      coach: {
        intro: [
          'Some players bet whatever won last; others bet the opposite.',
          'Both systems claim the scoreboard knows something. Test them.',
        ],
        onMistake: 'Each bet keeps its own edge, whatever the board shows.',
        outro: [
          'No pattern on the board changes the next hand.',
          'Final boss next: a full shoe, no overlay.',
        ],
      },
      setup: {
        game: 'baccarat',
        steps: [
          {
            kind: 'say',
            text: 'Deal a few shoes, then run the 10,000-shoe simulation and look at what follows a streak.',
            demo: 'baccarat-streaks',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'The board reads B B B B. "Follow the shoe" says Banker again. Is Banker more likely now?',
              options: [
                'No, it is like any other hand',
                'Yes, streaks continue',
                'No, Player is due',
                'Yes, until a tie',
              ],
              answer: 0,
              explain:
                'In 10,000 simulated shoes, the hand after a Banker win went Banker 45.9% of the time (95% CI 45.7–46.0%). On any hand: 45.86%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'The board chops: B P B P. Does betting against the last winner help?',
              options: [
                "No, the next hand doesn't care what came before",
                'Yes, chops are a real pattern',
                'Yes, after four alternations',
                'Only near the end of the shoe',
              ],
              answer: 0,
              explain:
                'In the same shoes, the hand after a Player win went Banker 45.7% of the time (95% CI 45.6–45.9%): no change.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'Following the shoe, you bet Banker about half the time and Player the rest. What edge do you pay?',
              options: [
                "About 1.15%, between Banker's 1.06% and Player's 1.24%",
                'Under 1.06%, because the system picks winners',
                '0%, because it evens out',
                'About 14%',
              ],
              answer: 0,
              explain:
                'Each bet keeps its own edge, so the system pays a mix: 1.15% per hand, more than flat Banker.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You follow the shoe for 80 hands of 10 chips. Expected loss, in chips?',
              answer: 9.16,
              tolerance: 0.5,
              explain: '80 × 10 × 1.1453% ≈ 9.16 chips, against 8.46 for flat Banker.',
            },
          },
          {
            kind: 'choice',
            spot: 'press',
            prompt: 'Your neighbor doubles his bet during every Banker streak, to "ride it". Copy him?',
            options: [
              {
                label: 'No, keep my bets flat',
                consequence:
                  'Right. Every chip still loses 1.06% on average; doubling up only puts more chips at risk.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Yes, ride the streak',
                consequence:
                  "A streak doesn't change the next hand, so a bigger bet is just a bigger expected loss.",
                evLoss: 0.0106,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'plan',
            prompt: 'Your plan for the next shoe?',
            options: [
              {
                label: 'Flat Banker bets, with a loss limit set now',
                consequence: 'Right: the cheapest bet, and a limit decided before the swings start.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Follow the shoe',
                consequence: 'It mixes in Player bets, so it costs 1.15% a hand instead of 1.06%.',
                evLoss: 0.0009,
              },
              {
                label: 'Bet Tie when one is "due"',
                consequence: 'Ties are never due, and Tie costs 14.36%.',
                evLoss: 0.133,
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
      unlock: { requires: ['bac-14'] },
    },
    {
      id: 'bac-16',
      world: 'baccarat',
      title: 'Final: A full shoe',
      type: 'boss',
      tier: 'advanced',
      coach: {
        intro: [
          '80 hands, about one full 8-deck shoe. No overlay, and plenty of noise.',
          'Set your loss limit now. Then the cheapest bet, every hand.',
        ],
        onMistake: 'Banker every hand. Anything else gives up value.',
        outro: [
          'A full shoe of sound decisions. You knew the price of every bet on the felt.',
          'Whatever the chips did, that is baccarat mastered.',
        ],
      },
      setup: {
        game: 'baccarat',
        seed: 0x0bacca16,
        rounds: 80,
        bankroll: { start: 1000, lossLimit: 250 },
        overlay: false,
        table: { minBet: 25, maxBet: 500, sideBets: true },
        events: [
          { at: 1, kind: 'dealer', text: 'Fresh shoe! Pairs and Tie are open. Good luck, everyone.' },
          {
            at: 8,
            kind: 'advice',
            speaker: 'Player in seat 3',
            text: "I count cards. Lots of small ones are gone, so Player's hot now.",
          },
          { at: 17, kind: 'sideBetOffer', text: 'No pairs for twenty hands. Player Pair is due!' },
          {
            at: 29,
            kind: 'advice',
            speaker: 'Player in seat 6',
            text: 'Banker, Banker, Banker! Follow the shoe and double your bet.',
          },
          {
            at: 43,
            kind: 'advice',
            speaker: 'Player in seat 3',
            text: 'Two ties already. Ties come in threes, everyone knows that.',
          },
          {
            at: 55,
            kind: 'advice',
            speaker: 'Player in seat 6',
            text: "You're up! Raise your bets while the table's hot.",
          },
          {
            at: 66,
            kind: 'advice',
            speaker: 'Player in seat 3',
            text: "I'm down 600. One big Tie bet and I'm even.",
          },
          { at: 75, kind: 'dealer', text: 'Last few hands before the cut card.' },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.95 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'mistakeCostAtMost', value: 0 }],
      },
      unlock: { requires: ['bac-15'], minTierStars: 8 },
      starText: [
        'Play all 80 hands (or walk away at your limit)',
        'At least 95% sound bets',
        'Respect your loss limit, and Banker only: mistake cost 0',
      ],
    },
  ],
};
