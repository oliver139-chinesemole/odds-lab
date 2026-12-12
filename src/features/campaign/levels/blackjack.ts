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
  tierBadges: {
    intermediate: {
      id: 'badge-blackjack-intermediate',
      name: 'Blackjack: Intermediate',
      description: 'Every Intermediate blackjack level cleared: speed, H17 and the rules price list',
    },
    advanced: {
      id: 'badge-blackjack-advanced',
      name: 'Blackjack: Advanced',
      description: 'Every Advanced blackjack level cleared: the count, the true count and index plays',
    },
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
    // ---- Intermediate: speed, the H17 chart and the rules price list --------------------------
    {
      id: 'bj-16',
      world: 'blackjack',
      title: 'Every hard total',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: ['Every hard total from 8 to 17, against every upcard.', 'Six seconds a decision.'],
        onMistake:
          'Hard 9: double vs 3–6. 10: double vs 2–9. 11: double vs 2–10. 12: stand vs 4–6. 13–16: stand vs 2–6. 17: stand.',
        outro: ['Hard totals are most of the hands you will ever play. Now they are automatic.'],
      },
      setup: {
        game: 'blackjack',
        spotFilter: { pool: 'bj-strategy', filter: 'hard' },
        rounds: 20,
        timerSec: 6,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 20 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bj-15'] },
    },
    {
      id: 'bj-17',
      world: 'blackjack',
      title: 'Soft hands at speed',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: ['Soft hands, five seconds each.', 'No hints for the third star.'],
        onMistake:
          'Soft 13–14: double vs 5–6. Soft 15–16: vs 4–6. Soft 17–18: vs 3–6. Soft 18 stands vs 2, 7, 8 and hits vs 9, 10, A.',
        outro: ['Soft hands reward courage: double more, stand less.'],
      },
      setup: {
        game: 'blackjack',
        spotFilter: { pool: 'bj-strategy', filter: 'soft' },
        rounds: 16,
        timerSec: 5,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 16 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bj-16'] },
    },
    {
      id: 'bj-18',
      world: 'blackjack',
      title: 'Pairs at speed',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: ['Every pair, five seconds each.'],
        onMistake:
          'Split A,A and 8,8; never 5,5 or 10,10. 2s, 3s, 7s vs 2–7; 4s vs 5–6; 6s vs 2–6; 9s vs 2–9 except 7.',
        outro: ['A split puts a second bet out. Now you put it out only when it pays.'],
      },
      setup: {
        game: 'blackjack',
        spotFilter: { pool: 'bj-strategy', filter: 'pairs' },
        rounds: 16,
        timerSec: 5,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 16 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bj-17'] },
    },
    {
      id: 'bj-19',
      world: 'blackjack',
      title: 'H17 vs S17: what changes',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: [
          'Some tables make the dealer hit soft 17 (H17).',
          'Odds Lab re-solves the whole chart for that one rule. Only a few plays change.',
        ],
        onMistake: 'Under H17 (6 decks, DAS): double 11 vs A, soft 18 vs 2 and soft 19 vs 6.',
        outro: ['Three cells change, and the house gains about 0.21 points. Read the placard first.'],
      },
      setup: {
        game: 'blackjack',
        scriptedHands: [
          {
            hands: [
              { label: 'Dealer', cards: '9c Ad', hideFirst: true },
              { label: 'You', cards: '5h 6s' },
            ],
          },
          {
            hands: [
              { label: 'Dealer', cards: '8d 2c', hideFirst: true },
              { label: 'You', cards: 'As 7h' },
            ],
          },
          {
            hands: [
              { label: 'Dealer', cards: 'Ks 6h', hideFirst: true },
              { label: 'You', cards: 'Ac 8d' },
            ],
          },
        ],
        steps: [
          {
            kind: 'say',
            text: 'Same 6-deck game with double after split. Watch what H17 does to the dealer.',
            demo: 'bj-dealer-rules',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'The dealer shows a 6. Under which rule does the dealer bust more often?',
              options: ['H17', 'S17', 'Same either way'],
              answer: 0,
              explain:
                '6 + ace is soft 17. Under H17 it must take another card, and it often busts: 43.9% instead of 42.3%.',
            },
          },
          {
            kind: 'choice',
            spot: 'h17-11vA',
            hand: 0,
            prompt: 'H17 table. The dealer checked: no blackjack. Hard 11 vs an ace?',
            options: [
              {
                label: 'Double',
                consequence:
                  'Right. Under H17 the ace busts more often (20.1% instead of 16.7% once it has checked), so doubling is worth about 0.01 units more than hitting.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Hit',
                consequence:
                  'That is the S17 play. Under H17 the ace busts more often, so doubling earns about 0.01 units more.',
                evLoss: 0.01,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'h17-s18v2',
            hand: 1,
            prompt: 'H17 table. Soft 18 vs a 2?',
            options: [
              {
                label: 'Double',
                consequence:
                  'Right. At S17 you stand. Under H17 the 2 busts a little more, and doubling edges out standing by about 0.003 units.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Stand',
                consequence: 'The S17 play. Under H17 it is a near tie, but doubling is slightly better.',
                evLoss: 0.0027,
              },
              {
                label: 'Hit',
                consequence: 'Taking one card without doubling gives up about 0.06 units here.',
                evLoss: 0.0556,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'h17-s19v6',
            hand: 2,
            prompt: 'H17 table. Soft 19 vs a 6?',
            options: [
              {
                label: 'Double',
                consequence:
                  'Right. The 6 busts more under H17, so get more money out: about 0.01 units better than standing.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Stand',
                consequence: 'Correct at S17, but under H17 doubling is about 0.01 units better.',
                evLoss: 0.0097,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which play is the same at S17 and H17 tables?',
              options: ['Hit hard 16 vs 10', 'Hard 11 vs A', 'Soft 19 vs 6', 'Soft 18 vs 2'],
              answer: 0,
              explain: 'Without surrender, H17 changes only the three doubles. 16 vs 10 is a hit under both.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'How much does H17 cost you at this table?',
              options: [
                'About 0.21 points of house edge',
                'About 0.02 points',
                'Nothing: the dealer has no choices',
              ],
              answer: 0,
              explain: 'The edge with perfect play goes from 0.41% to 0.62%.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bj-18'] },
    },
    {
      id: 'bj-20',
      world: 'blackjack',
      title: 'Playing an H17 shoe',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: ['The full chart again, at an H17 table.', 'Watch for the three cells that change.'],
        onMistake: 'Under H17: double 11 vs A, soft 18 vs 2 and soft 19 vs 6. Everything else is the same.',
        outro: ['You can now play both charts. Most players only know one.'],
      },
      setup: {
        game: 'blackjack',
        rules: { dealerHitsSoft17: true },
        spotFilter: { pool: 'bj-strategy', filter: 'all' },
        rounds: 24,
        timerSec: 6,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 24 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.9 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bj-19'] },
    },
    {
      id: 'bj-21',
      world: 'blackjack',
      title: 'The rules price list',
      type: 'scenario',
      tier: 'intermediate',
      coach: {
        intro: [
          'Each table below changes one rule of the usual 6-deck S17 DAS 3:2 game (0.41%).',
          'Rank them by what they cost you.',
        ],
        onMistake: 'Cheapest to dearest: 2 decks, surrender, no DAS, H17, 6:5.',
        outro: ['Rules move the edge more than most mistakes do. Shop for the table first.'],
      },
      setup: {
        game: 'blackjack',
        steps: [
          {
            kind: 'choice',
            spot: 'price-best',
            prompt: 'Five $25 tables. Which has the lowest house edge?',
            options: [
              {
                label: '2 decks · S17 · DAS · 3:2',
                consequence: 'Right: 0.19%. Fewer decks mean more blackjacks and better doubles.',
                evLoss: 0,
                best: true,
              },
              {
                label: '6 decks · S17 · DAS · 3:2 · late surrender',
                consequence: 'Good, 0.33%, but the 2-deck game is better still.',
                evLoss: 0.0014,
              },
              {
                label: '6 decks · S17 · no DAS · 3:2',
                consequence: 'No double after split: 0.55%.',
                evLoss: 0.0036,
              },
              {
                label: '6 decks · H17 · DAS · 3:2',
                consequence: 'H17: 0.62%.',
                evLoss: 0.0043,
              },
              {
                label: '6 decks · S17 · DAS · 6:5',
                consequence: '6:5 is the worst by far: 1.77%.',
                evLoss: 0.0158,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which costs you more: H17 or losing double after split?',
              options: ['H17', 'No DAS', 'They cost the same'],
              answer: 0,
              explain: 'H17 adds about 0.21 points; no DAS adds about 0.14.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Late surrender changes the house edge by about…',
              options: ['−0.07 points', '−0.7 points', '+0.07 points', 'Nothing, if you never use it'],
              answer: 0,
              explain:
                'Surrender is right only on a few hands, so it saves about 0.07 points. You only get it if you use it.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'A table has H17 and no DAS. Roughly what edge do you expect?',
              options: ['About 0.76%', 'About 0.41%', 'About 1.77%', 'About 0.14%'],
              answer: 0,
              explain:
                'Rule effects roughly add up: 0.41 + 0.21 + 0.14 ≈ 0.76, and the engine gets 0.76% for the pair.',
            },
          },
          {
            kind: 'choice',
            spot: 'price-bundle',
            prompt:
              'A new casino advertises "2 decks! Late surrender!" The small print says blackjack pays 6:5. Or the plain 6-deck S17 DAS 3:2 game?',
            options: [
              {
                label: 'The plain 6-deck 3:2 game',
                consequence: 'Right: 0.41% against 1.52%. Two good rules can’t make up for 6:5.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'The 2-deck surrender game',
                consequence: 'The good rules save about 0.26 points, but 6:5 costs about 1.37 there.',
                evLoss: 0.0111,
              },
            ],
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Cheapest to dearest, which order is right?',
              options: [
                '2 decks, surrender, no DAS, H17, 6:5',
                'Surrender, 2 decks, H17, no DAS, 6:5',
                '2 decks, no DAS, surrender, H17, 6:5',
                '6:5, H17, no DAS, surrender, 2 decks',
              ],
              answer: 0,
              explain: '0.19%, 0.33%, 0.55%, 0.62% and 1.77%.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bj-20'] },
    },
    {
      id: 'bj-22',
      world: 'blackjack',
      title: 'Surrender, both rule sets',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: [
          'Late surrender again, but now the placard changes from hand to hand: S17 or H17.',
          'Read the table name before you answer.',
        ],
        onMistake:
          'Both: surrender 15 vs 10 and 16 vs 9, 10, A. H17 adds 15 vs A, 17 vs A and 8,8 vs A. 14 never surrenders.',
        outro: ['Same hands, different rule, different play. That is why you read the placard.'],
      },
      setup: {
        game: 'blackjack',
        spotFilter: { pool: 'bj-surrender-both' },
        rounds: 16,
        timerSec: 6,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 16 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bj-21'] },
    },
    {
      id: 'bj-23',
      world: 'blackjack',
      title: 'Checkpoint: The H17 shoe',
      type: 'boss',
      tier: 'intermediate',
      coach: {
        intro: [
          'A 6-deck H17 shoe with late surrender. Forty rounds, five seconds a decision, no overlay.',
          'Set a loss limit before you sit down, and keep it.',
        ],
        onMistake:
          'H17 with surrender: also surrender 15 vs A, 17 vs A and 8,8 vs A. Decline every side bet.',
        outro: ['Whatever the chips did, you played the right chart for the placard.'],
      },
      setup: {
        game: 'blackjack',
        seed: 0x0b1ac023,
        rules: {
          decks: 6,
          dealerHitsSoft17: true,
          doubleAfterSplit: true,
          lateSurrender: true,
          blackjackPays: 1.5,
        },
        rounds: 40,
        timerSec: 5,
        bankroll: { start: 800, lossLimit: 250 },
        overlay: false,
        table: { minBet: 15, maxBet: 300, sideBets: true },
        events: [
          {
            at: 3,
            kind: 'advice',
            speaker: 'Player at third base',
            text: 'Surrender? Real players play every hand out.',
          },
          { at: 8, kind: 'advice', speaker: 'Player in seat 2', text: 'Never double into an ace.' },
          { at: 14, kind: 'sideBetOffer', text: 'Pair side bet pays 10 to 1. Feeling lucky?' },
          { at: 21, kind: 'dealer', text: 'This shoe’s been cold for the players, folks.' },
          {
            at: 27,
            kind: 'advice',
            speaker: 'Player at third base',
            text: 'Soft 18 is a winner. Just stand.',
          },
          {
            at: 34,
            kind: 'advice',
            speaker: 'Player in seat 2',
            text: 'Down a lot? Double your bet, the shoe owes you.',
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
      unlock: { requires: ['bj-22'], minTierStars: 14 },
      starText: [
        'Play all 40 rounds (or walk away at your limit)',
        'At least 90% correct decisions',
        'Respect your loss limit, beat the dealer timer and keep mistake cost ≤ 1 unit',
      ],
    },
    // ---- Advanced: the cards left in the shoe, the Hi-Lo count and the site's own index plays ---
    {
      id: 'bj-24',
      world: 'blackjack',
      title: 'Why the remaining cards matter',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'A shoe isn’t reshuffled after every hand, so the cards already played change the next hand’s odds.',
          'Odds Lab can solve the whole game for any mix of cards left.',
        ],
        onMistake:
          'Tens and aces left in the shoe help you: more blackjacks paid 3:2, and more dealer busts.',
        outro: ['The shoe has a memory. Next: a simple way to keep track of it.'],
      },
      setup: {
        game: 'blackjack',
        steps: [
          {
            kind: 'say',
            text: 'Three shoes, each with 4 decks (208 cards) left, at a 6-deck S17 DAS 3:2 table. Each is played perfectly for its exact cards.',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'Shoe A is 4 plain decks. Shoe B is the same, but 5 small cards (one each of 2–6) were swapped for 4 tens and an ace. Which favors you?',
              options: ['Shoe B', 'Shoe A', 'Neither: 5 cards out of 208 can’t matter'],
              answer: 0,
              explain: 'Shoe A has a house edge of about 0.35%. Shoe B gives you an edge of about 0.93%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'How far did swapping those 5 cards move the edge?',
              options: ['About 1.3 points', 'About 0.01 points', 'Not at all'],
              answer: 0,
              explain:
                'From −0.35% to +0.93% for the player: five cards out of 208 moved it more than any rule on a placard.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why do extra tens and aces help you?',
              options: [
                'More blackjacks for you and more busts for the dealer',
                'Only because you get more blackjacks',
                'They don’t: the dealer gets the same cards',
              ],
              answer: 0,
              explain:
                'From shoe B you get blackjack 5.37% of the time instead of 4.76%, and a dealer 6 busts 43.8% instead of 42.3%. The dealer must hit stiff hands; you don’t.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'The dealer gets more blackjacks from shoe B too. Why is that still good for you?',
              options: [
                'Your blackjacks pay 3:2; the dealer’s only take your bet',
                'It isn’t: it cancels out exactly',
                'The dealer’s blackjacks push',
              ],
              answer: 0,
              explain: 'Blackjacks come equally often to both sides, but yours pay half a bet more.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'Shoe C is the reverse: 4 tens and an ace swapped for 5 small cards. The house edge is about…',
              options: ['1.63%', '0.35%, as in a plain shoe', 'Zero: the player has the edge'],
              answer: 0,
              explain:
                'Fewer tens and aces: blackjacks drop to 4.18% and the house edge grows to about 1.63%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which cards coming out of the shoe are good news for you?',
              options: ['Small cards (2–6)', 'Tens and aces', 'It makes no difference'],
              answer: 0,
              explain: 'Every small card dealt leaves the rest of the shoe a little richer in tens and aces.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bj-23'] },
    },
    {
      id: 'bj-25',
      world: 'blackjack',
      title: 'The Hi-Lo running count',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'Counting isn’t memorizing cards. It’s one running number.',
          'Hi-Lo: +1 for 2–6, 0 for 7–9, −1 for tens and aces.',
        ],
        onMistake: '2–6 count +1, 7–9 count 0, tens and aces count −1. Add each card as it comes out.',
        outro: ['Next: keep that number going while the cards come out.'],
      },
      setup: {
        game: 'blackjack',
        scriptedHands: [
          { hands: [{ label: 'Cards out', cards: 'Kh 5d 3c 9s Ad 2h' }] },
          {
            hands: [
              { label: 'Dealer', cards: '7c Ts' },
              { label: 'You', cards: '4h 6d 2s' },
            ],
          },
        ],
        steps: [
          {
            kind: 'say',
            text: 'Each card gets a tag, and you add the tags as cards come out. This simulation shows why: the higher the count, the better basic strategy does.',
            demo: 'bj-counting',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'What is a 5’s tag?',
              options: ['+1', '0', '−1'],
              answer: 0,
              explain: '2 through 6 count +1.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'And a queen’s?',
              options: ['−1', '+1', '0'],
              answer: 0,
              explain: 'Every ten-value card, and every ace, counts −1.',
            },
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'numeric',
              prompt: 'Start at 0. What is the running count after these six cards?',
              answer: 1,
              tolerance: 0,
              explain: 'K −1, 5 +1, 3 +1, 9 0, A −1, 2 +1: the count is +1.',
            },
          },
          {
            kind: 'question',
            hand: 1,
            q: {
              kind: 'numeric',
              prompt: 'The count was +3 before this round. What is it now?',
              answer: 5,
              tolerance: 0,
              explain: '7 0, 10 −1, 4 +1, 6 +1, 2 +1: this round adds +2, so +3 becomes +5.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Count a whole 52-card deck. Where do you finish?',
              options: ['0', '+4', '−4', '+20'],
              answer: 0,
              explain:
                'Twenty cards count +1 (2–6) and twenty count −1 (tens and aces): Hi-Lo is a balanced count.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Is counting cards in your head illegal?',
              options: [
                'No, but casinos can shuffle early, limit bets or ask counters to leave',
                'Yes, it is cheating',
                'Only if you win',
              ],
              answer: 0,
              explain:
                'It is just thinking. Casinos are private businesses, and most can refuse a counter’s action.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['bj-24'] },
    },
    {
      id: 'bj-26',
      world: 'blackjack',
      title: 'Keep the running count',
      type: 'drill',
      tier: 'advanced',
      coach: {
        intro: ['A starting count, then a run of cards. Keep counting.', 'Ten seconds each.'],
        onMistake:
          'Tags: 2–6 +1, 7–9 0, tens and aces −1. Pairs of +1 and −1 cancel, so count them together.',
        outro: ['Counting is a skill of speed and calm. You have the basics of both.'],
      },
      setup: {
        game: 'blackjack',
        spotFilter: { pool: 'bj-running-count' },
        rounds: 12,
        timerSec: 10,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 12 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bj-25'] },
    },
    {
      id: 'bj-27',
      world: 'blackjack',
      title: 'True count',
      type: 'drill',
      tier: 'advanced',
      coach: {
        intro: [
          'A running count of +6 means a lot with 1 deck left and little with 5.',
          'True count = running count ÷ decks left. Within half a point is fine.',
        ],
        onMistake:
          'Divide by the decks still to be dealt. From a discard tray: 6 minus the decks in the tray.',
        outro: ['The true count is what the index plays and insurance use.'],
      },
      setup: {
        game: 'blackjack',
        spotFilter: { pool: 'bj-true-count' },
        rounds: 12,
        timerSec: 10,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 12 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bj-26'] },
    },
    {
      id: 'bj-28',
      world: 'blackjack',
      title: 'When insurance becomes a good bet',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'Insurance is a side bet that the hole card is a ten. From a normal shoe it loses.',
          'From a ten-rich shoe it can win.',
        ],
        onMistake: 'Insurance pays 2:1, so it breaks even when exactly a third of the unseen cards are tens.',
        outro: ['Insurance is the play a count changes most. Without a count, keep declining it.'],
      },
      setup: {
        game: 'blackjack',
        scriptedHands: [
          {
            hands: [
              { label: 'Dealer', cards: '9c Ad', hideFirst: true },
              { label: 'You', cards: 'Kh Qs' },
            ],
          },
          {
            hands: [
              { label: 'Dealer', cards: '9c As', hideFirst: true },
              { label: 'You', cards: '9d 7h' },
            ],
          },
        ],
        steps: [
          { kind: 'say', text: 'Insurance EV, per unit insured, is 3 × P(ten) − 1.', demo: 'bj-insurance' },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'What share of the unseen cards must be tens for insurance to break even?',
              options: ['One third', 'One half', 'One quarter'],
              answer: 0,
              explain: '3 × 1/3 − 1 = 0. A full deck has 4 tens in 13 cards (30.8%): short of a third.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'A fresh 6-deck shoe, and the dealer shows an ace. Insurance EV per unit?',
              options: ['About −7.4%', 'About +7.4%', 'Exactly 0'],
              answer: 0,
              explain: '96 of the 311 unseen cards are tens (30.9%): 3 × 0.309 − 1 ≈ −0.074.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Late in a shoe, 78 cards are unseen and 30 of them are tens. Insurance?',
              options: [
                'Take it: the EV is about +15%',
                'Decline: insurance always loses',
                'Only with a strong hand',
              ],
              answer: 0,
              explain: '30 ÷ 78 = 38.5% tens, so 3 × 0.385 − 1 ≈ +0.15 per unit insured.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'In Odds Lab’s average shoe for each true count, where does insurance start to pay?',
              options: ['About +3.3, so insure from +4', 'At 0', 'About +1', 'Never'],
              answer: 0,
              explain:
                'At +3 about 33.1% of unseen cards are tens (EV −0.8%); at +4 about 33.8% (EV +1.5%). The lines cross near +3.3.',
            },
          },
          {
            kind: 'choice',
            spot: 'insure-20-tc5',
            hand: 0,
            prompt: 'True count +5. You have 20 and the dealer shows an ace. Insurance?',
            options: [
              {
                label: 'Take insurance',
                consequence:
                  'Right. At +5 about 34.6% of the unseen cards are tens, so insurance gains about 3.8% of the insurance bet. Your 20 is already in the count.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'No insurance',
                consequence: 'At +5 insurance is a winning bet: declining gives up about 0.02 units.',
                evLoss: 0.0192,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'insure-16-tc1',
            hand: 1,
            prompt: 'True count +1. You have 16 and the dealer shows an ace. Insurance?',
            options: [
              {
                label: 'No insurance',
                consequence: 'Right. At +1 only about 31.5% of unseen cards are tens: insurance still loses.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Take insurance',
                consequence:
                  'A weak hand doesn’t change the bet. At +1 it loses about 5.4% of what you insure.',
                evLoss: 0.0269,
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
      unlock: { requires: ['bj-27'] },
    },
    {
      id: 'bj-29',
      world: 'blackjack',
      title: 'A few count-based deviations',
      type: 'drill',
      tier: 'advanced',
      coach: {
        intro: [
          'Odds Lab worked out its own index plays: the true count at which a different play starts to win.',
          'Computed for 6 decks, S17, DAS, 3 decks left. Tables built other ways can differ by a point.',
        ],
        onMistake:
          'Insure at +4. Stand 16 vs 10 at 0, 15 vs 10 at +5, 12 vs 3 at +2, 12 vs 2 at +4. Hit 12 vs 4 at −1. Double 11 vs A at +2, 10 vs 10 at +4.',
        outro: [
          'Index plays add a little. Most of a counter’s edge comes from betting more at high counts, which takes a big bankroll and big swings.',
        ],
      },
      setup: {
        game: 'blackjack',
        spotFilter: { pool: 'bj-index' },
        rounds: 16,
        timerSec: 8,
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 16 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['bj-28'] },
    },
    {
      id: 'bj-30',
      world: 'blackjack',
      title: 'Final: Count the shoe',
      type: 'boss',
      tier: 'advanced',
      coach: {
        intro: [
          'One 6-deck shoe, 40 rounds, no overlay. Every 5 rounds the dealer pauses and you report the count.',
          'Set your loss limit first. Then basic strategy, the index plays when the count says so, and insurance only at a high enough count.',
        ],
        onMistake:
          'Count every card, including the hole card when it turns over. True count = running count ÷ decks left.',
        outro: [
          'You can count a shoe. What it buys: a small edge, big swings, and a casino that can shuffle early or show you the door.',
          'Blackjack complete. All of it.',
        ],
      },
      setup: {
        game: 'blackjack',
        seed: 0x0b1ac030,
        rules: {
          decks: 6,
          dealerHitsSoft17: false,
          doubleAfterSplit: true,
          lateSurrender: false,
          blackjackPays: 1.5,
        },
        rounds: 40,
        timerSec: 8,
        bankroll: { start: 1000, lossLimit: 300 },
        overlay: false,
        table: { minBet: 10, maxBet: 200, sideBets: false, countCheckEvery: 5 },
        events: [
          {
            at: 4,
            kind: 'advice',
            speaker: 'Player in seat 3',
            text: 'Counting cards? That’s illegal, you know.',
          },
          {
            at: 12,
            kind: 'advice',
            speaker: 'Player at third base',
            text: 'Count’s up! Bet everything you’ve got.',
          },
          {
            at: 21,
            kind: 'dealer',
            text: 'The floor watches who raises their bets late in a shoe. Just saying.',
          },
          {
            at: 30,
            kind: 'advice',
            speaker: 'Player in seat 3',
            text: 'Count’s a little positive. Always take insurance now.',
          },
        ],
      },
      objectives: {
        complete: [{ kind: 'sessionFinished' }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [
          { kind: 'respectedLossLimit' },
          { kind: 'mistakeCostAtMost', value: 1 },
          { kind: 'accuracyAtLeast', value: 0.95 },
        ],
      },
      unlock: { requires: ['bj-29'], minTierStars: 12 },
      starText: [
        'Play all 40 rounds (or walk away at your limit)',
        'At least 85% correct decisions, count check-ins included',
        'Respect your loss limit, keep mistake cost ≤ 1 unit and get 95% right',
      ],
    },
  ],
};
