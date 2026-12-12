/**
 * French "call bets" on the single-zero wheel: named bundles of ordinary splits, streets (the 0-2-3
 * trio), corners and straight-ups. Their EV comes from enumerating all 37 pockets.
 */
import { frac, type Fraction } from '../../core/combinatorics';
import { BET_INFO, type BetType } from './engine';
import { pocketCount } from './wheel';

export interface BundlePiece {
  type: BetType;
  numbers: number[];
  chips: number;
}

export interface CallBet {
  name: string;
  /** Every number the bundle wins on. */
  covers: number[];
  bets: BundlePiece[];
}

const piece = (type: BetType, numbers: number[], chips = 1): BundlePiece => ({ type, numbers, chips });
const coveredBy = (bets: BundlePiece[]) => [...new Set(bets.flatMap((b) => b.numbers))].sort((a, b) => a - b);
const call = (name: string, bets: BundlePiece[]): CallBet => ({ name, covers: coveredBy(bets), bets });

export const CALL_BETS = {
  voisins: call('Voisins du zéro', [
    piece('street', [0, 2, 3], 2),
    piece('split', [4, 7]),
    piece('split', [12, 15]),
    piece('split', [18, 21]),
    piece('split', [19, 22]),
    piece('corner', [25, 26, 28, 29], 2),
    piece('split', [32, 35]),
  ]),
  tiers: call('Tiers du cylindre', [
    piece('split', [5, 8]),
    piece('split', [10, 11]),
    piece('split', [13, 16]),
    piece('split', [23, 24]),
    piece('split', [27, 30]),
    piece('split', [33, 36]),
  ]),
  orphelins: call('Orphelins', [
    piece('straight', [1]),
    piece('split', [6, 9]),
    piece('split', [14, 17]),
    piece('split', [17, 20]),
    piece('split', [31, 34]),
  ]),
  jeuZero: call('Jeu zéro', [
    piece('split', [0, 3]),
    piece('split', [12, 15]),
    piece('straight', [26]),
    piece('split', [32, 35]),
  ]),
} satisfies Record<string, CallBet>;

/** Net chips a bundle wins or loses when `pocket` lands. */
export function bundleNet(bets: readonly BundlePiece[], pocket: number): number {
  return bets.reduce(
    (s, b) => s + (b.numbers.includes(pocket) ? b.chips * BET_INFO[b.type].pays : -b.chips),
    0,
  );
}

/** Exact EV of a bundle on the single-zero wheel: the average net over all 37 pockets. */
export function bundleEV(bets: readonly BundlePiece[]): Fraction {
  const n = pocketCount('european');
  let total = 0;
  for (let p = 0; p < n; p++) total += bundleNet(bets, p);
  return frac(total, n);
}

/** Chance a call bet wins something: numbers covered ÷ 37. */
export const coverFraction = (c: CallBet): Fraction => frac(c.covers.length, pocketCount('european'));
