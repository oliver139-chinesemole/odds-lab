/**
 * Simple rule-based opponents. They only need to be believable, not strong: each profile has a
 * visible style (how many hands it plays, how often it bets and raises, how loosely it calls).
 */
import type { Rng } from '../../core/rng';
import gridData from './data/grid.json';
import { equityVsRandom } from './equity';
import { CLASS_INDEX, classOf } from './ranges';
import { act, legal, potSize, type HandState } from './table';

export interface BotProfile {
  id: string;
  name: string;
  style: string;
  /** Share of starting hands it plays (by strength percentile). */
  vpip: number;
  /** 0–1: how often it bets/raises instead of checking/calling. */
  aggression: number;
  /** 0–1: chance to bluff when checked to. */
  bluff: number;
  /** 0–1: how far below the pot-odds price it will still call. */
  loose: number;
}

export const BOT_PROFILES: BotProfile[] = [
  {
    id: 'rock',
    name: 'Rocky',
    style: 'Tight-passive: plays few hands and rarely raises',
    vpip: 0.14,
    aggression: 0.2,
    bluff: 0.02,
    loose: 0.05,
  },
  {
    id: 'shark',
    name: 'Sasha',
    style: 'Tight-aggressive: few hands, played hard',
    vpip: 0.22,
    aggression: 0.65,
    bluff: 0.12,
    loose: 0.1,
  },
  {
    id: 'maniac',
    name: 'Max',
    style: 'Loose-aggressive: plays lots of hands and bets constantly',
    vpip: 0.55,
    aggression: 0.8,
    bluff: 0.35,
    loose: 0.3,
  },
  {
    id: 'station',
    name: 'Cal',
    style: 'Loose-passive “calling station”: calls almost anything',
    vpip: 0.5,
    aggression: 0.1,
    bluff: 0.02,
    loose: 0.6,
  },
];
export const PROFILE_BY_ID = Object.fromEntries(BOT_PROFILES.map((p) => [p.id, p]));

const grid = gridData as { classes: string[]; equity: number[][] };

/** Preflop equity of hole cards against k random opponents (precomputed grid). */
export function preflopEquity(hole: number[], k: number): number {
  const cls = classOf(hole[0], hole[1]);
  return grid.equity[CLASS_INDEX[cls.label]][Math.min(9, Math.max(1, k)) - 1];
}

/** Strength percentile (0 = best) of a class by heads-up equity, weighted by combos. */
const PERCENTILE: Record<string, number> = (() => {
  const items = grid.classes.map((label, i) => ({
    label,
    eq: grid.equity[i][0],
    combos: label.length === 2 ? 6 : label.endsWith('s') ? 4 : 12,
  }));
  items.sort((a, b) => b.eq - a.eq);
  const out: Record<string, number> = {};
  let acc = 0;
  for (const it of items) {
    out[it.label] = acc / 1326;
    acc += it.combos;
  }
  return out;
})();

export const strengthPercentile = (hole: number[]) => PERCENTILE[classOf(hole[0], hole[1]).label];

/** Choose and apply a bot action. */
export function botAct(s: HandState, rng: Rng): HandState {
  const me = s.seats[s.toAct];
  const p = PROFILE_BY_ID[me.profileId ?? 'shark'] ?? BOT_PROFILES[1];
  const L = legal(s);
  const pot = potSize(s);
  const opponents = s.seats.filter((x, i) => i !== s.toAct && !x.folded).length;
  const raiseTo = (frac: number) =>
    Math.round(Math.max(L.minTo, Math.min(L.maxTo, s.currentBet + frac * (pot + L.toCall))));

  if (s.street === 'preflop') {
    const pct = strengthPercentile(me.hole);
    const facingRaise = s.preflopRaised;
    const playable = pct <= p.vpip * (facingRaise ? 0.55 : 1);
    const premium = pct <= 0.05;
    if (!playable) return L.canCheck ? act(s, 'check') : act(s, 'fold');
    if (L.canRaise && (premium || rng() < p.aggression * (facingRaise ? 0.35 : 0.8)))
      return act(s, 'raise', facingRaise ? s.currentBet * 3 : s.bb * 3);
    return L.canCheck ? act(s, 'check') : act(s, 'call');
  }

  const eq = equityVsRandom(me.hole as [number, number], s.board, opponents, 150, rng);
  if (L.toCall > 0) {
    const need = L.toCall / (pot + L.toCall);
    if (eq > 0.72 && L.canRaise && rng() < p.aggression) return act(s, 'raise', raiseTo(0.8));
    if (eq >= need - p.loose * 0.25) return act(s, 'call');
    return act(s, 'fold');
  }
  if (L.canRaise && ((eq > 0.6 && rng() < p.aggression + 0.2) || rng() < p.bluff))
    return act(s, 'bet', raiseTo(0.6));
  return act(s, 'check');
}
