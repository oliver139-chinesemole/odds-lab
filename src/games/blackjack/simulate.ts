/**
 * Fast Monte Carlo blackjack for house-edge and card-counting estimates. Plays the computed
 * strategy (never takes insurance) from a continuously dealt shoe, reshuffled at the cut card.
 * Card values are 1..10 in a typed array; the result is the net per initial unit bet.
 */
import { mulberry32, type Rng } from '../../core/rng';
import type { RuleConfig } from './rules';
import { buildStrategy, cellFor, chooseAction, type ActionKey, type StrategyTable } from './strategy';

interface SimHand {
  v: number[];
  bet: number;
  fromSplit: boolean;
  splitAces: boolean;
  done: boolean;
  surrendered: boolean;
}

const tot = (v: number[]) => {
  let s = 0;
  let a = false;
  for (const x of v) {
    s += x;
    if (x === 1) a = true;
  }
  return a && s + 10 <= 21 ? s + 10 : s;
};
const isSoft = (v: number[]) => {
  let s = 0;
  let a = false;
  for (const x of v) {
    s += x;
    if (x === 1) a = true;
  }
  return a && s + 10 <= 21;
};

export class BlackjackSim {
  private shoe: Int8Array;
  private pos: number;
  private cut: number;
  private table: StrategyTable;
  /** Hi-Lo running count since the last shuffle. */
  running = 0;
  constructor(
    private rules: RuleConfig,
    table?: StrategyTable,
  ) {
    this.table = table ?? buildStrategy(rules);
    const n = 52 * rules.decks;
    this.shoe = new Int8Array(n);
    let i = 0;
    for (let d = 0; d < rules.decks * 4; d++) for (let r = 1; r <= 13; r++) this.shoe[i++] = Math.min(r, 10);
    this.pos = n;
    this.cut = Math.floor(n * rules.penetration);
  }
  private shuffle(rng: Rng) {
    const s = this.shoe;
    for (let i = s.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = s[i];
      s[i] = s[j];
      s[j] = t;
    }
    this.pos = 0;
    this.running = 0;
  }
  private draw(): number {
    const v = this.shoe[this.pos++];
    this.running += v >= 2 && v <= 6 ? 1 : v === 1 || v === 10 ? -1 : 0;
    return v;
  }
  /** Decks left in the shoe (for the true count). */
  decksLeft(): number {
    return (this.shoe.length - this.pos) / 52;
  }
  /** Shuffle if the cut card has come out. Call before reading the count for a new hand. */
  prepare(rng: Rng) {
    if (this.pos >= this.cut) this.shuffle(rng);
  }

  private legal(h: SimHand, splitHands: number): ActionKey[] {
    const r = this.rules;
    const t = tot(h.v);
    if (t >= 21) return ['stand'];
    const pairAgain = h.v.length === 2 && h.v[0] === h.v[1];
    const canSplit =
      pairAgain && splitHands < r.maxSplitHands && (h.v[0] !== 1 || !h.fromSplit || r.resplitAces);
    if (h.splitAces && !r.hitSplitAces) return canSplit ? ['stand', 'split'] : ['stand'];
    const out: ActionKey[] = ['hit', 'stand'];
    if (h.v.length === 2 && (!h.fromSplit || r.doubleAfterSplit)) {
      const soft = isSoft(h.v);
      const ok =
        r.doubleOn === 'any' || (!soft && (r.doubleOn === '9-11' ? t >= 9 && t <= 11 : t >= 10 && t <= 11));
      if (ok) out.push('double');
    }
    if (canSplit) out.push('split');
    if (h.v.length === 2 && !h.fromSplit && r.lateSurrender) out.push('surrender');
    return out;
  }

  /** Play one round; returns net units won (negative = lost). */
  playRound(rng: Rng): number {
    this.prepare(rng);
    const r = this.rules;
    const p1 = this.draw();
    const up = this.draw();
    const p2 = this.draw();
    const hole = this.draw();
    const dealerBJ = (up === 1 && hole === 10) || (up === 10 && hole === 1);
    const playerBJ = (p1 === 1 && p2 === 10) || (p1 === 10 && p2 === 1);
    if (dealerBJ && (r.dealerPeeks || playerBJ)) return playerBJ ? 0 : -1;
    if (playerBJ) return r.blackjackPays;

    const hands: SimHand[] = [
      { v: [p1, p2], bet: 1, fromSplit: false, splitAces: false, done: false, surrendered: false },
    ];
    for (let i = 0; i < hands.length; i++) {
      const h = hands[i];
      while (!h.done) {
        const legal = this.legal(h, hands.length);
        if (legal.length === 1) {
          h.done = true;
          break;
        }
        const { cell } = cellFor(this.table, h.v, up, legal.includes('split'));
        const a = chooseAction(cell, legal);
        if (a === 'stand') h.done = true;
        else if (a === 'surrender') {
          h.surrendered = true;
          h.done = true;
        } else if (a === 'hit') {
          h.v.push(this.draw());
          if (tot(h.v) >= 21) h.done = true;
        } else if (a === 'double') {
          h.v.push(this.draw());
          h.bet *= 2;
          h.done = true;
        } else {
          const card = h.v[1];
          const aces = card === 1;
          h.v = [h.v[0], this.draw()];
          h.fromSplit = true;
          h.splitAces = aces;
          hands.push({
            v: [card, this.draw()],
            bet: h.bet,
            fromSplit: true,
            splitAces: aces,
            done: false,
            surrendered: false,
          });
        }
      }
    }

    const live = hands.some((h) => !h.surrendered && tot(h.v) <= 21);
    const dv = [up, hole];
    if (live && !dealerBJ) {
      for (;;) {
        const t = tot(dv);
        if (t < 17 || (t === 17 && r.dealerHitsSoft17 && isSoft(dv))) dv.push(this.draw());
        else break;
      }
    }
    const dt = tot(dv);
    let net = 0;
    for (const h of hands) {
      if (h.surrendered) net -= dealerBJ ? h.bet : h.bet / 2;
      else {
        const pt = tot(h.v);
        if (pt > 21 || dealerBJ) net -= h.bet;
        else if (dt > 21 || pt > dt) net += h.bet;
        else if (pt < dt) net -= h.bet;
      }
    }
    return net;
  }
}

/** Trial factory for the generic simulate() runner (key = result sign, value = net units). */
export function blackjackTrialFactory(rules: RuleConfig) {
  const sim = new BlackjackSim(rules);
  return (rng: Rng) => {
    const value = sim.playRound(rng);
    return { key: value > 0 ? 'win' : value < 0 ? 'lose' : 'push', value };
  };
}

export interface CountEdgeResult {
  hands: number;
  /** By true count bucket (−4…+6, clamped): number of hands, sum and sum of squares of net results. */
  buckets: { tc: number; n: number; sum: number; sumSq: number }[];
}

/** Basic strategy with a Hi-Lo count tracked: average result per true-count bucket. */
export function countEdge(
  { rules, hands, seed }: { rules: RuleConfig; hands: number; seed: number },
  onProgress?: (d: number, t: number) => void,
  rngFactory?: (s: number) => Rng,
): CountEdgeResult {
  const sim = new BlackjackSim(rules);
  const rng = rngFactory ? rngFactory(seed) : mulberry32(seed);
  const map = new Map<number, { tc: number; n: number; sum: number; sumSq: number }>();
  const step = Math.max(1, Math.floor(hands / 100));
  for (let i = 0; i < hands; i++) {
    sim.prepare(rng);
    const tcRaw = sim.running / Math.max(0.5, sim.decksLeft());
    const tc = Math.max(-4, Math.min(6, Math.trunc(tcRaw)));
    const v = sim.playRound(rng);
    const b = map.get(tc) ?? { tc, n: 0, sum: 0, sumSq: 0 };
    b.n++;
    b.sum += v;
    b.sumSq += v * v;
    map.set(tc, b);
    if (onProgress && i % step === 0) onProgress(i, hands);
  }
  return { hands, buckets: [...map.values()].sort((a, b) => a.tc - b.tc) };
}
