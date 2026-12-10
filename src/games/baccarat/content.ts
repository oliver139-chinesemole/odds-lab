/** Baccarat lessons and derivations, as data. */
import type { Derivation } from '../../components/MathPanel';
import type { LessonDef } from '../../features/lessons/types';

export const OUTCOME_DERIVATION: Derivation = {
  title: 'Show the math: full enumeration',
  intro:
    'We list every possible order of cards from an 8-deck shoe (416 cards), play each through the drawing rules, and add up the probability of each result. Cards are taken without replacement.',
  steps: [
    {
      tex: String.raw`P(\text{sequence}) = \frac{c_1}{416}\cdot\frac{c_2}{415}\cdot\frac{c_3}{414}\cdots`,
      note: 'c_k is how many cards of that point value are still in the shoe.',
    },
    {
      tex: String.raw`P(\text{Banker}) = \sum_{\text{sequences won by Banker}} P(\text{sequence}) \approx 0.458597`,
    },
    {
      tex: String.raw`EV_{\text{Banker}} = 0.95\,P(B) - P(P) \approx 0.95(0.458597) - 0.446247 \approx -0.010579`,
    },
    {
      tex: String.raw`EV_{\text{Tie}} = 8\,P(T) - (1 - P(T)) \approx 8(0.095156) - 0.904844 \approx -0.143596`,
    },
  ],
  outro: 'Player and Banker bets push (money back) on a tie, so ties count as 0 in their EV.',
};

export const PAIR_DERIVATION: Derivation = {
  steps: [
    {
      tex: String.raw`P(\text{pair}) = \frac{4\cdot 8 - 1}{416 - 1} = \frac{31}{415} \approx 7.47\%`,
      note: 'Whatever the first card is, 31 of the remaining 415 cards share its rank.',
    },
    { tex: String.raw`EV = 11\cdot\frac{31}{415} - \frac{384}{415} = -\frac{43}{415} \approx -10.36\%` },
  ],
};

export const BACCARAT_LEARN: LessonDef[] = [
  {
    id: 'baccarat-how',
    title: 'How a hand works',
    summary: 'Two hands, fixed rules, and one choice: which hand to bet on.',
    demo: 'baccarat-guided-hand',
    body: String.raw`
Baccarat deals two hands called **Player** and **Banker**. Despite the names, you don't play either hand and you never make a playing decision. Before the deal you bet on which hand will finish closer to 9, or on a **Tie**.

1. Each hand gets two cards, dealt Player, Banker, Player, Banker.
2. If either hand has 8 or 9 (a **natural**), both stand and the hand is over.
3. Otherwise the Player hand follows a fixed rule: draw on 0–5, stand on 6–7.
4. The Banker then follows its own fixed rule, the [[tableau|tableau]], which depends on the Banker total and the Player's third card.
5. The higher total wins. Equal totals are a tie.

Player bets pay 1 to 1. Banker bets pay 1 to 1 minus a 5% [[commission|commission]]. Tie bets pay 8 to 1. If the hand ties, Player and Banker bets are returned.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'Who decides whether the Player hand draws a third card?',
        options: ['You, if you bet on Player', 'The dealer', 'Nobody: fixed rules decide', 'The Banker hand'],
        answer: 2,
        explain: 'All drawing in baccarat follows fixed rules. Your only choice is the bet.',
      },
      {
        kind: 'choice',
        prompt: 'The Player has 3 and the Banker has 9 on the first two cards. What happens?',
        options: ['Player draws', 'Both draw', 'Nobody draws: Banker has a natural', 'Banker draws'],
        answer: 2,
        explain: 'A natural 8 or 9 ends the hand immediately.',
      },
      {
        kind: 'choice',
        prompt: 'You bet on Banker and the hand is a tie. What happens to your bet?',
        options: ['You lose it', 'It is returned (push)', 'It pays 8 to 1', 'It pays 1 to 1'],
        answer: 1,
        explain: 'Player and Banker bets push on a tie.',
      },
    ],
  },
  {
    id: 'baccarat-counting',
    title: 'Counting a hand',
    summary: 'Tens and faces are 0, aces are 1, and only the last digit counts.',
    demo: 'baccarat-scoring',
    body: String.raw`
Card points: **aces count 1**, **2 to 9 count face value**, and **10, J, Q and K count 0**. Add the points and keep only the last digit. A hand can never be worth more than 9.

7 + 8 = 15, so the hand is worth **5**. K + 9 = 9, the best possible two-card hand: a natural 9. 6 + 4 = 10, worth **0** (sometimes called "baccarat").
`,
    quiz: [
      {
        kind: 'numeric',
        prompt: 'A hand holds 8 and 7. What is it worth?',
        answer: 5,
        tolerance: 0,
        explain: '8 + 7 = 15; drop the tens digit: 5.',
      },
      {
        kind: 'numeric',
        prompt: 'A hand holds Q, A and 9. What is it worth?',
        answer: 0,
        tolerance: 0,
        explain: '0 + 1 + 9 = 10; drop the tens digit: 0.',
      },
      {
        kind: 'choice',
        prompt: 'What is the highest possible baccarat hand?',
        options: ['9', '10', '21', 'It depends on the number of cards'],
        answer: 0,
        explain: 'Only the last digit counts, so 9 is the maximum.',
      },
    ],
  },
  {
    id: 'baccarat-drawing',
    title: 'The third-card rules',
    summary: "The Player's simple rule and the Banker's tableau.",
    demo: 'baccarat-tableau',
    body: String.raw`
**Player rule:** with 0–5 the Player draws one card; with 6–7 the Player stands.

**Banker rule:** if the Player stood, the Banker uses the same rule (draw on 0–5). If the Player drew, the Banker looks at the **point value of the Player's third card**:

- Banker 0–2: always draws.
- Banker 3: draws unless the Player's third card is an 8.
- Banker 4: draws if the Player's third card is 2–7.
- Banker 5: draws if the Player's third card is 4–7.
- Banker 6: draws only if the Player's third card is 6 or 7.
- Banker 7: stands.

Because the Banker acts second and its rule reacts to the Player's card, the Banker hand wins slightly more often. That's why the casino charges a commission on Banker wins.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'Player has 5, Banker has 4 (no naturals). Does the Player draw?',
        options: ['Yes', 'No'],
        answer: 0,
        explain: 'The Player draws on 0–5.',
      },
      {
        kind: 'choice',
        prompt: "Banker has 3 and the Player's third card is an 8. Does the Banker draw?",
        options: ['Yes', 'No'],
        answer: 1,
        explain: 'With 3 the Banker draws unless the Player’s third card is an 8.',
      },
      {
        kind: 'choice',
        prompt: 'The Player stood on 7. Banker has 5. Does the Banker draw?',
        options: ['Yes', 'No'],
        answer: 0,
        explain: 'When the Player stands, the Banker draws on 0–5.',
      },
      {
        kind: 'choice',
        prompt: "Banker has 6 and the Player's third card is a 7. Does the Banker draw?",
        options: ['Yes', 'No'],
        answer: 0,
        explain: 'With 6 the Banker draws only when the Player’s third card is 6 or 7.',
      },
    ],
  },
];

export const BACCARAT_STRATEGY: LessonDef[] = [
  {
    id: 'baccarat-bet-choice',
    title: 'The only decision: which bet',
    summary: 'No playing decisions exist. Banker has the lowest edge; Tie is a trap.',
    demo: 'baccarat-bets',
    body: String.raw`
In baccarat **there are no playing decisions**. Every card is drawn by fixed rules, so the only thing you control is which bet you make (and how much).

- **Banker** has the lowest house edge, about 1.06%, even after the 5% commission.
- **Player** is close behind at about 1.24%.
- **Tie** pays 8 to 1, but a tie happens only about 9.5% of the time. Its house edge is about 14.4%, more than thirteen times the Banker's.
- **Pair** side bets pay 11 to 1 but carry a house edge of about 10.4%.

In practice mode, each bet you make is graded against Banker, the best bet. Player counts as a reasonable choice; Tie and side bets are counted as costly mistakes.
`,
    derivation: { steps: [...OUTCOME_DERIVATION.steps, ...PAIR_DERIVATION.steps] },
    quiz: [
      {
        kind: 'choice',
        prompt: 'Which bet has the lowest house edge?',
        options: ['Banker', 'Player', 'Tie', 'Player Pair'],
        answer: 0,
        explain: 'Banker ≈ 1.06%.',
      },
      {
        kind: 'numeric',
        prompt: String.raw`About how much would you expect to lose on 100 Tie bets of \$10? (house edge ≈ 14.36%)`,
        answer: 143.6,
        tolerance: 3,
        unit: '$',
        explain: '100 × $10 × 0.1436 ≈ $143.60.',
      },
      {
        kind: 'choice',
        prompt: 'What can a skilled player do to lower the house edge on the Banker bet?',
        options: [
          'Nothing; there are no playing decisions',
          'Draw on 5',
          'Track the scoreboard',
          'Raise the bet after losses',
        ],
        answer: 0,
        explain: 'The rules play the hand for you. The edge is fixed by the bet you choose.',
      },
    ],
  },
  {
    id: 'baccarat-scoreboard',
    title: 'Scoreboards and pattern myths',
    summary: 'Streaks are normal, and the scoreboard does not predict the next hand.',
    demo: 'baccarat-streaks',
    body: String.raw`
Baccarat tables often show an electronic scoreboard of past results, and many players look for patterns: "Banker is hot," "it always alternates," "a Player streak is due."

The simulation above shows what pure chance does. In a typical 8-deck shoe, **long streaks are normal**. And the hand right after a run of Banker wins goes to Banker about as often as any other hand.

Cards do leave the shoe, so each hand is not perfectly independent of earlier ones. But the scoreboard records winners, not which cards were used, and the simulation shows that the result after a streak is practically the same as usual. Patterns on the board are what randomness looks like, not a signal.
`,
    quiz: [
      {
        kind: 'choice',
        prompt: 'Banker has won 6 hands in a row. What is the best bet now?',
        options: [
          'Banker, the same as before',
          'Player, it is due',
          'Tie, things are unusual',
          'Double up on Banker, it is hot',
        ],
        answer: 0,
        explain: 'The streak changes nothing meaningful. Banker remains the lowest-edge bet.',
      },
      {
        kind: 'choice',
        prompt: 'In a full shoe, a streak of 6 or more of the same winner is…',
        options: ['very common', 'extremely rare', 'a sign of a rigged shoe', 'impossible'],
        answer: 0,
        explain: 'Run the 10,000-shoe simulation: most shoes contain one.',
      },
      {
        kind: 'choice',
        prompt: 'Why do casinos display scoreboards?',
        options: [
          'Players enjoy pattern-spotting, which encourages more betting',
          'Scoreboards change the odds',
          'It is required by the tableau',
          'To help players win more often',
        ],
        answer: 0,
        explain: 'The board is entertainment. It does not change the probabilities.',
      },
    ],
  },
];
