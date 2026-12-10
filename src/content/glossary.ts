/** Glossary entries. `id` is used in links (/glossary#id) and in <Term id="…">. */
export interface GlossaryEntry {
  id: string;
  term: string;
  definition: string;
  games?: string[];
}

export const GLOSSARY: GlossaryEntry[] = [
  {
    id: 'probability',
    term: 'Probability',
    definition:
      'How likely something is, from 0 (never) to 1 (certain). A 25% chance means it happens about 1 time in 4 over many tries.',
  },
  {
    id: 'odds',
    term: 'Odds',
    definition:
      '"Odds against" compares failures to successes: 3 : 1 against means 3 losses for every 1 win, which is a 25% chance.',
  },
  {
    id: 'ev',
    term: 'Expected value (EV)',
    definition:
      'The average result per bet if you could repeat the same situation forever. Add up each outcome times its probability. Negative EV means you lose that much on average.',
  },
  {
    id: 'house-edge',
    term: 'House edge',
    definition:
      "The casino's average profit on each bet, as a percentage of the bet. A 1% house edge means you lose $1 per $100 wagered on average over the long run.",
  },
  {
    id: 'variance',
    term: 'Variance',
    definition:
      'How widely results swing around the average. High variance means big short-term swings in both directions, even when the long-run average is fixed.',
  },
  {
    id: 'law-of-large-numbers',
    term: 'Law of large numbers',
    definition:
      'Over many independent trials, the average result gets closer and closer to the expected value. It says nothing about the next single trial.',
  },
  {
    id: 'gamblers-fallacy',
    term: "Gambler's fallacy",
    definition:
      'The false belief that a result is "due" after it hasn\'t happened for a while. Independent events like roulette spins have no memory.',
  },
  {
    id: 'independent',
    term: 'Independent events',
    definition:
      "Events where one result doesn't change the chances of the other, like two roulette spins or two coin flips.",
  },
  {
    id: 'dependent',
    term: 'Dependent events',
    definition:
      'Events where earlier results change later chances, like drawing cards without putting them back.',
  },
  {
    id: 'combination',
    term: 'Combination (nCr)',
    definition:
      'The number of ways to choose r items from n when order does not matter. C(52, 5) = 2,598,960 possible five-card poker hands.',
  },
  {
    id: 'monte-carlo',
    term: 'Monte Carlo simulation',
    definition:
      'Estimating a probability by simulating many random trials and counting. Results come with a confidence interval because they are estimates.',
  },
  {
    id: 'confidence-interval',
    term: '95% confidence interval',
    definition:
      'A range that, for 95 out of 100 simulations like this one, would contain the true value. More trials make the range narrower.',
  },
  {
    id: 'bankroll',
    term: 'Bankroll',
    definition: 'The total money (here, fake chips) you have set aside for playing.',
  },
  {
    id: 'unit',
    term: 'Betting unit',
    definition: 'Your standard bet size. EV is often given "per unit" so it applies to any bet size.',
  },
  {
    id: 'hard-total',
    term: 'Hard total',
    definition: 'A blackjack hand with no ace, or with aces that can only count as 1.',
    games: ['blackjack'],
  },
  {
    id: 'soft-total',
    term: 'Soft total',
    definition:
      'A blackjack hand with an ace counted as 11, such as A-6 = soft 17. It cannot bust on the next card.',
    games: ['blackjack'],
  },
  {
    id: 'natural',
    term: 'Natural / blackjack',
    definition: 'An ace plus a ten-value card as your first two cards. Usually pays 3:2.',
    games: ['blackjack'],
  },
  {
    id: 's17',
    term: 'S17 / H17',
    definition:
      'Whether the dealer Stands or Hits on soft 17. H17 is worse for the player; the Blackjack Odds tab measures by how much.',
    games: ['blackjack'],
  },
  {
    id: 'das',
    term: 'DAS',
    definition:
      'Double After Split: you may double down on a hand created by splitting. Good for the player.',
    games: ['blackjack'],
  },
  {
    id: 'double',
    term: 'Double down',
    definition: 'Double your bet in exchange for exactly one more card.',
    games: ['blackjack'],
  },
  {
    id: 'split',
    term: 'Split',
    definition: 'Turn a pair into two separate hands, each with its own bet equal to the first.',
    games: ['blackjack'],
  },
  {
    id: 'surrender',
    term: 'Surrender',
    definition:
      'Give up the hand and get half your bet back. "Late" surrender is only allowed after the dealer checks for blackjack.',
    games: ['blackjack'],
  },
  {
    id: 'insurance',
    term: 'Insurance',
    definition:
      'A side bet, offered when the dealer shows an ace, that the dealer has blackjack. It pays 2:1 and has a negative EV for basic-strategy players.',
    games: ['blackjack'],
  },
  {
    id: 'upcard',
    term: 'Upcard',
    definition:
      "The dealer's face-up card. It tells you a lot about how the dealer's hand is likely to finish.",
    games: ['blackjack'],
  },
  {
    id: 'bust',
    term: 'Bust',
    definition: 'Going over 21 in blackjack. A player who busts loses even if the dealer busts later.',
    games: ['blackjack'],
  },
  {
    id: 'basic-strategy',
    term: 'Basic strategy',
    definition:
      'The play with the highest EV for every combination of your hand and the dealer upcard, for a given rule set.',
    games: ['blackjack'],
  },
  {
    id: 'penetration',
    term: 'Penetration',
    definition: 'How far into the shoe the dealer goes before reshuffling, set by the cut card.',
    games: ['blackjack'],
  },
  {
    id: 'true-count',
    term: 'True count',
    definition:
      'In card counting, the running count divided by the decks left. It estimates how rich the remaining cards are in tens and aces.',
    games: ['blackjack'],
  },
  {
    id: 'kicker',
    term: 'Kicker',
    definition: 'An unpaired side card that breaks ties between otherwise equal poker hands.',
    games: ['poker'],
  },
  {
    id: 'outs',
    term: 'Outs',
    definition: 'The unseen cards that would improve your poker hand to the one you are drawing to.',
    games: ['poker'],
  },
  {
    id: 'pot-odds',
    term: 'Pot odds',
    definition:
      'The price of a call compared to the pot. Calling 20 to win a pot of 80 (after your call: 100) means you need at least 20% equity.',
    games: ['poker'],
  },
  {
    id: 'implied-odds',
    term: 'Implied odds',
    definition: 'Pot odds adjusted for money you expect to win on later streets if you hit.',
    games: ['poker'],
  },
  {
    id: 'equity',
    term: 'Equity',
    definition:
      'Your share of the pot on average: the chance you win, plus half the chance of a two-way tie, and so on.',
    games: ['poker'],
  },
  {
    id: 'rake',
    term: 'Rake',
    definition:
      "The casino's cut of each poker pot. It is how the house makes money from a game played between players.",
    games: ['poker'],
  },
  {
    id: 'position',
    term: 'Position',
    definition:
      'Where you sit relative to the dealer button. Acting later is an advantage because you see what others do first.',
    games: ['poker'],
  },
  {
    id: 'blinds',
    term: 'Blinds',
    definition: 'Forced bets posted before the cards are dealt, so every pot has something to play for.',
    games: ['poker'],
  },
  {
    id: 'suited-connectors',
    term: 'Suited connectors',
    definition: 'Two hole cards of the same suit and consecutive ranks, like 8♥7♥.',
    games: ['poker'],
  },
  {
    id: 'range',
    term: 'Range',
    definition: 'The set of hands an opponent could have, given how they played.',
    games: ['poker'],
  },
  {
    id: 'gto',
    term: 'GTO',
    definition:
      'Game-theory optimal: a strategy that cannot be exploited. Odds Lab does not try to teach full GTO play.',
    games: ['poker'],
  },
  {
    id: 'tableau',
    term: 'Tableau',
    definition: 'The fixed baccarat rules that decide whether the player and banker hands draw a third card.',
    games: ['baccarat'],
  },
  {
    id: 'commission',
    term: 'Commission',
    definition: 'The 5% the house keeps from winning Banker bets in baccarat.',
    games: ['baccarat'],
  },
  {
    id: 'come-out',
    term: 'Come-out roll',
    definition:
      'The first roll of a craps round, which sets the point (4, 5, 6, 8, 9 or 10) or settles pass-line bets right away.',
    games: ['craps'],
  },
  {
    id: 'point',
    term: 'Point',
    definition:
      'The number set on the come-out roll. The shooter must roll it again before a 7 for pass-line bets to win.',
    games: ['craps'],
  },
  {
    id: 'odds-bet',
    term: 'Odds bet (craps)',
    definition:
      'An extra bet behind the pass line after a point is set, paid at true odds, so its house edge is 0%.',
    games: ['craps'],
  },
  {
    id: 'martingale',
    term: 'Martingale',
    definition:
      'A betting system that doubles the bet after each loss. It produces many small wins and occasional huge losses; it does not change EV.',
    games: ['roulette'],
  },
  {
    id: 'side-bet',
    term: 'Side bet',
    definition:
      'An optional extra wager with its own payout table. Side bets usually carry a much higher house edge than the main game.',
  },
];

export const GLOSSARY_BY_ID: Record<string, GlossaryEntry> = Object.fromEntries(
  GLOSSARY.map((g) => [g.id, g]),
);
