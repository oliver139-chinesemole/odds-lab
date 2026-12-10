/** Texas Hold'em lessons, as data. */
import type { LessonDef } from '../../features/lessons/types';

export const POKER_LEARN: LessonDef[] = [
  {
    id: 'poker-rankings',
    title: 'Hand rankings',
    summary: 'Ten categories, from royal flush down to high card, and how rare each one is.',
    demo: 'poker-rankings',
    body: String.raw`
A poker hand is the best **five cards** you can make. Hands are ranked by category, and rarer categories beat more common ones. Within a category, higher ranks win, then the unpaired [[kicker|kickers]].

The counts come from counting combinations: there are $\binom{52}{5} = 2{,}598{,}960$ five-card hands. Open "Show the math" on any row to see its formula. Odds Lab also checks every count by evaluating all 2,598,960 hands one by one.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'Which hand is rarer?',
        options: ['Flush', 'Straight'],
        answer: 0,
        explain: '5,108 flushes vs 10,200 straights.',
      },
      {
        kind: 'choice',
        prompt: 'You hold A♥K♦ and the board is Q♣J♠T♥2♦3♣. What do you have?',
        options: ['Straight, ace high', 'High card ace', 'Royal flush', 'Two pair'],
        answer: 0,
        explain: 'A-K-Q-J-T in mixed suits: a straight.',
      },
      {
        kind: 'choice',
        prompt:
          'Both players have a pair of aces on the board A♠A♦9♣7♥2♠. You hold K♣3♦, they hold Q♥J♥. Who wins?',
        options: ['You: king kicker', 'They do: two high cards', 'Split pot'],
        answer: 0,
        explain: 'Best five: A A K 9 7 vs A A Q 9 7. Your king kicker wins.',
      },
    ],
  },
  {
    id: 'poker-howto',
    title: "How a hand of Hold'em works",
    summary: 'Blinds, four betting rounds, and the showdown.',
    demo: 'poker-guided-hand',
    body: String.raw`
1. Two players post forced bets, the [[blinds|blinds]] (small and big), so there's something to play for.
2. Everyone gets two private **hole cards**. The first betting round (**preflop**) starts left of the big blind.
3. Three shared cards are dealt face up (the **flop**), then betting; one more (the **turn**), then betting; one more (the **river**), then a final round.
4. If more than one player is left, there's a **showdown**: the best five-card hand from your two cards plus the five on the board wins.

On your turn you can **fold** (give up), **check** (pass, if no one has bet), **call** (match the current bet), **bet** or **raise** (increase it). In no-limit, any raise must be at least the size of the previous bet or raise, and you can always go **all-in**.

Acting later in a round is an advantage: you see what others do first. That's called [[position|position]].
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'How many community cards are dealt in total?',
        options: ['5', '3', '4', '7'],
        answer: 0,
        explain: 'Flop (3) + turn (1) + river (1).',
      },
      {
        kind: 'choice',
        prompt: 'Nobody has bet on the turn. Which actions can you take?',
        options: ['Check or bet', 'Call or raise', 'Only fold', 'Only check'],
        answer: 0,
        explain: 'With no bet to match, you can check or bet.',
      },
      {
        kind: 'choice',
        prompt: 'At showdown, how many of your hole cards must you use?',
        options: ['Zero, one or two: whatever makes the best five', 'Exactly two', 'Exactly one'],
        answer: 0,
        explain: "Hold'em uses the best five of seven. You could even play the board.",
      },
    ],
  },
];

export const POKER_STRATEGY: LessonDef[] = [
  {
    id: 'poker-different',
    title: 'Why poker is different',
    summary:
      'You play against people, not the house, so skill can win in the long run, but the short run is wild.',
    body: String.raw`
In blackjack or roulette you bet against the casino, and the house edge is built into the rules. In poker you play against **other players**. The casino makes its money from the [[rake|rake]], a small cut of each pot (or a fee per hour).

That changes the math: a player who makes better decisions than the others can have a **positive** long-run expectation, even after the rake. But two things hold this back:

- **Variance is huge.** Even a strong player can lose for weeks. Single hands are mostly luck; only thousands of them reveal skill.
- **The rake comes off every pot.** At low stakes it can be larger than the skill gap between ordinary players.

So poker is the one casino game where studying can make you a long-run winner, and also the one where a bad run is easiest to mistake for bad skill, or a good run for good skill.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'How does a casino make money from poker?',
        options: [
          'The rake: a cut of each pot or a time fee',
          'A house edge on every hand',
          'The dealer plays against you',
        ],
        answer: 0,
        explain: 'Players play each other; the house takes the rake.',
      },
      {
        kind: 'choice',
        prompt: 'A strong player loses over 200 hands. What does that show?',
        options: [
          'Very little: 200 hands is mostly variance',
          'They are a losing player',
          'The cards are rigged',
        ],
        answer: 0,
        explain: 'Short samples are dominated by luck.',
      },
      {
        kind: 'choice',
        prompt: 'Can a poker player have a positive long-run expectation?',
        options: [
          'Yes, if they outplay opponents by more than the rake',
          'No, the house always wins',
          'Only with card counting',
        ],
        answer: 0,
        explain: 'Unlike house-banked games, poker edges come from opponents’ mistakes.',
      },
    ],
  },
  {
    id: 'poker-potodds',
    title: 'Pot odds and implied odds',
    summary: 'Compare the price of a call with your chance to win.',
    demo: 'poker-potodds',
    body: String.raw`
[[pot-odds|Pot odds]] compare what a call costs with what you can win. If the pot (including the bet you face) is $P$ and the call costs $C$, you'll put in $C$ to win a final pot of $P + C$. Calling breaks even when your [[equity|equity]] equals

$\text{needed equity} = \frac{C}{P + C}$

Example: the pot is 100 and your opponent bets 50. The pot is now 150, and calling 50 makes it 200: you need $50/200 = 25\%$ equity.

**EV of calling** $= \text{equity} \times (P + C) - C$. If that's positive, calling beats folding.

[[implied-odds|Implied odds]] add money you expect to win on later streets when you hit, which lets you call with slightly less equity than pot odds alone require. Be careful: opponents don't always pay you off.
`,
    derivation: {
      steps: [
        { tex: String.raw`EV(\text{call}) = e\,(P + C) - C \ge 0 \iff e \ge \frac{C}{P + C}` },
        { tex: String.raw`P = 100 + 50 = 150,\; C = 50 \Rightarrow \frac{50}{200} = 25\%` },
      ],
    },
    quiz: [
      {
        kind: 'numeric',
        prompt: 'Pot is 60, opponent bets 30. What equity do you need to call?',
        answer: 25,
        tolerance: 0.5,
        unit: '%',
        explain: '30 / (60 + 30 + 30) = 30/120 = 25%.',
      },
      {
        kind: 'numeric',
        prompt: 'Pot is 100, opponent bets 100 (pot-sized). Needed equity?',
        answer: 33.3,
        tolerance: 0.5,
        unit: '%',
        explain: '100 / 300 ≈ 33.3%.',
      },
      {
        kind: 'choice',
        prompt: 'You have a flush draw (≈35% by the river) facing an all-in pot-sized bet on the flop. Call?',
        options: ['Yes: 35% beats the 33% needed', 'No: you are behind', 'Only with implied odds'],
        answer: 0,
        explain:
          'Equity 35% > 33.3% needed, so calling has positive EV. (Being behind right now doesn’t matter; equity does.)',
      },
    ],
  },
  {
    id: 'poker-starting',
    title: 'Starting hands and position',
    summary: 'Play fewer hands from early position, more from the button.',
    demo: 'poker-ranges',
    body: String.raw`
There are 1,326 two-card hands, grouped into 169 classes (13 pairs, 78 suited, 78 offsuit). Their preflop equity varies a lot: AA wins about 85% against one random hand; 7-2 offsuit about 34%.

Your [[position|position]] matters as much as your cards. Acting **last** (on the button) means you see everyone else act first on every street after the flop. That's why beginner ranges open few hands from early seats and many more from late ones.

The ranges here are **simplified starting points for beginners**, not solver output. They're tighter than what strong players use. The Odds tab shows each hand's equity against 1 to 9 random opponents.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'Which seat should play the most hands?',
        options: ['The button', 'Under the gun', 'Small blind', 'It doesn’t matter'],
        answer: 0,
        explain: 'The button acts last after the flop.',
      },
      {
        kind: 'numeric',
        prompt: 'How many two-card starting hands are there?',
        answer: 1326,
        tolerance: 0,
        explain: 'C(52,2) = 1,326.',
      },
      {
        kind: 'choice',
        prompt: 'AKs is how many combinations?',
        options: ['4', '6', '12', '16'],
        answer: 0,
        explain: 'One per suit: 4.',
      },
    ],
  },
  {
    id: 'poker-bluffing',
    title: 'The math of a bluff',
    summary: 'A bluff only needs to work often enough.',
    body: String.raw`
A pure bluff wins the pot when everyone folds and loses the bet when they call. If the pot is $P$, your bet is $B$ and opponents fold a fraction $f$ of the time:

$EV(\text{bluff}) = f \cdot P - (1 - f) \cdot B$

It breaks even when $f = \frac{B}{P + B}$. A half-pot bluff needs folds $\tfrac{0.5}{1.5} = 33\%$ of the time; a pot-sized bluff needs 50%.

The flip side: if you're facing a bet and you never call, a bluffer profits. That's why good players call often enough to keep bluffs honest. Against a **calling station** who almost never folds, bluffing just burns chips.
`,
    derivation: {
      steps: [
        { tex: String.raw`EV = fP - (1-f)B = 0 \iff f = \frac{B}{P + B}` },
        {
          tex: String.raw`B = P \Rightarrow f = \tfrac{1}{2};\qquad B = \tfrac{P}{2} \Rightarrow f = \tfrac{1}{3}`,
        },
      ],
    },
    quiz: [
      {
        kind: 'numeric',
        prompt: 'You bluff 50 into a pot of 100. How often must they fold for it to break even?',
        answer: 33.3,
        tolerance: 0.5,
        unit: '%',
        explain: '50 / (100 + 50) ≈ 33.3%.',
      },
      {
        kind: 'choice',
        prompt: 'Against a player who calls almost every bet, bluffing is…',
        options: ['Usually a losing play', 'Always profitable', 'Required'],
        answer: 0,
        explain: 'If f is near zero, EV ≈ −B.',
      },
      {
        kind: 'numeric',
        prompt: 'Pot 100, you bluff 100, they fold 60% of the time. EV in chips?',
        answer: 20,
        tolerance: 0.5,
        explain: '0.6 × 100 − 0.4 × 100 = 20.',
      },
    ],
  },
];
