/**
 * Basic-strategy generator. For every two-card hand and dealer upcard it computes the expected
 * value of each legal action under the chosen rules, then builds the chart cell for each total
 * by weighting the two-card hands that make it by how likely they are to be dealt.
 *
 * Model (documented in METHODOLOGY.md):
 * - The shoe composition removes the upcard and the player's two cards.
 * - The dealer's final distribution is computed exactly for that composition (recursion with
 *   depletion), conditioned on "no dealer blackjack" when the dealer peeks with an A or 10 up.
 * - Player draws deplete the shoe; the dealer's distribution is not re-computed for each player
 *   draw (a standard, very small approximation).
 * - Split hands are valued as 2 × one hand, with re-split options valued recursively.
 */
import type { RuleConfig } from './rules';
import {
  compTotal,
  dealerDistribution,
  fullShoe,
  removeCards,
  type Comp,
  type DealerDist,
  DBJ,
  DBUST,
} from './probability';

export type ActionKey = 'hit' | 'stand' | 'double' | 'split' | 'surrender';
export type CellEVs = Partial<Record<ActionKey, number>> & { hit: number; stand: number };

export interface StrategyCell {
  evs: CellEVs;
  /** Actions from best to worst EV. When the best isn't allowed (e.g. double on 3 cards) use the next. */
  ranked: ActionKey[];
}

export interface StrategyTable {
  rulesKey: string;
  /** hard[total][up], total 4..20, up 1..10 (1 = ace). */
  hard: StrategyCell[][];
  /** soft[total][up], total 13..20. */
  soft: StrategyCell[][];
  /** pair[value][up], value 1..10. */
  pair: StrategyCell[][];
  /**
   * EV per hand of perfect play under this model, summed over every possible deal
   * (naturals, dealer peek and all two-card hands). −overallEV is the computed house edge.
   */
  overallEV: number;
}

export const rulesKey = (r: RuleConfig) =>
  [
    r.decks,
    r.dealerHitsSoft17,
    r.doubleAfterSplit,
    r.doubleOn,
    r.maxSplitHands,
    r.resplitAces,
    r.hitSplitAces,
    r.lateSurrender,
    r.dealerPeeks,
    r.blackjackPays,
  ].join('|');

function canDouble(rules: RuleConfig, hard: number, hasAce: boolean): boolean {
  if (rules.doubleOn === 'any') return true;
  const soft = hasAce && hard + 10 <= 21;
  if (soft) return false;
  return rules.doubleOn === '9-11' ? hard >= 9 && hard <= 11 : hard >= 10 && hard <= 11;
}

const totalOf = (hard: number, hasAce: boolean) => (hasAce && hard + 10 <= 21 ? hard + 10 : hard);

/** EV of standing on each total 0..21 against a dealer distribution. */
function standTable(D: DealerDist): number[] {
  const out: number[] = [];
  for (let t = 0; t <= 21; t++) {
    let win = D[DBUST];
    let lose = D[DBJ];
    for (let k = 0; k < 5; k++) {
      const d = 17 + k;
      if (d < t) win += D[k];
      else if (d > t) lose += D[k];
    }
    out.push(win - lose);
  }
  return out;
}

/** Hit/stand recursion for one starting composition. */
class Player {
  private memo = new Map<string, number>();
  private work: Comp;
  private remaining: number;
  constructor(
    base: Comp,
    private stand: number[],
  ) {
    this.work = base.slice();
    this.remaining = compTotal(base);
  }
  /** Best of stand / hit for a hand (no double or split from here on). */
  best(hard: number, hasAce: boolean): number {
    const t = totalOf(hard, hasAce);
    if (t > 21) return -1;
    if (t === 21) return this.stand[21];
    return Math.max(this.stand[t], this.hit(hard, hasAce));
  }
  hit(hard: number, hasAce: boolean): number {
    const key = `${hard}|${hasAce ? 1 : 0}|${this.work.join(',')}`;
    const m = this.memo.get(key);
    if (m !== undefined) return m;
    let ev = 0;
    const n = this.remaining;
    for (let v = 1; v <= 10; v++) {
      const cnt = this.work[v];
      if (!cnt) continue;
      const p = cnt / n;
      this.work[v]--;
      this.remaining--;
      ev += p * this.best(hard + v, hasAce || v === 1);
      this.work[v]++;
      this.remaining++;
    }
    this.memo.set(key, ev);
    return ev;
  }
  double(hard: number, hasAce: boolean): number {
    let ev = 0;
    const n = this.remaining;
    for (let v = 1; v <= 10; v++) {
      const cnt = this.work[v];
      if (!cnt) continue;
      const t = totalOf(hard + v, hasAce || v === 1);
      ev += (cnt / n) * (t > 21 ? -2 : 2 * this.stand[t]);
    }
    return ev;
  }
}

/** The shoe before the upcard and the player's cards come out: a fresh shoe unless `comp` is given. */
const startShoe = (rules: RuleConfig, comp?: Comp) => comp ?? fullShoe(rules.decks);

function setup(rules: RuleConfig, up: number, removed: number[], comp?: Comp) {
  const base = removeCards(startShoe(rules, comp), [up, ...removed]);
  const peek = rules.dealerPeeks && (up === 1 || up === 10);
  const D = dealerDistribution(up, base, { h17: rules.dealerHitsSoft17, peek });
  return { base, D, stand: standTable(D), peek };
}

/**
 * EVs of every legal action for the two-card hand (a, b) against upcard `up`, dealt from a fresh
 * shoe or from the shoe composition `comp` (before the upcard and the hand are removed).
 */
export function handEVs(rules: RuleConfig, up: number, a: number, b: number, comp?: Comp): CellEVs {
  const { base, D, stand, peek } = setup(rules, up, [a, b], comp);
  const hard = a + b;
  const hasAce = a === 1 || b === 1;
  const player = new Player(base, stand);
  const t = totalOf(hard, hasAce);
  const evs: CellEVs = { stand: stand[t], hit: player.hit(hard, hasAce) };
  if (canDouble(rules, hard, hasAce)) evs.double = player.double(hard, hasAce);
  if (rules.lateSurrender) evs.surrender = peek ? -0.5 : -0.5 - 0.5 * D[DBJ];
  if (a === b) evs.split = splitEV(rules, up, a, comp);
  return evs;
}

/** EV of splitting a pair of `r` (both hands together, per original unit bet). */
export function splitEV(rules: RuleConfig, up: number, r: number, comp?: Comp): number {
  const { base, stand } = setup(rules, up, [r, r], comp);
  const aces = r === 1;
  const n = compTotal(base);
  // play[v]: best EV of one split hand [r, v] without re-splitting.
  const play: number[] = [];
  for (let v = 1; v <= 10; v++) {
    if (!base[v]) {
      play[v] = 0;
      continue;
    }
    const comp = base.slice();
    comp[v]--;
    const hard = r + v;
    const hasAce = aces || v === 1;
    const t = totalOf(hard, hasAce);
    if (aces && !rules.hitSplitAces) {
      play[v] = stand[t];
      continue;
    }
    const p = new Player(comp, stand);
    let best = Math.max(stand[t], p.hit(hard, hasAce));
    if (rules.doubleAfterSplit && canDouble(rules, hard, hasAce))
      best = Math.max(best, p.double(hard, hasAce));
    play[v] = best;
  }
  const canResplit = !aces || rules.resplitAces;
  const V = (k: number): number => {
    let ev = 0;
    for (let v = 1; v <= 10; v++) {
      if (!base[v]) continue;
      const p = base[v] / n;
      let val = play[v];
      if (v === r && canResplit && k < rules.maxSplitHands) val = Math.max(val, 2 * V(k + 1));
      ev += p * val;
    }
    return ev;
  };
  return 2 * V(2);
}

function rank(evs: CellEVs): ActionKey[] {
  return (Object.entries(evs) as [ActionKey, number][]).sort((x, y) => y[1] - x[1]).map(([k]) => k);
}

function weighted(items: { w: number; evs: CellEVs }[]): StrategyCell {
  const total = items.reduce((s, i) => s + i.w, 0);
  const keys = Object.keys(items[0].evs) as ActionKey[];
  const evs = { hit: 0, stand: 0 } as CellEVs;
  for (const k of keys) {
    if (!items.every((i) => i.evs[k] !== undefined)) continue;
    evs[k] = items.reduce((s, i) => s + (i.w / total) * (i.evs[k] as number), 0);
  }
  return { evs, ranked: rank(evs) };
}

const cache = new Map<string, StrategyTable>();

/**
 * Build (or fetch from cache) the full strategy table for a rule set, for a fresh shoe or for a
 * given shoe composition `comp` (then the chart is the best play for that exact shoe, and
 * overallEV is the EV per hand of dealing one round from it).
 */
export function buildStrategy(rules: RuleConfig, comp?: Comp): StrategyTable {
  const key = comp ? `${rulesKey(rules)}#${comp.join(',')}` : rulesKey(rules);
  const hit = cache.get(key);
  if (hit) return hit;
  const hard: StrategyCell[][] = [];
  const soft: StrategyCell[][] = [];
  const pair: StrategyCell[][] = [];
  const full = startShoe(rules, comp);
  const N = compTotal(full);
  let overallEV = 0;
  for (let up = 1; up <= 10; up++) {
    const pUp = full[up] / N;
    const shoe = removeCards(full, [up]);
    const n = compTotal(shoe);
    const hardItems: Record<number, { w: number; evs: CellEVs; pair: boolean }[]> = {};
    const softItems: Record<number, { w: number; evs: CellEVs }[]> = {};
    for (let a = 1; a <= 10; a++) {
      for (let b = a; b <= 10; b++) {
        const pa = shoe[a] / n;
        const pb = (shoe[b] - (a === b ? 1 : 0)) / (n - 1);
        const w = pa * pb * (a === b ? 1 : 2);
        if (w <= 0) continue; // a rank this shoe has run out of
        // P(dealer natural | upcard and the player's two cards)
        const rest = removeCards(shoe, [a, b]);
        const q = up === 1 ? rest[10] / compTotal(rest) : up === 10 ? rest[1] / compTotal(rest) : 0;
        if (a === 1 && b === 10) {
          overallEV += pUp * w * (1 - q) * rules.blackjackPays; // natural: paid unless the dealer also has one
          continue;
        }
        const evs = handEVs(rules, up, a, b, comp);
        const bestEV = Math.max(...(Object.values(evs) as number[]));
        // In a peek game the EVs are conditioned on no dealer natural; otherwise they already include it.
        overallEV += pUp * w * (rules.dealerPeeks ? q * -1 + (1 - q) * bestEV : bestEV);
        if (a === b) {
          (pair[a] ??= [])[up] = { evs, ranked: rank(evs) };
        }
        const { split: _split, ...noSplit } = evs;
        void _split;
        if (a === 1 && b !== 1) (softItems[11 + b] ??= []).push({ w, evs: noSplit as CellEVs });
        else if (a !== 1) (hardItems[a + b] ??= []).push({ w, evs: noSplit as CellEVs, pair: a === b });
      }
    }
    for (const [t, items] of Object.entries(hardItems)) {
      const nonPair = items.filter((i) => !i.pair);
      (hard[Number(t)] ??= [])[up] = weighted(nonPair.length ? nonPair : items);
    }
    for (const [t, items] of Object.entries(softItems)) (soft[Number(t)] ??= [])[up] = weighted(items);
  }
  const table: StrategyTable = { rulesKey: key, hard, soft, pair, overallEV };
  cache.set(key, table);
  return table;
}

/** The two-card hands that make a chart cell (pairs only when no other hand makes a hard total). */
function cellHands(kind: 'hard' | 'soft' | 'pair', total: number): [number, number][] {
  if (kind === 'pair') return [[total, total]];
  if (kind === 'soft') return [[1, total - 11]];
  const out: [number, number][] = [];
  for (let a = 2; a <= 10; a++) {
    const b = total - a;
    if (b > a && b <= 10) out.push([a, b]);
  }
  return out.length ? out : [[total / 2, total / 2]];
}

/**
 * One chart cell, computed on its own for a fresh shoe or a shoe composition `comp`: the EVs of
 * the two-card hands that make it, weighted by how likely each is to be dealt (as in buildStrategy).
 */
export function cellAt(
  rules: RuleConfig,
  kind: 'hard' | 'soft' | 'pair',
  total: number,
  up: number,
  comp?: Comp,
): StrategyCell {
  const shoe = removeCards(startShoe(rules, comp), [up]);
  const n = compTotal(shoe);
  const items = cellHands(kind, total).map(([a, b]) => {
    const w = (shoe[a] / n) * ((shoe[b] - (a === b ? 1 : 0)) / (n - 1)) * (a === b ? 1 : 2);
    const { split, ...rest } = handEVs(rules, up, a, b, comp);
    return { w, evs: (kind === 'pair' ? { ...rest, split } : rest) as CellEVs };
  });
  return weighted(items);
}

/**
 * A chart cell from the player's side of the table, mid-round: `unseen` is every card not yet
 * seen, with the upcard and the player's two cards already out. This is what a counter knows: the
 * count already includes the cards in view. Each hand's EVs use exactly that unseen shoe.
 */
export function cellGivenUnseen(
  rules: RuleConfig,
  kind: 'hard' | 'soft' | 'pair',
  total: number,
  up: number,
  unseen: Comp,
): StrategyCell {
  const n = compTotal(unseen);
  const items = cellHands(kind, total).map(([a, b]) => {
    const before = unseen.slice();
    for (const v of [up, a, b]) before[v]++;
    const w = (unseen[a] / n) * ((unseen[b] - (a === b ? 1 : 0)) / (n - 1)) * (a === b ? 1 : 2);
    const { split, ...rest } = handEVs(rules, up, a, b, before);
    return { w, evs: (kind === 'pair' ? { ...rest, split } : rest) as CellEVs };
  });
  return weighted(items);
}

export interface ChartChange {
  kind: 'hard' | 'soft' | 'pair';
  total: number;
  up: number;
  from: ActionKey;
  to: ActionKey;
}

/** Every chart cell whose best play differs between two tables (e.g. S17 and H17), from `a` to `b`. */
export function chartChanges(a: StrategyTable, b: StrategyTable): ChartChange[] {
  const out: ChartChange[] = [];
  for (const kind of ['hard', 'soft', 'pair'] as const) {
    a[kind].forEach((row, total) =>
      row?.forEach((cell, up) => {
        const other = b[kind][total]?.[up];
        if (cell && other && cell.ranked[0] !== other.ranked[0])
          out.push({ kind, total, up, from: cell.ranked[0], to: other.ranked[0] });
      }),
    );
  }
  return out;
}

/** Which chart cell applies to a hand (value list), for an upcard. */
export function cellFor(
  table: StrategyTable,
  values: number[],
  up: number,
  canSplit: boolean,
): { cell: StrategyCell; kind: 'hard' | 'soft' | 'pair'; total: number } {
  const hard = values.reduce((a, b) => a + b, 0);
  const hasAce = values.includes(1);
  const total = totalOf(hard, hasAce);
  if (values.length === 2 && values[0] === values[1] && canSplit)
    return { cell: table.pair[values[0]][up], kind: 'pair', total };
  const soft = hasAce && hard + 10 <= 21;
  if (soft) {
    if (total >= 13 && total <= 20) return { cell: table.soft[total][up], kind: 'soft', total };
    if (total === 12) {
      // A,A when splitting isn't allowed: use the pair's own EVs without the split option.
      const { split: _s, ...evs } = table.pair[1][up].evs;
      void _s;
      return {
        cell: { evs: evs as CellEVs, ranked: table.pair[1][up].ranked.filter((a) => a !== 'split') },
        kind: 'soft',
        total,
      };
    }
    return { cell: STAND_CELL, kind: 'soft', total };
  }
  if (total >= 4 && total <= 20) return { cell: table.hard[total][up], kind: 'hard', total };
  return { cell: STAND_CELL, kind: 'hard', total };
}

const STAND_CELL: StrategyCell = { evs: { stand: 0, hit: -1 }, ranked: ['stand', 'hit'] };

/** First action in the ranked list that is currently legal. */
export function chooseAction(cell: StrategyCell, legal: readonly ActionKey[]): ActionKey {
  return cell.ranked.find((a) => legal.includes(a)) ?? (legal.includes('stand') ? 'stand' : legal[0]);
}
