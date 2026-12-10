/** Blackjack table rules. Casino rules vary; defaults follow the common US 6-deck shoe game. */

export type DoubleRule = 'any' | '9-11' | '10-11';

export interface RuleConfig {
  decks: 1 | 2 | 6 | 8;
  /** H17 when true, S17 when false. */
  dealerHitsSoft17: boolean;
  /** DAS: may double down after splitting. */
  doubleAfterSplit: boolean;
  /** Which two-card hard totals may double. */
  doubleOn: DoubleRule;
  /** Maximum hands a player may split into (2 = no re-split). */
  maxSplitHands: 2 | 3 | 4;
  resplitAces: boolean;
  /** Usually split aces get exactly one card each. */
  hitSplitAces: boolean;
  /** Late surrender: give up half the bet after the dealer checks for blackjack. */
  lateSurrender: boolean;
  /** 1.5 = 3:2, 1.2 = 6:5. */
  blackjackPays: 1.5 | 1.2;
  /** Dealer checks for blackjack with an A or 10 up (US "peek"). */
  dealerPeeks: boolean;
  /** Fraction of the shoe dealt before the cut card. */
  penetration: number;
}

export const DEFAULT_RULES: RuleConfig = {
  decks: 6,
  dealerHitsSoft17: false,
  doubleAfterSplit: true,
  doubleOn: 'any',
  maxSplitHands: 4,
  resplitAces: false,
  hitSplitAces: false,
  lateSurrender: false,
  blackjackPays: 1.5,
  dealerPeeks: true,
  penetration: 0.75,
};

/** Short placard text, e.g. "6 decks · S17 · DAS · BJ pays 3:2". */
export function describeRules(r: RuleConfig): string {
  const parts = [
    `${r.decks} deck${r.decks > 1 ? 's' : ''}`,
    r.dealerHitsSoft17 ? 'H17' : 'S17',
    r.doubleAfterSplit ? 'DAS' : 'no DAS',
    r.doubleOn === 'any' ? 'double any 2' : `double ${r.doubleOn}`,
    r.lateSurrender ? 'late surrender' : 'no surrender',
    `BJ pays ${r.blackjackPays === 1.5 ? '3:2' : '6:5'}`,
  ];
  if (!r.dealerPeeks) parts.push('no peek (ENHC)');
  return parts.join(' · ');
}
