/**
 * Deterministic deals for lesson levels. A level's seed fixes the shoe, so the teaching
 * hands come out identically on every play (and in tests).
 */
import { drawFromShoe, newShoe } from '../../core/cards';
import { mulberry32 } from '../../core/rng';
import { dealRound, type BaccaratRound } from '../../games/baccarat/engine';

export function scriptedBaccaratRounds(seed: number, rounds: number): BaccaratRound[] {
  let shoe = newShoe(8, mulberry32(seed), 0.9);
  const draw = () => {
    const [c, s] = drawFromShoe(shoe);
    shoe = s;
    return c;
  };
  return Array.from({ length: rounds }, () => dealRound(draw));
}
