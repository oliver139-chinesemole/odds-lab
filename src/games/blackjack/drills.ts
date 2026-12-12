/** Blackjack strategy drills. Spot ids are chart cells: "h16v10", "s18v9", "p8v6" (1 = ace). */
import { formatPercent, formatSigned } from '../../core/format';
import { randInt, type Rng } from '../../core/rng';
import type { DrillContext, DrillPool, DrillSpot } from '../../features/trainer/types';
import { ACTION_LABEL, type Action } from './engine';
import { bustIfHit, dealerTable, DBUST } from './probability';
import { DEFAULT_RULES, type RuleConfig } from './rules';
import type { ActionKey, CellEVs, StrategyTable } from './strategy';
import { cardOfValue, upLabel } from './cardFaces';
import { COUNT_POOLS } from './countDrills';
import { loadStrategy, strategySync } from './strategyClient';

export { cardOfValue, upLabel };

const HOTKEY: Record<ActionKey, string> = { hit: 'h', stand: 's', double: 'd', split: 'p', surrender: 'r' };
const ORDER: ActionKey[] = ['hit', 'stand', 'double', 'split', 'surrender'];
const UPS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1];

export function rulesFrom(context?: DrillContext): RuleConfig {
  return { ...DEFAULT_RULES, ...((context?.rules as Partial<RuleConfig>) ?? {}) };
}

const ids = (kind: string, totals: number[], ups = UPS) =>
  totals.flatMap((t) => ups.map((u) => `${kind}${t}v${u}`));
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const FILTERS: Record<string, (rules: RuleConfig) => string[]> = {
  all: () => [...ids('h', range(8, 17)), ...ids('s', range(13, 20)), ...ids('p', range(1, 10))],
  hard: () => ids('h', range(8, 17)),
  'hard-hs': () => ids('h', range(12, 17)), // hit or stand only (FILTER_ACTIONS)
  soft: () => ids('s', range(13, 20)),
  pairs: () => ids('p', range(1, 10)),
  double: () => [...ids('h', range(9, 11)), ...ids('s', range(13, 18))],
  surrender: () => [...ids('h', range(14, 17), [8, 9, 10, 1])],
};

/** Filters that offer only some actions. The best of those is the graded answer. */
export const FILTER_ACTIONS: Record<string, ActionKey[]> = { 'hard-hs': ['hit', 'stand'] };

export function parseSpotId(id: string): { kind: 'h' | 's' | 'p'; total: number; up: number } {
  const m = /^([hsp])(\d+)v(\d+)$/.exec(id);
  if (!m) throw new Error(`Bad blackjack spot id ${id}`);
  return { kind: m[1] as 'h' | 's' | 'p', total: Number(m[2]), up: Number(m[3]) };
}

export function spotLabel(id: string): string {
  const { kind, total, up } = parseSpotId(id);
  const hand =
    kind === 'p' ? `${upLabel(total)},${upLabel(total)}` : `${kind === 's' ? 'Soft' : 'Hard'} ${total}`;
  return `${hand} vs ${upLabel(up)}`;
}

function handCards(kind: 'h' | 's' | 'p', total: number, rng: Rng): number[] {
  if (kind === 'p') return [total, total];
  if (kind === 's') return [1, total - 11];
  const combos: number[][] = [];
  for (let a = 2; a <= 10; a++) {
    const b = total - a;
    if (b > a && b <= 10) combos.push([a, b]);
  }
  if (!combos.length) return [total / 2, total / 2];
  const c = combos[randInt(rng, combos.length)];
  return rng() < 0.5 ? c : [c[1], c[0]];
}

export function legalFor(rules: RuleConfig, values: number[], kind: 'h' | 's' | 'p'): ActionKey[] {
  const out: ActionKey[] = ['hit', 'stand'];
  const hard = values[0] + values[1];
  const soft = values.includes(1) && hard + 10 <= 21;
  const t = soft ? hard + 10 : hard;
  if (
    rules.doubleOn === 'any' ||
    (!soft && (rules.doubleOn === '9-11' ? t >= 9 && t <= 11 : t >= 10 && t <= 11))
  )
    out.push('double');
  if (kind === 'p') out.push('split');
  if (rules.lateSurrender) out.push('surrender');
  return out;
}

/**
 * Plain-language reason for the best play. `bust` is the dealer's bust chance for this upcard
 * (after the peek when `peeked`). Standing on a stiff hard total against a 2 or 3 is explained by
 * your own bust chance if you hit (`playerBust`, else the infinite-deck figure), not the dealer's:
 * the dealer's bust chance against a 2 is the reason to hit 12, so it can't also be the reason to
 * stand on 14.
 */
export function strategyReason(
  kind: 'h' | 's' | 'p',
  total: number,
  up: number,
  best: ActionKey,
  bust: number,
  opts: { peeked?: boolean; playerBust?: number } = {},
): string {
  const u = upLabel(up);
  const weak = up >= 2 && up <= 6;
  const b = formatPercent(bust, 0);
  // A 10 or ace that has checked for blackjack busts more often than the dealer tables show.
  const checked = opts.peeked && (up === 1 || up === 10) ? ' once they have checked for blackjack' : '';
  const handTotal = kind === 'p' ? (total === 1 ? 12 : 2 * total) : total;
  if (best === 'surrender')
    return `This hand loses more than half the time against a ${u}, so giving up half the bet costs less on average than playing it.`;
  if (best === 'split') {
    if (total === 1)
      return 'Two aces make a soft 12 together. Split, each ace starts a hand that hits 21 with any ten.';
    if (total === 8)
      return '8,8 is hard 16, the worst total. Two hands starting with 8 do much better on average.';
    return `Each ${upLabel(total)} makes a better start than the pair's total${weak ? `, and the dealer's ${u} busts about ${b} of the time` : ''}.`;
  }
  if (best === 'double')
    return `You're the favorite here (the dealer's ${u} busts about ${b} of the time${checked}), so get more money on the table while one card is enough.`;
  if (best === 'stand') {
    if (handTotal >= 17) return `${handTotal} is strong enough. Hitting risks busting for little gain.`;
    if (kind === 'h' && total >= 12 && (up === 2 || up === 3)) {
      const pb = formatPercent(opts.playerBust ?? bustIfHit(total, false, 'infinite'), 0);
      return `Hitting ${total} would bust you about ${pb} of the time, and a busted hand loses before the dealer even plays. Standing still wins whenever the dealer busts.`;
    }
    if (weak)
      return `The dealer's ${u} busts about ${b} of the time. Don't risk busting first; let the dealer take that risk.`;
    return `Standing is the best of several bad options here.`;
  }
  if (kind === 's') return `A soft hand can't bust on one card, so improving it is free of bust risk.`;
  if (total <= 11) return `You can't bust with one card from ${total}, so take one.`;
  return `Against a ${u} the dealer usually finishes 17 or better (busts only about ${b}${checked}). Standing on ${total} wins only when the dealer busts, so hit.${total === 12 ? ' Only a ten-value card busts 12.' : ''}`;
}

export function evLines(evs: CellEVs, legal: ActionKey[]): string {
  return ORDER.filter((a) => legal.includes(a) && evs[a] !== undefined)
    .map((a) => `${ACTION_LABEL[a as Action]} ${formatSigned(evs[a] as number)}`)
    .join(', ');
}

export function buildSpot(
  id: string,
  rng: Rng,
  rules: RuleConfig,
  table: StrategyTable,
  only?: ActionKey[],
): DrillSpot {
  const { kind, total, up } = parseSpotId(id);
  const values = handCards(kind, total, rng);
  const cell =
    kind === 'p' ? table.pair[total][up] : kind === 's' ? table.soft[total][up] : table.hard[total][up];
  const legal = legalFor(rules, values, kind).filter(
    (a) => cell.evs[a] !== undefined && (!only || only.includes(a)),
  );
  const best = cell.ranked.find((a) => legal.includes(a))!;
  const bestEV = cell.evs[best] as number;
  const ev = Object.fromEntries(legal.map((a) => [a, cell.evs[a] as number]));
  // You decide after the dealer has checked for blackjack (when the rules have a peek).
  const bust = dealerTable(rules.decks, rules.dealerHitsSoft17, rules.dealerPeeks)[up][DBUST];
  // Your bust chance if you hit a hard total, from the shoe minus the cards you can see.
  const playerBust = kind === 'h' ? bustIfHit(total, false, rules.decks, [...values, up]) : undefined;
  const reason = strategyReason(kind, total, up, best, bust, { peeked: rules.dealerPeeks, playerBust });
  return {
    id,
    prompt: `${spotLabel(id)}. What's the best play?`,
    cards: [
      // Hole card first and face down, so the upcard is the one that shows.
      {
        label: `Dealer shows ${upLabel(up)}`,
        cards: [cardOfValue(10, rng), cardOfValue(up, rng)],
        hideFirst: true,
      },
      { label: 'You', cards: values.map((v) => cardOfValue(v, rng)) },
    ],
    options: ORDER.filter((a) => legal.includes(a)).map((a) => ({
      key: a,
      label: ACTION_LABEL[a as Action],
      hotkey: HOTKEY[a],
    })),
    best,
    acceptable: legal.filter((a) => (cell.evs[a] as number) >= bestEV - 0.0005),
    ev,
    explain: `${reason} EV per unit: ${evLines(cell.evs, legal)}.`,
  };
}

export const blackjackPool: DrillPool = {
  id: 'bj-strategy',
  title: 'Basic strategy',
  drillKey: 'blackjack-strategy',
  ids: (filter, context) => (FILTERS[filter ?? 'all'] ?? FILTERS.all)(rulesFrom(context)),
  // DrillPlayer passes the active filter in the context, so a hit-or-stand drill shows two buttons.
  fromId: (id, rng, context) => {
    const rules = rulesFrom(context);
    const only = typeof context?.filter === 'string' ? FILTER_ACTIONS[context.filter] : undefined;
    return buildSpot(id, rng, rules, strategySync(rules), only);
  },
  label: spotLabel,
  prepare: async (context) => {
    await loadStrategy(rulesFrom(context));
  },
};

/** Late-surrender cells, each asked at an S17 and an H17 table (ids "h17:h15v1"). */
const SURRENDER_BOTH_CELLS = [
  'h14v10',
  'h15v9',
  'h15v10',
  'h15v1',
  'h16v9',
  'h16v10',
  'h16v1',
  'h17v10',
  'h17v1',
  'p8v10',
  'p8v1',
];
const SOFT17_RULES = ['s17', 'h17'] as const;
const surrenderRules = (context: DrillContext | undefined, rs: string): RuleConfig => ({
  ...rulesFrom(context),
  lateSurrender: true,
  dealerHitsSoft17: rs === 'h17',
});
function splitRuleId(id: string): [string, string] {
  const [rs, cell] = id.split(':');
  if (!SOFT17_RULES.includes(rs as never) || !cell) throw new Error(`Bad surrender spot id ${id}`);
  return [rs, cell];
}

/** Surrender with the placard changing from spot to spot: the same hand, S17 or H17. */
export const surrenderBothPool: DrillPool = {
  id: 'bj-surrender-both',
  title: 'Surrender at S17 and H17 tables',
  drillKey: 'blackjack-surrender-both',
  ids: () => SOFT17_RULES.flatMap((rs) => SURRENDER_BOTH_CELLS.map((c) => `${rs}:${c}`)),
  fromId: (id, rng, context) => {
    const [rs, cell] = splitRuleId(id);
    const rules = surrenderRules(context, rs);
    const spot = buildSpot(cell, rng, rules, strategySync(rules));
    return { ...spot, id, prompt: `${rs.toUpperCase()} table, late surrender. ${spot.prompt}` };
  },
  label: (id) => {
    const [rs, cell] = splitRuleId(id);
    return `${rs.toUpperCase()} · ${spotLabel(cell)}`;
  },
  prepare: async (context) => {
    await Promise.all(SOFT17_RULES.map((rs) => loadStrategy(surrenderRules(context, rs))));
  },
};

/** Every blackjack drill pool (registered in features/trainer/pools.ts). */
export const BLACKJACK_POOLS: DrillPool[] = [blackjackPool, surrenderBothPool, ...COUNT_POOLS];
