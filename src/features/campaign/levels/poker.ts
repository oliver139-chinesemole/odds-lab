/** World 3: Texas Hold'em. Pure data, no logic. */
import type { WorldDef } from '../types';

export const POKER_WORLD: WorldDef = {
  id: 'poker',
  title: "Texas Hold'em",
  subtitle: 'Outs, pot odds and equity against real-looking opponents',
  badge: {
    id: 'badge-poker',
    name: 'Pot Odds Pro',
    description: '3 stars on every Hold’em drill',
    rule: 'drills3Star',
  },
  levels: [
    {
      id: 'pk-01',
      world: 'poker',
      title: 'Hand rankings',
      type: 'lesson',
      coach: {
        intro: [
          'Poker is a different beast: you play other people, not the house.',
          'First, which hands beat which, and why.',
        ],
        onMistake: 'Rarer hands rank higher. Same category? Compare ranks, then kickers.',
        outro: ['Every ranking is just counting: rarer beats more common.'],
      },
      setup: {
        game: 'poker',
        scriptedHands: [
          {
            hands: [
              { label: 'Hand A', cards: 'Ah Kh 7h 4h 2h' },
              { label: 'Hand B', cards: 'Ts 9d 8c 7s 6h' },
            ],
          },
          {
            hands: [
              { label: 'Hand A', cards: 'Qs Qd 5c 5h 2d' },
              { label: 'Hand B', cards: 'Js Jd Jc 4h 3d' },
            ],
          },
          {
            hands: [
              { label: 'Hand A', cards: 'As Ad Kc 8h 3d' },
              { label: 'Hand B', cards: 'Ac Ah Qd Jh Td' },
            ],
          },
        ],
        steps: [
          {
            kind: 'say',
            text: 'Here are all ten categories with how often each one is dealt in five cards.',
            demo: 'poker-rankings',
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt: 'Which hand wins?',
              options: ['A: flush', 'B: straight', 'Tie'],
              answer: 0,
              explain: 'A flush (5,108 ways) is rarer than a straight (10,200), so it ranks higher.',
            },
          },
          {
            kind: 'question',
            hand: 1,
            q: {
              kind: 'choice',
              prompt: 'Which hand wins?',
              options: ['B: three of a kind', 'A: two pair', 'Tie'],
              answer: 0,
              explain: 'Three of a kind beats two pair.',
            },
          },
          {
            kind: 'question',
            hand: 2,
            q: {
              kind: 'choice',
              prompt: 'Both have a pair of aces. Who wins?',
              options: ['A: king kicker', 'B: queen kicker', 'Tie'],
              answer: 0,
              explain: 'Same pair, so compare kickers: K beats Q.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: [] },
    },
    {
      id: 'pk-02',
      world: 'poker',
      title: 'Which hand wins?',
      type: 'drill',
      coach: {
        intro: ['Seven cards each, best five count. Ten showdowns.'],
        onMistake: 'Find each player’s best five cards from their two plus the five on the board.',
        outro: ['Reading showdowns quickly frees your brain for the real decisions.'],
      },
      setup: { game: 'poker', spotFilter: { pool: 'poker-showdown' }, rounds: 10 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 10 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['pk-01'] },
    },
    {
      id: 'pk-03',
      world: 'poker',
      title: 'Betting rounds and blinds',
      type: 'lesson',
      coach: {
        intro: ['Blinds, four betting rounds, showdown.', 'Let’s walk through a hand.'],
        onMistake: 'Preflop, flop (3 cards), turn (1), river (1). Then showdown.',
        outro: ['Now you know the rhythm of a hand.'],
      },
      setup: {
        game: 'poker',
        steps: [
          { kind: 'say', text: 'Step through one full hand.', demo: 'poker-guided-hand' },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why do the blinds exist?',
              options: ['So every pot has something to win', 'To pay the dealer', 'To punish late players'],
              answer: 0,
              explain: 'Without forced bets, everyone could wait for aces.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'How many cards come on the flop?',
              options: ['3', '1', '2', '5'],
              answer: 0,
              explain: 'Flop 3, turn 1, river 1.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Someone bets 10. What is the smallest legal raise, as the new total bet?',
              answer: 20,
              tolerance: 0,
              explain: 'A raise must be at least the size of the previous bet: 10 + 10 = 20.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-02'] },
    },
    {
      id: 'pk-04',
      world: 'poker',
      title: 'Starting hands',
      type: 'lesson',
      coach: {
        intro: ['Not all starting hands are equal. Not even close.'],
        onMistake: 'Pairs and high suited cards are strongest; small offsuit gaps are weakest.',
        outro: ['Folding bad hands preflop is the cheapest money you’ll ever save.'],
      },
      setup: {
        game: 'poker',
        steps: [
          { kind: 'say', text: 'Here are the simplified opening ranges by seat.', demo: 'poker-ranges' },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'How many different two-card starting hands are there?',
              answer: 1326,
              tolerance: 0,
              explain: 'C(52,2) = 1,326.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which hand has the most equity against one random hand?',
              options: ['AA', 'AKs', 'KK', '72o'],
              answer: 0,
              explain: 'AA wins about 85% of the time against a random hand.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'How many combinations make “AKo”?',
              options: ['12', '4', '6', '16'],
              answer: 0,
              explain: '4 × 4 suits minus the 4 suited ones = 12.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-03'] },
    },
    {
      id: 'pk-05',
      world: 'poker',
      title: 'Position',
      type: 'scenario',
      coach: {
        intro: ['The same hand can be a raise from the button and a fold under the gun.'],
        onMistake: 'Early seats: tight. Late seats: wider, because you act last after the flop.',
        outro: ['Position is the closest thing to a free edge in poker.'],
      },
      setup: {
        game: 'poker',
        scriptedHands: [
          { hands: [{ label: 'You', cards: 'Kh Td' }] },
          { hands: [{ label: 'You', cards: '7s 6s' }] },
        ],
        steps: [
          {
            kind: 'choice',
            spot: 'pos-kto-utg',
            hand: 0,
            prompt:
              'You are first to act (under the gun) at a 6-max table. Everyone has folded to you. Open?',
            options: [
              {
                label: 'Fold',
                consequence:
                  'Right. KTo plays badly from early position: five players still to act behind you.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Raise',
                consequence:
                  'KTo is outside the simplified UTG range. Too many players can wake up with better hands.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'pos-kto-btn',
            hand: 0,
            prompt: 'Same KTo, but now you are on the button and it folds to you. Open?',
            options: [
              {
                label: 'Raise',
                consequence: 'Right. Only the blinds are left, and you will act last on every later street.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Fold',
                consequence: 'Too tight on the button. KTo is a standard open there.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'pos-76s-btn',
            hand: 1,
            prompt: '7♠6♠ on the button, folded to you. Open?',
            options: [
              {
                label: 'Raise',
                consequence: 'Right. Suited connectors are fine button opens in the simplified ranges.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Fold',
                consequence:
                  'A reasonable button open: it can make straights and flushes and you have position.',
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
      unlock: { requires: ['pk-04'] },
    },
    {
      id: 'pk-06',
      world: 'poker',
      title: 'Counting outs',
      type: 'drill',
      coach: {
        intro: [
          'An out is a card that makes the hand you’re drawing to.',
          'Ten draws. Count carefully: don’t count a card twice.',
        ],
        onMistake: 'Flush draw: 9 outs. Open-ended straight draw: 8. Gutshot: 4. Both: up to 15.',
        outro: ['Counting outs is step one of every drawing decision.'],
      },
      setup: { game: 'poker', spotFilter: { pool: 'poker-outs' }, rounds: 10 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 10 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['pk-05'] },
    },
    {
      id: 'pk-07',
      world: 'poker',
      title: 'The rule of 2 and 4',
      type: 'lesson',
      coach: {
        intro: [
          'A quick estimate: outs × 4% from the flop to the river, outs × 2% for one card.',
          'How good is the shortcut? Let’s check against the exact numbers.',
        ],
        onMistake: 'Exact by the river: 1 − (misses/47) × (misses−1/46).',
        outro: ['Close enough at the table, as long as you remember it overestimates big draws.'],
      },
      setup: {
        game: 'poker',
        steps: [
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Flush draw (9 outs) on the flop. Rule of 4 estimate to the river?',
              answer: 36,
              tolerance: 0.5,
              unit: '%',
              explain: '9 × 4 = 36%. The exact answer is 34.97%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'And the exact chance to hit by the river? 1 − (38/47)(37/46)',
              answer: 34.97,
              tolerance: 0.2,
              unit: '%',
              explain: '1 − 0.6503 = 34.97%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt:
                'Open-ended straight draw (8 outs) on the turn. Chance to hit on the river (exact, 46 unseen)?',
              answer: 17.39,
              tolerance: 0.2,
              unit: '%',
              explain: '8/46 ≈ 17.39%. Rule of 2 says 16%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: '15 outs (flush + straight draw). The rule of 4 says 60%. The exact chance is…',
              options: ['About 54%', 'Exactly 60%', 'About 70%'],
              answer: 0,
              explain: '1 − (32/47)(31/46) ≈ 54.1%. The shortcut overestimates big draws.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-06'] },
    },
    {
      id: 'pk-08',
      world: 'poker',
      title: 'Pot odds',
      type: 'lesson',
      coach: {
        intro: ['Should you pay to see the next card? Compare the price with your chance.'],
        onMistake: 'Needed equity = call ÷ (pot after your call).',
        outro: ['Pot odds turn “I have a feeling” into a number.'],
      },
      setup: {
        game: 'poker',
        steps: [
          { kind: 'say', text: 'Play with the calculator.', demo: 'poker-potodds' },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Pot 80, opponent bets 40. Equity needed to call?',
              answer: 25,
              tolerance: 0.5,
              unit: '%',
              explain: '40 / (80 + 40 + 40) = 25%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Pot 50, opponent bets 100 (an overbet). Equity needed?',
              answer: 40,
              tolerance: 0.5,
              unit: '%',
              explain: '100 / 250 = 40%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Your equity is 30%, the pot (with the bet) is 150 and the call is 50. EV of calling?',
              answer: 10,
              tolerance: 0.5,
              explain: '0.30 × 200 − 50 = 10.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-07'] },
    },
    {
      id: 'pk-09',
      world: 'poker',
      title: 'Call or fold?',
      type: 'drill',
      coach: {
        intro: [
          'Ten all-in decisions with a drawing hand against top pair.',
          'Compare your equity with the price. Nothing else matters here.',
        ],
        onMistake: 'Call when equity ≥ bet ÷ (pot + 2 × bet).',
        outro: ['This is the single most useful poker skill for beginners.'],
      },
      setup: { game: 'poker', spotFilter: { pool: 'poker-callfold' }, rounds: 10 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 10 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'noHints' }, { kind: 'mistakeCostAtMost', value: 3 }],
      },
      unlock: { requires: ['pk-08'] },
    },
    {
      id: 'pk-10',
      world: 'poker',
      title: 'Estimating equity',
      type: 'drill',
      coach: {
        intro: ['At the table there’s no calculator. Estimate your equity within 7 points.'],
        onMistake: 'Start from outs × 4 on the flop, then adjust for extra outs and opponent redraws.',
        outro: ['Rough estimates are enough to make good pot-odds decisions.'],
      },
      setup: { game: 'poker', spotFilter: { pool: 'poker-equity' }, rounds: 8 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 8 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.6 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 0.85 }],
      },
      unlock: { requires: ['pk-09'] },
    },
    {
      id: 'pk-11',
      world: 'poker',
      title: 'Reading bet sizes',
      type: 'scenario',
      coach: {
        intro: ['Bet sizes tell you the price before you even look at your cards.'],
        onMistake: 'Bet of x pots → needed equity x / (1 + 2x).',
        outro: ['Small bets offer good prices; huge bets demand strong hands.'],
      },
      setup: {
        game: 'poker',
        steps: [
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Opponent bets ⅓ of the pot. Equity needed to call?',
              answer: 20,
              tolerance: 0.5,
              unit: '%',
              explain: '(1/3) / (1 + 2/3) = 20%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Half-pot bet?',
              answer: 25,
              tolerance: 0.5,
              unit: '%',
              explain: '0.5 / 2 = 25%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Pot-sized bet?',
              answer: 33.3,
              tolerance: 0.5,
              unit: '%',
              explain: '1 / 3 ≈ 33.3%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Twice the pot?',
              answer: 40,
              tolerance: 0.5,
              unit: '%',
              explain: '2 / 5 = 40%.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-10'] },
    },
    {
      id: 'pk-12',
      world: 'poker',
      title: 'Bot play styles',
      type: 'scenario',
      coach: {
        intro: ['Our bots have visible styles, like real players do.', 'Adjust to who you’re facing.'],
        onMistake:
          'Bluff players who fold; value-bet players who call; respect bets from players who rarely bet.',
        outro: ['Same cards, different opponents, different best plays.'],
      },
      setup: {
        game: 'poker',
        steps: [
          {
            kind: 'choice',
            spot: 'style-station-bluff',
            prompt:
              'Cal is a calling station: he calls almost everything. You missed your draw on the river. Bluff?',
            options: [
              {
                label: 'No, check and give up',
                consequence: 'Right. A bluff needs folds, and Cal rarely folds.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Yes, bet big',
                consequence: 'Against a player who almost never folds, a bluff just loses the bet.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'style-rock-raise',
            prompt:
              'Rocky (tight-passive) suddenly raises big on the turn. You have one pair. What does that usually mean?',
            options: [
              {
                label: 'A very strong hand: be careful',
                consequence: 'Right. Passive players rarely raise without a strong hand.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'A bluff: call it down',
                consequence: 'Tight-passive players almost never bluff-raise.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'style-maniac-bet',
            prompt:
              'Max (loose-aggressive) bets every street. You hold top pair. What’s the usual adjustment?',
            options: [
              {
                label: 'Call more often: his bets include lots of weak hands',
                consequence:
                  'Right. Aggressive players bet with many weaker hands, so your bluff-catchers gain value.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Fold, he must have it',
                consequence: 'He bets too often to always have it.',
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
      unlock: { requires: ['pk-11'] },
    },
    {
      // A side level (pk-13 still follows pk-12), so adding it never re-locks anyone's progress.
      id: 'pk-ranges',
      world: 'poker',
      title: 'What a bet tells you',
      type: 'lesson',
      coach: {
        intro: [
          'At the table you see two equity numbers: against their ranges, and against random hands.',
          'This level shows why they differ, and which one to trust.',
        ],
        onMistake:
          'A bet narrows the hands a player can have. Use your equity against the hands that bet like this.',
        outro: ['Before asking “what are my odds?”, ask “what does this bet mean?”'],
      },
      setup: {
        game: 'poker',
        scriptedHands: [
          {
            hands: [
              { label: 'You', cards: 'Kh Qd' },
              { label: 'Flop', cards: 'Ks 9d 8h' },
            ],
          },
        ],
        steps: [
          {
            kind: 'say',
            hand: 0,
            text: 'You call the big blind on the button with K♥ Q♦, and the big blind checks. The flop is K♠ 9♦ 8♥: top pair with a good kicker. Against one random hand you would win about 84% of the time.',
          },
          {
            kind: 'say',
            hand: 0,
            text: 'Now the big blind bets 4 into the pot of 4. To call you need 4 ÷ 12 ≈ 33% equity. But players don’t bet with random hands, so the bet itself is information.',
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt:
                'The big blind is Rocky. After the flop he bets only with two pair or better, and he never bluffs. What does his bet tell you?',
              options: [
                'He has two pair or better, so top pair is behind',
                'Nothing: he could have anything',
              ],
              answer: 0,
              explain:
                'Rocky’s betting hands here are K9, K8 and 98. With KK, 99 or 88 he would have raised before the flop. Against those hands K♥ Q♦ wins only about 24% of the time, not 84%.',
            },
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt: 'You need 33%. Which number should decide whether you call Rocky’s bet?',
              options: [
                'Equity against the hands that bet like this (about 24%): fold',
                'Equity against random hands (about 84%): call',
              ],
              answer: 0,
              explain:
                'Pot odds compare the price with your chance against the hands you are actually facing. The table grades your calls this way, and shows the random-hand number only for comparison.',
            },
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt:
                'Now the big blind is Max. He checked before the flop, and after the flop he bets with any pair and bluffs 35% of the time. Against his bet, your equity is…',
              options: ['About the same as against random hands', 'Much lower', 'Much higher'],
              answer: 0,
              explain:
                'About 84% either way. Max bets so often that his bet says little about his hand. The more often a player bets, the closer their betting hands are to random.',
            },
          },
          {
            kind: 'say',
            text: 'At the table, the overlay and the hand review show both numbers, and your calls are graded against the ranges. Open “How the opponents play” under the table to see each opponent’s rules.',
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-12'] },
    },
    {
      id: 'pk-13',
      world: 'poker',
      title: 'Bluffing basics',
      type: 'lesson',
      coach: {
        intro: ['A bluff is just a bet with fold equity. Let’s price it.'],
        onMistake: 'Break-even fold rate = bet ÷ (pot + bet).',
        outro: ['Bluffs work when the price is right and the opponent can fold.'],
      },
      setup: {
        game: 'poker',
        steps: [
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You bluff 50 into 100. How often must they fold to break even?',
              answer: 33.3,
              tolerance: 0.5,
              unit: '%',
              explain: '50 / 150 ≈ 33.3%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You bluff 100 into 100 and they fold 40% of the time. EV?',
              answer: -20,
              tolerance: 0.5,
              explain: '0.4 × 100 − 0.6 × 100 = −20.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which bluff needs to work less often?',
              options: ['A small bluff', 'A big bluff', 'Same'],
              answer: 0,
              explain: 'Smaller bets risk less per pot won.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-12'] },
    },
    {
      id: 'pk-14',
      world: 'poker',
      title: 'Tournaments vs cash games',
      type: 'lesson',
      coach: {
        intro: ['Cash games and tournaments feel similar but behave very differently.'],
        onMistake: 'Tournament chips aren’t money, and payouts are top-heavy: variance is far higher.',
        outro: ['Know which game you’re playing, and size your bankroll for its swings.'],
      },
      setup: {
        game: 'poker',
        steps: [
          {
            kind: 'say',
            text: 'In a cash game, chips are money and you can leave any time. In a tournament, you pay a fixed buy-in, chips have no cash value, and usually only a small share of the field gets paid, with most of the money going to the top few places. That makes results far swingier.',
            demo: 'variance',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which format usually has bigger swings in results?',
              options: ['Tournaments', 'Cash games', 'They are the same'],
              answer: 0,
              explain: 'Most entrants win nothing; a few take most of the prize money.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'In a cash game, a 100-chip stack is worth…',
              options: ['Exactly 100 in money', 'Nothing until the end', 'It depends on the payout table'],
              answer: 0,
              explain: 'Cash game chips are money.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why do swings matter for how much money someone should bring?',
              options: [
                'Bigger swings need a bigger cushion to avoid going broke',
                'They don’t matter',
                'Swings always even out quickly',
              ],
              answer: 0,
              explain: 'Variance determines how deep the downswings get.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.66 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-13'] },
    },
    {
      id: 'pk-15',
      world: 'poker',
      title: 'Boss: The 6-max table',
      type: 'boss',
      coach: {
        intro: [
          'Thirty hands at a 6-max table against all four bot styles. No overlay.',
          'You’re graded on preflop opens and on every call or fold against a bet.',
        ],
        onMistake: 'Open your position’s range; facing a bet, compare equity with the price.',
        outro: ['Chips swing a lot in 30 hands. Your decisions are what count here.', "Hold'em complete!"],
      },
      setup: {
        game: 'poker',
        seed: 0x0b055115,
        rounds: 30,
        overlay: false,
        table: { players: 6, profiles: ['rock', 'maniac', 'station', 'shark', 'maniac'] },
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 30 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'noHints' }, { kind: 'mistakeCostAtMost', value: 10 }],
      },
      unlock: { requires: ['pk-14'], minWorldStars: 20 },
      starText: [
        'Play all 30 hands',
        'At least 75% of graded decisions correct',
        'Mistake cost ≤ 10 big blinds',
      ],
    },
  ],
};
