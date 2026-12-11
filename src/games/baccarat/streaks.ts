/** Scoreboard-myth simulation: streak lengths per shoe and what follows a streak. */
import { mulberry32, type Rng } from '../../core/rng';
import { bankerDraws } from './engine';

export type Short = 'B' | 'P' | 'T';

function shoeValues(decks: number): Uint8Array {
  const shoe = new Uint8Array(52 * decks);
  let i = 0;
  for (let d = 0; d < decks * 4; d++) for (let r = 1; r <= 13; r++) shoe[i++] = r >= 10 ? 0 : r;
  return shoe;
}

/** Deal one full shoe (to a cut card 14 cards from the end) and return the outcomes. */
export function dealShoeOutcomes(rng: Rng, decks = 8): Short[] {
  const shoe = shoeValues(decks);
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  const out: Short[] = [];
  let pos = 0;
  while (pos < shoe.length - 14) {
    let pt = (shoe[pos] + shoe[pos + 2]) % 10;
    let bt = (shoe[pos + 1] + shoe[pos + 3]) % 10;
    pos += 4;
    if (pt < 8 && bt < 8) {
      let p3: number | null = null;
      if (pt <= 5) {
        p3 = shoe[pos++];
        pt = (pt + p3) % 10;
      }
      if (bankerDraws(bt, p3)) bt = (bt + shoe[pos++]) % 10;
    }
    out.push(pt > bt ? 'P' : bt > pt ? 'B' : 'T');
  }
  return out;
}

/** Longest run of the same winner (ties ignored: they neither extend nor break a run). */
export function longestStreak(outcomes: readonly Short[]): { length: number; side: Short } {
  let best = 0;
  let side: Short = 'B';
  let run = 0;
  let prev: Short | null = null;
  for (const o of outcomes) {
    if (o === 'T') continue;
    run = o === prev ? run + 1 : 1;
    prev = o;
    if (run > best) {
      best = run;
      side = o;
    }
  }
  return { length: best, side };
}

export interface StreakStats {
  shoes: number;
  hands: number;
  longest: Record<number, number>;
  overall: Record<Short, number>;
  /** Outcome of the next hand after 3+ banker wins in a row (ties ignored in the run). */
  afterBankerRun: Record<Short, number>;
}

export function baccaratStreakStats(
  { shoes, seed, decks = 8 }: { shoes: number; seed: number; decks?: number },
  onProgress?: (d: number, t: number) => void,
): StreakStats {
  const rng = mulberry32(seed);
  const longest: Record<number, number> = {};
  const overall: Record<Short, number> = { B: 0, P: 0, T: 0 };
  const afterBankerRun: Record<Short, number> = { B: 0, P: 0, T: 0 };
  let hands = 0;
  for (let s = 0; s < shoes; s++) {
    const out = dealShoeOutcomes(rng, decks);
    hands += out.length;
    const l = longestStreak(out).length;
    longest[l] = (longest[l] ?? 0) + 1;
    let bRun = 0;
    for (const o of out) {
      overall[o]++;
      if (bRun >= 3) afterBankerRun[o]++;
      if (o === 'B') bRun++;
      else if (o === 'P') bRun = 0;
    }
    if (onProgress && s % Math.max(1, Math.floor(shoes / 100)) === 0) onProgress(s, shoes);
  }
  return { shoes, hands, longest, overall, afterBankerRun };
}

export interface AfterWinnerStats {
  shoes: number;
  /** Outcome of the hand right after a Banker win, and right after a Player win, in the same shoe. */
  afterBanker: Record<Short, number>;
  afterPlayer: Record<Short, number>;
}

/** What the scoreboard-following systems bet on: the hand after each win, in dealt shoes. */
export function nextAfterWinner({
  shoes,
  seed,
  decks = 8,
}: {
  shoes: number;
  seed: number;
  decks?: number;
}): AfterWinnerStats {
  const rng = mulberry32(seed);
  const afterBanker: Record<Short, number> = { B: 0, P: 0, T: 0 };
  const afterPlayer: Record<Short, number> = { B: 0, P: 0, T: 0 };
  for (let s = 0; s < shoes; s++) {
    const out = dealShoeOutcomes(rng, decks);
    for (let i = 1; i < out.length; i++) {
      if (out[i - 1] === 'B') afterBanker[out[i]]++;
      else if (out[i - 1] === 'P') afterPlayer[out[i]]++;
    }
  }
  return { shoes, afterBanker, afterPlayer };
}
