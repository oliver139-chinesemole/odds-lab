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
  ],
};
