/** Roulette wheel definitions shared by lessons and the roulette module. */
import { randInt, type Rng } from '../../core/rng';

export type WheelType = 'european' | 'american';

/** Pocket 37 represents "00" on the American wheel. */
export const DOUBLE_ZERO = 37;

export const RED_NUMBERS: ReadonlySet<number> = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export function pocketCount(wheel: WheelType): number {
  return wheel === 'european' ? 37 : 38;
}

export function spinWheel(rng: Rng, wheel: WheelType): number {
  return randInt(rng, pocketCount(wheel));
}

export type PocketColor = 'red' | 'black' | 'green';

export function colorOf(pocket: number): PocketColor {
  if (pocket === 0 || pocket === DOUBLE_ZERO) return 'green';
  return RED_NUMBERS.has(pocket) ? 'red' : 'black';
}

export function pocketLabel(pocket: number): string {
  return pocket === DOUBLE_ZERO ? '00' : String(pocket);
}
