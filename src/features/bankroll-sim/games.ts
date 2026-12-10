/** Bets available in the bankroll simulator, each as a per-unit payoff distribution from its engine. */
import type { GameId } from '../../config';
import { baccaratBetOutcomes } from '../../games/baccarat/probability';
import type { PayoffOutcome } from './simulateBankroll';
import { useApp } from '../../store/appStore';
import { describeRules } from '../../games/blackjack/rules';

const bjCache = new Map<string, Promise<PayoffOutcome[]>>();
/** Simulated per-hand payoff distribution of basic strategy for the user's blackjack rules. */
function blackjackOutcomes(): Promise<PayoffOutcome[]> {
  const rules = useApp.getState().settings.bjRules;
  const key = JSON.stringify(rules);
  let p = bjCache.get(key);
  if (!p) {
    p = import('../../workers/runTask').then(({ runTask }) => runTask('bjDistribution', { rules, n: 1_000_000, seed: 20261210 }).promise);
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
  { id: 'baccarat-banker', game: 'baccarat', label: 'Baccarat · Banker', outcomes: () => baccaratBetOutcomes('banker'), source: 'Exact 8-deck enumeration' },
  { id: 'baccarat-player', game: 'baccarat', label: 'Baccarat · Player', outcomes: () => baccaratBetOutcomes('player'), source: 'Exact 8-deck enumeration' },
  { id: 'baccarat-tie', game: 'baccarat', label: 'Baccarat · Tie', outcomes: () => baccaratBetOutcomes('tie'), source: 'Exact 8-deck enumeration' },
  {
    id: 'blackjack-basic',
    game: 'blackjack',
    label: 'Blackjack · basic strategy (your rules)',
    outcomes: blackjackOutcomes,
    get source() {
      return `Simulated 1,000,000 hands of basic strategy (${describeRules(useApp.getState().settings.bjRules)})`;
    },
  },
];

/** Later phases append their games here. */
export function registerBankrollOptions(opts: BankrollOption[]): void {
  for (const o of opts) if (!BANKROLL_OPTIONS.some((x) => x.id === o.id)) BANKROLL_OPTIONS.push(o);
}
