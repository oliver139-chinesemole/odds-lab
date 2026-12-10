/** Worker-side computations used by lesson demos. Pure functions of (params) with a seeded RNG. */
import { mulberry32 } from '../../core/rng';
import { colorOf, spinWheel } from '../../games/roulette/wheel';

export interface StreakParams {
  streak: number;
  spins: number;
  seed: number;
}

export interface StreakResult {
  spins: number;
  occurrences: number;
  next: { red: number; black: number; green: number };
}

/**
 * Spin a European wheel `spins` times. Every time the previous `streak` spins were all red,
 * record the color of the next spin.
 */
export function streakNext(
  { streak, spins, seed }: StreakParams,
  onProgress?: (d: number, t: number) => void,
): StreakResult {
  const rng = mulberry32(seed);
  let run = 0;
  const next = { red: 0, black: 0, green: 0 };
  const step = Math.max(1, Math.floor(spins / 100));
  for (let i = 0; i < spins; i++) {
    const c = colorOf(spinWheel(rng, 'european'));
    if (run >= streak) next[c]++;
    run = c === 'red' ? run + 1 : 0;
    if (onProgress && i % step === 0) onProgress(i, spins);
  }
  return { spins, occurrences: next.red + next.black + next.green, next };
}

/** Longest run of one color (red or black; green breaks runs) in each of `sessions` sessions of `spins` spins. */
export function longestRuns({
  sessions,
  spins,
  seed,
}: {
  sessions: number;
  spins: number;
  seed: number;
}): number[] {
  const rng = mulberry32(seed);
  const out: number[] = [];
  for (let s = 0; s < sessions; s++) {
    let best = 0;
    let run = 0;
    let prev = '';
    for (let i = 0; i < spins; i++) {
      const c = colorOf(spinWheel(rng, 'european'));
      if (c === 'green') {
        run = 0;
      } else {
        run = c === prev ? run + 1 : 1;
      }
      prev = c;
      if (run > best) best = run;
    }
    out.push(best);
  }
  return out;
}
