/** Roulette lessons, as data. */
import type { LessonDef } from '../../features/lessons/types';

export const ROULETTE_LEARN: LessonDef[] = [
  {
    id: 'roulette-rules',
    title: 'Bets and payouts',
    summary: 'Every bet pays as if the zero weren’t there. That gap is the house edge.',
    demo: 'roulette-bets',
    body: String.raw`
A **European** wheel has 37 pockets: 1–36 plus a single green 0. An **American** wheel adds a second green pocket, 00, for 38.

You can bet on single numbers or groups of numbers. **Inside bets** cover 1 to 6 neighboring numbers and pay more; **outside bets** cover 12 or 18 numbers and pay less.

Every payout is set as if the wheel had only 36 pockets: a single number pays 35 to 1, so 36 back for 1. Because the green pocket(s) make the true odds slightly worse, every bet loses a little on average: $\tfrac{1}{37} \approx 2.70\%$ on a European wheel and $\tfrac{2}{38} \approx 5.26\%$ on an American wheel.

The one exception is the American **five-number bet** (0, 00, 1, 2, 3), which pays 6 to 1 and costs $\tfrac{3}{38} \approx 7.89\%$, the worst bet on the table.
`,
    derivation: {
      steps: [
        {
          tex: String.raw`EV = (\text{pays} + 1)\cdot\frac{k}{N} - 1`,
          note: 'k = numbers covered, N = 37 or 38 pockets.',
        },
        { tex: String.raw`\text{Straight up, European: } 36\cdot\tfrac{1}{37} - 1 = -\tfrac{1}{37}` },
        { tex: String.raw`\text{Five-number, American: } 7\cdot\tfrac{5}{38} - 1 = -\tfrac{3}{38}` },
      ],
    },
    quiz: [
      {
        kind: 'numeric',
        prompt: 'A straight-up bet of 10 wins. How much do you win (not counting your 10 back)?',
        answer: 350,
        tolerance: 0,
        explain: '35 to 1: 10 × 35 = 350.',
      },
      {
        kind: 'choice',
        prompt: 'On a European wheel, which bet has the lowest house edge?',
        options: ['They are all the same (2.70%)', 'Red', 'A single number', 'A dozen'],
        answer: 0,
        explain: 'Every European bet is −1/37.',
      },
      {
        kind: 'choice',
        prompt: 'Which bet should you avoid on an American wheel?',
        options: ['The five-number bet (0-00-1-2-3)', 'Red', 'A column', 'A corner'],
        answer: 0,
        explain: '7.89% vs 5.26% for everything else.',
      },
    ],
  },
];

export const ROULETTE_STRATEGY: LessonDef[] = [
  {
    id: 'roulette-wheels',
    title: 'European vs American',
    summary: 'The only real decision: which wheel.',
    body: String.raw`
On a given wheel, the bet you choose changes how much your results swing, not how much you lose on average. The only choice that changes the average is **the wheel itself**.

An American wheel's house edge (5.26%) is almost twice the European wheel's (2.70%). If you bet 10 per spin for 100 spins, that's an expected loss of about \$27 on a European wheel versus \$53 on an American one.

Some European casinos also use "la partage" or "en prison" rules that return half of even-money bets when 0 hits, cutting the edge on those bets further. If a table offers it, the sign will say so.
`,
    quiz: [
      {
        kind: 'numeric',
        prompt: 'Expected loss on 100 spins of 10 on red, American wheel?',
        answer: 52.6,
        tolerance: 0.5,
        unit: '$',
        explain: '100 × 10 × 2/38 ≈ $52.63.',
      },
      {
        kind: 'choice',
        prompt: 'You can choose between a European and an American wheel. Which?',
        options: ['European', 'American', 'It makes no difference'],
        answer: 0,
        explain: '2.70% vs 5.26%.',
      },
      {
        kind: 'choice',
        prompt: 'On one wheel, betting red instead of a single number changes…',
        options: ['How much results swing, not the average loss', 'The average loss', 'Nothing at all'],
        answer: 0,
        explain: 'Same EV, different variance.',
      },
    ],
  },
  {
    id: 'roulette-systems',
    title: 'Betting systems, tested',
    summary: 'Martingale, Fibonacci and D’Alembert change the shape of results, never the average.',
    demo: 'roulette-systems',
    body: String.raw`
Betting systems change **how much** you bet based on past results. The most famous is the [[martingale|Martingale]]: double after every loss, so the first win recovers everything plus one unit.

Run the simulation above. You'll see the same pattern every time:
- **Most sessions end slightly ahead.** That's what makes systems feel like they work.
- **A few sessions lose a lot**, when a losing streak runs into the table maximum or your bankroll.
- **The average loss per unit wagered stays at the house edge.** Every bet has the same negative EV, and adding up negative-EV bets gives a negative EV, however they're sized.

Spins are independent, so no pattern of past results can change the next spin.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'What does the Martingale change?',
        options: [
          'The shape of results: many small wins, rare big losses',
          'The house edge',
          'The chance of red',
        ],
        answer: 0,
        explain: 'The average stays at the edge.',
      },
      {
        kind: 'choice',
        prompt: 'Why does the Martingale eventually fail?',
        options: [
          'A long losing streak hits the table limit or your bankroll',
          'Casinos rig the wheel against it',
          'It never fails',
        ],
        answer: 0,
        explain: 'Bets double quickly: 10 losses in a row need 1,024 units.',
      },
      {
        kind: 'numeric',
        prompt: 'Martingale with a 1-unit base bet: after 6 straight losses, how big is the next bet?',
        answer: 64,
        tolerance: 0,
        unit: 'units',
        explain: '2⁶ = 64 units, to win back 63 lost units plus 1.',
      },
    ],
  },
  {
    id: 'roulette-fallacy',
    title: 'Hot numbers and due colors',
    summary: 'The wheel has no memory.',
    demo: 'gamblers-fallacy',
    body: String.raw`
Casino boards show the last results and highlight "hot" and "cold" numbers. After 10 reds in a row on a European wheel, the chance of black on the next spin is still $\tfrac{18}{37} \approx 48.65\%$. The simulation above checks it with millions of spins.

Streaks are normal in random sequences. Unless a wheel is physically defective (and casinos maintain and rotate them), past spins say nothing about the next one.
`,
    quiz: [
      {
        kind: 'numeric',
        prompt: 'European wheel, 10 reds in a row. P(black next)?',
        answer: 48.65,
        tolerance: 0.05,
        unit: '%',
        explain: '18/37.',
      },
      {
        kind: 'choice',
        prompt: 'Number 17 hasn’t hit in 200 spins. P(17 next spin) on a European wheel?',
        options: ['1/37, as always', 'Higher: it’s due', 'Lower: it’s cold'],
        answer: 0,
        explain: 'Independent spins.',
      },
      {
        kind: 'choice',
        prompt: 'What does the "hot numbers" board tell you?',
        options: ['Nothing about future spins', 'Which numbers will hit next', 'Which numbers to avoid'],
        answer: 0,
        explain: 'It’s history, not prediction.',
      },
    ],
  },
];
