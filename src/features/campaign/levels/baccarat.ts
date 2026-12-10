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
  ],
};
