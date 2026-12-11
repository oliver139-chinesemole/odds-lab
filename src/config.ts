/** Site-wide constants. Rename the site here. */
export const SITE_NAME = 'Odds Lab';

export const REPO_URL = 'https://github.com/oliver139-chinesemole/odds-lab';
export const LIVE_URL = 'https://oliver139-chinesemole.github.io/odds-lab/';

export const FOOTER_NOTICE = `${SITE_NAME} is an educational tool. No real money is involved. Casino games have a house edge; over time, the house wins.`;

export type GameId = 'baccarat' | 'blackjack' | 'poker' | 'roulette' | 'craps';

export const GAMES: { id: GameId; name: string; blurb: string; houseBanked: boolean }[] = [
  {
    id: 'blackjack',
    name: 'Blackjack',
    blurb: 'The game where your decisions matter most against the house.',
    houseBanked: true,
  },
  {
    id: 'poker',
    name: "Texas Hold'em",
    blurb: 'Hand rankings, outs, pot odds and equity against other players.',
    houseBanked: false,
  },
  {
    id: 'baccarat',
    name: 'Baccarat',
    blurb: 'No decisions to make, only which bet to choose. The simplest place to start.',
    houseBanked: true,
  },
  {
    id: 'roulette',
    name: 'Roulette',
    blurb: 'Every bet type, the zero(s), and why betting systems fail.',
    houseBanked: true,
  },
  {
    id: 'craps',
    name: 'Craps',
    blurb: 'Dice probabilities, the pass line and the free odds bet.',
    houseBanked: true,
  },
];

export const GAME_TABS = ['learn', 'odds', 'strategy', 'train', 'play'] as const;
export type GameTab = (typeof GAME_TABS)[number];
export const TAB_LABELS: Record<GameTab, string> = {
  learn: 'Learn',
  odds: 'Odds',
  strategy: 'Strategy',
  train: 'Train',
  play: 'Play',
};

export const STARTING_CHIPS = 1000;
