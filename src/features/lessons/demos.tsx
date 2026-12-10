/** Demo registry: lessons refer to demos by id so lesson content stays pure data. */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const basics = () => import('./demos/BasicsDemos');
const baccarat = () => import('../../games/baccarat/components/BaccaratDemos');
const blackjack = () => import('../../games/blackjack/components/BlackjackDemos');
const poker = () => import('../../games/poker/components/PokerDemos');
const roulette = () => import('../../games/roulette/components/RouletteDemos');
const craps = () => import('../../games/craps/components/CrapsDemos');

const pick = <M,>(loader: () => Promise<M>, name: keyof M) =>
  lazy(async () => ({ default: (await loader())[name] as unknown as ComponentType }));

export const DEMOS: Record<string, LazyExoticComponent<ComponentType>> = {
  'coin-flip': pick(basics, 'CoinFlipDemo'),
  'dice-grid': pick(basics, 'DiceGridDemo'),
  'draw-cards': pick(basics, 'DrawCardsDemo'),
  combinations: pick(basics, 'CombinationsDemo'),
  'ev-builder': pick(basics, 'EVBuilderDemo'),
  'house-edge': pick(basics, 'HouseEdgeDemo'),
  variance: pick(basics, 'VarianceDemo'),
  'lln-dice': pick(basics, 'LLNDiceDemo'),
  'gamblers-fallacy': pick(basics, 'GamblersFallacyDemo'),
  'baccarat-guided-hand': pick(baccarat, 'GuidedHandDemo'),
  'baccarat-tableau': pick(baccarat, 'TableauDemo'),
  'baccarat-scoring': pick(baccarat, 'ScoringDemo'),
  'baccarat-streaks': pick(baccarat, 'StreaksDemo'),
  'baccarat-bets': pick(baccarat, 'BetsDemo'),
  'bj-guided-round': pick(blackjack, 'GuidedRoundDemo'),
  'bj-hand-value': pick(blackjack, 'HandValueDemo'),
  'bj-dealer-rules': pick(blackjack, 'DealerRulesDemo'),
  'bj-upcard': pick(blackjack, 'UpcardDemo'),
  'bj-insurance': pick(blackjack, 'InsuranceDemo'),
  'bj-counting': pick(blackjack, 'CountingDemo'),
  'bj-signals': pick(blackjack, 'SignalsDemo'),
  'poker-rankings': pick(poker, 'RankingsDemo'),
  'poker-guided-hand': pick(poker, 'GuidedHandDemo'),
  'poker-potodds': pick(poker, 'PotOddsDemo'),
  'poker-ranges': pick(poker, 'RangesDemo'),
  'roulette-bets': pick(roulette, 'BetsTableDemo'),
  'roulette-systems': pick(roulette, 'SystemsDemo'),
  'craps-bets': pick(craps, 'BetsDemo'),
  'craps-round': pick(craps, 'RoundDemo'),
};
