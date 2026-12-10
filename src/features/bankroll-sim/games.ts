/** Bets available in the bankroll simulator, each as a per-unit payoff distribution from its engine. */
import type { GameId } from '../../config';
import { baccaratBetOutcomes } from '../../games/baccarat/probability';
import type { PayoffOutcome } from './simulateBankroll';
import { useApp } from '../../store/appStore';
import { describeRules } from '../../games/blackjack/rules';
import { rouletteOutcomes } from '../../games/roulette/engine';
import { allCrapsBets } from '../../games/craps/engine';
import { fracToNumber } from '../../core/combinatorics';

const crapsBet = (id: string): PayoffOutcome[] => {
  // Line bets resolve as win/lose (don't pass also pushes on 12); EV is exact, the two-outcome shape is a simplification.
  const ev = fracToNumber(allCrapsBets().find((b) => b.id === id)!.ev);
  return [
    { p: (1 + ev) / 2, value: 1 },
    { p: (1 - ev) / 2, value: -1 },
  ];
};

const bjCache = new Map<string, Promise<PayoffOutcome[]>>();
/** Simulated per-hand payoff distribution of basic strategy for the user's blackjack rules. */
function blackjackOutcomes(): Promise<PayoffOutcome[]> {
  const rules = useApp.getState().settings.bjRules;
  const key = JSON.stringify(rules);
  let p = bjCache.get(key);
  if (!p) {
    p = import('../../workers/runTask').then(
      ({ runTask }) => runTask('bjDistribution', { rules, n: 1_000_000, seed: 20261210 }).promise,
    );
    bjCache.set(key, p);
  }
  return p;
}

export interface BankrollOption {
  id: string;
  game: GameId;
  label: string;
  outcomes: () => PayoffOutcome[] | Promise<PayoffOutcome[]>;
  source: string;
}

export const BANKROLL_OPTIONS: BankrollOption[] = [
  {
    id: 'baccarat-banker',
    game: 'baccarat',
    label: 'Baccarat · Banker',
    outcomes: () => baccaratBetOutcomes('banker'),
    source: 'Exact 8-deck enumeration',
  },
  {
    id: 'baccarat-player',
    game: 'baccarat',
    label: 'Baccarat · Player',
    outcomes: () => baccaratBetOutcomes('player'),
    source: 'Exact 8-deck enumeration',
  },
  {
    id: 'baccarat-tie',
    game: 'baccarat',
    label: 'Baccarat · Tie',
    outcomes: () => baccaratBetOutcomes('tie'),
    source: 'Exact 8-deck enumeration',
  },
  {
    id: 'blackjack-basic',
    game: 'blackjack',
    label: 'Blackjack · basic strategy (your rules)',
    outcomes: blackjackOutcomes,
    get source() {
      return `Simulated 1,000,000 hands of basic strategy (${describeRules(useApp.getState().settings.bjRules)})`;
    },
  },
  {
    id: 'roulette-eu-red',
    game: 'roulette',
    label: 'Roulette · European · red',
    outcomes: () => rouletteOutcomes('red', 'european'),
    source: 'Exact: 18/37 to win',
  },
  {
    id: 'roulette-us-red',
    game: 'roulette',
    label: 'Roulette · American · red',
    outcomes: () => rouletteOutcomes('red', 'american'),
    source: 'Exact: 18/38 to win',
  },
  {
    id: 'roulette-eu-straight',
    game: 'roulette',
    label: 'Roulette · European · single number',
    outcomes: () => rouletteOutcomes('straight', 'european'),
    source: 'Exact: 1/37 to win 35',
  },
  {
    id: 'craps-pass',
    game: 'craps',
    label: 'Craps · pass line',
    outcomes: () => crapsBet('pass'),
    source: 'Exact pass-line EV (−7/495), as win/lose',
  },
];

/** Later phases append their games here. */
export function registerBankrollOptions(opts: BankrollOption[]): void {
  for (const o of opts) if (!BANKROLL_OPTIONS.some((x) => x.id === o.id)) BANKROLL_OPTIONS.push(o);
}
