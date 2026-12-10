/**
 * Deterministic deals for lesson levels. A level's seed fixes the shoe, so the teaching
 * hands come out identically on every play (and in tests).
 */
import { drawFromShoe, newShoe, type Card } from '../../core/cards';
import { mulberry32 } from '../../core/rng';
import { dealRound, type BaccaratRound } from '../../games/baccarat/engine';
import { dealerShouldHit } from '../../games/blackjack/engine';
import { DEFAULT_RULES } from '../../games/blackjack/rules';

export function scriptedBaccaratRounds(seed: number, rounds: number): BaccaratRound[] {
  let shoe = newShoe(8, mulberry32(seed), 0.9);
  const draw = () => {
    const [c, s] = drawFromShoe(shoe);
    shoe = s;
    return c;
  };
  return Array.from({ length: rounds }, () => dealRound(draw));
}

/** Dealer hands played out under S17 from a seeded 6-deck shoe. */
export function scriptedDealerHands(seed: number, rounds: number): Card[][] {
  let shoe = newShoe(6, mulberry32(seed));
  const draw = () => {
    const [c, s] = drawFromShoe(shoe);
    shoe = s;
    return c;
  };
  return Array.from({ length: rounds }, () => {
    const d = [draw(), draw()];
    while (dealerShouldHit(DEFAULT_RULES, d)) d.push(draw());
    return d;
  });
}
