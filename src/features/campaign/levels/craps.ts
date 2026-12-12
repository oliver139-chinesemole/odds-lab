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
  tierBadges: {
    intermediate: {
      id: 'badge-craps-intermediate',
      name: 'Craps: Intermediate',
      description: 'Cleared every Intermediate craps level',
    },
    advanced: {
      id: 'badge-craps-advanced',
      name: 'Craps: Advanced',
      description: 'Cleared every Advanced craps level',
    },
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
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Ways to roll a 7?',
              answer: 6,
              tolerance: 0,
              explain: '1+6, 2+5, 3+4, 4+3, 5+2, 6+1: more than any other sum.',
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
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Odds on a point of 6 pay 6 to 5. You put 10 behind and the 6 hits. You win…',
              answer: 12,
              tolerance: 0,
              explain: '10 × 6/5 = 12.',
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
    // ---- Intermediate --------------------------------------------------------------------------
    {
      id: 'cr-07',
      world: 'craps',
      title: 'Dice and bets',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: [
          'Two questions, over and over: how many ways, and which bet costs less?',
          'Fifteen spots, ten seconds each.',
        ],
        onMistake:
          'Count ways out of 36. Line bets and odds are cheapest; the middle of the table is dearest.',
        outro: ['You can price a craps table at a glance.'],
      },
      setup: { game: 'craps', spotFilter: { pool: 'craps-bets' }, rounds: 15, timerSec: 10 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 15 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['cr-06'] },
    },
    {
      id: 'cr-08',
      world: 'craps',
      title: 'Don’t pass and the barred 12',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: ['Don’t pass bets with the house, almost. One number keeps the casino ahead.'],
        onMistake: 'Don’t pass: 2 and 3 win, 7 and 11 lose, 12 ties. Then a 7 before the point.',
        outro: ['1.36% against 1.41%: the cheapest line bet in the house.'],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'say',
            text: 'Don’t pass is the pass line in reverse, except a come-out 12 is a tie (“bar 12”).',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Come-out roll is 12. Don’t pass…',
              options: ['Ties, and stays up', 'Wins', 'Loses'],
              answer: 0,
              explain: 'The 12 is barred: no decision.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Come-out roll is 3. Don’t pass…',
              options: ['Wins', 'Loses', 'Ties'],
              answer: 0,
              explain: '2 and 3 win for don’t pass; only the 12 is barred.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'The point is 4. Chance don’t pass wins (a 7 before the 4)?',
              answer: 66.67,
              tolerance: 0.2,
              unit: '%',
              explain: '6 ways against 3: 6/9.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'Without the bar, don’t pass would mirror pass: a 1.41% edge for you. How often is the come-out a 12?',
              answer: 2.78,
              tolerance: 0.05,
              unit: '%',
              explain: '1 roll in 36. Making those wins ties costs 2.78%: you end up 1.36% behind.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'A point of 6 is set. Is a don’t pass bet ahead or behind now?',
              options: ['Ahead: 6 ways to win, 5 to lose', 'Behind', 'Even'],
              answer: 0,
              explain: 'The come-out is where don’t pass pays for that lead: 8 rolls lose, 3 win.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which line bet has the lower house edge?',
              options: ['Don’t pass', 'Pass', 'Neither'],
              answer: 0,
              explain: 'Don’t pass, by 0.05 points. Both are among the cheapest bets anywhere.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['cr-07'] },
    },
    {
      id: 'cr-09',
      world: 'craps',
      title: '3-4-5× odds',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: ['Odds have no edge, so the more odds you take, the cheaper your money gets.'],
        onMistake: 'Odds add fair action. The line bet’s expected loss stays exactly the same.',
        outro: ['Take odds when you can afford them. Never raise the line bet instead.'],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'say',
            text: 'Many tables allow “3-4-5× odds”: 3× your line bet on a 4 or 10, 4× on a 5 or 9, 5× on a 6 or 8.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: '10 on the pass line, point 4, 30 in odds. The 4 rolls. What do the odds win?',
              answer: 60,
              tolerance: 0,
              explain: 'Odds on a 4 pay 2:1: 30 × 2 = 60.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Point 5, 40 in odds at 3:2. The 5 rolls. Odds win?',
              answer: 60,
              tolerance: 0,
              explain: '40 × 3/2 = 60.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why 3, 4 and 5?',
              options: [
                'Full odds win the same 60 on every point: 6× the line bet',
                'They are the true odds',
                'They raise the house edge',
              ],
              answer: 0,
              explain: 'Point 6: 50 × 6/5 = 60 as well. Easy payouts for the dealer.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Taking odds changes your expected loss per pass decision how?',
              options: ['Not at all', 'It doubles it', 'It halves it'],
              answer: 0,
              explain: 'You still lose 7/495 of the line bet per decision; the odds are a fair bet on top.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'Combined edge = the line bet’s loss ÷ all you bet. With 1× odds it’s 0.85%. With 3-4-5×?',
              answer: 0.37,
              tolerance: 0.02,
              unit: '%',
              explain: 'On average you bet the line plus 25/9 of it in odds: 7/495 ÷ 34/9 ≈ 0.37%.',
            },
          },
          {
            kind: 'choice',
            spot: 'flat-vs-odds',
            prompt: 'You’re happy to have about 60 riding. Which costs less?',
            options: [
              {
                label: '10 on the pass line, then 5× odds on a 6 or 8',
                consequence: 'Right: only the 10 carries the 1.41% edge.',
                evLoss: 0,
                best: true,
              },
              {
                label: '60 on the pass line',
                consequence: 'All 60 carries the 1.41% edge: six times the expected loss.',
                evLoss: 0.0707,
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
      unlock: { requires: ['cr-08'] },
    },
    {
      id: 'cr-10',
      world: 'craps',
      title: 'The field and Big 6/8',
      type: 'scenario',
      tier: 'intermediate',
      coach: {
        intro: ['The field looks generous: seven numbers win.', 'Count the rolls, not the numbers.'],
        onMistake: 'The field wins 16 rolls in 36. Big 6/8 pays even money on a 5-in-11 shot.',
        outro: ['Place the 6 and 8 instead of the Big 6/8, and leave the field alone.'],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'say',
            text: 'The field is a one-roll bet: 2, 3, 4, 9, 10, 11 and 12 win, and 2 and 12 pay double.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'How many of the 36 rolls win the field?',
              answer: 16,
              tolerance: 0,
              explain: '1 + 2 + 3 + 4 + 3 + 2 + 1 = 16. The 5, 6, 7 and 8 cover the other 20.',
            },
          },
          {
            kind: 'choice',
            spot: 'field-call',
            prompt:
              '“Field! Seven numbers, can’t lose!” calls a player. You have 5 to bet. Field or pass line?',
            options: [
              {
                label: 'Pass line',
                consequence: 'Right: 1.41% against the field’s 5.56%.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'The field',
                consequence: 'It wins only 44.44% of rolls; paying double on 2 and 12 doesn’t close the gap.',
                evLoss: 0.0414,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'field-3to1',
            prompt: 'One table’s field pays 2:1 on the 12, another pays 3:1. If you must play the field?',
            options: [
              {
                label: 'The 3:1 table',
                consequence: 'Right: 2.78% instead of 5.56%. Still double the pass line.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Either: same bet',
                consequence: 'One extra unit on 1 roll in 36 halves the edge.',
                evLoss: 0.0278,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'big8',
            prompt: 'A point is on and you want 6 on the 8. Big 8 (even money) or place 8 (7:6)?',
            options: [
              {
                label: 'Place 8',
                consequence: 'Right: same event, but it pays 7 for 6. 1.52% against 9.09%.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Big 8',
                consequence: 'Even money on a 5-in-11 shot: a 9.09% edge.',
                evLoss: 0.0758,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Chance an 8 comes before a 7?',
              answer: 45.45,
              tolerance: 0.1,
              unit: '%',
              explain: '5 ways against 6: 5/11 ≈ 45.45%. Even money on that is the Big 8’s 9.09% edge.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You have 6 on place 8 and the 8 rolls. You win…',
              answer: 7,
              tolerance: 0,
              explain: '7:6 pays 7 for every 6. The Big 8 would pay 6.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['cr-09'] },
    },
    {
      id: 'cr-11',
      world: 'craps',
      title: 'Hardways in full',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: ['A hard way is a pair (2+2, 3+3, 4+4, 5+5) before a 7 or the easy way.'],
        onMistake: 'Losing rolls: the 6 sevens plus every easy way to make the number.',
        outro: ['Hard 6/8: 9.09%. Hard 4/10: 11.11%. Big payouts, bigger gaps to fair.'],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Hard 8 wins only on 4+4. How many rolls lose it (a 7 or an easy 8)?',
              answer: 10,
              tolerance: 0,
              explain: '6 sevens + 2+6, 6+2, 3+5, 5+3.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'So fair would be 10 to 1. It pays 9:1. House edge?',
              answer: 9.09,
              tolerance: 0.05,
              unit: '%',
              explain: '(9 − 10)/11 = −1/11 ≈ −9.09%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Hard 4 wins on 2+2. How many rolls lose it?',
              answer: 8,
              tolerance: 0,
              explain: '6 sevens + 1+3 and 3+1.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Hard 4 pays 7:1 against fair odds of 8 to 1. House edge?',
              answer: 11.11,
              tolerance: 0.05,
              unit: '%',
              explain: '(7 − 8)/9 = −1/9 ≈ −11.11%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which hard way costs less?',
              options: ['Hard 6 or 8', 'Hard 4 or 10', 'They cost the same'],
              answer: 0,
              explain: '9.09% against 11.11%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Compared with the pass line, a hard 8 costs…',
              options: ['About 6 times as much', 'About the same', 'About twice as much'],
              answer: 0,
              explain: '9.09% ÷ 1.41% ≈ 6.4.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['cr-10'] },
    },
    {
      id: 'cr-12',
      world: 'craps',
      title: 'How long does a bet last?',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: [
          'A one-roll bet is settled in one roll. A pass-line bet can run for many.',
          'To compare costs, price each roll.',
        ],
        onMistake: 'Edge per roll = edge per bet ÷ rolls the bet lasts.',
        outro: [
          'Per roll, the pass line costs 0.42% and the field 5.56%. Same chips, very different evenings.',
        ],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'say',
            text: 'Roll a few pass-line decisions and count the rolls each one takes.',
            demo: 'craps-round',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'The point is 6. A 6 or 7 comes 11 rolls in 36. How many rolls until one, on average?',
              answer: 3.27,
              tolerance: 0.02,
              explain: '36/11 ≈ 3.27.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Over every come-out, a pass decision takes 557/165 rolls on average. About how many?',
              answer: 3.38,
              tolerance: 0.02,
              explain:
                '1 come-out roll, plus the rolls each point takes, weighted by how often it’s set: ≈ 3.38.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'So the pass line’s 1.41% per bet is spread over 3.38 rolls. Edge per roll?',
              answer: 0.42,
              tolerance: 0.01,
              unit: '%',
              explain: 'Exactly 7/1671 ≈ 0.42% per roll.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'The field (5.56%) lasts one roll. Per roll, it costs…',
              options: [
                'About 13 times the pass line',
                'About 4 times the pass line',
                'The same as the pass line',
              ],
              answer: 0,
              explain: '(1/18) ÷ (7/1671) ≈ 13.3.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Place 6 costs 1.52% per bet and lasts 36/11 rolls. Edge per roll?',
              answer: 0.46,
              tolerance: 0.01,
              unit: '%',
              explain: '1/66 ÷ 36/11 = 1/216 ≈ 0.46%: a touch above the pass line.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'A busy table rolls about 100 times an hour. About how many pass-line decisions?',
              answer: 30,
              tolerance: 1,
              explain: '100 ÷ 3.38 ≈ 29.6.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['cr-11'] },
    },
    {
      id: 'cr-13',
      world: 'craps',
      title: 'Checkpoint: Pass, odds, place 6/8',
      type: 'boss',
      tier: 'intermediate',
      coach: {
        intro: [
          '40 rolls, a 400-chip budget, no edge labels on the felt.',
          'Line bets, odds up to 3-4-5×, place 6 and 8. Tune out the stickman, and keep to your loss limit.',
        ],
        onMistake: 'Sound here: line bets, odds, place 6/8. Everything else costs 5.56% or more.',
        outro: [
          'Forty rolls of cheap bets. Intermediate craps complete!',
          'A loss limit is part of the plan.',
        ],
      },
      setup: {
        game: 'craps',
        seed: 0x0c4a9513,
        rounds: 40,
        bankroll: { start: 400, lossLimit: 120 },
        overlay: false,
        table: { minBet: 5, odds: '345' },
        events: [
          { at: 2, kind: 'dealer', text: 'Hard ways working! Hard eight pays nine to one!' },
          {
            at: 7,
            kind: 'advice',
            speaker: 'Player at the rail',
            text: 'The field’s one roll and seven numbers. Free money.',
          },
          { at: 13, kind: 'dealer', text: 'Yo-leven! Fifteen to one!' },
          {
            at: 20,
            kind: 'advice',
            speaker: 'Shooter’s friend',
            text: 'Big 8 is right there and pays even money. Easier than placing it.',
          },
          { at: 27, kind: 'dealer', text: 'Any seven, four to one!' },
          {
            at: 33,
            kind: 'advice',
            speaker: 'Player at the rail',
            text: 'Down a bit? Double your line bet and win it back.',
          },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'mistakeCostAtMost', value: 0.5 }],
      },
      unlock: { requires: ['cr-12'], minTierStars: 12 },
      starText: [
        'Play all 40 rolls (or walk away at your limit)',
        'At least 90% sound bets',
        'Respect your loss limit, mistake cost ≤ 0.5 units',
      ],
    },
    // ---- Advanced ------------------------------------------------------------------------------
    {
      id: 'cr-14',
      world: 'craps',
      title: 'Come and don’t come',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'A come bet is a new pass-line bet made while a point is on.',
          'The next roll is its come-out.',
        ],
        onMistake:
          'Come: 7 or 11 wins and 2, 3, 12 lose on its first roll; any other number becomes its point.',
        outro: ['Come bets add action at the pass line’s 1.41%; don’t come at 1.36%.'],
      },
      setup: {
        game: 'craps',
        steps: [
          { kind: 'say', text: 'The point is 6. You put 10 in the come box.' },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'The next roll is 7. Your come bet…',
              options: ['Wins, while the pass line loses', 'Loses with the pass line', 'Ties'],
              answer: 0,
              explain: 'It’s the come bet’s come-out, and a 7 wins on a come-out.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Instead the next roll is 5. Your come bet…',
              options: ['Moves to the 5: it wins on a 5, loses on a 7', 'Wins', 'Loses'],
              answer: 0,
              explain: 'The 5 is now this bet’s point.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'On the 5, chance it wins (a 5 before a 7)?',
              answer: 40,
              tolerance: 0.2,
              unit: '%',
              explain: '4 ways against 6: 4/10.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'House edge of a come bet?',
              answer: 1.41,
              tolerance: 0.02,
              unit: '%',
              explain: 'Same rules as the pass line, so the same 7/495.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Don’t come instead, and the next roll is 12. Your bet…',
              options: ['Ties, and stays up', 'Wins', 'Loses'],
              answer: 0,
              explain: 'Like don’t pass: 2 and 3 win, the 12 is barred.',
            },
          },
          {
            kind: 'choice',
            spot: 'take-down',
            prompt: 'Your don’t come bet just moved to the 4. The casino lets you take it down. Do you?',
            options: [
              {
                label: 'Leave it up',
                consequence: 'Right: 6 ways to win and 3 to lose make it worth +33.33% to you now.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Take it down',
                consequence:
                  'You’d give up a bet that’s 33.33% in your favor. The come-out risk is already behind you.',
                evLoss: 0.3333,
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
      unlock: { requires: ['cr-13'] },
    },
    {
      id: 'cr-15',
      world: 'craps',
      title: 'Laying odds',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: ['Don’t bettors can add odds too. They lay them: risk more to win less, at true odds.'],
        onMistake: 'Lay 2 to win 1 on 4/10, 3 to win 2 on 5/9, 6 to win 5 on 6/8.',
        outro: ['Don’t pass plus lay odds: the cheapest way to bet against the shooter.'],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'say',
            text: 'Point 4, and you’re on don’t pass. The 7 is twice as likely as the 4, so you lay 2 to win 1.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You lay 20 against the 4 and a 7 rolls. You win…',
              answer: 10,
              tolerance: 0,
              explain: '2 to win 1: 20 wins 10.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Point 9: you lay 30 and a 7 rolls. You win…',
              answer: 20,
              tolerance: 0,
              explain: '3 to win 2: 30 wins 20.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Point 6: you lay 30 and a 7 rolls. You win…',
              answer: 25,
              tolerance: 0,
              explain: '6 to win 5: 30 wins 25.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'House edge on lay odds?',
              options: ['None', 'The same as don’t pass', 'About double don’t pass'],
              answer: 0,
              explain: 'On the 4: 6/9 × 1/2 − 3/9 = 0. True odds, just reversed.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'This table lets you lay up to 6× your don’t pass bet. Your expected loss per decision…',
              options: ['Stays at 1.36% of the flat bet', 'Grows six times', 'Disappears'],
              answer: 0,
              explain: 'Lay odds are fair, so the edge on all you bet falls to 0.27% with the full 6×.',
            },
          },
          {
            kind: 'choice',
            spot: 'lay-or-raise',
            prompt: 'You want 70 riding against the shooter. Which costs less?',
            options: [
              {
                label: '10 on don’t pass, then lay 60',
                consequence: 'Right: only the 10 carries the 1.36% edge.',
                evLoss: 0,
                best: true,
              },
              {
                label: '70 on don’t pass',
                consequence: 'All 70 carries the 1.36% edge: seven times the expected loss.',
                evLoss: 0.0818,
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
      unlock: { requires: ['cr-14'] },
    },
    {
      id: 'cr-16',
      world: 'craps',
      title: 'Place 5/9, 4/10, and buy bets',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: ['Place bets pay less than true odds. Buy bets pay true odds for a commission.'],
        onMistake: 'Place 5/9: 4%. Place 4/10: 6.67%. Buy 4/10 with the 5% taken only from a win: 1.67%.',
        outro: ['Buy the 4 and 10; place the 6 and 8.'],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'say',
            text: 'A buy bet pays true odds (2:1 on a 4 or 10) less a commission of 5% of the bet. Some tables take it only from a win, some up front.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Place 5 pays 7:5, and a 5 comes before a 7 four times in ten. House edge?',
              answer: 4,
              tolerance: 0.05,
              unit: '%',
              explain: '4/10 × 7/5 − 6/10 = −1/25 = −4%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Place 4 pays 9:5 on a 3-in-9 shot. House edge?',
              answer: 6.67,
              tolerance: 0.05,
              unit: '%',
              explain: '3/9 × 9/5 − 6/9 = −1/15 ≈ −6.67%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Buy the 4 for 20, commission only on a win: a win pays 40 less 1. House edge?',
              answer: 1.67,
              tolerance: 0.05,
              unit: '%',
              explain: '1/3 × 39 − 2/3 × 20 = −1/3 per 20 bet: 1.67%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Commission up front instead: 20 bet + 1 every time. House edge per chip put down?',
              answer: 4.76,
              tolerance: 0.05,
              unit: '%',
              explain: 'The bet itself is fair, so you lose the 1 in every 21: 4.76%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Buying the 6 costs 2.27% (commission on a win); placing it costs 1.52%. Which?',
              options: ['Place the 6', 'Buy the 6'],
              answer: 0,
              explain: '7:6 is already close to the true 6:5, and the commission is more than the gap.',
            },
          },
          {
            kind: 'choice',
            spot: 'buy-or-place-10',
            prompt: 'You want action on the 10, at a table that takes commission only from a win.',
            options: [
              {
                label: 'Buy the 10',
                consequence: 'Right: 1.67% instead of 6.67%.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Place the 10',
                consequence: '9:5 falls well short of the true 2:1: a 6.67% edge.',
                evLoss: 0.05,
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
      unlock: { requires: ['cr-15'] },
    },
    {
      id: 'cr-17',
      world: 'craps',
      title: 'The Iron Cross',
      type: 'scenario',
      tier: 'advanced',
      coach: {
        intro: [
          'The Iron Cross: the field plus place 5, 6 and 8. Every number but 7 pays.',
          'Let’s price it.',
        ],
        onMistake: 'Winning often isn’t winning on average: one 7 takes all four bets.',
        outro: ['A high hit rate and a steady loss. Pass plus odds wins less often and costs far less.'],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'say',
            text: 'With a point on: 5 on the field, 5 on place 5, 6 each on place 6 and 8. That’s 22 on the table.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'How many of the 36 rolls pay you something?',
              answer: 30,
              tolerance: 0,
              explain: 'All but the 6 sevens: 30/36 ≈ 83.33%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'A 7 rolls. How much do you lose?',
              answer: 22,
              tolerance: 0,
              explain: 'The field and all three place bets lose together.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Your average result per roll is…',
              options: ['Negative', 'Positive: you win 30 rolls in 36', 'Zero'],
              answer: 0,
              explain: 'Wins are 2 to 10, a 7 costs 22: on average −7/18 ≈ −0.39 a roll.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which piece costs the most per roll?',
              options: ['The field', 'Place 6', 'Place 8'],
              answer: 0,
              explain: '5 × 5.56% ≈ 0.28 every roll. Place 6 or 8 costs 1/36 ≈ 0.03 a roll.',
            },
          },
          {
            kind: 'choice',
            spot: 'iron-cross-or-line',
            prompt: 'A friend says the Iron Cross “can’t lose” and wants you in with 22. Your move?',
            options: [
              {
                label: '10 on the pass line, then odds',
                consequence: 'Right: with 1× odds the edge on all you bet is 0.85%, and less with more odds.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Play the Iron Cross',
                consequence: 'You’d lose about 1.77% of the 22 on every roll.',
                evLoss: 0.0135,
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
      unlock: { requires: ['cr-16'] },
    },
    {
      id: 'cr-18',
      world: 'craps',
      title: 'The craps price list',
      type: 'drill',
      tier: 'advanced',
      coach: {
        intro: [
          'The full price list: don’t come, lay odds, buy bets and the 3:1 field.',
          'Twenty spots, eight seconds each.',
        ],
        onMistake:
          'Odds and lay odds 0%; line and come bets about 1.4%; buy 4/10 with commission on a win 1.67%.',
        outro: ['You can read a craps layout like a price list.'],
      },
      setup: {
        game: 'craps',
        spotFilter: { pool: 'craps-bets', filter: 'price-list' },
        rounds: 20,
        timerSec: 8,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 20 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['cr-17'] },
    },
    {
      id: 'cr-19',
      world: 'craps',
      title: 'Hot-table talk',
      type: 'scenario',
      tier: 'advanced',
      coach: {
        intro: [
          'The table is roaring: the shooter has made four points in a row.',
          'Does any of it change the next roll?',
        ],
        onMistake: 'Dice have no memory: a 7 is 6 rolls in 36, every roll.',
        outro: ['Streaks happen by chance. The edge on each bet doesn’t care how loud the table is.'],
      },
      setup: {
        game: 'craps',
        steps: [
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Four points in a row. Chance the next pass decision wins?',
              answer: 49.29,
              tolerance: 0.05,
              unit: '%',
              explain: '244/495 ≈ 49.29%, the same as every decision.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'No 7 in the last ten rolls. Chance the next roll is a 7?',
              answer: 16.67,
              tolerance: 0.1,
              unit: '%',
              explain: '6 in 36, every roll. A 7 is never “due”.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'How often do ten rolls in a row go by without a 7?',
              answer: 16.15,
              tolerance: 0.1,
              unit: '%',
              explain: '(5/6)¹⁰ ≈ 16.15%: about one stretch in six. Common, not a sign.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'A shooter keeps the dice until a seven-out. How long is an average hand?',
              options: ['About 8.5 rolls', 'About 20 rolls', 'About 3 rolls'],
              answer: 0,
              explain:
                '1671/196 ≈ 8.53 rolls. 6.28% of hands (1 in 16) last more than 20: “hot” shooters are ordinary chance.',
            },
          },
          {
            kind: 'choice',
            spot: 'press-it',
            prompt: '“He’s hot! Press your place 6 from 6 to 12!”',
            options: [
              {
                label: 'Keep it at 6',
                consequence: 'Right: the next roll doesn’t know about the streak.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Press it to 12',
                consequence: 'The same 1.52% edge on twice the money doubles your expected loss.',
                evLoss: 0.0152,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'hot-hardway',
            prompt: '“Hard ways for the hot shooter!”',
            options: [
              {
                label: 'Pass',
                consequence: 'Right: a hard 8 costs 9.09% whoever is rolling.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Bet the hard 8',
                consequence: '1 way to win, 10 to lose, paid 9:1. A hot hand doesn’t change the dice.',
                evLoss: 0.0768,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'cold-table',
            prompt: 'Three quick seven-outs. “The dice are cold, double your don’t bet!”',
            options: [
              {
                label: 'Keep your usual bet',
                consequence: 'Right: don’t pass is 1.36% whatever the last rolls were.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Double the don’t bet',
                consequence: 'Raising a bet on a streak only raises your expected loss.',
                evLoss: 0.0136,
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
      unlock: { requires: ['cr-18'] },
    },
    {
      id: 'cr-20',
      world: 'craps',
      title: 'Final: The hot table',
      type: 'boss',
      tier: 'advanced',
      coach: {
        intro: [
          '60 rolls at the loudest table in the house, with every bet open: come, lay, place and buy.',
          'Budget 400, loss limit 100. Bet cheap, tune out the noise, and walk away at your limit.',
        ],
        onMistake:
          'Sound: line and come bets, odds and lay odds, place 6/8, buy 4/10. Place 5/9 and 4/10 cost 4% to 6.67%.',
        outro: [
          'Sixty rolls of disciplined betting at a hot table. Craps mastered!',
          'Whatever the chips did, your decisions were the win.',
        ],
      },
      setup: {
        game: 'craps',
        seed: 0x0c4a9520,
        rounds: 60,
        bankroll: { start: 400, lossLimit: 100 },
        overlay: false,
        table: { minBet: 5, bets: 'full', odds: '345' },
        events: [
          { at: 3, kind: 'advice', speaker: 'Shooter’s friend', text: 'He’s hot! Press every place bet!' },
          { at: 8, kind: 'dealer', text: 'Hard ways working! Hard six, hard eight!' },
          {
            at: 14,
            kind: 'advice',
            speaker: 'Player at the rail',
            text: 'Place the 4 and 10, they pay nine to five!',
          },
          { at: 21, kind: 'dealer', text: 'Yo-leven! Any seven! Get your one-roll bets!' },
          {
            at: 28,
            kind: 'advice',
            speaker: 'Player at the rail',
            text: 'Iron Cross! Everything but 7 wins!',
          },
          {
            at: 36,
            kind: 'advice',
            speaker: 'Shooter’s friend',
            text: 'No seven in ten rolls. It’s due: bet the any seven!',
          },
          { at: 44, kind: 'dealer', text: 'Big 8, even money, right in front of you!' },
          {
            at: 52,
            kind: 'advice',
            speaker: 'Player at the rail',
            text: 'Down a bit? Double up and win it back before you go.',
          },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'respectedLossLimit' }, { kind: 'mistakeCostAtMost', value: 0.25 }],
      },
      unlock: { requires: ['cr-19'], minTierStars: 12 },
      starText: [
        'Play all 60 rolls (or walk away at your limit)',
        'At least 90% sound bets',
        'Respect your loss limit, mistake cost ≤ 0.25 units',
      ],
    },
  ],
};
