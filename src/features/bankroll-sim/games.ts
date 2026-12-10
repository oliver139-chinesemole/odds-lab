/** Bets available in the bankroll simulator, each as a per-unit payoff distribution from its engine. */
import type { GameId } from '../../config';
import { baccaratBetOutcomes } from '../../games/baccarat/probability';
import type { PayoffOutcome } from './simulateBankroll';

export interface BankrollOption {
  id: string;
  game: GameId;
  label: string;
  outcomes: () => PayoffOutcome[];
  source: string;
}

export const BANKROLL_OPTIONS: BankrollOption[] = [
  { id: 'baccarat-banker', game: 'baccarat', label: 'Baccarat · Banker', outcomes: () => baccaratBetOutcomes('banker'), source: 'Exact 8-deck enumeration' },
  { id: 'baccarat-player', game: 'baccarat', label: 'Baccarat · Player', outcomes: () => baccaratBetOutcomes('player'), source: 'Exact 8-deck enumeration' },
  { id: 'baccarat-tie', game: 'baccarat', label: 'Baccarat · Tie', outcomes: () => baccaratBetOutcomes('tie'), source: 'Exact 8-deck enumeration' },
];

/** Later phases append their games here. */
export function registerBankrollOptions(opts: BankrollOption[]): void {
  for (const o of opts) if (!BANKROLL_OPTIONS.some((x) => x.id === o.id)) BANKROLL_OPTIONS.push(o);
}
