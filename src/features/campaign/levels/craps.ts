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
  ],
};
