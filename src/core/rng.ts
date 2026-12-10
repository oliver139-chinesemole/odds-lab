/**
 * Seeded pseudo-random number generation. Every random event in Odds Lab goes through
 * an `Rng` created here, so any hand can be replayed from its seed ("Hand #xxxx").
 */

/** Returns a float in [0, 1). */
export type Rng = () => number;

/** mulberry32: tiny, fast, 32-bit state. Good enough for games and Monte Carlo teaching tools. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const createRng = mulberry32;

/** Integer in [0, n). */
export function randInt(rng: Rng, n: number): number {
  return Math.floor(rng() * n);
}

/** Fisher–Yates shuffle. Returns a new array; the input is not modified. */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Fresh non-deterministic seed (for starting a new session). Uses crypto, never Math.random. */
export function randomSeed(): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0];
}

/** Derive an independent child seed (e.g. one per simulated session) from a parent seed. */
export function deriveSeed(seed: number, index: number): number {
  let h = (seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/** Display form of a seed: "Hand #4F2A9C01". */
export function formatSeed(seed: number): string {
  return (seed >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function parseSeed(text: string): number | null {
  const clean = text.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{1,8}$/.test(clean)) return null;
  return parseInt(clean, 16) >>> 0;
}
