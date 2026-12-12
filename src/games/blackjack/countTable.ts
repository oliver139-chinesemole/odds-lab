/**
 * Counting at the table (the bj-30 boss): what a player can count from the cards in view, how a
 * decision is graded once the true count crosses one of the engine's indices (indices.ts), and the
 * between-hands count check-in.
 */
import type { Card, ShoeState } from '../../core/cards';
import { signedCount } from './cardFaces';
import { runningCount } from './count';
import { ACTION_LABEL, cardValue, type Action } from './engine';
import { insuranceAtTrueCount, type IndexAction, type IndexResult, type IndexTable } from './indices';

export const indexLabel = (a: IndexAction): string =>
  a === 'take' ? 'Take insurance' : a === 'decline' ? 'No insurance' : ACTION_LABEL[a as Action];

/** An index as a rule: "Stand at +2 or higher", "Hit at −1 or lower". */
export function indexRule(r: IndexResult): string {
  return `${indexLabel(r.deviation)} at ${signedCount(r.index!)} or ${r.direction === 'rising' ? 'higher' : 'lower'}`;
}

export interface TableCount {
  running: number;
  /** Cards not yet seen: the rest of the shoe plus any face-down card. */
  unseen: number;
  /** Decks left as read off the discard tray (nearest half deck). */
  decksLeft: number;
  trueCount: number;
}

/** Decks left as a counter reads them off the discard tray: to the nearest half deck, at least half a deck. */
export const decksShown = (unseen: number): number => Math.max(0.5, Math.round(unseen / 26) / 2);

/** The count a player at the table can know: every card dealt since the shuffle except `hidden` ones. */
export function tableCount(shoe: ShoeState, hidden: readonly Card[] = []): TableCount {
  const dealt = shoe.cards.slice(0, shoe.next).map(cardValue);
  const running = runningCount(dealt) - runningCount(hidden.map(cardValue));
  const unseen = shoe.cards.length - shoe.next + hidden.length;
  const decksLeft = decksShown(unseen);
  return { running, unseen, decksLeft, trueCount: running / decksLeft };
}

/** The deviation's EV gain over the basic play at a true count, interpolated between whole counts. */
function gapAt(r: IndexResult, tc: number): number {
  const first = r.evs[0].tc;
  const last = r.evs[r.evs.length - 1].tc;
  const x = Math.min(last, Math.max(first, tc));
  const i = Math.min(r.evs.length - 2, Math.floor(x - first));
  const a = r.evs[i];
  const b = r.evs[i + 1];
  const t = x - a.tc;
  return (1 - t) * (a.deviation - a.basic) + t * (b.deviation - b.basic);
}

/**
 * Where a true count falls against an index. At or past the index: deviate. A whole count or more
 * short of it: basic strategy. In between, the two plays are within a hair of each other and the
 * learner can't tell from a whole-count index, so either is accepted.
 */
export function indexDecision(
  r: IndexResult,
  tc: number,
): { best: IndexAction; acceptable: IndexAction[]; gap: number } {
  const gap = gapAt(r, tc);
  if (r.index === null) return { best: r.basic, acceptable: [r.basic], gap };
  const rising = r.direction === 'rising';
  const deviate = rising ? tc >= r.index : tc <= r.index;
  const basic = rising ? tc <= r.index - 1 : tc >= r.index + 1;
  if (deviate) return { best: r.deviation, acceptable: [r.deviation], gap };
  if (basic) return { best: r.basic, acceptable: [r.basic], gap };
  return { best: r.basic, acceptable: [r.basic, r.deviation], gap };
}

/** The index play for a hand: a hard total and upcard in the table, never a pair you could split. */
export function indexPlayFor(
  idx: IndexTable,
  values: number[],
  up: number,
  canSplit: boolean,
): IndexResult | undefined {
  if (canSplit && values.length === 2 && values[0] === values[1]) return undefined;
  const total = values.reduce((a, b) => a + b, 0);
  if (values.includes(1) && total + 10 <= 21) return undefined; // soft
  return idx.plays.find((p) => p.play.kind === 'hard' && p.play.total === total && p.play.up === up);
}

export interface TableGrade {
  best: Action;
  evLoss: number;
  correct: boolean;
  legal: Action[];
}

/**
 * Re-grade a chart-graded action at the counting table. When the hand is one of the index plays
 * and the deviation is legal, the true count decides: past the index the deviation is best, and
 * the basic play costs the engine's EV gap at that count.
 */
export function applyIndex<G extends TableGrade>(
  g: G,
  idx: IndexTable,
  values: number[],
  up: number,
  action: Action,
  tc: number,
): G & { index?: IndexResult } {
  const r = indexPlayFor(idx, values, up, g.legal.includes('split'));
  if (!r || !g.legal.includes(r.deviation as Action) || !g.legal.includes(r.basic as Action)) return g;
  const d = indexDecision(r, tc);
  const best = d.best as Action;
  if (action === best || d.acceptable.includes(action))
    return { ...g, best, evLoss: 0, correct: true, index: r };
  const evLoss =
    action === r.basic
      ? Math.max(0, d.gap) // the count said deviate
      : action === r.deviation
        ? Math.max(0, -d.gap) // deviated too early
        : g.evLoss + (best === r.deviation ? Math.max(0, d.gap) : 0); // a third play: its chart cost, plus the gap
  return { ...g, best, evLoss, correct: false, index: r };
}

/**
 * Insurance at the counting table, by the engine's insurance index. EV loss is per unit insured
 * (scale it by the insurance bet), from the average shoe at this true count.
 */
export function gradeCountedInsurance(
  idx: IndexTable,
  tc: number,
  take: boolean,
): { best: 'take' | 'decline'; correct: boolean; evLoss: number; pTen: number; index: number | null } {
  const r = idx.plays.find((p) => p.play.kind === 'insurance')!;
  const d = indexDecision(r, tc);
  const { ev, pTen } = insuranceAtTrueCount(idx.decksLeft, tc);
  const choice = take ? 'take' : 'decline';
  const correct = d.acceptable.includes(choice);
  const evLoss = correct ? 0 : take ? Math.max(0, -ev) : Math.max(0, ev);
  return { best: d.best as 'take' | 'decline', correct, evLoss, pTen, index: r.index };
}

/** The check-in: the running count must be exact; the true count within half a point. */
export function gradeCountCheck(
  c: TableCount,
  running: number,
  tc: number,
): { runningOk: boolean; trueOk: boolean } {
  return { runningOk: running === c.running, trueOk: Math.abs(tc - c.trueCount) <= 0.5 + 1e-9 };
}
