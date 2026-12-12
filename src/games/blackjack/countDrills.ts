/**
 * Card-counting drills (Advanced tier): keep the Hi-Lo running count, convert it to a true count,
 * and play the index plays the engine derives (indices.ts). Registered through BLACKJACK_POOLS.
 */
import { randInt, type Rng } from '../../core/rng';
import { formatPercent, formatSigned } from '../../core/format';
import type { DrillContext, DrillPool, DrillSpot } from '../../features/trainer/types';
import { cardOfValue, faceLabel, signedCount, upLabel } from './cardFaces';
import { hiLoTag, runningCount } from './count';
import { ACTION_LABEL, type Action } from './engine';
import { INDEX_PLAYS, insuranceAtTrueCount, type IndexAction, type IndexResult } from './indices';
import { DEFAULT_RULES, type RuleConfig } from './rules';
import { indexTableSync, loadIndexTable } from './strategyClient';

const rulesOf = (context?: DrillContext): RuleConfig => ({
  ...DEFAULT_RULES,
  ...((context?.rules as Partial<RuleConfig>) ?? {}),
});

/** A card value drawn as from a full deck: each rank 1 in 13, so a ten-value card 4 in 13. */
const randomValue = (rng: Rng) => Math.min(randInt(rng, 13) + 1, 10);

/** Keep the count: a starting running count, then a run of cards. */
export const runningCountPool: DrillPool = {
  id: 'bj-running-count',
  title: 'Running count',
  drillKey: 'blackjack-running-count',
  generate: (rng): DrillSpot => {
    const start = randInt(rng, 15) - 6;
    const n = 6 + randInt(rng, 5);
    const values = Array.from({ length: n }, () => randomValue(rng));
    const cards = values.map((v) => cardOfValue(v, rng));
    const end = runningCount(values, start);
    const tags = cards.map((c, i) => `${faceLabel(c)} ${signedCount(hiLoTag(values[i]))}`).join(', ');
    return {
      id: `rc${n}`,
      prompt: `The running count was ${signedCount(start)}. These cards came out. What is it now?`,
      cards: [{ label: 'Cards dealt', cards }],
      numeric: { answer: end, tolerance: 0 },
      best: String(end),
      explain: `Tags: ${tags}. That adds ${signedCount(end - start)}, so ${signedCount(start)} becomes ${signedCount(end)}.`,
    };
  },
};

const DECKS_LEFT = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
const decksText = (d: number) => `${d} deck${d === 1 ? '' : 's'}`;

/** Running count ÷ decks left, with the decks given directly or read off a 6-deck discard tray. */
export const trueCountPool: DrillPool = {
  id: 'bj-true-count',
  title: 'True count',
  drillKey: 'blackjack-true-count',
  generate: (rng): DrillSpot => {
    const decks = DECKS_LEFT[randInt(rng, DECKS_LEFT.length)];
    const running = Math.round((randInt(rng, 13) - 4) * decks) + randInt(rng, 3) - 1;
    const tc = running / decks;
    const tray = rng() < 0.5;
    const answer = Math.round(tc * 100) / 100;
    const step = tray ? `6 − ${6 - decks} = ${decksText(decks)} left. ` : '';
    return {
      id: `tc${tray ? '-tray' : ''}-${decks}`,
      prompt: `Running count ${signedCount(running)}. What is the true count?`,
      context: tray
        ? `6-deck shoe, ${decksText(6 - decks)} in the discard tray.`
        : `${decksText(decks)} left to deal.`,
      numeric: { answer, tolerance: 0.5 },
      best: String(answer),
      explain: `${step}${signedCount(running)} ÷ ${decks} = ${signedCount(tc, Number.isInteger(tc) ? 0 : 2)}. Anything within half a point counts.`,
    };
  },
};

// ---- Index plays ----------------------------------------------------------------------------

const INDEX_HOTKEY: Record<IndexAction, string> = {
  hit: 'h',
  stand: 's',
  double: 'd',
  split: 'p',
  surrender: 'r',
  take: 'i',
  decline: 'n',
};
const indexLabel = (a: IndexAction) =>
  a === 'take' ? 'Take insurance' : a === 'decline' ? 'No insurance' : ACTION_LABEL[a as Action];
const playLabel = (r: IndexResult) =>
  r.play.kind === 'insurance' ? 'Insurance' : `Hard ${r.play.total} vs ${upLabel(r.play.up)}`;

/** "Stand at +2 or higher", "Hit at −1 or lower". */
export function indexRule(r: IndexResult): string {
  return `${indexLabel(r.deviation)} at ${signedCount(r.index!)} or ${r.direction === 'rising' ? 'higher' : 'lower'}`;
}

/** Two cards of different values that make a hard total, e.g. 16 → 10 and 6, or 9 and 7. */
function hardHand(total: number, rng: Rng): number[] {
  const combos: number[][] = [];
  for (let a = 2; a <= 10; a++) if (total - a > a && total - a <= 10) combos.push([total - a, a]);
  return combos[randInt(rng, combos.length)];
}

function parseIndexId(id: string): { playId: string; tc: number } {
  const m = /^([a-z0-9]+)@(-?\d+)$/.exec(id);
  if (!m) throw new Error(`Bad index spot id ${id}`);
  return { playId: m[1], tc: Number(m[2]) };
}

function indexReason(r: IndexResult, tc: number, best: IndexAction, decksLeft: number): string {
  if (r.play.kind === 'insurance') {
    const tens = formatPercent(insuranceAtTrueCount(decksLeft, tc).pTen, 1);
    return best === 'take'
      ? `At ${signedCount(tc)} about ${tens} of the unseen cards are tens, more than the third insurance needs to break even.`
      : `At ${signedCount(tc)} only about ${tens} of the unseen cards are tens, less than the third insurance needs.`;
  }
  if (best === r.basic)
    return `The count isn't far enough ${r.direction === 'rising' ? 'up' : 'down'} yet: play basic strategy.`;
  if (best === 'stand')
    return `A high count means more tens left: hitting ${r.play.total} busts more often, and the dealer's ${upLabel(r.play.up)} busts more too.`;
  if (best === 'double')
    return 'A high count means more tens left, so one card is more likely to finish your hand on 20 or 21.';
  return `A low count means fewer tens left: hitting ${r.play.total} busts less often, and the dealer's ${upLabel(r.play.up)} busts less too.`;
}

function indexSpot(id: string, rng: Rng, rules: RuleConfig): DrillSpot {
  const { playId, tc } = parseIndexId(id);
  const table = indexTableSync(rules);
  const r = table.plays.find((p) => p.play.id === playId);
  const e = r?.evs.find((x) => x.tc === tc);
  if (!r || !e) throw new Error(`No index play for ${id}`);
  const ev = { [r.basic]: e.basic, [r.deviation]: e.deviation } as Record<string, number>;
  const best = e.deviation >= e.basic ? r.deviation : r.basic;
  const bestEV = ev[best];
  const insurance = r.play.kind === 'insurance';
  const you = insurance ? hardHand(12 + randInt(rng, 8), rng) : hardHand(r.play.total, rng);
  const order = (['hit', 'stand', 'double', 'take', 'decline'] as IndexAction[]).filter((a) => a in ev);
  const evText = order.map((a) => `${indexLabel(a)} ${formatSigned(ev[a])}`).join(', ');
  return {
    id,
    prompt: insurance
      ? `True count ${signedCount(tc)}. The dealer shows an ace. Insurance?`
      : `True count ${signedCount(tc)}. ${playLabel(r)}. What's the play?`,
    cards: [
      {
        label: `Dealer shows ${upLabel(r.play.up)}`,
        cards: [cardOfValue(10, rng), cardOfValue(r.play.up, rng)],
        hideFirst: true,
      },
      { label: 'You', cards: you.map((v) => cardOfValue(v, rng)) },
    ],
    options: order.map((a) => ({ key: a, label: indexLabel(a), hotkey: INDEX_HOTKEY[a] })),
    best,
    acceptable: order.filter((a) => ev[a] >= bestEV - 0.0005),
    ev,
    explain: `${indexReason(r, tc, best, table.decksLeft)} Odds Lab's index: ${indexRule(r).toLowerCase()}. EV per unit${insurance ? ' of your bet (insurance costs half of it)' : ''}: ${evText}.`,
  };
}

/** Index plays at true counts around each computed index (ids "h16v10@2", "ins@-1"). */
export const indexPool: DrillPool = {
  id: 'bj-index',
  title: 'Index plays',
  drillKey: 'blackjack-index',
  ids: (_filter, context) =>
    indexTableSync(rulesOf(context)).plays.flatMap((r) =>
      r.index === null ? [] : [-2, -1, 0, 1, 2].map((d) => `${r.play.id}@${r.index! + d}`),
    ),
  fromId: (id, rng, context) => indexSpot(id, rng, rulesOf(context)),
  label: (id) => {
    const { playId, tc } = parseIndexId(id);
    const p = INDEX_PLAYS.find((x) => x.id === playId);
    const what = p?.kind === 'insurance' ? 'Insurance' : p ? `Hard ${p.total} vs ${upLabel(p.up)}` : playId;
    return `${what} at ${signedCount(tc)}`;
  },
  prepare: async (context) => {
    await loadIndexTable(rulesOf(context));
  },
};

export const COUNT_POOLS: DrillPool[] = [runningCountPool, trueCountPool, indexPool];
