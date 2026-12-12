/** Blackjack lessons and derivations, as data. */
import type { Derivation } from '../../components/MathPanel';
import type { LessonDef } from '../../features/lessons/types';

export const NATURAL_DERIVATION = (decks: number): Derivation => {
  const n = 52 * decks;
  return {
    steps: [
      {
        tex: String.raw`P(\text{natural}) = 2 \cdot \frac{\text{aces}}{N}\cdot\frac{\text{tens}}{N-1}`,
        note: 'Two orders: ace first or ten first. N is the number of cards in the shoe.',
      },
      { tex: String.raw`= 2\cdot\frac{${4 * decks}}{${n}}\cdot\frac{${16 * decks}}{${n - 1}}` },
    ],
  };
};

export const DEALER_DERIVATION: Derivation = {
  intro: 'The dealer has no choices, so we can follow every possible sequence of cards.',
  steps: [
    {
      tex: String.raw`P(\text{final} = x \mid \text{hand}) = \sum_{c} P(c)\,P(\text{final} = x \mid \text{hand} + c)`,
      note: 'Recursion: draw each possible next card, weighted by how many of it remain.',
    },
    {
      tex: String.raw`\text{stop when total} \ge 17 \;(\text{or soft }17\text{ under S17})`,
      note: 'In the exact version the shoe shrinks after every card. The infinite-deck version keeps every card at 1/13 (tens 4/13).',
    },
  ],
};

export const BJ_LEARN: LessonDef[] = [
  {
    id: 'bj-round',
    title: 'How a round works',
    summary: 'Beat the dealer without going over 21.',
    demo: 'bj-guided-round',
    body: String.raw`
You play against the dealer, not against other players. Each player and the dealer get two cards; one dealer card (the [[upcard|upcard]]) is face up.

1. Cards count their number; J, Q and K count 10; an ace counts 1 or 11, whichever helps.
2. An ace plus a ten-value card as your first two cards is a [[natural|blackjack]]. It usually pays 3 to 2.
3. On your turn you can **hit** (take a card), **stand** (stop), [[double|double]] (double your bet, take exactly one card), [[split|split]] a pair into two hands, and at some tables [[surrender|surrender]] (give up half your bet).
4. Go over 21 and you [[bust|bust]]: you lose right away, even if the dealer busts later. **That is the house's edge.**
5. The dealer then plays by fixed rules: hit until 17 or more.
6. Closer to 21 than the dealer wins 1 to 1; a tie is a push (bet returned).
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'You bust, then the dealer also busts. What happens to your bet?',
        options: ['You lose it', 'Push', 'You win', 'It depends on the table'],
        answer: 0,
        explain: 'Players act first. A bust loses immediately; this is where the house edge comes from.',
      },
      {
        kind: 'numeric',
        prompt: 'You bet 10 and get a blackjack at a 3:2 table. How much do you win?',
        answer: 15,
        tolerance: 0,
        explain: '3:2 means 3 for every 2 bet: 10 × 1.5 = 15.',
      },
      {
        kind: 'choice',
        prompt: 'What does "double down" mean?',
        options: [
          'Double your bet and take exactly one more card',
          'Take two more cards',
          'Split your hand in two',
          'Double your bet and keep hitting',
        ],
        answer: 0,
        explain: 'You double the bet and receive exactly one card.',
      },
    ],
  },
  {
    id: 'bj-values',
    title: 'Hard and soft hands',
    summary: 'An ace that can count as 11 makes a hand "soft".',
    demo: 'bj-hand-value',
    body: String.raw`
A hand with an ace counted as 11 is [[soft-total|soft]]: A-6 is **soft 17**. A soft hand can't bust on the next card, because the ace can drop back to 1.

Every other hand is [[hard-total|hard]]: 10-7 is **hard 17**, and so is A-6-10 (the ace has to count as 1).

Soft hands matter because the right play is often different. Basic strategy hits or doubles soft 17, but always stands on hard 17.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'A, 6 is…',
        options: ['Soft 17', 'Hard 17', 'Soft 7', 'Hard 7'],
        answer: 0,
        explain: 'The ace counts 11: 11 + 6 = soft 17.',
      },
      {
        kind: 'choice',
        prompt: 'A, 6, 10 is…',
        options: ['Hard 17', 'Soft 17', 'Bust', 'Soft 27'],
        answer: 0,
        explain: 'Counting the ace as 11 would make 27, so it counts 1: hard 17.',
      },
      {
        kind: 'choice',
        prompt: 'Can a soft hand bust on the next card?',
        options: ['No', 'Yes'],
        answer: 0,
        explain: 'The ace can switch from 11 to 1, which absorbs up to 10 points.',
      },
    ],
  },
  {
    id: 'bj-dealer',
    title: "The dealer's rules",
    summary: 'The dealer has no choices: hit to 17, and the table says what happens on soft 17.',
    demo: 'bj-dealer-rules',
    body: String.raw`
The dealer must hit on 16 or less and stand on 17 or more. The only rule that varies is **soft 17**: at an [[s17|S17]] table the dealer stands on soft 17; at an H17 table the dealer hits it. H17 is slightly worse for you.

Most US tables use a hole card and a **peek**: with an ace or ten showing, the dealer checks for blackjack before anyone plays. If the dealer has it, the hand ends at once and you lose only your original bet.

Because the dealer's play is fixed, we can compute exactly how often the dealer finishes on each total. See the Odds tab.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'The dealer has 16. What must the dealer do?',
        options: ['Hit', 'Stand', 'Depends on the players'],
        answer: 0,
        explain: 'The dealer always hits 16 or less.',
      },
      {
        kind: 'choice',
        prompt: 'At an H17 table, the dealer holds A, 6. What happens?',
        options: ['The dealer hits', 'The dealer stands'],
        answer: 0,
        explain: 'H17: the dealer hits soft 17.',
      },
      {
        kind: 'choice',
        prompt: 'Which rule is better for the player?',
        options: ['S17 (dealer stands on soft 17)', 'H17 (dealer hits soft 17)'],
        answer: 0,
        explain: 'Hitting soft 17 lets the dealer improve more often. The Odds tab measures the difference.',
      },
    ],
  },
  {
    id: 'bj-etiquette',
    title: 'Hand signals and table etiquette',
    summary: 'Dealers go by gestures, not words, so cameras can record every decision.',
    demo: 'bj-signals',
    body: String.raw`
Casinos ask you to signal decisions with your hands so the overhead cameras can see them. Saying "hit" is fine, but you'll usually be asked to gesture too.

- **Hit:** tap the table behind your cards (face-up shoe game), or scratch the cards toward you (hand-held game).
- **Stand:** wave your hand flat over your cards, or tuck your cards under your chips.
- **Double:** place a second stack of chips equal to your bet *next to* it (never on top), then point one finger.
- **Split:** place a matching bet next to the first, then make a V with two fingers.

In a face-up shoe game, **don't touch the cards**. Don't touch your bet once the cards are out. Buy in by placing cash on the table, not in the dealer's hand.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'Face-up shoe game. How do you ask for a hit?',
        options: [
          'Tap the table behind your cards',
          'Pick up your cards',
          'Wave your hand over the cards',
          'Push your chips forward',
        ],
        answer: 0,
        explain: 'Tap or point at the table behind your cards.',
      },
      {
        kind: 'choice',
        prompt: 'How do you double down?',
        options: [
          'Put equal chips next to your bet and point one finger',
          'Stack more chips on top of your bet',
          'Say "double" and wave',
          'Hand chips to the dealer',
        ],
        answer: 0,
        explain: 'Next to, not on top of, the original bet.',
      },
      {
        kind: 'choice',
        prompt: 'In a face-up shoe game, may you touch your cards?',
        options: ['No', 'Yes, to look at them', 'Only to split'],
        answer: 0,
        explain: 'In face-up games players never touch the cards.',
      },
    ],
  },
];

export const BJ_STRATEGY: LessonDef[] = [
  {
    id: 'bj-basic',
    title: 'Where basic strategy comes from',
    summary: 'Compute the EV of every option and pick the largest.',
    body: String.raw`
For every combination of your hand and the dealer's upcard there are a few options: hit, stand, double, split, surrender. Each has an [[ev|expected value]] that can be computed from the cards left in the shoe. [[basic-strategy|Basic strategy]] is simply the option with the highest EV.

The chart above is generated by Odds Lab for the rules you selected: it follows every possible sequence of cards for you and the dealer. Click any cell to see the EV of each option.

Basic strategy **reduces** the house edge to roughly half a percent at a typical 6-deck table. It never removes it, because you act first and can bust before the dealer does.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'Basic strategy is…',
        options: [
          'The play with the highest EV for your hand and the upcard',
          'A system that beats the casino',
          'The way most players play',
          'Hit until 17 like the dealer',
        ],
        answer: 0,
        explain: 'It is an EV maximizer for each situation, given the rules.',
      },
      {
        kind: 'choice',
        prompt: 'Why does the house keep an edge against perfect basic strategy?',
        options: [
          'You act first and lose if you bust, even if the dealer busts too',
          'The dealer cheats',
          'The cards are marked',
          'It does not; basic strategy wins',
        ],
        answer: 0,
        explain: 'The double-bust rule is the core of the house edge.',
      },
      {
        kind: 'choice',
        prompt: 'If the table rules change (say H17 instead of S17), the best play…',
        options: ['Can change in a few cells', 'Never changes', 'Always becomes "hit"'],
        answer: 0,
        explain: 'Strategy depends on the rules, which is why Odds Lab computes it for your rule set.',
      },
    ],
  },
  {
    id: 'bj-upcard',
    title: "Why the dealer's upcard matters",
    summary: 'Weak upcards bust often; strong ones rarely do.',
    demo: 'bj-upcard',
    body: String.raw`
The dealer must keep hitting until 17, so a dealer showing **4, 5 or 6** often ends up hitting a stiff hand (12–16) and busting. A dealer showing **7 through ace** usually finishes 17 or better.

That's why basic strategy **stands on 12–16 against 4–6** (let the dealer take the risk) but **hits 12–16 against 7–A** (standing only wins if the dealer busts, which is unlikely). It's also why you double most often against weak upcards.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'Which upcard makes the dealer bust most often?',
        options: ['6', '7', '10', 'A'],
        answer: 0,
        explain: 'Around 42% for a 6 (S17).',
      },
      {
        kind: 'choice',
        prompt: 'You have hard 15. The dealer shows 10. Standing wins only if…',
        options: ['The dealer busts', 'The dealer gets 17', 'Never', 'You get lucky on the next card'],
        answer: 0,
        explain:
          'The dealer always finishes on 17+ or busts, so 15 only wins on a dealer bust: about 23% against a 10 once the dealer has checked for blackjack.',
      },
      {
        kind: 'choice',
        prompt: 'Against a 5, basic strategy usually…',
        options: ['Stands on stiff hands and doubles more', 'Hits everything', 'Surrenders'],
        answer: 0,
        explain: 'A 5 upcard busts about 42% of the time.',
      },
    ],
  },
  {
    id: 'bj-insurance',
    title: 'Insurance is a side bet',
    summary: 'A separate wager on the hole card. It loses money for basic-strategy players.',
    demo: 'bj-insurance',
    body: String.raw`
When the dealer shows an ace, you're offered [[insurance|insurance]]: bet up to half your wager that the hole card is a ten. It pays 2 to 1.

That's a **separate bet**, and it only breaks even if more than one third of the unseen cards are tens. In a normal shoe about 4 cards in 13 are tens (30.8%), so the EV is $3 \times \tfrac{4}{13} - 1 = -\tfrac{1}{13} \approx -7.7\%$.

"Even money" on your blackjack is the same insurance bet in disguise. Basic strategy declines both.
`,
    derivation: {
      steps: [
        { tex: String.raw`EV = 2\cdot P(\text{ten}) - 1\cdot(1 - P(\text{ten})) = 3P(\text{ten}) - 1` },
        {
          tex: String.raw`P(\text{ten}) = \tfrac{4}{13} \Rightarrow EV = \tfrac{12}{13} - 1 = -\tfrac{1}{13} \approx -7.69\%`,
        },
      ],
    },
    quiz: [
      {
        kind: 'numeric',
        prompt: 'Infinite deck: what is the EV of insurance per unit bet? (in %, e.g. −5)',
        answer: -7.69,
        tolerance: 0.1,
        unit: '%',
        explain: '3 × 4/13 − 1 = −1/13 ≈ −7.69%.',
      },
      {
        kind: 'choice',
        prompt: 'You have blackjack and the dealer shows an ace. "Even money?"',
        options: ['Decline: it is insurance in disguise', 'Always take it', 'Only at 6-deck tables'],
        answer: 0,
        explain: 'Even money is exactly insurance on your blackjack. It has the same negative EV.',
      },
      {
        kind: 'choice',
        prompt: 'Insurance would be a good bet only if…',
        options: [
          'More than 1/3 of the unseen cards were tens',
          'The dealer looked nervous',
          'You had a big hand to protect',
        ],
        answer: 0,
        explain: '3P − 1 > 0 means P > 1/3.',
      },
    ],
  },
  {
    id: 'bj-counting',
    title: 'Card counting: what it is and why casinos fight it',
    summary:
      'The cards left in the shoe change the odds. Casinos respond by shuffling early and barring counters.',
    demo: 'bj-counting',
    body: String.raw`
Blackjack is dealt from a shoe, so the cards already played change what's left ([[dependent|dependent events]]). A shoe rich in tens and aces helps the player: more blackjacks (paid 3 to 2) and more dealer busts.

**Card counting** tracks this. The common Hi-Lo method adds 1 for each 2–6 seen, 0 for 7–9 and subtracts 1 for each ten or ace. The [[true-count|true count]] is that running count divided by the number of decks left. The simulation above plays millions of hands with basic strategy and shows the average result at each true count: the player's EV rises as the true count rises.

Why it rarely makes money in practice:
- The favorable situations are uncommon, and most hands are still played at a disadvantage.
- Variance is very large compared with the small edge.
- Casinos shuffle early (less [[penetration|penetration]]), limit bet changes, use continuous shufflers, and **can ask counters to leave or ban them** from the property.

Odds Lab teaches this to explain the math. It isn't a plan to profit.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'In Hi-Lo, which cards make the running count go down?',
        options: ['Tens and aces', '2 through 6', '7 through 9', 'Only aces'],
        answer: 0,
        explain: 'Tens and aces count −1; 2–6 count +1.',
      },
      {
        kind: 'choice',
        prompt: 'Running count +6 with 3 decks left. True count?',
        options: ['+2', '+6', '+18', '+3'],
        answer: 0,
        explain: '6 ÷ 3 = +2.',
      },
      {
        kind: 'choice',
        prompt: 'What can a casino legally do about a suspected counter in most places?',
        options: ['Shuffle more often, limit bets or ask them to leave', 'Nothing', 'Fine them'],
        answer: 0,
        explain: 'Casinos can refuse play. Counting is not cheating, but it is unwelcome.',
      },
    ],
  },
];
