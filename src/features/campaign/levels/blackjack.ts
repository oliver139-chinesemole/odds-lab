/** World 2: Blackjack. Pure data, no logic. EV numbers are checked against the engine in tests. */
import type { WorldDef } from '../types';

export const BLACKJACK_WORLD: WorldDef = {
  id: 'blackjack',
  title: 'Blackjack',
  subtitle: 'The game where your decisions change the edge',
  weakSpot: { pool: 'bj-strategy', drillKey: 'blackjack-strategy' },
  badge: {
    id: 'badge-blackjack',
    name: 'Basic Strategy Certified',
    description: '3 stars on every blackjack drill',
    rule: 'drills3Star',
  },
  levels: [
    {
      id: 'bj-01',
      world: 'blackjack',
      title: 'Hand values',
      type: 'lesson',
      coach: {
        intro: [
          'Blackjack time! First, reading a hand.',
          'Aces count 1 or 11. When an ace counts 11, the hand is "soft".',
        ],
        onMistake: 'If counting the ace as 11 would go over 21, it counts 1 and the hand is hard.',
        outro: [
          'Soft hands can’t bust on one card. That changes the right play a lot.',
          'Next: the dealer’s rules.',
        ],
      },
      setup: {
        game: 'blackjack',
        scriptedHands: [
          { hands: [{ label: 'You', cards: 'As 6h' }] },
          { hands: [{ label: 'You', cards: 'Kd 7c' }] },
          { hands: [{ label: 'You', cards: 'As 6h Tc' }] },
          { hands: [{ label: 'You', cards: 'Ah Ad' }] },
          { hands: [{ label: 'You', cards: 'Ac Kh' }] },
        ],
        steps: [
          { kind: 'say', text: 'Build a few hands and watch the total.', demo: 'bj-hand-value' },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt: 'What is this hand?',
              options: ['Soft 17', 'Hard 17', 'Soft 7', 'Hard 7'],
              answer: 0,
              explain: 'Ace as 11 + 6 = soft 17.',
            },
          },
          {
            kind: 'question',
            hand: 1,
            q: {
              kind: 'choice',
              prompt: 'And this one?',
              options: ['Hard 17', 'Soft 17', 'Hard 7'],
              answer: 0,
              explain: 'No ace: hard 17.',
            },
          },
          {
            kind: 'question',
            hand: 2,
            q: {
              kind: 'choice',
              prompt: 'Three cards now. What is it?',
              options: ['Hard 17', 'Soft 17', 'Bust (27)'],
              answer: 0,
              explain: 'The ace must count 1 here: 1 + 6 + 10 = hard 17.',
            },
          },
          {
            kind: 'question',
            hand: 3,
            q: {
              kind: 'choice',
              prompt: 'Two aces. What is the total?',
              options: ['Soft 12', 'Hard 2', '22, bust', 'Soft 22'],
              answer: 0,
              explain: 'One ace counts 11, the other 1: soft 12.',
            },
          },
          {
            kind: 'question',
            hand: 4,
            q: {
              kind: 'choice',
              prompt: 'What is this?',
              options: ['Blackjack', 'Soft 21 (not blackjack)', 'Hard 21'],
              answer: 0,
              explain: 'An ace and a ten-value card as your first two cards is a natural blackjack.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: [] },
    },
    {
      id: 'bj-02',
      world: 'blackjack',
      title: "The dealer's rules",
      type: 'lesson',
      coach: {
        intro: [
          'The dealer has no choices at all.',
          'Hit to 17. The table sign says what happens on soft 17.',
        ],
        onMistake: 'Dealer: hit 16 or less, stand 17 or more. S17 stands on soft 17; H17 hits it.',
        outro: [
          'Because the dealer is a machine, we can compute exactly how often each upcard busts.',
          'That is next.',
        ],
      },
      setup: {
        game: 'blackjack',
        seed: 0x0b1ac002,
        scriptedHands: [
          { hands: [{ label: 'Dealer', cards: 'Th 6s' }] },
          { hands: [{ label: 'Dealer', cards: 'Ad 6c' }] },
        ],
        steps: [
          {
            kind: 'say',
            text: 'Watch the dealer play a few hands under S17 and H17.',
            demo: 'bj-dealer-rules',
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt: 'The dealer has this hand. What must the dealer do?',
              options: ['Hit', 'Stand', 'It depends on the players'],
              answer: 0,
              explain: '16 or less: always hit.',
            },
          },
          {
            kind: 'question',
            hand: 1,
            q: {
              kind: 'choice',
              prompt: 'S17 table. The dealer has this hand. What happens?',
              options: ['Stand', 'Hit'],
              answer: 0,
              explain: 'A, 6 is soft 17. At an S17 table the dealer stands on it.',
            },
          },
          {
            kind: 'question',
            hand: 1,
            q: {
              kind: 'choice',
              prompt: 'Same hand at an H17 table?',
              options: ['Hit', 'Stand'],
              answer: 0,
              explain: 'H17: the dealer hits soft 17.',
            },
          },
          {
            kind: 'deal',
            rounds: 3,
            text: "Now three dealer hands from a real shoe (S17). I'll narrate every card.",
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bj-01'] },
    },
    {
      id: 'bj-03',
      world: 'blackjack',
      title: 'Hit or stand on hard totals',
      type: 'drill',
      coach: {
        intro: [
          'Hard 12 through 17: the decisions most players get wrong.',
          'Fifteen hands. The keys are on the buttons.',
        ],
        onMistake: 'Stand on 13–16 against 2–6; hit them against 7–A. 12: stand only against 4–6.',
        outro: [
          'That pattern (stand against weak upcards, hit against strong ones) is the core of basic strategy.',
        ],
      },
      setup: { game: 'blackjack', spotFilter: { pool: 'bj-strategy', filter: 'hard-hs' }, rounds: 15 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 15 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['bj-02'] },
    },
    {
      id: 'bj-04',
      world: 'blackjack',
      title: "The dealer's bust cards",
      type: 'lesson',
      coach: {
        intro: [
          'Why stand on 14 against a 6 but hit it against a 7?',
          'It comes down to how often each upcard busts.',
        ],
        onMistake: 'Weak upcards (4, 5, 6) bust about 40% to 42% of the time; 7 through A much less.',
        outro: ['When the dealer is likely to bust, let them. When not, improve your hand.'],
      },
      setup: {
        game: 'blackjack',
        steps: [
          { kind: 'say', text: 'Look at the bust chance for each upcard.', demo: 'bj-upcard' },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which upcard busts most often?',
              options: ['6', '7', '10', 'A'],
              answer: 0,
              explain: 'About 42% for a 6 (S17).',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'You have hard 15 against a 10. Standing wins only if…',
              options: ['The dealer busts', 'The dealer makes 17', 'You draw a 6'],
              answer: 0,
              explain: 'The dealer always ends on 17+ unless they bust.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Roughly how often does a dealer showing 10 bust?',
              options: ['About 21%', 'About 42%', 'About 50%', 'About 5%'],
              answer: 0,
              explain:
                'About 21% (infinite deck: 21.2%), counted before the dealer checks for blackjack. Once the dealer has checked and has none, which is when you play your hand, a 10 busts about 23%.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bj-03'] },
    },
    {
      id: 'bj-05',
      world: 'blackjack',
      title: 'Doubling down',
      type: 'drill',
      coach: {
        intro: [
          'Doubling is where you make money back from the house.',
          'Hard 9–11 and soft 13–18: double, hit or stand?',
        ],
        onMistake:
          'Double when you are the favorite and one card is enough: 11 vs 2–10, 10 vs 2–9, 9 vs 3–6, soft hands vs weak upcards.',
        outro: ['Players who never double give up a big chunk of EV.'],
      },
      setup: { game: 'blackjack', spotFilter: { pool: 'bj-strategy', filter: 'double' }, rounds: 12 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 12 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['bj-04'] },
    },
    {
      id: 'bj-06',
      world: 'blackjack',
      title: 'Splitting pairs',
      type: 'drill',
      coach: {
        intro: [
          'Always split aces and eights. Never split tens or fives.',
          'The rest depends on the upcard. Twelve pairs.',
        ],
        onMistake:
          'Split A,A and 8,8 always; never 10,10 or 5,5. 2s, 3s, 7s vs 2–7; 6s vs 2–6; 9s vs 2–9 except 7.',
        outro: ['Splitting turns one bad hand into two better ones.'],
      },
      setup: { game: 'blackjack', spotFilter: { pool: 'bj-strategy', filter: 'pairs' }, rounds: 12 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 12 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['bj-05'] },
    },
    {
      id: 'bj-07',
      world: 'blackjack',
      title: 'Soft hands',
      type: 'drill',
      coach: {
        intro: ['Soft hands can’t bust on one card, so be braver with them.', 'Twelve soft hands.'],
        onMistake: 'Soft 17 or less: never stand. Soft 18: stand vs 2, 7, 8; double vs 3–6; hit vs 9, 10, A.',
        outro: ['Most players stand on soft 17 and soft 18 too often. You won’t.'],
      },
      setup: { game: 'blackjack', spotFilter: { pool: 'bj-strategy', filter: 'soft' }, rounds: 12 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 12 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['bj-06'] },
    },
    {
      id: 'bj-08',
      world: 'blackjack',
      title: 'Surrender',
      type: 'drill',
      coach: {
        intro: [
          'Some tables let you give up half your bet after the dealer checks for blackjack.',
          'Ten hands at a late-surrender table.',
        ],
        onMistake: 'Surrender 16 vs 9, 10, A and 15 vs 10. Otherwise play the hand.',
        outro: ['Surrender is rare, but when it is right it saves real money.'],
      },
      setup: {
        game: 'blackjack',
        rules: { lateSurrender: true },
        spotFilter: { pool: 'bj-strategy', filter: 'surrender' },
        rounds: 10,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 10 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['bj-07'] },
    },
    {
      id: 'bj-09',
      world: 'blackjack',
      title: 'Insurance is a side bet',
      type: 'scenario',
      coach: {
        intro: [
          'The dealer shows an ace and asks: "Insurance?"',
          'It sounds like protection. Let’s check the math.',
        ],
        onMistake: 'Insurance pays 2:1 but the hole card is a ten less than 1/3 of the time.',
        outro: ['Decline insurance and even money. Always, at least without a count.'],
      },
      setup: {
        game: 'blackjack',
        scriptedHands: [
          {
            hands: [
              { label: 'Dealer', cards: '2c As', hideFirst: true },
              { label: 'You', cards: 'Kh Qd' },
            ],
          },
          {
            hands: [
              { label: 'Dealer', cards: '2c Ah', hideFirst: true },
              { label: 'You', cards: 'Ac Kd' },
            ],
          },
          {
            hands: [
              { label: 'Dealer', cards: '2c Ad', hideFirst: true },
              { label: 'You', cards: '9h 7s' },
            ],
          },
        ],
        steps: [
          { kind: 'say', text: 'First, the numbers.', demo: 'bj-insurance' },
          {
            kind: 'choice',
            spot: 'insurance-20',
            hand: 0,
            prompt: 'You have 20. "Insure your good hand?" (costs half your bet, 6 decks)',
            options: [
              {
                label: 'No insurance',
                consequence:
                  'Right. With two tens in your hand, the hole card is a ten even less often. Insurance would cost about 4.4% of your bet.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Take insurance',
                consequence:
                  'Insurance is a separate bet on the hole card. Its EV here is about −8.7% of the insurance bet.',
                evLoss: 0.0437,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'even-money',
            hand: 1,
            prompt: 'You have blackjack! "Even money?" (take 1:1 now instead of risking a push)',
            options: [
              {
                label: 'No thanks, play it out',
                consequence:
                  'Right. Even money is insurance in disguise; declining is worth about 3.9% of your bet on average.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Take even money',
                consequence: 'A sure 1:1 feels safe, but on average 3:2 minus the pushes is worth more.',
                evLoss: 0.0389,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'insurance-16',
            hand: 2,
            prompt: 'You have 16. Insurance?',
            options: [
              {
                label: 'No insurance',
                consequence:
                  'Right. A weak hand does not make insurance any better: it is still a bet on the hole card.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Take insurance',
                consequence: 'Your hand doesn’t change the insurance math. Still a losing side bet.',
                evLoss: 0.034,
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
      unlock: { requires: ['bj-08'] },
    },
    {
      id: 'bj-10',
      world: 'blackjack',
      title: 'Reading the rules placard',
      type: 'scenario',
      coach: {
        intro: [
          'Every table has a little sign with its rules.',
          'Ten seconds of reading can matter more than an hour of perfect play.',
        ],
        onMistake: '6:5 blackjack is the worst common rule. H17 and more decks also cost a little.',
        outro: ['Pick the table before you pick your play.'],
      },
      setup: {
        game: 'blackjack',
        steps: [
          {
            kind: 'choice',
            spot: 'placard',
            prompt: 'Three $15 tables. Which do you sit at?',
            options: [
              {
                label: '6 decks · S17 · DAS · Blackjack pays 3:2',
                consequence: 'Best of the three: about 0.41% house edge with basic strategy.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Single deck! · S17 · DAS · Blackjack pays 6:5',
                consequence: 'The single deck sounds great, but 6:5 raises the edge to about 1.23%.',
                evLoss: 0.0083,
              },
              {
                label: '8 decks · H17 · DAS · Blackjack pays 3:2',
                consequence: 'Not bad, but H17 and 8 decks put it at about 0.65%.',
                evLoss: 0.0024,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'What does "S17" on a placard mean?',
              options: [
                'The dealer stands on soft 17',
                'Minimum bet $17',
                'Surrender allowed on 17',
                '17 seats',
              ],
              answer: 0,
              explain: 'S17 = dealer stands on all 17s. Better for you than H17.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'You bet $10 and get blackjack at a 6:5 table. You win…',
              options: ['$12', '$15', '$10', '$6'],
              answer: 0,
              explain: '6:5 pays 1.2 × $10 = $12, instead of $15 at 3:2.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bj-09'] },
    },
    {
      id: 'bj-11',
      world: 'blackjack',
      title: 'Hand signals and etiquette',
      type: 'scenario',
      coach: {
        intro: [
          'Dealers go by gestures, so cameras can see every decision.',
          'Let’s make sure you won’t freeze at a real table.',
        ],
        onMistake: 'Hit: tap. Stand: wave. Double/split: chips next to the bet, then one finger or a V.',
        outro: ['Now you’ll look like you’ve done this before.'],
      },
      setup: {
        game: 'blackjack',
        steps: [
          { kind: 'say', text: 'Here are the signals.', demo: 'bj-signals' },
          {
            kind: 'choice',
            spot: 'signal-hit',
            prompt: 'Face-up shoe game. You want a card.',
            options: [
              { label: 'Tap the table behind my cards', consequence: 'Right.', evLoss: 0, best: true },
              {
                label: 'Pick up my cards and wave them',
                consequence: 'Never touch the cards in a face-up game.',
                evLoss: 0,
              },
              { label: 'Wave my hand over the cards', consequence: 'That means stand.', evLoss: 0 },
            ],
          },
          {
            kind: 'choice',
            spot: 'signal-double',
            prompt: 'You want to double down.',
            options: [
              {
                label: 'Put equal chips next to my bet and point one finger',
                consequence: 'Right. Next to, never on top of, the original bet.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Stack more chips on top of my bet',
                consequence: 'Adding to a bet after the deal looks like cheating. Put them next to it.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'signal-stand',
            prompt: 'You want to stand.',
            options: [
              { label: 'Wave my hand flat over my cards', consequence: 'Right.', evLoss: 0, best: true },
              { label: 'Tap the table', consequence: 'That means hit!', evLoss: 0 },
            ],
          },
          {
            kind: 'choice',
            spot: 'etiquette-buyin',
            prompt: 'You want to buy chips.',
            options: [
              {
                label: 'Place cash on the table between hands',
                consequence: 'Right. Dealers can’t take cash from your hand.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Hand the cash to the dealer',
                consequence: 'Dealers aren’t allowed to take it from your hand; place it on the felt.',
                evLoss: 0,
              },
            ],
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bj-10'] },
    },
    {
      id: 'bj-12',
      world: 'blackjack',
      title: 'Mixed drill at dealer speed',
      type: 'drill',
      coach: {
        intro: [
          'Everything mixed together, with a dealer timer.',
          'Eight seconds per decision. Real dealers won’t wait forever.',
        ],
        onMistake: 'When in doubt: think upcard first. 2–6 weak, 7–A strong.',
        outro: ['Fast and right. That’s a real-table skill.'],
      },
      setup: {
        game: 'blackjack',
        spotFilter: { pool: 'bj-strategy', filter: 'all' },
        rounds: 20,
        timerSec: 8,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 20 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bj-11'] },
    },
    {
      id: 'bj-13',
      world: 'blackjack',
      title: 'Table talk and bad advice',
      type: 'scenario',
      coach: {
        intro: ['Other players love giving advice.', 'Most of it sounds confident. Most of it is wrong.'],
        onMistake: 'Trust the EV, not the volume.',
        outro: ['Polite nod, then play basic strategy. Every time.'],
      },
      setup: {
        game: 'blackjack',
        scriptedHands: [
          {
            hands: [
              { label: 'Dealer', cards: '9c 2s', hideFirst: true },
              { label: 'You', cards: 'Td 2h' },
            ],
          },
          {
            hands: [
              { label: 'Dealer', cards: '9c Th', hideFirst: true },
              { label: 'You', cards: '6d 5h' },
            ],
          },
          {
            hands: [
              { label: 'Dealer', cards: '9c Kc', hideFirst: true },
              { label: 'You', cards: '8d 8h' },
            ],
          },
          {
            hands: [
              { label: 'Dealer', cards: '9c 9s', hideFirst: true },
              { label: 'You', cards: 'Ad 7h' },
            ],
          },
        ],
        steps: [
          {
            kind: 'choice',
            spot: 'advice-12v2',
            hand: 0,
            prompt: '“Never hit 12, you’ll bust!” says the player next to you.',
            options: [
              {
                label: 'Hit',
                consequence: 'Right. Against a 2, hitting 12 is worth about 0.04 units more than standing.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Stand',
                consequence: 'A 2 is not weak enough. Standing on 12 vs 2 gives up about 0.04 units.',
                evLoss: 0.0397,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'advice-11v10',
            hand: 1,
            prompt: '“Don’t double against a ten!”',
            options: [
              {
                label: 'Double',
                consequence:
                  'Right. 11 vs 10 is still a double at this table, worth about 0.06 units more than hitting.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Just hit',
                consequence: 'Safe-feeling, but it gives up about 0.06 units.',
                evLoss: 0.0602,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'advice-88v10',
            hand: 2,
            prompt: '“Splitting 8s against a ten just loses two bets.”',
            options: [
              {
                label: 'Split',
                consequence:
                  'Right. 16 is terrible; two hands starting with 8 lose less on average (about 0.06 units better).',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Hit the 16',
                consequence: 'Gives up about 0.06 units compared with splitting.',
                evLoss: 0.0598,
              },
              { label: 'Stand on 16', consequence: 'Even worse than hitting against a ten.', evLoss: 0.0616 },
            ],
          },
          {
            kind: 'choice',
            spot: 'advice-a7v9',
            hand: 3,
            prompt: '“18 is a great hand, stand!”',
            options: [
              {
                label: 'Hit',
                consequence:
                  'Right. Soft 18 can’t bust on one card, and against a 9 it loses more often than you’d think. Hitting is about 0.08 units better.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Stand',
                consequence: 'Against a 9, soft 18 standing gives up about 0.08 units.',
                evLoss: 0.0832,
              },
            ],
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bj-12'] },
    },
    {
      id: 'bj-14',
      world: 'blackjack',
      title: 'Bankroll and stop-loss',
      type: 'scenario',
      coach: {
        intro: [
          'Before the boss table: money management.',
          'Decide your limits before you sit down, while you’re calm.',
        ],
        onMistake: 'Expected loss = hands × bet × house edge. Chasing losses only raises it.',
        outro: ['A loss limit is the only "system" that actually protects you.'],
      },
      setup: {
        game: 'blackjack',
        steps: [
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'You plan 80 hands an hour at $15, house edge 0.4% with basic strategy. Expected loss per hour, in dollars?',
              answer: 4.8,
              tolerance: 0.2,
              unit: '$',
              explain: '80 × 15 × 0.004 = $4.80.',
            },
          },
          {
            kind: 'choice',
            spot: 'chase',
            prompt:
              'You’re down $200, your planned limit. A friend says: “Double your bets, you’ll win it back in no time.”',
            options: [
              {
                label: 'Stop: I hit my limit',
                consequence:
                  'Right. Bigger bets don’t change the edge, only how fast and how much you can lose.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Double up to win it back',
                consequence:
                  'Doubling bets doubles the expected loss per hand and makes a much bigger hole possible.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'win-goal',
            prompt: 'You’re up $150. What does the math say about “quitting while you’re ahead”?',
            options: [
              {
                label:
                  'It locks in the luck you had; the next hand has the same small negative EV either way',
                consequence: 'Right. Quitting can’t change EV, but fewer hands means less expected loss.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'You’re on a hot streak, keep going',
                consequence: 'There are no hot streaks in the math. Every hand has the same edge.',
                evLoss: 0,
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
      unlock: { requires: ['bj-13'] },
    },
    {
      id: 'bj-15',
      world: 'blackjack',
      title: 'Boss: Friday Night Table',
      type: 'boss',
      coach: {
        intro: [
          'A busy Friday night. 6-deck shoe, $15 minimum, a quick dealer, no odds overlay.',
          'Set your loss limit, ignore the table talk, and play your best.',
        ],
        onMistake: 'Basic strategy, every hand. Decline insurance and side bets.',
        outro: ['However the chips went, your decisions are what you can control.', 'Blackjack complete!'],
      },
      setup: {
        game: 'blackjack',
        seed: 0x0f1d4e15,
        rules: {
          decks: 6,
          dealerHitsSoft17: false,
          doubleAfterSplit: true,
          lateSurrender: false,
          blackjackPays: 1.5,
        },
        rounds: 25,
        timerSec: 6,
        bankroll: { start: 600, lossLimit: 200 },
        overlay: false,
        table: { minBet: 15, maxBet: 300, sideBets: true },
        events: [
          {
            at: 2,
            kind: 'advice',
            speaker: 'Player at third base',
            text: 'Never hit a 12. Let the dealer bust!',
          },
          { at: 6, kind: 'sideBetOffer', text: 'Pair side bet pays 10 to 1. Want some action?' },
          {
            at: 11,
            kind: 'advice',
            speaker: 'Player in seat 1',
            text: 'Always take insurance when you’ve got a good hand.',
          },
          { at: 17, kind: 'dealer', text: 'Shoe’s running hot tonight, folks!' },
          {
            at: 21,
            kind: 'advice',
            speaker: 'Player at third base',
            text: 'You took the dealer’s bust card last hand. Play like me!',
          },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [
          { kind: 'respectedLossLimit' },
          { kind: 'allWithinTimer' },
          { kind: 'mistakeCostAtMost', value: 1 },
        ],
      },
      unlock: { requires: ['bj-14'], minWorldStars: 20 },
      starText: [
        'Play all 25 rounds (or walk away at your limit)',
        'At least 90% correct decisions',
        'Respect your loss limit, beat the dealer timer and keep mistake cost ≤ 1 unit',
      ],
    },
  ],
};
