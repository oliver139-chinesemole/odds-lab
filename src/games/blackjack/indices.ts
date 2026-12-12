/**
 * Count-based index plays, derived by the engine (never copied from a published table). For each
 * play, the EVs of its two candidate actions are computed at every whole true count, with the
 * unseen cards set to the average shoe at that count (count.ts). The count includes the cards in
 * view (the upcard and your hand), as a counter's does. The basic play is the fresh-shoe chart's;
 * the index is the first whole true count, in the direction the deviation gains, at which the
 * deviation is at least as good. Rules and depth are stated with the results (INDEX_DECKS_LEFT).
 */
import { shoeAtTrueCount } from './count';
import { insuranceEV, insuranceEVFrom } from './probability';
import type { RuleConfig } from './rules';
import { cellAt, cellGivenUnseen, rulesKey, type ActionKey } from './strategy';

/** Depth the indices are computed at: half of a 6-deck shoe left. */
export const INDEX_DECKS_LEFT = 3;
/** True counts the index table covers. */
export const INDEX_TC_RANGE = { tcMin: -8, tcMax: 10 } as const;

export type IndexAction = ActionKey | 'take' | 'decline';

export interface IndexPlay {
  /** Spot-style id: "h16v10", "p10v6", or "ins" for insurance. */
  id: string;
  kind: 'hard' | 'soft' | 'pair' | 'insurance';
  total: number;
  /** Dealer upcard, 1 = ace. */
  up: number;
  /** The two actions compared. Which one is basic strategy is decided by the engine (fresh shoe). */
  actions: [IndexAction, IndexAction];
}

const play = (kind: 'hard' | 'pair', total: number, up: number, a: ActionKey, b: ActionKey): IndexPlay => ({
  id: `${kind === 'pair' ? 'p' : 'h'}${total}v${up}`,
  kind,
  total,
  up,
  actions: [a, b],
});

/** The plays the Advanced tier teaches: insurance, five stiff hands and two doubles. */
export const INDEX_PLAYS: IndexPlay[] = [
  { id: 'ins', kind: 'insurance', total: 0, up: 1, actions: ['decline', 'take'] },
  play('hard', 16, 10, 'hit', 'stand'),
  play('hard', 15, 10, 'hit', 'stand'),
  play('hard', 12, 3, 'hit', 'stand'),
  play('hard', 12, 2, 'hit', 'stand'),
  play('hard', 12, 4, 'hit', 'stand'),
  play('hard', 11, 1, 'hit', 'double'),
  play('hard', 10, 10, 'hit', 'double'),
];

export interface IndexResult {
  play: IndexPlay;
  /** Basic strategy's choice of the two (the better one from a fresh shoe, with no count). */
  basic: IndexAction;
  deviation: IndexAction;
  /** EV per unit bet of each action at each whole true count. Insurance is per unit of the main bet (it costs half). */
  evs: { tc: number; basic: number; deviation: number }[];
  /** 'rising': deviate at true counts ≥ index. 'falling': deviate at true counts ≤ index. */
  direction: 'rising' | 'falling';
  /** The first whole true count, in the direction the deviation gains, at which it is at least as good; null if none in range. */
  index: number | null;
  /** Where the two EV lines cross, by linear interpolation between whole counts. */
  crossing: number | null;
}

/**
 * Insurance at a true count: the count already includes the dealer's ace, so the hole card is
 * one of the average shoe's cards. EV per unit insured.
 */
export function insuranceAtTrueCount(decksLeft: number, tc: number): { pTen: number; ev: number } {
  return insuranceEVFrom(shoeAtTrueCount(decksLeft, tc));
}

/** The better of a play's two actions from a fresh shoe with no count: basic strategy. */
function freshShoeBest(rules: RuleConfig, p: IndexPlay): IndexAction {
  if (p.kind === 'insurance') return insuranceEV(rules.decks).ev >= 0 ? 'take' : 'decline';
  const evs = cellAt(rules, p.kind, p.total, p.up).evs as Record<string, number>;
  const [a, b] = p.actions;
  return evs[a] >= evs[b] ? a : b;
}

function evsAt(rules: RuleConfig, p: IndexPlay, decksLeft: number, tc: number): Record<string, number> {
  if (p.kind === 'insurance') return { take: insuranceAtTrueCount(decksLeft, tc).ev / 2, decline: 0 };
  return cellGivenUnseen(rules, p.kind, p.total, p.up, shoeAtTrueCount(decksLeft, tc)).evs as Record<
    string,
    number
  >;
}

export function computeIndex(
  rules: RuleConfig,
  p: IndexPlay,
  { decksLeft, tcMin, tcMax }: { decksLeft: number; tcMin: number; tcMax: number },
): IndexResult {
  const raw: { tc: number; ev: Record<string, number> }[] = [];
  for (let tc = tcMin; tc <= tcMax; tc++) raw.push({ tc, ev: evsAt(rules, p, decksLeft, tc) });
  const [a, b] = p.actions;
  const [basic, deviation] = freshShoeBest(rules, p) === a ? [a, b] : [b, a];
  const evs = raw.map((r) => ({ tc: r.tc, basic: r.ev[basic], deviation: r.ev[deviation] }));
  const gap = (i: number) => evs[i].deviation - evs[i].basic;
  const direction = gap(evs.length - 1) > gap(0) ? 'rising' : 'falling';
  // Walk from the end where the deviation is worst toward where it gains; stop at the first count it pays.
  const step = direction === 'rising' ? 1 : -1;
  let index: number | null = null;
  let crossing: number | null = null;
  for (let i = step > 0 ? 0 : evs.length - 1; i >= 0 && i < evs.length; i += step) {
    if (gap(i) >= 0) {
      index = evs[i].tc;
      const j = i - step;
      if (j >= 0 && j < evs.length) {
        const t = gap(j) / (gap(j) - gap(i)); // 0 at j, 1 at i
        crossing = evs[j].tc + step * t;
      } else crossing = evs[i].tc;
      break;
    }
  }
  return { play: p, basic, deviation, evs, direction, index, crossing };
}

export interface IndexTable {
  rulesKey: string;
  decksLeft: number;
  plays: IndexResult[];
}

/** Every play in INDEX_PLAYS (heavy: run it in the worker, task "bjIndexPlays"). */
export function indexTable(params: {
  rules: RuleConfig;
  decksLeft?: number;
  tcMin?: number;
  tcMax?: number;
}): IndexTable {
  const decksLeft = params.decksLeft ?? INDEX_DECKS_LEFT;
  const range = {
    decksLeft,
    tcMin: params.tcMin ?? INDEX_TC_RANGE.tcMin,
    tcMax: params.tcMax ?? INDEX_TC_RANGE.tcMax,
  };
  return {
    rulesKey: rulesKey(params.rules),
    decksLeft,
    plays: INDEX_PLAYS.map((p) => computeIndex(params.rules, p, range)),
  };
}
