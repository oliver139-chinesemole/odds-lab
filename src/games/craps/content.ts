/** Craps lessons, as data. */
import type { LessonDef } from '../../features/lessons/types';

export const CRAPS_LEARN: LessonDef[] = [
  {
    id: 'craps-dice',
    title: 'Dice odds',
    summary: '36 equally likely rolls; 7 is the most common sum.',
    demo: 'dice-grid',
    body: String.raw`
Two dice give 36 equally likely results. Every sum's chance is its number of ways ÷ 36: a 7 can be made 6 ways ($\tfrac{6}{36} \approx 16.67\%$), a 2 or 12 only one way each.

Everything in craps comes from this grid. The table's numbers (4, 5, 6, 8, 9, 10) matter because of how often each one shows up **compared with a 7**.
`,
    quiz: [
      { kind: 'numeric', prompt: 'P(sum = 7)?', answer: 16.67, tolerance: 0.1, unit: '%', explain: '6/36.' },
      { kind: 'numeric', prompt: 'P(sum = 6)?', answer: 13.89, tolerance: 0.1, unit: '%', explain: '5/36.' },
      {
        kind: 'choice',
        prompt: 'Which is more likely: a 6 or a 4?',
        options: ['6 (5 ways)', '4 (3 ways)', 'Equal'],
        answer: 0,
        explain: '5 ways vs 3 ways.',
      },
    ],
  },
  {
    id: 'craps-pass',
    title: 'The pass line',
    summary: 'Come-out roll, then the point.',
    demo: 'craps-round',
    body: String.raw`
1. **Come-out roll.** A 7 or 11 wins for the pass line right away; 2, 3 or 12 ("craps") loses. Any other number (4, 5, 6, 8, 9, 10) becomes the [[point|point]].
2. **Point phase.** The shooter keeps rolling. Rolling the point again wins; rolling a 7 first loses ("seven out").

Add up every way to win and the pass line wins $\tfrac{244}{495} \approx 49.29\%$ of the time, for a house edge of $\tfrac{7}{495} \approx 1.41\%$, one of the lowest in the casino.

**Don't pass** is roughly the mirror image, except a 12 on the come-out is a push instead of a win. That one change gives it a house edge of $\tfrac{3}{220} \approx 1.36\%$.
`,
    derivation: {
      steps: [
        {
          tex: String.raw`P(\text{point } p \text{ before } 7) = \frac{\text{ways}(p)}{\text{ways}(p) + 6}`,
          note: 'Only rolls of p or 7 matter once the point is set.',
        },
        {
          tex: String.raw`P(\text{win}) = \tfrac{8}{36} + \sum_{p} P(p)\,\frac{\text{ways}(p)}{\text{ways}(p)+6} = \tfrac{244}{495}`,
        },
        { tex: String.raw`\text{edge} = 1 - 2\cdot\tfrac{244}{495} = \tfrac{7}{495} \approx 1.414\%` },
      ],
    },
    quiz: [
      {
        kind: 'choice',
        prompt: 'Come-out roll is 11. Pass line…',
        options: ['Wins', 'Loses', 'Point is set'],
        answer: 0,
        explain: '7 or 11 wins on the come-out.',
      },
      {
        kind: 'choice',
        prompt: 'Point is 6. Next roll is 7. Pass line…',
        options: ['Loses', 'Wins', 'Nothing happens'],
        answer: 0,
        explain: 'Seven before the point loses.',
      },
      {
        kind: 'numeric',
        prompt: 'Point is 4. Chance to make it before a 7?',
        answer: 33.33,
        tolerance: 0.2,
        unit: '%',
        explain: '3 ways vs 6 ways: 3/9 = 1/3.',
      },
    ],
  },
];

export const CRAPS_STRATEGY: LessonDef[] = [
  {
    id: 'craps-odds',
    title: 'The free odds bet',
    summary: 'The only bet in the casino with zero house edge.',
    demo: 'craps-bets',
    body: String.raw`
Once a point is set, you can put extra chips **behind** your pass-line bet: the [[odds-bet|odds bet]]. It pays **true odds**: 2 to 1 on 4 or 10, 3 to 2 on 5 or 9, 6 to 5 on 6 or 8. Because the payout exactly matches the chance, its house edge is exactly **0%**.

So the lowest-cost way to play craps is a pass-line (or don't-pass) bet plus odds. Odds don't make the game positive EV: the pass line still carries its 1.41%, but the odds dilute it across more money wagered.

At the other end of the table, **proposition bets** (any 7, hard ways, yo, any craps) have house edges from about 9% to 17%. They're loud and fun, and they're the most expensive bets in the game.
`,
    derivation: {
      steps: [
        { tex: String.raw`EV(\text{odds on }4) = \tfrac{3}{9}\cdot 2 - \tfrac{6}{9}\cdot 1 = 0` },
        {
          tex: String.raw`EV(\text{any }7) = \tfrac{6}{36}\cdot 4 - \tfrac{30}{36} = -\tfrac{1}{6} \approx -16.7\%`,
        },
      ],
    },
    quiz: [
      {
        kind: 'choice',
        prompt: 'Which bet has a 0% house edge?',
        options: ['The odds bet behind the line', 'Any seven', 'The field', 'Hard 8'],
        answer: 0,
        explain: 'It pays true odds.',
      },
      {
        kind: 'numeric',
        prompt: 'Odds bet on the 6 pays 6 to 5. You bet 10 and win. How much do you win?',
        answer: 12,
        tolerance: 0,
        explain: '10 × 6/5 = 12.',
      },
      {
        kind: 'choice',
        prompt: 'Which is the most expensive bet?',
        options: ['Any seven (≈16.7%)', 'Place 6 (≈1.5%)', 'Pass line (≈1.4%)', 'Odds (0%)'],
        answer: 0,
        explain: 'One-roll bets on 7 pay 4:1 but should pay 5:1.',
      },
    ],
  },
];
