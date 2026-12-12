/**
 * Casino Night's floor: the tables a level can offer, their best-play edges (computed), the level's
 * options (which tables, how many sessions, stakes, how close to the best edge a "good" choice must
 * be), and how a table choice is graded. Levels configure all of it through `setup.table`.
 */
import { fracToNumber } from '../../core/combinatorics';
import { enumerateBaccarat } from '../../games/baccarat/probability';
import { DEFAULT_RULES, describeRules, type RuleConfig } from '../../games/blackjack/rules';
import { loadStrategy } from '../../games/blackjack/strategyClient';
import { passEV } from '../../games/craps/engine';
import type { LevelDef } from './types';

export type TableId =
  | 'bj-good'
  | 'bj-bad'
  | 'bj-single-65'
  | 'bj-double-h17'
  | 'bj-surrender'
  | 'baccarat'
  | 'roulette-eu'
  | 'roulette-us'
  | 'craps';

export interface FloorTable {
  id: TableId;
  game: 'blackjack' | 'baccarat' | 'roulette' | 'craps';
  name: string;
  placard: string;
  /** House edge with best play (fraction), computed. */
  edge: () => Promise<number> | number;
  rounds: number;
  /** Table minimum at stakes 1. */
  minBet: number;
  rules?: RuleConfig;
  wheel?: 'european' | 'american';
}

const BJ_GOOD: RuleConfig = { ...DEFAULT_RULES };
const BJ_BAD: RuleConfig = { ...DEFAULT_RULES, blackjackPays: 1.2, dealerHitsSoft17: true };
/** The later evenings' extra tables: a single-deck trap that pays 6:5, and two good games. */
const BJ_SINGLE_65: RuleConfig = { ...DEFAULT_RULES, decks: 1, blackjackPays: 1.2 };
const BJ_DOUBLE_H17: RuleConfig = { ...DEFAULT_RULES, decks: 2, dealerHitsSoft17: true };
const BJ_SURRENDER: RuleConfig = { ...DEFAULT_RULES, lateSurrender: true };
const blackjackTable = (id: TableId, name: string, rules: RuleConfig): FloorTable => ({
  id,
  game: 'blackjack',
  name,
  placard: describeRules(rules),
  edge: async () => -(await loadStrategy(rules)).overallEV,
  rounds: 10,
  minBet: 10,
  rules,
});

export const FLOOR: Record<TableId, FloorTable> = {
  'bj-good': {
    id: 'bj-good',
    game: 'blackjack',
    name: 'Blackjack, table 4',
    placard: describeRules(BJ_GOOD),
    edge: async () => -(await loadStrategy(BJ_GOOD)).overallEV,
    rounds: 10,
    minBet: 10,
    rules: BJ_GOOD,
  },
  'bj-bad': {
    id: 'bj-bad',
    game: 'blackjack',
    name: 'Blackjack, table 7',
    placard: describeRules(BJ_BAD),
    edge: async () => -(await loadStrategy(BJ_BAD)).overallEV,
    rounds: 10,
    minBet: 10,
    rules: BJ_BAD,
  },
  'bj-single-65': blackjackTable('bj-single-65', 'Blackjack, single deck!', BJ_SINGLE_65),
  'bj-double-h17': blackjackTable('bj-double-h17', 'Blackjack, double deck', BJ_DOUBLE_H17),
  'bj-surrender': blackjackTable('bj-surrender', 'Blackjack, table 2', BJ_SURRENDER),
  baccarat: {
    id: 'baccarat',
    game: 'baccarat',
    name: 'Mini-baccarat',
    placard: '8 decks · Banker pays 0.95 · Tie pays 8:1',
    edge: () => enumerateBaccarat(8).houseEdge.banker,
    rounds: 12,
    minBet: 10,
  },
  'roulette-eu': {
    id: 'roulette-eu',
    game: 'roulette',
    name: 'Roulette (single zero)',
    placard: '37 pockets · 0',
    edge: () => 1 / 37,
    rounds: 12,
    minBet: 5,
    wheel: 'european',
  },
  'roulette-us': {
    id: 'roulette-us',
    game: 'roulette',
    name: 'Roulette (double zero)',
    placard: '38 pockets · 0 and 00',
    edge: () => 2 / 38,
    rounds: 12,
    minBet: 5,
    wheel: 'american',
  },
  craps: {
    id: 'craps',
    game: 'craps',
    name: 'Craps',
    placard: 'Pass line · 3× odds',
    edge: () => -fracToNumber(passEV()),
    rounds: 15,
    minBet: 5,
  },
};

export interface CasinoNightOptions {
  /** The tables on the floor, in display order. */
  tables: TableId[];
  /** The most table sessions in the evening. */
  sessions: number;
  /** A table within this much (fraction) of the best edge on the floor counts as a good choice. */
  goodMargin: number;
  /** Multiplies every table minimum (a high-limit room). */
  stakes: number;
}

export const DEFAULT_CASINO_NIGHT: CasinoNightOptions = {
  tables: ['bj-good', 'bj-bad', 'baccarat', 'roulette-eu', 'roulette-us', 'craps'],
  sessions: 3,
  goodMargin: 0.012,
  stakes: 1,
};

/** A level's Casino Night options from `setup.table`, with the defaults (cn-01's evening) filled in. */
export function casinoNightOptions(table: LevelDef['setup']['table']): CasinoNightOptions {
  const t = table ?? {};
  const opts: CasinoNightOptions = {
    tables: (t.tables as TableId[] | undefined) ?? DEFAULT_CASINO_NIGHT.tables,
    sessions: (t.sessions as number | undefined) ?? DEFAULT_CASINO_NIGHT.sessions,
    goodMargin: (t.goodMargin as number | undefined) ?? DEFAULT_CASINO_NIGHT.goodMargin,
    stakes: (t.stakes as number | undefined) ?? DEFAULT_CASINO_NIGHT.stakes,
  };
  const unknown = opts.tables.filter((id) => !(id in FLOOR));
  if (unknown.length || opts.tables.length < 2)
    throw new Error(`Casino Night tables: ${opts.tables.join(', ')}`);
  if (!Number.isInteger(opts.sessions) || opts.sessions < 1 || opts.sessions > 6)
    throw new Error(`Casino Night sessions must be 1–6, got ${opts.sessions}`);
  if (!(opts.goodMargin >= 0 && opts.goodMargin <= 0.05))
    throw new Error(`Casino Night goodMargin must be 0–0.05, got ${opts.goodMargin}`);
  if (!(opts.stakes >= 1)) throw new Error(`Casino Night stakes must be at least 1, got ${opts.stakes}`);
  return opts;
}

/**
 * Grade a table choice against the floor's edges: good when within `margin` of the best table.
 * A poor choice costs the edge difference over 10 rounds, in table-minimum units.
 */
export function gradeTableChoice(
  edges: Partial<Record<TableId, number>>,
  id: TableId,
  margin: number,
): { ok: boolean; best: TableId; evLoss: number } {
  const entries = Object.entries(edges) as [TableId, number][];
  const [best, bestEdge] = entries.reduce((a, b) => (b[1] < a[1] ? b : a));
  const e = edges[id]!;
  const ok = e - bestEdge <= margin + 1e-12;
  return { ok, best, evLoss: ok ? 0 : (e - bestEdge) * 10 };
}
