/**
 * Equity calculator: exact enumeration of the remaining board when the number of runouts is
 * small enough, Monte Carlo otherwise. Ties split the pot equally among the tied hands.
 */
import { nCrNumber } from '../../core/combinatorics';
import { mulberry32, type Rng } from '../../core/rng';
import { evaluate } from './evaluator';
import { rangeCombos } from './ranges';

export type Villain =
  | { kind: 'hand'; cards: [number, number] }
  | { kind: 'range'; labels: string[] }
  /** Concrete combos with relative weights (e.g. a bot's betting range, where bluffs count partly). */
  | { kind: 'weighted'; combos: [number, number][]; weights: number[] }
  | { kind: 'random' };

export interface EquityParams {
  hero: [number, number];
  villains: Villain[];
  board: number[];
  /** Max runouts to enumerate exactly (default 2,000,000). */
  exactLimit?: number;
  samples?: number;
  seed?: number;
}

export interface EquityResult {
  win: number;
  tie: number;
  lose: number;
  /** Share of the pot on average (wins + split shares). */
  equity: number;
  n: number;
  exact: boolean;
  /** 95% half-width on equity (Monte Carlo only). */
  halfWidth: number;
  ms: number;
}

const ALL = Array.from({ length: 52 }, (_, i) => i);

export function equity(p: EquityParams, onProgress?: (d: number, t: number) => void): EquityResult {
  const t0 = performance.now();
  const fixed = p.villains.every((v) => v.kind === 'hand');
  const dead = new Set<number>([
    ...p.hero,
    ...p.board,
    ...p.villains.flatMap((v) => (v.kind === 'hand' ? v.cards : [])),
  ]);
  if (dead.size !== 2 + p.board.length + p.villains.filter((v) => v.kind === 'hand').length * 2)
    throw new Error('The same card is used twice.');
  const need = 5 - p.board.length;
  const rest = ALL.filter((c) => !dead.has(c));
  const runouts = nCrNumber(rest.length, need);
  if (fixed && runouts <= (p.exactLimit ?? 2_000_000)) {
    const res = enumerateExact(p, rest, need, onProgress);
    return { ...res, exact: true, halfWidth: 0, ms: performance.now() - t0 };
  }
  const res = monteCarlo(p, p.samples ?? 100_000, mulberry32(p.seed ?? 1), onProgress);
  return { ...res, exact: false, ms: performance.now() - t0 };
}

function score(
  hands: [number, number][],
  board: Int32Array,
  buf: Int32Array,
): { heroShare: number; heroWins: boolean; tie: boolean } {
  buf.set(board, 2);
  let best = -1;
  let heroScore = 0;
  let nBest = 0;
  for (let i = 0; i < hands.length; i++) {
    buf[0] = hands[i][0];
    buf[1] = hands[i][1];
    const s = evaluate(buf, 7);
    if (i === 0) heroScore = s;
    if (s > best) {
      best = s;
      nBest = 1;
    } else if (s === best) nBest++;
  }
  if (heroScore < best) return { heroShare: 0, heroWins: false, tie: false };
  return { heroShare: 1 / nBest, heroWins: nBest === 1, tie: nBest > 1 };
}

function enumerateExact(
  p: EquityParams,
  rest: number[],
  need: number,
  onProgress?: (d: number, t: number) => void,
) {
  const hands: [number, number][] = [
    p.hero,
    ...p.villains.map((v) => (v as { cards: [number, number] }).cards),
  ];
  const board = new Int32Array(5);
  board.set(p.board);
  const buf = new Int32Array(7);
  let n = 0;
  let win = 0;
  let tie = 0;
  let share = 0;
  const total = nCrNumber(rest.length, need);
  const step = Math.max(1, Math.floor(total / 100));
  const k = p.board.length;
  const rec = (start: number, depth: number) => {
    if (depth === need) {
      const r = score(hands, board, buf);
      n++;
      share += r.heroShare;
      if (r.heroWins) win++;
      else if (r.tie) tie++;
      if (onProgress && n % step === 0) onProgress(n, total);
      return;
    }
    for (let i = start; i <= rest.length - (need - depth); i++) {
      board[k + depth] = rest[i];
      rec(i + 1, depth + 1);
    }
  };
  if (need === 0) {
    const r = score(hands, board, buf);
    return {
      win: r.heroWins ? 1 : 0,
      tie: r.tie ? 1 : 0,
      lose: r.heroShare === 0 ? 1 : 0,
      equity: r.heroShare,
      n: 1,
    };
  }
  rec(0, 0);
  return { win: win / n, tie: tie / n, lose: (n - win - tie) / n, equity: share / n, n };
}

function monteCarlo(p: EquityParams, samples: number, rng: Rng, onProgress?: (d: number, t: number) => void) {
  const baseDead = new Set<number>([
    ...p.hero,
    ...p.board,
    ...p.villains.flatMap((v) => (v.kind === 'hand' ? v.cards : [])),
  ]);
  const ranges = p.villains.map((v) =>
    v.kind === 'range' ? rangeCombos(v.labels, [...baseDead]) : v.kind === 'weighted' ? v.combos : null,
  );
  if (ranges.some((r) => r && r.length === 0))
    throw new Error('A villain range has no possible hands with these cards.');
  // Cumulative weights for weighted villains; dead-card combos get weight 0.
  const cums = p.villains.map((v) => {
    if (v.kind !== 'weighted') return null;
    let acc = 0;
    const out = v.combos.map((c, i) => (acc += baseDead.has(c[0]) || baseDead.has(c[1]) ? 0 : v.weights[i]));
    if (!(acc > 0)) throw new Error('A villain range has no possible hands with these cards.');
    return out;
  });
  const board = new Int32Array(5);
  const buf = new Int32Array(7);
  const used = new Uint8Array(52);
  let win = 0;
  let tie = 0;
  let share = 0;
  let sumSq = 0;
  let n = 0;
  const step = Math.max(1, Math.floor(samples / 100));
  for (let s = 0; s < samples; s++) {
    used.fill(0);
    for (const c of baseDead) used[c] = 1;
    const hands: [number, number][] = [p.hero];
    let ok = true;
    for (let v = 0; v < p.villains.length && ok; v++) {
      const vil = p.villains[v];
      if (vil.kind === 'hand') hands.push(vil.cards);
      else if (vil.kind === 'range' || vil.kind === 'weighted') {
        const combos = ranges[v]!;
        const cum = cums[v];
        let tries = 0;
        let pick: [number, number];
        do pick = combos[cum ? weightedIndex(cum, rng) : Math.floor(rng() * combos.length)];
        while ((used[pick[0]] || used[pick[1]]) && ++tries < 100);
        if (used[pick[0]] || used[pick[1]]) ok = false;
        else {
          used[pick[0]] = used[pick[1]] = 1;
          hands.push(pick);
        }
      } else {
        const a = drawFree(used, rng);
        const b = drawFree(used, rng);
        hands.push([a, b]);
      }
    }
    if (!ok) continue;
    board.set(p.board);
    for (let i = p.board.length; i < 5; i++) board[i] = drawFree(used, rng);
    const r = score(hands, board, buf);
    n++;
    share += r.heroShare;
    sumSq += r.heroShare * r.heroShare;
    if (r.heroWins) win++;
    else if (r.tie) tie++;
    if (onProgress && s % step === 0) onProgress(s, samples);
  }
  const eq = share / n;
  const variance = Math.max(0, sumSq / n - eq * eq);
  return {
    win: win / n,
    tie: tie / n,
    lose: (n - win - tie) / n,
    equity: eq,
    n,
    halfWidth: 1.96 * Math.sqrt(variance / n),
  };
}

/** Index i with probability proportional to its weight, given cumulative weights. */
function weightedIndex(cum: number[], rng: Rng): number {
  const r = rng() * cum[cum.length - 1];
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] > r) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

function drawFree(used: Uint8Array, rng: Rng): number {
  let c: number;
  do c = Math.floor(rng() * 52);
  while (used[c]);
  used[c] = 1;
  return c;
}

/**
 * Exact equity of a known hand against one opponent holding one of `combos` (optionally
 * weighted): every combo not blocked by the known cards, every remaining runout, ties split.
 * Each combo leaves the same number of runouts, so the result is the weighted mean of the
 * per-combo equities. Your score per runout is computed once and reused for every combo.
 * Needs a flop or later (preflop would be millions of runouts per combo).
 */
export function equityVsCombos(
  hero: [number, number],
  combos: readonly (readonly [number, number])[],
  board: readonly number[],
  weights?: readonly number[],
): { equity: number; combos: number; runouts: number } {
  if (board.length < 3) throw new Error('equityVsCombos needs at least a flop.');
  const known = new Set([...hero, ...board]);
  const unseen = ALL.filter((c) => !known.has(c));
  const need = 5 - board.length;
  // Every runout (0, 1 or 2 cards), with your score on it.
  const r0: number[] = [];
  const r1: number[] = [];
  const mine: number[] = [];
  const buf = new Int32Array(7);
  buf.set(board, 2);
  const scoreOf = (a: number, b: number, x: number, y: number) => {
    buf[0] = a;
    buf[1] = b;
    if (need >= 1) buf[board.length + 2] = x;
    if (need === 2) buf[6] = y;
    return evaluate(buf, 7);
  };
  const add = (x: number, y: number) => {
    r0.push(x);
    r1.push(y);
    mine.push(scoreOf(hero[0], hero[1], x, y));
  };
  if (need === 0) add(-1, -1);
  else if (need === 1) for (const x of unseen) add(x, -1);
  else
    for (let i = 0; i < unseen.length; i++)
      for (let j = i + 1; j < unseen.length; j++) add(unseen[i], unseen[j]);

  let total = 0;
  let weightSum = 0;
  let used = 0;
  let runouts = 0;
  for (let c = 0; c < combos.length; c++) {
    const [a, b] = combos[c];
    const w = weights ? weights[c] : 1;
    if (known.has(a) || known.has(b) || !(w > 0)) continue;
    let share = 0;
    let n = 0;
    for (let k = 0; k < r0.length; k++) {
      const x = r0[k];
      const y = r1[k];
      if (x === a || x === b || y === a || y === b) continue;
      const theirs = scoreOf(a, b, x, y);
      share += mine[k] > theirs ? 1 : mine[k] === theirs ? 0.5 : 0;
      n++;
    }
    total += (w * share) / n;
    weightSum += w;
    used++;
    runouts = n;
  }
  if (!used) throw new Error('A villain range has no possible hands with these cards.');
  return { equity: total / weightSum, combos: used, runouts };
}

/** Equity of a hand against `k` random opponents (Monte Carlo), used by bots and the overlay. */
export function equityVsRandom(
  hero: [number, number],
  board: number[],
  k: number,
  samples: number,
  rng: Rng,
): number {
  const villains: Villain[] = Array.from({ length: Math.max(1, k) }, () => ({ kind: 'random' }));
  return monteCarlo({ hero, villains, board }, samples, rng).equity;
}
