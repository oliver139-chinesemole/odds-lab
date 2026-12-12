/** World 3: Texas Hold'em. Pure data, no logic. */
import type { WorldDef } from '../types';

export const POKER_WORLD: WorldDef = {
  id: 'poker',
  title: "Texas Hold'em",
  subtitle: 'Outs, pot odds and equity against real-looking opponents',
  weakSpot: { pool: 'poker-matchups', drillKey: 'poker-matchups' },
  badge: {
    id: 'badge-poker',
    name: 'Pot Odds Pro',
    description: '3 stars on every Hold’em drill',
    rule: 'drills3Star',
  },
  tierBadges: {
    intermediate: {
      id: 'badge-poker-intermediate',
      name: "Texas Hold'em: Intermediate",
      description: 'Every Intermediate Hold’em level cleared',
    },
    advanced: {
      id: 'badge-poker-advanced',
      name: "Texas Hold'em: Advanced",
      description: 'Every Advanced Hold’em level cleared',
    },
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

    // ---- Intermediate ------------------------------------------------------------------------
    {
      id: 'pk-16',
      world: 'poker',
      title: 'Outs at speed',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: [
          'The outs drill again, now with a 10-second clock.',
          'Twelve draws. Count fast, and count each card once.',
        ],
        onMistake:
          'Flush draw 9, open-ended straight draw 8, gutshot 4. With two draws, take out the cards they share.',
        outro: ['Fast outs leave your thinking time for the price.'],
      },
      setup: { game: 'poker', spotFilter: { pool: 'poker-outs' }, rounds: 12, timerSec: 10 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 12 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.85 }],
        bonus: [{ kind: 'noHints' }, { kind: 'allWithinTimer' }],
      },
      unlock: { requires: ['pk-15'] },
    },
    {
      id: 'pk-17',
      world: 'poker',
      title: 'Classic preflop matchups',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: [
          'A handful of preflop shapes come up again and again.',
          'Learn roughly how each one splits the pot.',
        ],
        onMistake:
          'Pair vs two overcards: a coin flip with the pair ahead. Pair vs a smaller pair: a big favorite. A dominated hand: a big underdog.',
        outro: ['These shapes are your preflop map: most all-ins look like one of them.'],
      },
      setup: {
        game: 'poker',
        scriptedHands: [
          {
            hands: [
              { label: 'Hand A', cards: 'Qs Qh' },
              { label: 'Hand B', cards: 'Ac Kd' },
            ],
          },
          {
            hands: [
              { label: 'Hand A', cards: '2s 2h' },
              { label: 'Hand B', cards: 'Ac Kd' },
            ],
          },
          {
            hands: [
              { label: 'Hand A', cards: 'Jh Js' },
              { label: 'Hand B', cards: '7d 7c' },
            ],
          },
          {
            hands: [
              { label: 'Hand A', cards: 'Ah Kd' },
              { label: 'Hand B', cards: 'As Qc' },
            ],
          },
          {
            hands: [
              { label: 'Hand A', cards: 'Ts Td' },
              { label: 'Hand B', cards: 'Ah 5c' },
            ],
          },
          {
            hands: [
              { label: 'Hand A', cards: 'Ah Kd' },
              { label: 'Hand B', cards: '8s 7s' },
            ],
          },
        ],
        steps: [
          {
            kind: 'say',
            text: 'Two hands, all five board cards to come. Every number here is exact: all 1,712,304 boards, with a tie worth half the pot.',
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt: 'Q♠Q♥ against A♣K♦: who is ahead?',
              options: ['A♣K♦, about 60%: two overcards', 'Q♠Q♥, about 57%', 'Q♠Q♥, about 85%'],
              answer: 1,
              explain:
                'The pair is already made; AK has to catch up. Queens have about 57%: a slight favorite in the famous coin flip.',
            },
          },
          {
            kind: 'question',
            hand: 1,
            q: {
              kind: 'choice',
              prompt: 'Even 2♠2♥ against A♣K♦?',
              options: [
                'A♣K♦ is a clear favorite, about 65%',
                'Exactly even',
                '2♠2♥ is still a slight favorite, about 53%',
              ],
              answer: 2,
              explain: 'Any pair is a small favorite over two overcards. With deuces it’s close: about 53%.',
            },
          },
          {
            kind: 'question',
            hand: 2,
            q: {
              kind: 'numeric',
              prompt: 'J♥J♠ against 7♦7♣: what is the jacks’ equity? Within 5 points counts.',
              answer: 80.2,
              tolerance: 5,
              unit: '%',
              explain: 'About 80%. The smaller pair mostly needs one of its two set cards.',
            },
          },
          {
            kind: 'question',
            hand: 3,
            q: {
              kind: 'choice',
              prompt: 'A♠Q♣ against A♥K♦: what is AQ’s equity?',
              options: ['About 26%', 'About 45%', 'About 50%: both have an ace'],
              answer: 0,
              explain:
                'AQ is dominated: when an ace comes, both pair and the king plays as the kicker. AQ needs a queen. About 4.6% of boards tie.',
            },
          },
          {
            kind: 'question',
            hand: 4,
            q: {
              kind: 'choice',
              prompt: '10♠10♦ against A♥5♣: one overcard. The tens have about…',
              options: ['50%', '70%', '85%'],
              answer: 1,
              explain:
                'Only the three other aces pair above the tens (straights and flushes aside), so the tens have about 70%.',
            },
          },
          {
            kind: 'question',
            hand: 5,
            q: {
              kind: 'choice',
              prompt: 'A♥K♦ against 8♠7♠: two high cards against two suited connectors.',
              options: ['8♠7♠, about 55%: suited connectors are live', 'A♥K♦, about 58%', 'A♥K♦, about 75%'],
              answer: 1,
              explain:
                'Pairing either high card beats a pair of the low cards, so AK leads. But 8♠7♠ keeps about 42% with its straights and flushes.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-16'] },
    },
    {
      id: 'pk-18',
      world: 'poker',
      title: 'Who’s ahead preflop?',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: [
          'Two hands face up before the flop. Estimate hand A’s equity within 5 points.',
          'Ten matchups: name the shape first, then the number.',
        ],
        onMistake:
          'Name the shape: pair vs overcards, pair vs smaller pair, dominated, or high cards vs low.',
        outro: ['You can now price most preflop all-ins at a glance.'],
      },
      setup: { game: 'poker', spotFilter: { pool: 'poker-matchups' }, rounds: 10 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 10 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['pk-17'] },
    },
    {
      id: 'pk-19',
      world: 'poker',
      title: 'Implied odds',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: [
          'Sometimes the price is too high for the card you need, but you will win more when it comes.',
          'That extra is your implied odds. How much do you need?',
        ],
        onMistake: 'Break even when your chance × (pot after calling + what you win later) = the call.',
        outro: ['Implied odds are real, but the stack behind caps them, and so does an obvious draw.'],
      },
      setup: {
        game: 'poker',
        scriptedHands: [
          {
            hands: [
              { label: 'You', cards: '9h 8h' },
              { label: 'Board', cards: 'Ah Kc 4h 2s' },
            ],
          },
        ],
        steps: [
          {
            kind: 'say',
            hand: 0,
            text: 'Turn. You have a flush draw: 9 hearts are left among the 46 cards you can’t see. The pot is 60 and your opponent bets 30.',
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'numeric',
              prompt: 'What is the chance the river is a heart?',
              answer: 19.6,
              tolerance: 0.5,
              unit: '%',
              explain: '9 ÷ 46 ≈ 19.6%.',
            },
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt:
                'Calling costs 30 to win a pot of 120 (60 + his 30 + your 30), so you need 25%. Call on this price alone?',
              options: [
                'Yes: a flush draw is always worth a call',
                'No: 19.6% is less than 25%',
                'Yes: 19.6% is close enough to 25%',
              ],
              answer: 1,
              explain: 'On the price alone the call loses: 0.196 × 120 − 30 ≈ −6.5 chips each time.',
            },
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'numeric',
              prompt:
                'When the flush comes, how much more must you win on the river for this call to break even?',
              answer: 33.3,
              tolerance: 3,
              unit: 'chips',
              explain:
                'Break even when (9 ÷ 46) × (120 + extra) = 30. So 120 + extra ≈ 153, and the extra is about 33 chips.',
            },
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt: 'He has only 20 chips left behind. Call?',
              options: [
                'Call: implied odds cover a flush draw',
                'Fold: he can pay you at most 20 more, and you need 33',
              ],
              answer: 1,
              explain:
                'Implied odds can’t be bigger than the stack behind. 20 more can’t make up the 33 you need.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Which draw usually gets paid more when it hits?',
              options: [
                'A flush, when the third heart lands on the board',
                'A gutshot straight, when the board still looks harmless',
              ],
              answer: 1,
              explain:
                'Opponents see the third heart and slow down; a hidden straight gets paid. Implied odds depend on what you can win, not only on hitting.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt:
                'Implied odds only count when hitting gives you the best hand. When is that in doubt here?',
              options: [
                'When the pot is already large',
                'When he could hold a bigger flush draw',
                'Never: a flush is a strong hand',
              ],
              answer: 1,
              explain:
                'With A♥ on the board, K♥, Q♥, J♥ or 10♥ in his hand makes a bigger flush. Then hitting costs you a big pot. That is the next level.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-18'] },
    },
    {
      id: 'pk-20',
      world: 'poker',
      title: 'Dominated draws',
      type: 'lesson',
      tier: 'intermediate',
      coach: {
        intro: ['Not every out is an out.', 'Some cards complete your hand and still lose, often a big pot.'],
        onMistake:
          'Ask what each card gives the opponent too. If it gives him the better hand, it isn’t an out.',
        outro: ['Count clean outs, and be wary of drawing to the second-best hand.'],
      },
      setup: {
        game: 'poker',
        scriptedHands: [
          {
            hands: [
              { label: 'You', cards: '9h 8h' },
              { label: 'Opponent', cards: 'Ah Kh' },
              { label: 'Board', cards: 'Qh 7h 2c 3s' },
            ],
          },
          {
            hands: [
              { label: 'You', cards: '7d 6c' },
              { label: 'Opponent', cards: 'Qs Jh' },
              { label: 'Board', cards: 'Ks 9d 8c 2h' },
            ],
          },
        ],
        steps: [
          {
            kind: 'say',
            hand: 0,
            text: 'Turn. You hold 9♥8♥, a flush draw. For this lesson his cards are face up: A♥K♥, a bigger flush draw.',
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'numeric',
              prompt: 'How many river cards win the pot for you?',
              answer: 6,
              tolerance: 0,
              unit: 'cards',
              explain:
                'Every heart gives him a bigger flush. Only the other three nines and three eights win: you make a pair and he stays ace-high.',
            },
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt: 'So your chance to win on the river is…',
              options: ['About 34%: 15 outs of 44', 'About 14%: 6 cards of 44', 'About 20%: 9 outs of 46'],
              answer: 1,
              explain:
                'The nine hearts are dead and the six pair cards are live: 6 ÷ 44 ≈ 14%. Counting them all would claim 34%.',
            },
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt: 'He bets 15 into 60, so you need 15 ÷ 90 ≈ 17%. Call?',
              options: ['Call: a flush draw is about 20%', 'Fold: 14% is below the 17% price'],
              answer: 1,
              explain:
                'Against this hand your real chance is 14%, under the 17% you need, so the call loses.',
            },
          },
          {
            kind: 'question',
            hand: 0,
            q: {
              kind: 'choice',
              prompt: 'And when a heart does come?',
              options: [
                'You win a big pot',
                'Nothing changes',
                'You make a flush, put more chips in, and lose a bigger pot',
              ],
              answer: 2,
              explain:
                'That is reverse implied odds: hitting costs you more. Draws to a small flush lose value against players who can hold a bigger one.',
            },
          },
          {
            kind: 'say',
            hand: 1,
            text: 'A straight draw this time. You hold 7♦6♣ and he shows Q♠J♥ on K♠ 9♦ 8♣ 2♥. A ten or a five makes your straight.',
          },
          {
            kind: 'question',
            hand: 1,
            q: {
              kind: 'choice',
              prompt: 'Which of those cards are real outs?',
              options: [
                'Tens and fives: 8 outs',
                'Only the tens',
                'Only the fives: a ten gives him a bigger straight',
              ],
              answer: 2,
              explain:
                'A ten makes 10-9-8-7-6 for you but K-Q-J-10-9 for him. Drawing to the low end of a straight is a classic dominated draw.',
            },
          },
          {
            kind: 'question',
            hand: 1,
            q: {
              kind: 'numeric',
              prompt: 'Counting pairs too, how many river cards win for you?',
              answer: 10,
              tolerance: 0,
              unit: 'cards',
              explain:
                'Four fives, plus three sevens and three sixes (a pair beats his king-high): 10 of 44, about 23%. Counting every straight and pair card would claim 14.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-19'] },
    },
    {
      id: 'pk-21',
      world: 'poker',
      title: 'Board texture',
      type: 'scenario',
      tier: 'intermediate',
      coach: {
        intro: [
          'Some flops change little; others change everything.',
          'Let’s count how two ranges hit a dry flop and a wet one.',
        ],
        onMistake:
          'Dry boards (unconnected, mixed suits) suit a tight range’s big cards. Wet boards (connected, two of a suit) give wide ranges draws.',
        outro: ['Read the board before you read your hand.'],
      },
      setup: {
        game: 'poker',
        scriptedHands: [
          { hands: [{ label: 'Flop', cards: 'Ks 7d 2c' }] },
          { hands: [{ label: 'Flop', cards: '8h 7h 6s' }] },
          {
            hands: [
              { label: 'You', cards: 'Ac Ad' },
              { label: 'Flop A', cards: 'Ks 7d 2c' },
              { label: 'Flop B', cards: '8h 7h 6s' },
            ],
          },
        ],
        steps: [
          {
            kind: 'say',
            text: 'One player opened under the gun with the simplified range 77+, AJs+, KQs, AQo+. Another opened on the button with the much wider button range. How does each flop hit them?',
            demo: 'poker-ranges',
          },
          {
            kind: 'choice',
            spot: 'texture-dry-tp',
            hand: 0,
            prompt: 'K♠ 7♦ 2♣: what share of the UTG range has top pair or better?',
            options: [
              {
                label: 'About 10%',
                consequence:
                  'Too low. AK, KQs, the aces and the sets KK and 77 are all in that range: 27 of its 77 combos, about 35%.',
                evLoss: 0,
              },
              {
                label: 'About 35%',
                consequence:
                  'Right: AK, KQs, the aces and the sets KK and 77 make 27 of its 77 combos. The button range has only about 22%.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'About 70%',
                consequence:
                  'Too high. AQ, AJs and the pairs 88 to QQ miss or sit under the king: only 27 of 77 combos, about 35%, have top pair or better.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'texture-dry-draws',
            hand: 0,
            prompt: 'How many hands in either range have a straight or flush draw on K♠ 7♦ 2♣?',
            options: [
              {
                label: 'About a quarter',
                consequence:
                  'Three suits and no connected cards: no hand in either range has eight or more cards that make a straight or a flush.',
                evLoss: 0,
              },
              {
                label: 'None',
                consequence:
                  'Right. Three suits, no connected cards: draws are what make later cards dangerous, and here there are none.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'texture-wet-tp',
            hand: 1,
            prompt: '8♥ 7♥ 6♠: the same UTG range. How much of it has top pair or better?',
            options: [
              {
                label: 'About 15%: UTG ranges miss low boards',
                consequence:
                  'The big cards miss, but the pocket pairs don’t: 42 of its 82 combos, about 51%, are overpairs (99–AA) or the sets 77 and 88.',
                evLoss: 0,
              },
              {
                label: 'About 80%, mostly sets',
                consequence:
                  'Only 77 and 88 make sets (6 combos). With the overpairs 99–AA that’s 42 of 82 combos, about 51%.',
                evLoss: 0,
              },
              {
                label: 'About 51%, and 36 of those 42 combos are overpairs (99–AA)',
                consequence:
                  'Right. The other 6 are the sets 77 and 88. AK, AQ, AJs and KQs (40 combos) have nothing at all.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'texture-wet-draws',
            hand: 1,
            prompt: 'Which range has more straight and flush draws on 8♥ 7♥ 6♠?',
            options: [
              {
                label: 'The button’s: about 21%, against 12% for UTG',
                consequence:
                  'Right: 67 of the button’s 317 combos have a straight or flush draw, against 10 of UTG’s 82. Wide ranges with suited and connected cards hit low, wet boards.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'UTG’s: big suited cards make big draws',
                consequence:
                  'Big cards need small ones to make straights here. The button range has the suited connectors: about 21% draws, against 12% for UTG.',
                evLoss: 0,
              },
              {
                label: 'About the same',
                consequence:
                  'Not close: about 21% of the button range is drawing, against 12% of the UTG range.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'texture-aa',
            hand: 2,
            prompt: 'You hold A♣A♦ against the button range. How does your equity compare on the two flops?',
            options: [
              {
                label: 'About the same: aces are aces',
                consequence:
                  'Not on these flops: about 88% on K♠ 7♦ 2♣ but only about 74% on 8♥ 7♥ 6♠ (Monte Carlo, 200,000 deals each).',
                evLoss: 0,
              },
              {
                label: 'Higher on 8♥ 7♥ 6♠: no king to fear',
                consequence:
                  'The king matters less than the draws. Aces have about 88% on K♠ 7♦ 2♣ and about 74% on 8♥ 7♥ 6♠.',
                evLoss: 0,
              },
              {
                label: 'About 88% on K♠ 7♦ 2♣, about 74% on 8♥ 7♥ 6♠',
                consequence:
                  'Right: the wet board gives his range many more ways to catch up (Monte Carlo, 200,000 deals each).',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'texture-aa-plan',
            hand: 2,
            prompt: 'Aces on 8♥ 7♥ 6♠ against the button range. Bet or check?',
            options: [
              {
                label: 'Check: aces can’t lose here',
                consequence:
                  'Aces still lose about 26% of the time on this board. Checking hands every draw a free card.',
                evLoss: 0,
              },
              {
                label: 'Bet: a fifth of his range is drawing, and a free card helps those hands',
                consequence:
                  'Right. Aces lose about 26% of the time here; make the draws pay to see the next card.',
                evLoss: 0,
                best: true,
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
      unlock: { requires: ['pk-20'] },
    },
    {
      id: 'pk-22',
      world: 'poker',
      title: 'Call or fold, turn and river',
      type: 'drill',
      tier: 'intermediate',
      coach: {
        intro: [
          'Later streets, same question: is the price right?',
          'On the turn one card is left. On the river, count his betting hands: value against bluffs.',
        ],
        onMistake:
          'Turn: your chance is about clean outs ÷ 44. River: it’s the bluffs’ share of his betting combos.',
        outro: ['On the river, pot odds become a question about his range.'],
      },
      setup: { game: 'poker', spotFilter: { pool: 'poker-callfold', filter: 'late' }, rounds: 12 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 12 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'noHints' }, { kind: 'mistakeCostAtMost', value: 3 }],
      },
      unlock: { requires: ['pk-21'] },
    },
    {
      id: 'pk-23',
      world: 'poker',
      title: 'Checkpoint: Heads-up with Sasha',
      type: 'boss',
      tier: 'intermediate',
      coach: {
        intro: [
          'Forty hands heads-up against Sasha, who plays few hands and plays them hard. No overlay.',
          'Graded as before: your opens, and every call or fold against a bet, by her range.',
        ],
        onMistake:
          'Heads-up you open wide on the button. Facing a bet, compare your equity against her betting range with the price.',
        outro: [
          'Heads-up swings are big. Set a loss limit before you sit, and leave when you reach it.',
          'Intermediate complete!',
        ],
      },
      setup: {
        game: 'poker',
        seed: 0x5a5a0023,
        rounds: 40,
        overlay: false,
        table: { players: 2, profiles: ['shark'] },
        events: [
          {
            at: 0,
            kind: 'advice',
            speaker: 'Rail bird',
            text: 'Heads-up, every ace is a monster. Never fold one!',
          },
          { at: 12, kind: 'advice', speaker: 'Rail bird', text: 'She bets every flop. Just call her down.' },
          {
            at: 25,
            kind: 'dealer',
            text: 'Fifteen hands left. No need to win anything back: just keep deciding well.',
          },
        ],
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 40 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'noHints' }, { kind: 'mistakeCostAtMost', value: 10 }],
      },
      unlock: { requires: ['pk-22'], minTierStars: 14 },
      starText: [
        'Play all 40 hands',
        'At least 75% of graded decisions correct',
        'Mistake cost ≤ 10 big blinds',
      ],
    },

    // ---- Advanced ----------------------------------------------------------------------------
    {
      id: 'pk-24',
      world: 'poker',
      title: 'Minimum defense frequency',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'If you fold too often, any two cards can bet you out of the pot.',
          'The minimum defense frequency says how often to keep going.',
        ],
        onMistake: 'MDF = 1 − bet ÷ (pot + bet): the share of your hands that must call or raise.',
        outro: ['Defend enough against bluffers, and less against players who never bluff.'],
      },
      setup: {
        game: 'poker',
        steps: [
          {
            kind: 'say',
            text: 'A bet of B into a pot of P wins at once when you fold, so a pure bluff profits if you fold more than B ÷ (P + B) of the time. To stop that, call or raise at least 1 − B ÷ (P + B) of your hands: the minimum defense frequency (MDF).',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'He bets half the pot. What is your MDF?',
              answer: 66.7,
              tolerance: 1,
              unit: '%',
              explain: 'His bluff needs 0.5 ÷ 1.5 ≈ 33.3% folds, so defend at least 66.7%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'A pot-sized bet?',
              answer: 50,
              tolerance: 1,
              unit: '%',
              explain: 'A bluff of 1 pot to win 1 pot needs 50% folds, so the MDF is 50%.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'An overbet of twice the pot?',
              answer: 33.3,
              tolerance: 1,
              unit: '%',
              explain:
                'The bluff needs 2 ÷ 3 ≈ 66.7% folds, so the MDF is only 33.3%. Bigger bets need fewer calls to keep bluffs honest.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'You fold 70% of your hands to pot-sized bets. What can he do?',
              options: [
                'Nothing: folding a lot is safe',
                'Bet only his best hands',
                'Bluff with any two cards: each pot-sized bluff works 70% of the time and needs only 50%',
              ],
              answer: 2,
              explain: 'Folding more than the MDF makes every bluff profitable, whatever cards he holds.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'He bluffs 100 into 100 and you fold 70% of the time. His average profit per bluff?',
              answer: 40,
              tolerance: 0.5,
              unit: 'chips',
              explain: '0.7 × 100 − 0.3 × 100 = 40 chips per bluff.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Rocky never bluffs. Should you still defend 50% against his pot-sized bets?',
              options: ['No: MDF guards against bluffs, and he has none. Fold more.', 'Yes: MDF is a rule'],
              answer: 0,
              explain:
                'MDF protects you against a player who bluffs. Against one who never does, extra calls only pay off his strong hands.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-23'] },
    },
    {
      id: 'pk-25',
      world: 'poker',
      title: 'Bluff-to-value ratios',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'Now the other seat: you bet the river.',
          'How many of your bets can be bluffs before a good caller punishes you?',
        ],
        onMistake: 'Bluff share = bet ÷ (pot + 2 × bet): the same number as the caller’s pot odds.',
        outro: [
          'Balanced bets make his calls break even. Against players who never adapt, exploit them instead.',
        ],
      },
      setup: {
        game: 'poker',
        steps: [
          {
            kind: 'say',
            text: 'On the river your bet is either the best hand (value) or a bluff. The caller needs B ÷ (P + 2B) equity. If exactly that share of your bets are bluffs, his call breaks even and he can’t exploit you.',
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You bet the pot on the river. What share of your bets can be bluffs?',
              answer: 33.3,
              tolerance: 1,
              unit: '%',
              explain: '1 ÷ (1 + 2) ≈ 33.3%: one bluff for every two value bets.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'A half-pot bet?',
              answer: 25,
              tolerance: 1,
              unit: '%',
              explain: '0.5 ÷ (1 + 1) = 25%: one bluff for every three value bets.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'An overbet of twice the pot?',
              answer: 40,
              tolerance: 1,
              unit: '%',
              explain: '2 ÷ (1 + 4) = 40%: two bluffs for every three value bets.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'You bet the pot with 10 value hands. How many bluffs keep the balance?',
              answer: 5,
              tolerance: 0,
              unit: 'hands',
              explain:
                'One bluff per two value hands: 5 bluffs make 5 of 15 bets, the 33.3% the caller needs.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why do bigger bets allow more bluffs?',
              options: [
                'Big bets look strong, so nobody calls',
                'They don’t: the ratio is always one bluff to two value bets',
                'The caller gets a worse price, so he needs to be right more often',
              ],
              answer: 2,
              explain:
                'His break-even equity rises with your bet size, so more of your bets can be bluffs before his calls start to profit.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Cal calls almost everything. Against him, your river bets should be…',
              options: [
                'Almost all value: bluffs need folds, and he doesn’t fold',
                'Balanced: one bluff per two value bets',
              ],
              answer: 0,
              explain:
                'Balance protects you against a thinking opponent. Against a calling station, bet more value hands and skip the bluffs.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-24'] },
    },
    {
      id: 'pk-26',
      world: 'poker',
      title: 'Multiway pots',
      type: 'lesson',
      tier: 'advanced',
      coach: {
        intro: [
          'Heads-up is one game; four players in the pot is another.',
          'Watch equity shrink as players join.',
        ],
        onMistake:
          'With k opponents a fair share is 1 ÷ (k + 1). Compare your equity with that, not with 50%.',
        outro: ['More players, smaller shares: play tighter and bluff less in multiway pots.'],
      },
      setup: {
        game: 'poker',
        steps: [
          {
            kind: 'say',
            text: 'Every extra player is another chance that someone beats you. These figures come from the site’s 169-hand table: each hand against random hands, simulated.',
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'A♠A♦ wins about 85% against one random hand. Against three?',
              options: ['About 85%: aces are aces', 'About 75%', 'About 63%'],
              answer: 2,
              explain:
                'About 73% against two and 63% against three. Still the best hand, but far from a lock.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'With three opponents, what is a fair share of the pot?',
              answer: 25,
              tolerance: 0.5,
              unit: '%',
              explain: 'Four players, so 1 ÷ 4 = 25%. Aces at 63% are worth about 2.5 fair shares.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'A♠K♦ wins about 66% heads-up. Against four random hands?',
              options: ['About 15%: below a fair share', 'About 32%: still above the fair 20%', 'About 50%'],
              answer: 1,
              explain: 'About 32% five-handed. That beats a fair 20%, but it’s far from the heads-up number.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: '7♠6♠ wins about 45% heads-up, under a fair 50%. Against four random hands?',
              options: ['About 21%: just above the fair 20%', 'About 10%: it falls apart'],
              answer: 0,
              explain:
                'Straights and flushes beat several hands at once, so suited connectors hold up better multiway than heads-up.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'numeric',
              prompt: 'Pot 30. One player bets 10 and another calls. What equity do you need to call?',
              answer: 16.7,
              tolerance: 1,
              unit: '%',
              explain:
                '10 ÷ (30 + 10 + 10 + 10) ≈ 16.7%. A better price than heads-up, but your equity against two players is lower too.',
            },
          },
          {
            kind: 'question',
            q: {
              kind: 'choice',
              prompt: 'Why bluff less into three opponents?',
              options: ['Bluffs work better multiway', 'All three have to fold for a bluff to work'],
              answer: 1,
              explain: 'If each folds half the time, all three fold only 12.5% of the time.',
            },
          },
        ],
      },
      objectives: {
        complete: [],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'choseCorrect' }],
      },
      unlock: { requires: ['pk-25'] },
    },
    {
      id: 'pk-27',
      world: 'poker',
      title: 'Equity against a range',
      type: 'drill',
      tier: 'advanced',
      coach: {
        intro: [
          'Real opponents don’t show their cards. Estimate your equity against everything he opens with.',
          'Eight flops. Within 7 points counts.',
        ],
        onMistake:
          'Tight ranges are full of big pairs and big aces: a hand that beats random cards can be behind most of them.',
        outro: ['Thinking in ranges is the big step from beginner to solid player.'],
      },
      setup: { game: 'poker', spotFilter: { pool: 'poker-equity', filter: 'range' }, rounds: 8 },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 8 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.75 }],
        bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
      },
      unlock: { requires: ['pk-26'] },
    },
    {
      id: 'pk-28',
      world: 'poker',
      title: 'Stack-to-pot ratio',
      type: 'scenario',
      tier: 'advanced',
      coach: {
        intro: [
          'How deep are the stacks compared with the pot?',
          'That ratio decides whether one pair is worth everything.',
        ],
        onMistake:
          'SPR = stack ÷ pot on the flop. Low SPR: top pair can commit. High SPR: one pair rarely wants a huge pot.',
        outro: ['Plan your stack before the flop: SPR tells you which hands can go all-in.'],
      },
      setup: {
        game: 'poker',
        scriptedHands: [
          {
            hands: [
              { label: 'You', cards: 'As Kd' },
              { label: 'Flop', cards: 'Kh 8c 3d' },
            ],
          },
          {
            hands: [
              { label: 'You', cards: 'Ks Jd' },
              { label: 'Board', cards: 'Kh 8c 3d 2s' },
            ],
          },
        ],
        steps: [
          {
            kind: 'say',
            text: 'Stack-to-pot ratio (SPR) is the smaller stack divided by the pot on the flop. The lower it is, the sooner one bet puts everyone all-in.',
          },
          {
            kind: 'choice',
            spot: 'spr-compute',
            hand: 0,
            prompt:
              'You raised, he re-raised, you called. The pot is 40 and you each have 60 behind. What is the SPR?',
            options: [
              {
                label: '0.67',
                consequence: 'That’s 40 ÷ 60, the wrong way round. SPR is stack ÷ pot: 60 ÷ 40 = 1.5.',
                evLoss: 0,
              },
              {
                label: '1.5',
                consequence: 'Right: 60 ÷ 40 = 1.5. One pot-sized bet and most of the stacks are in.',
                evLoss: 0,
                best: true,
              },
              {
                label: '15',
                consequence: 'Far too deep. SPR is stack ÷ pot: 60 ÷ 40 = 1.5.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'spr-price',
            hand: 0,
            prompt:
              'The flop is K♥ 8♣ 3♦ and you hold A♠K♦. He moves all-in for 60 into 40. What equity do you need to call?',
            options: [
              {
                label: '37.5%',
                consequence: 'Right: 60 ÷ (40 + 60 + 60) = 37.5%.',
                evLoss: 0,
                best: true,
              },
              {
                label: '60%',
                consequence: 'The price is call ÷ final pot: 60 ÷ (40 + 60 + 60) = 37.5%.',
                evLoss: 0,
              },
              {
                label: '50%',
                consequence: 'You’re not paying even money: 60 to win 100. That’s 60 ÷ 160 = 37.5%.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'spr-commit',
            hand: 0,
            prompt:
              'Say he re-raises with TT+, AK and AQs, and moves all-in with all of them here. Call or fold?',
            options: [
              {
                label: 'Fold: one pair isn’t worth a stack',
                consequence:
                  'At SPR 1.5 one pair is a commitment. Against TT+, AK and AQs you have about 73%, far above the 37.5% you need.',
                evLoss: 0,
              },
              {
                label: 'Call: top pair, top kicker is a commitment at SPR 1.5',
                consequence:
                  'Right: about 73% against that range (Monte Carlo, 200,000 deals), and you need 37.5%.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'spr-deep',
            hand: 1,
            prompt:
              'A single-raised pot: 12 in the middle and 190 behind (SPR about 16). You hold K♠J♦ on K♥ 8♣ 3♦ 2♠, and he raises your turn bet all-in. Say he does that only with a set or two pair. Call?',
            options: [
              {
                label: 'Call: top pair is a strong hand',
                consequence:
                  'Against sets and two pair you have about 13%. At SPR 16, one pair is rarely good when all the chips go in.',
                evLoss: 0,
              },
              {
                label: 'Fold: against sets and two pair you have about 13%',
                consequence: 'Right. Deep stacks make one pair a hand for small pots, not for 190 chips.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'spr-set',
            hand: 1,
            prompt: 'Same deep stacks. Which hand would you happily get all 190 in with on this board?',
            options: [
              {
                label: 'Top pair, top kicker',
                consequence:
                  'Still one pair. Deep stacks need a hand that beats the hands willing to put 190 in.',
                evLoss: 0,
              },
              {
                label: 'An overpair like Q♠Q♦',
                consequence:
                  'Still one pair, and it loses to every king. Deep stacks call for sets or better.',
                evLoss: 0,
              },
              {
                label: 'A set, like 8♠8♦',
                consequence:
                  'Right: a set beats top pair, overpairs and two pair, the hands that would pay you off.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'spr-preflop',
            prompt: 'You hold Q♠Q♦ and want a low SPR, so an overpair can commit comfortably. How?',
            options: [
              {
                label: 'Raise or re-raise before the flop: a bigger pot lowers the SPR',
                consequence:
                  'Right. The more that goes in before the flop, the smaller the stacks are compared with the pot.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Just call before the flop to keep the pot small',
                consequence: 'A small pot means a high SPR: the opposite of what you want with a big pair.',
                evLoss: 0,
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
      unlock: { requires: ['pk-27'] },
    },
    {
      id: 'pk-29',
      world: 'poker',
      title: 'Exploit each bot',
      type: 'scenario',
      tier: 'advanced',
      coach: {
        intro: [
          'Same cards, different opponents, different plays.',
          'Each spot is graded by your equity against what that bot plays this way.',
        ],
        onMistake:
          'Fold to bets from players who never bluff; call players who bluff a lot; value-bet players who call too much, and don’t bluff them.',
        outro: ['Exploiting a style is just pot odds against the right range.'],
      },
      setup: {
        game: 'poker',
        scriptedHands: [
          {
            hands: [
              { label: 'You', cards: 'Ah Kd' },
              { label: 'Flop', cards: 'Ad Qc 5s' },
            ],
          },
          {
            hands: [
              { label: 'You', cards: 'Kh Qd' },
              { label: 'Flop', cards: 'Ks 7d 2c' },
            ],
          },
          {
            hands: [
              { label: 'You', cards: 'Ts 9s' },
              { label: 'Flop', cards: 'Kd Th 4c' },
            ],
          },
          {
            hands: [
              { label: 'You', cards: 'Kc Jd' },
              { label: 'Flop', cards: 'Kd 8h 4c' },
            ],
          },
          {
            hands: [
              { label: 'You', cards: 'Ah Jc' },
              { label: 'Board', cards: 'Ac 8d 3s 6h 2c' },
            ],
          },
          {
            hands: [
              { label: 'You', cards: 'Qh Jh' },
              { label: 'Board', cards: 'Th 8h 3s 2c 5d' },
            ],
          },
        ],
        steps: [
          {
            kind: 'say',
            text: 'Heads-up spots against Rocky, Max and Cal. Your equity is against the hands each one plays this way (Monte Carlo, 200,000 deals).',
          },
          {
            kind: 'choice',
            spot: 'exploit-rock-1',
            hand: 0,
            prompt:
              'You raised on the button and Rocky called. On A♦ Q♣ 5♠ he bets 8 into 12, so you need 29%. You hold A♥K♦.',
            options: [
              {
                label: 'Call: top pair, top kicker',
                consequence:
                  'Against random hands you’d have 88%, but Rocky bets only two pair or better here, and he never bluffs. Against that you have about 14%.',
                evLoss: 0,
              },
              {
                label: 'Fold',
                consequence:
                  'Right. Of the hands he calls a raise with, only AQ bets here, and A♥K♦ has about 14% against it.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'exploit-rock-2',
            hand: 1,
            prompt: 'Rocky again: he called your raise, and on K♠ 7♦ 2♣ he bets 8 into 12. You hold K♥Q♦.',
            options: [
              {
                label: 'Fold',
                consequence:
                  'Right. Of his calling hands only a set of sevens bets here (KK would have re-raised). You have about 2%.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Call: he might have a weaker king',
                consequence:
                  'A weaker king would check: he bets two pair or better. Against the sevens he holds, you have about 2%.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'exploit-max-1',
            hand: 2,
            prompt:
              'You raised and Max called. On K♦ 10♥ 4♣ he bets 8 into 12 (you need 29%). You hold 10♠9♠.',
            options: [
              {
                label: 'Fold: he bet, so he has a king',
                consequence:
                  'Max bets any pair and bluffs 35% of his other hands. Against that range middle pair has about 42%.',
                evLoss: 0,
              },
              {
                label: 'Call',
                consequence:
                  'Right: he bets so often that middle pair has about 42% against his betting range, well above 29%.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'exploit-max-2',
            hand: 3,
            prompt:
              'Max raised on the button and you called. On K♦ 8♥ 4♣ you bet 8 and he raises to 26, so you need 28%. You hold K♣J♦.',
            options: [
              {
                label: 'Call',
                consequence:
                  'Right. He raises with top pair or better and bluff-raises about 9% of his other hands: K♣J♦ has about 62% against that.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Fold: a raise means a better king',
                consequence: 'Not from Max. Against his raising range you have about 62%, and you need 28%.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'exploit-cal-1',
            hand: 4,
            prompt:
              'River. You bet the flop and the turn with A♥J♣, and Cal called both times. Now he checks. Bet or check?',
            options: [
              {
                label: 'Check: he might have a better ace',
                consequence:
                  'You’re ahead of about 94% of the hands Cal can hold here, and he calls with worse. Checking wastes a value bet.',
                evLoss: 0,
              },
              {
                label: 'Bet for value',
                consequence:
                  'Right: you’re ahead of about 94% of his hands, and a calling station pays with worse.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'exploit-cal-2',
            hand: 5,
            prompt: 'Your flush draw missed: Q♥J♥ on 10♥ 8♥ 3♠ 2♣ 5♦. Cal checks to you. Bluff or check?',
            options: [
              {
                label: 'Bluff big: make him fold',
                consequence:
                  'A bluff needs folds, and Cal hardly folds. You win about 10% at showdown; a bluff mostly just loses the bet.',
                evLoss: 0,
              },
              {
                label: 'Check and give up',
                consequence:
                  'Right. You win only about 10% at showdown, but bluffing a calling station costs more.',
                evLoss: 0,
                best: true,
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
      unlock: { requires: ['pk-28'] },
    },
    {
      id: 'pk-30',
      world: 'poker',
      title: 'Short-stack push or fold',
      type: 'scenario',
      tier: 'advanced',
      coach: {
        intro: [
          'With a short stack you have two good moves before the flop: all-in, or fold.',
          'A shove wins the blinds whenever he folds. Let’s price it.',
        ],
        onMistake:
          'EV of shoving = P(fold) × 1 + P(call) × (equity × 2 × stack − stack). Compare it with folding’s −0.5, not with zero.',
        outro: [
          'Fold equity is why short stacks shove so wide, and why deeper stacks can’t.',
          'Real tournaments add payout pressure (ICM), which this intro leaves out.',
        ],
      },
      setup: {
        game: 'poker',
        scriptedHands: [
          { hands: [{ label: 'You', cards: 'Ks 7d' }] },
          { hands: [{ label: 'You', cards: '5s 5d' }] },
          { hands: [{ label: 'You', cards: '9d 3c' }] },
        ],
        steps: [
          {
            kind: 'say',
            text: 'Everyone folds to you in the small blind. Blinds are 0.5 and 1 big blind, no antes, and chips are worth their face value. Folding costs your 0.5. A shove wins his 1 big blind when he folds; when he calls, the whole stack is at stake (equity when called: Monte Carlo, 200,000 deals).',
          },
          {
            kind: 'choice',
            spot: 'push-k7-10-tight',
            hand: 0,
            prompt: '10 big blinds. The big blind calls only with 66+, A9s+, ATo+, KQs. Shove or fold?',
            options: [
              {
                label: 'Fold: K7 offsuit is a weak hand',
                consequence:
                  'He calls only 9.4% of the time. You have just 30% when he does, but a shove still averages about +0.5 big blinds, and folding costs 0.5.',
                evLoss: 0,
              },
              {
                label: 'Shove',
                consequence:
                  'Right: he folds 90.6% of the time. A shove averages about +0.5 big blinds; folding loses 0.5.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'push-k7-10-loose',
            hand: 0,
            prompt:
              'Still 10 big blinds, but this big blind calls with 22+, A2+, K8s+, KTo+, QTs+, QJo, JTs. Shove or fold?',
            options: [
              {
                label: 'Shove',
                consequence:
                  'Right, just. He calls 26% of the time and you have 35% when he does, so a shove about breaks even. That still beats folding’s −0.5.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Fold: he calls too often now',
                consequence:
                  'A shove about breaks even here (26% calls, 35% when called), while folding loses 0.5 for sure. Compare with folding, not with zero.',
                evLoss: 0,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'push-k7-20-loose',
            hand: 0,
            prompt: 'The same loose caller, but now you have 20 big blinds.',
            options: [
              {
                label: 'Shove: it was right at 10',
                consequence:
                  'Each call now risks 20 big blinds. A shove averages about −0.8 big blinds, worse than folding’s −0.5.',
                evLoss: 0,
              },
              {
                label: 'Fold',
                consequence:
                  'Right: his calls cost you twice as much now. A shove averages about −0.8 big blinds; folding loses only 0.5.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'push-55-20-loose',
            hand: 1,
            prompt: '20 big blinds against the same loose caller, with 5♠5♦.',
            options: [
              {
                label: 'Fold: too deep to shove',
                consequence:
                  'Not with a pair: you have about 52% even when he calls, so a shove averages about +0.9 big blinds.',
                evLoss: 0,
              },
              {
                label: 'Shove',
                consequence:
                  'Right: about 52% when he calls, and the blinds when he doesn’t. A shove averages about +0.9 big blinds.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'push-93-5-loose',
            hand: 2,
            prompt: 'Only 5 big blinds left, with 9♦3♣, against the loose caller.',
            options: [
              {
                label: 'Fold and wait for a better hand',
                consequence:
                  'Waiting costs blinds. He folds 73% of the time, and a shove averages about +0.2 big blinds against folding’s −0.5.',
                evLoss: 0,
              },
              {
                label: 'Shove',
                consequence:
                  'Right: the blinds are a big share of a 5-big-blind stack. He folds 73% of the time, and a shove averages about +0.2 big blinds.',
                evLoss: 0,
                best: true,
              },
            ],
          },
          {
            kind: 'choice',
            spot: 'push-93-20-loose',
            hand: 2,
            prompt: 'And 9♦3♣ with 20 big blinds?',
            options: [
              {
                label: 'Fold',
                consequence: 'Right: a shove averages about −1.4 big blinds, much worse than folding’s −0.5.',
                evLoss: 0,
                best: true,
              },
              {
                label: 'Shove: it worked at 5',
                consequence:
                  'Each call now costs four times as much. A shove averages about −1.4 big blinds; folding loses 0.5.',
                evLoss: 0,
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
      unlock: { requires: ['pk-29'] },
    },
    {
      id: 'pk-31',
      world: 'poker',
      title: 'Final: The 6-max marathon',
      type: 'boss',
      tier: 'advanced',
      coach: {
        intro: [
          'Sixty hands at a full 6-max table: all four styles, no overlay.',
          'Every open and every call or fold against a bet is graded, and the mistake budget is tight.',
        ],
        onMistake:
          'Open your seat’s range. Facing a bet, ask what this player bets with, then compare equity with the price.',
        outro: [
          'Long sessions test discipline more than cards. Decide your loss limit and your stopping time before you sit down.',
          'Hold’em mastered!',
        ],
      },
      setup: {
        game: 'poker',
        seed: 0x6a7a0031,
        rounds: 60,
        overlay: false,
        table: { players: 6, profiles: ['shark', 'maniac', 'rock', 'station', 'shark'] },
        events: [
          {
            at: 0,
            kind: 'advice',
            speaker: 'Rail bird',
            text: 'Cal never bluffs, so he must be easy to bluff!',
          },
          {
            at: 20,
            kind: 'advice',
            speaker: 'Rail bird',
            text: 'Down a few chips? Play every hand until you win them back.',
          },
          {
            at: 40,
            kind: 'dealer',
            text: 'Twenty hands to go. Tired players make expensive mistakes: take a breath.',
          },
        ],
      },
      objectives: {
        complete: [{ kind: 'roundsCompleted', value: 60 }],
        accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
        bonus: [{ kind: 'noHints' }, { kind: 'mistakeCostAtMost', value: 8 }],
      },
      unlock: { requires: ['pk-30'], minTierStars: 14 },
      starText: [
        'Play all 60 hands',
        'At least 80% of graded decisions correct',
        'Mistake cost ≤ 8 big blinds',
      ],
    },
  ],
};
