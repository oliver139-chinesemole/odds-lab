/** Probability Basics lessons, as data. Numbers in the text are derived in each lesson's "Show the math". */
import type { LessonDef } from '../features/lessons/types';

export const BASICS_LESSONS: LessonDef[] = [
  {
    id: 'basics-probability',
    title: 'What probability is',
    summary: 'A number from 0 to 1 that describes how often something happens in the long run.',
    demo: 'coin-flip',
    body: String.raw`
A [[probability|probability]] is a number between 0 and 1 that says how likely something is. 0 means it never happens and 1 means it always happens. We often write it as a percentage: 0.25 is 25%.

When every outcome is equally likely, probability is a count: **favorable outcomes ÷ possible outcomes**. A die has 6 equally likely faces, so the chance of rolling a 4 is $\tfrac{1}{6} \approx 16.67\%$.

Probability also describes the **long run**. Flip a fair coin 10 times and you might easily get 7 heads. Flip it 10,000 times and the share of heads will almost always land very close to 50%. Try it above: the line wobbles a lot at first, then settles.

Odds Lab shows probabilities three ways: as a percentage (25%), as "1 in N" (1 in 4), and as [[odds|odds against]] (3 : 1). You can pick your favorite in Settings.
`,
    derivation: {
      steps: [
        {
          tex: String.raw`P(\text{event}) = \frac{\text{favorable outcomes}}{\text{possible outcomes}}`,
          note: 'Only when every outcome is equally likely.',
        },
        { tex: String.raw`P(\text{roll a } 4) = \frac{1}{6} \approx 0.1667 = 16.67\%` },
        { tex: String.raw`\text{odds against} = \frac{1-p}{p} = \frac{5/6}{1/6} = 5 : 1` },
      ],
    },
    quiz: [
      {
        kind: 'choice',
        prompt: 'A fair die is rolled. What is the chance of an even number?',
        options: ['1/6', '1/3', '1/2', '2/3'],
        answer: 2,
        explain: 'Three of the six faces (2, 4, 6) are even: 3/6 = 1/2.',
      },
      {
        kind: 'numeric',
        prompt: 'What is the probability of drawing a heart from a full 52-card deck?',
        answer: 25,
        tolerance: 0.1,
        unit: '%',
        explain: '13 hearts out of 52 cards: 13/52 = 1/4 = 25%.',
      },
      {
        kind: 'choice',
        prompt: 'You flip a fair coin 10 times and get 7 heads. What does that tell you?',
        options: [
          'The coin is probably unfair',
          'Short runs vary a lot; 7 or more heads happens about 17% of the time with a fair coin',
          'The next flip is more likely to be tails',
          'Heads is now more likely',
        ],
        answer: 1,
        explain:
          'With a fair coin, P(7 or more heads in 10) = 176/1024 ≈ 17.2%. That is common, not suspicious.',
      },
    ],
  },
  {
    id: 'basics-independence',
    title: 'Independent vs dependent events',
    summary: 'Wheels and dice have no memory. Cards drawn from a shoe do.',
    demo: 'draw-cards',
    body: String.raw`
Two events are [[independent|independent]] when one doesn't change the chances of the other. Roulette spins, coin flips and dice rolls are independent: the wheel has no memory. For independent events, multiply: $P(A \text{ and } B) = P(A) \times P(B)$.

Events are [[dependent|dependent]] when earlier results change later chances. Drawing cards **without putting them back** is the classic example. Every card removed changes what's left.

What's the chance that your first two cards from one deck are both aces? The first is an ace with probability $\tfrac{4}{52}$. If it was, only 3 aces remain among 51 cards, so the second is an ace with probability $\tfrac{3}{51}$. Together: $\tfrac{4}{52} \times \tfrac{3}{51} = \tfrac{1}{221} \approx 0.452\%$. That's exactly the chance of being dealt pocket aces in Texas Hold'em.

This is why card games played from a shoe (blackjack, baccarat) are dependent within the shoe, and why card counting is even possible in blackjack. Roulette and dice are independent, so no record of past results can help.
`,
    derivation: {
      steps: [
        {
          tex: String.raw`P(A \cap B) = P(A)\,P(B \mid A)`,
          note: 'General rule. For independent events, P(B | A) = P(B).',
        },
        {
          tex: String.raw`P(\text{two aces}) = \frac{4}{52}\cdot\frac{3}{51} = \frac{12}{2652} = \frac{1}{221} \approx 0.452\%`,
        },
      ],
    },
    quiz: [
      {
        kind: 'choice',
        prompt: 'Which pair of events is independent?',
        options: [
          'Two spins of a roulette wheel',
          'Drawing two cards from one deck without replacing the first',
          'Your two hole cards in poker',
          'Two cards from the same blackjack shoe',
        ],
        answer: 0,
        explain:
          'The wheel has no memory. The other three remove cards, so earlier results change later chances.',
      },
      {
        kind: 'numeric',
        prompt: 'What is the probability that your first two cards from a single deck are both aces?',
        answer: 0.452,
        tolerance: 0.01,
        unit: '%',
        explain: '4/52 × 3/51 = 1/221 ≈ 0.452%.',
      },
      {
        kind: 'choice',
        prompt:
          'Ten cards have been removed from a deck, none of them aces. The chance the next card is an ace is…',
        options: ['4/52, same as always', '4/42, a little higher', '3/42', 'Impossible to say'],
        answer: 1,
        explain: 'All 4 aces remain among the 42 cards left: 4/42 ≈ 9.5%, up from 4/52 ≈ 7.7%.',
      },
    ],
  },
  {
    id: 'basics-combinations',
    title: 'Counting combinations',
    summary: 'How to count poker hands, and why there are 2,598,960 of them.',
    demo: 'combinations',
    body: String.raw`
Many card questions come down to counting. When **order doesn't matter** (a poker hand is the same hand however the cards arrive), we count [[combination|combinations]]:

$C(n,k) = \dfrac{n!}{k!\,(n-k)!}$

How many different five-card poker hands are there? $C(52,5) = 2{,}598{,}960$. How many two-card starting hands in Texas Hold'em? $C(52,2) = 1{,}326$.

Then a probability is just (ways to get what you want) ÷ (all possible ways). Four of a kind: choose the rank (13 ways), take all four cards of it (1 way), and add any one of the other 48 cards. That's $13 \times 48 = 624$ hands, so $P = 624 / 2{,}598{,}960 \approx 0.0240\%$, or 1 in 4,165.
`,
    derivation: {
      steps: [
        {
          tex: String.raw`C(52,5) = \frac{52\cdot51\cdot50\cdot49\cdot48}{5\cdot4\cdot3\cdot2\cdot1} = \frac{311{,}875{,}200}{120} = 2{,}598{,}960`,
          note: 'Divide by 5! because the 120 orderings of the same five cards are one hand.',
        },
        {
          tex: String.raw`P(\text{four of a kind}) = \frac{13\cdot C(4,4)\cdot 48}{C(52,5)} = \frac{624}{2{,}598{,}960} = \frac{1}{4{,}165}`,
        },
      ],
    },
    quiz: [
      {
        kind: 'numeric',
        prompt: 'How many ways can you choose 2 items from 5? (C(5,2))',
        answer: 10,
        tolerance: 0,
        explain: '5!/(2!·3!) = 120/(2·6) = 10.',
      },
      {
        kind: 'numeric',
        prompt: 'How many different 2-card hands can be dealt from a 52-card deck?',
        answer: 1326,
        tolerance: 0,
        explain: 'C(52,2) = 52·51/2 = 1,326.',
      },
      {
        kind: 'choice',
        prompt: 'Why divide by k! when counting poker hands?',
        options: [
          "The order the cards arrive in doesn't change the hand",
          'There are k suits',
          'To account for jokers',
          'To convert to a percentage',
        ],
        answer: 0,
        explain: 'Each set of k cards can arrive in k! different orders, all of which are the same hand.',
      },
    ],
  },
  {
    id: 'basics-ev',
    title: 'Expected value',
    summary: 'The average result per bet if you could repeat it forever.',
    demo: 'ev-builder',
    body: String.raw`
[[ev|Expected value]] (EV) is the average result of a bet if you could repeat the exact same bet forever. To compute it, multiply each possible result by its probability and add them up:

$EV = \sum p_i \, x_i$

Take a single-number bet on a European roulette wheel (37 pockets). It pays 35 to 1. You win 35 units with probability $\tfrac{1}{37}$ and lose 1 unit with probability $\tfrac{36}{37}$:

$EV = 35 \cdot \tfrac{1}{37} - 1 \cdot \tfrac{36}{37} = -\tfrac{1}{37} \approx -0.027$ units per bet.

A negative EV is an average **loss** per bet. Any single bet still wins or loses; EV tells you what happens on average over many bets. In practice mode, every decision you make is graded by how much EV it gives up compared with the best choice.
`,
    derivation: {
      steps: [
        { tex: String.raw`EV = \sum_i p_i\,x_i` },
        {
          tex: String.raw`EV_{\text{single number}} = 35\cdot\frac{1}{37} + (-1)\cdot\frac{36}{37} = \frac{35-36}{37} = -\frac{1}{37} \approx -0.0270`,
        },
      ],
    },
    quiz: [
      {
        kind: 'numeric',
        prompt:
          'A bet wins +2 units with probability 1/2 and loses 1 unit otherwise. What is its EV per bet?',
        answer: 0.5,
        tolerance: 0.01,
        unit: 'units',
        explain: '2 × ½ − 1 × ½ = +0.5 units. (You will not find a bet like this in a casino.)',
      },
      {
        kind: 'numeric',
        prompt: 'American roulette (38 pockets): a single number pays 35 to 1. EV per unit bet? (e.g. −0.05)',
        answer: -0.0526,
        tolerance: 0.001,
        unit: 'units',
        explain: '35 × 1/38 − 1 × 37/38 = −2/38 ≈ −0.0526.',
      },
      {
        kind: 'choice',
        prompt: 'An EV of −0.01 per unit means…',
        options: [
          'You lose exactly 1% of every bet',
          'On average you lose about 1 cent per dollar bet, over many bets',
          'You win 99% of the time',
          'You are certain to be behind after 100 bets',
        ],
        answer: 1,
        explain: 'EV is a long-run average. Individual bets win or lose whole amounts.',
      },
    ],
  },
  {
    id: 'basics-house-edge',
    title: 'The house edge',
    summary: "The casino's average profit per bet, and how to turn it into an expected loss.",
    demo: 'house-edge',
    body: String.raw`
The [[house-edge|house edge]] is the casino's average profit on a bet, as a share of the bet. It's simply the bet's EV with the sign flipped. A 1% house edge means you lose \$1 per \$100 wagered on average.

**Expected loss = bet size × number of bets × house edge.** Betting \$10 on the baccarat Banker bet (house edge about 1.06%) 100 times an hour gives an expected loss of about $10 \times 100 \times 0.010579 \approx \$10.58$ per hour. That's the real price of the entertainment.

Bet choice matters. In baccarat, Banker costs about 1.06% while Tie costs about 14.4%. In blackjack your decisions change the edge. But in every **house-banked** game, perfect play only *reduces* the edge; it never removes it.
`,
    derivation: {
      steps: [
        { tex: String.raw`\text{house edge} = -EV \text{ per unit bet}` },
        { tex: String.raw`E[\text{loss}] = \text{bet} \times N \times \text{edge}` },
        { tex: String.raw`10 \times 100 \times 0.010579 \approx 10.58` },
      ],
    },
    quiz: [
      {
        kind: 'numeric',
        prompt: String.raw`You make 200 bets of \$5 on red in European roulette (house edge 2.70%). What is your expected loss in dollars?`,
        answer: 27,
        tolerance: 0.5,
        unit: '$',
        explain: '200 × 5 × 0.027 ≈ $27.03.',
      },
      {
        kind: 'choice',
        prompt: 'Which baccarat bet has the lowest house edge?',
        options: ['Banker', 'Player', 'Tie', 'Player Pair'],
        answer: 0,
        explain: 'Banker ≈ 1.06%, Player ≈ 1.24%, Tie ≈ 14.36%, Pair ≈ 10.36% (8 decks).',
      },
      {
        kind: 'choice',
        prompt: 'In a house-banked game, perfect play…',
        options: [
          'Removes the house edge',
          "Reduces the house edge but can't remove it",
          'Makes you a long-run winner',
          'Has no effect at all',
        ],
        answer: 1,
        explain: 'Good decisions lower the cost of playing. The house still has the edge.',
      },
    ],
  },
  {
    id: 'basics-variance',
    title: 'Variance and swings',
    summary: 'Same average, very different rides.',
    demo: 'variance',
    body: String.raw`
Two bets can have exactly the same EV but feel completely different. On a European wheel, a bet on **red** wins or loses 1 unit almost every spin. A bet on a **single number** usually loses 1 but occasionally wins 35. Both have EV $-\tfrac{1}{37}$.

[[variance|Variance]] (and its square root, the standard deviation, SD) measures how far results swing from the average. Red has an SD of about 1 unit per spin; a single number about 5.84.

Over a session of $n$ bets, the expected loss grows like $n$ but the typical swing grows like $\sqrt{n}$. That's why a short session is mostly luck, while a long one is mostly the house edge. Higher variance means more big wins **and** more big losses, with the same average.
`,
    derivation: {
      steps: [
        { tex: String.raw`\mathrm{Var}(X) = E[X^2] - (E[X])^2` },
        {
          tex: String.raw`\text{Single number: } E[X^2] = \frac{35^2\cdot 1 + 1^2 \cdot 36}{37} = \frac{1261}{37} \approx 34.08,\quad SD \approx \sqrt{34.08} \approx 5.84`,
        },
        { tex: String.raw`\text{Red: } E[X^2] = 1,\quad SD = \sqrt{1 - (1/37)^2} \approx 1.00` },
        { tex: String.raw`\text{After } n \text{ bets: mean} = n\,EV,\quad SD = \sqrt{n}\,\sigma` },
      ],
    },
    quiz: [
      {
        kind: 'choice',
        prompt: 'On a European wheel, bets on red and on a single number have…',
        options: [
          'the same EV but different variance',
          'different EV but the same variance',
          'the same EV and the same variance',
          'a better EV for the single number',
        ],
        answer: 0,
        explain: 'Both are −1/37 per unit. The single number swings far more.',
      },
      {
        kind: 'choice',
        prompt: 'Over a short session, results are mostly decided by…',
        options: ['variance (luck)', 'the house edge', 'your betting system', 'the time of day'],
        answer: 0,
        explain: 'In a short session the swings (∝ √n) are much bigger than the expected loss (∝ n).',
      },
      {
        kind: 'choice',
        prompt:
          'If you make 4 times as many bets, the expected loss grows ___ and the typical swing grows ___.',
        options: ['×4, ×2', '×2, ×4', '×4, ×4', '×2, ×2'],
        answer: 0,
        explain:
          'Expected loss is proportional to n; the standard deviation is proportional to √n, and √4 = 2.',
      },
    ],
  },
  {
    id: 'basics-lln',
    title: 'The law of large numbers',
    summary: 'Averages settle down. Totals do not "even out".',
    demo: 'lln-dice',
    body: String.raw`
The [[law-of-large-numbers|law of large numbers]] says that the **average** of many independent trials gets closer and closer to the expected value. Roll a die enough times and the average gets very close to 3.5.

This is why casinos can plan their profits: they handle so many bets that their average result per bet ends up very close to the house edge.

Watch out for a common misreading. The law is about **averages, not totals**. It does not say a losing streak will be "paid back". Early luck doesn't get cancelled out; it gets *diluted* by many more results. The gap between your actual total and the expected total typically keeps growing (like $\sqrt{n}$) even as the average converges.
`,
    derivation: {
      steps: [
        { tex: String.raw`E[\text{die}] = \frac{1+2+3+4+5+6}{6} = 3.5` },
        {
          tex: String.raw`\bar X_n = \frac{1}{n}\sum_{i=1}^n X_i \;\longrightarrow\; E[X] \quad\text{as } n\to\infty`,
        },
        {
          tex: String.raw`SD\Big(\sum X_i\Big) = \sigma\sqrt{n}, \qquad SD(\bar X_n) = \frac{\sigma}{\sqrt n}`,
          note: 'The total wanders more as n grows; the average wanders less.',
        },
      ],
    },
    quiz: [
      {
        kind: 'numeric',
        prompt: 'What is the expected value of one roll of a fair six-sided die?',
        answer: 3.5,
        tolerance: 0.01,
        explain: '(1+2+3+4+5+6)/6 = 21/6 = 3.5.',
      },
      {
        kind: 'choice',
        prompt: 'After 20 rolls your average is 4.2. The law of large numbers says…',
        options: [
          'Future rolls will come in low to balance it out',
          'Future rolls are still fair; the early excess gets diluted by many more rolls',
          'The die is broken',
          'The average will stay near 4.2',
        ],
        answer: 1,
        explain: 'The die has no memory. The average converges because new rolls swamp the old ones.',
      },
      {
        kind: 'choice',
        prompt: 'Why can a casino count on its profits?',
        options: [
          'It makes so many bets that its average result per bet is very close to the house edge',
          'Dealers are trained to win',
          'Players always play badly',
          'Slot machines learn',
        ],
        answer: 0,
        explain: 'With millions of bets, luck averages out for the house.',
      },
    ],
  },
  {
    id: 'basics-gamblers-fallacy',
    title: "The gambler's fallacy",
    summary: 'Nothing is ever "due".',
    demo: 'gamblers-fallacy',
    body: String.raw`
The [[gamblers-fallacy|gambler's fallacy]] is the belief that an outcome is "due" because it hasn't happened in a while. After 10 reds in a row on a European wheel, the chance of black on the next spin is still exactly $\tfrac{18}{37} \approx 48.65\%$. The wheel has no memory.

Streaks are normal. In a few hundred spins, a run of six or more of the same color is very likely somewhere. The simulation above finds every red streak in millions of spins and records what came next. The share of blacks sits right at 18/37.

Many casinos display the last results on a scoreboard. That information doesn't change the probabilities of independent events, so it can't help you choose a bet.
`,
    derivation: {
      steps: [
        {
          tex: String.raw`P(\text{black} \mid \text{10 reds}) = \frac{P(\text{10 reds then black})}{P(\text{10 reds})} = \frac{(18/37)^{10}\cdot(18/37)}{(18/37)^{10}} = \frac{18}{37}`,
        },
        {
          tex: String.raw`P(\text{10 reds in a row}) = (18/37)^{10} \approx 0.0743\%`,
          note: 'Rare before it starts, but once 10 reds have happened, they are history.',
        },
      ],
    },
    quiz: [
      {
        kind: 'numeric',
        prompt: 'European roulette: after 10 reds in a row, what is the chance the next spin is black?',
        answer: 48.65,
        tolerance: 0.05,
        unit: '%',
        explain: 'Still 18/37 ≈ 48.65%. Spins are independent.',
      },
      {
        kind: 'choice',
        prompt: 'Which statement is true?',
        options: [
          'Red is due after a long black streak',
          "Each spin is independent; past results don't change the odds",
          'Betting more after losses improves your edge',
          'A long streak proves the wheel is biased',
        ],
        answer: 1,
        explain: 'Independent events have no memory.',
      },
      {
        kind: 'choice',
        prompt: 'In 200 spins of a fair European wheel, a run of 6 or more of the same color…',
        options: [
          'is very likely to happen somewhere',
          'almost never happens',
          'means the wheel is rigged',
          'can only happen once',
        ],
        answer: 0,
        explain:
          'Simulation shows it happens in the large majority of 200-spin sessions. Streaks are normal.',
      },
    ],
  },
];

export const BASICS_BY_ID = Object.fromEntries(BASICS_LESSONS.map((l) => [l.id, l]));
