import { describe, expect, it } from 'vitest';
import { WHEEL_ORDER } from '../../src/components/club/TablePieces';
import { colorOf, pocketCount } from '../../src/games/roulette/wheel';

describe('roulette wheel layout (display only)', () => {
  for (const wheel of ['european', 'american'] as const) {
    it(`${wheel}: every pocket exactly once, red and black alternate between neighbours`, () => {
      const order = WHEEL_ORDER[wheel];
      expect(order).toHaveLength(pocketCount(wheel));
      expect(new Set(order).size).toBe(order.length);
      // Neighbours alternate red/black; a zero sits between two pockets of the same color.
      for (let i = 0; i < order.length; i++) {
        const [a, b] = [colorOf(order[i]), colorOf(order[(i + 1) % order.length])];
        if (a !== 'green' && b !== 'green') expect(b, `after ${order[i]}`).not.toBe(a);
      }
    });
  }
});
