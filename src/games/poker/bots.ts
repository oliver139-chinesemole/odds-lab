/**
 * Rule-based opponents with explicit ranges. Each style has a betting range for every action
 * (open, re-raise, bet, raise), and the bots follow those rules exactly. Grading uses the same
 * rules to rebuild the range a bot is representing (see representedRange), so the number a
 * learner is graded against is the range the bot really plays, not random hands.
 */
import type { Rng } from '../../core/rng';
import gridData from './data/grid.json';
import { equity, equityVsRandom } from './equity';
import { categoryOf, evaluate, STRAIGHT } from './evaluator';
import { ALL_CLASSES, CLASS_INDEX, classOf, combosOf } from './ranges';
import { act, legal, potSize, type ActionRecord, type HandState } from './table';

/** Made-hand strength on the board, from weakest to strongest. */
export const TIER_NAMES = [
  'no pair',
  'a weak pair',
  'top pair',
  'two pair',
  'three of a kind',
  'a straight', // and anything stronger; text always adds "or better"
] as const;

export interface BotProfile {
  id: string;
  name: string;
  style: string;
  /** Preflop, nobody has raised: raises with this share of hands (strongest first). */
  open: number;
  /** Preflop, nobody has raised: plays this share at all (raises the top `open`, just calls the rest). */
  vpip: number;
  /** Preflop, facing a raise: re-raises with this share. */
  threeBet: number;
  /** Preflop, facing a raise: plays this share (re-raises the top `threeBet`, calls the rest). */
  callRaise: number;
  /** After the flop, checked to: bets with this made hand or better (index into TIER_NAMES). */
  betWith: number;
  /** After the flop, facing a bet: raises with this made hand or better. */
  raiseWith: number;
  /** Chance of betting anyway with a weaker hand (a bluff). Bluff-raises happen at a quarter of this. */
  bluff: number;
  /** 0–1: how far below the pot-odds price it will still call. */
  loose: number;
}

export const BOT_PROFILES: BotProfile[] = [
  {
    id: 'rock',
    name: 'Rocky',
    style: 'Tight-passive: plays few hands and rarely raises',
    open: 0.1,
    vpip: 0.14,
    threeBet: 0.03,
    callRaise: 0.08,
    betWith: 3,
    raiseWith: 4,
    bluff: 0, // a rock's bet means what it says
    loose: 0.05,
  },
  {
    id: 'shark',
    name: 'Sasha',
    style: 'Tight-aggressive: few hands, played hard',
    open: 0.2,
    vpip: 0.22,
    threeBet: 0.06,
    callRaise: 0.14,
    betWith: 2,
    raiseWith: 3,
    bluff: 0.15,
    loose: 0.1,
  },
  {
    id: 'maniac',
    name: 'Max',
    style: 'Loose-aggressive: plays lots of hands and bets constantly',
    open: 0.45,
    vpip: 0.55,
    threeBet: 0.15,
    callRaise: 0.35,
    betWith: 1,
    raiseWith: 2,
    bluff: 0.35,
    loose: 0.3,
  },
  {
    id: 'station',
    name: 'Cal',
    style: 'Loose-passive “calling station”: calls almost anything',
    open: 0.05,
    vpip: 0.5,
    threeBet: 0.02,
    callRaise: 0.4,
    betWith: 3,
    raiseWith: 5,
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

const profileOf = (id?: string) => PROFILE_BY_ID[id ?? 'shark'] ?? BOT_PROFILES[1];
const pct = (x: number) => `${Math.round(x * 100)}%`;
const bluffs = (x: number) => (x > 0 ? `bluffs ${pct(x)} of the time` : 'never bluffs');

/** How strong a made hand is on this board (index into TIER_NAMES). Only pairs that use a hole card count. */
export function madeTier(hole: readonly number[], board: readonly number[]): number {
  const score = evaluate([...hole, ...board]);
  const playsTheBoard = board.length === 5 && evaluate(board) === score;
  if (categoryOf(score) >= STRAIGHT && !playsTheBoard) return 5;
  const a = hole[0] >> 2;
  const b = hole[1] >> 2;
  const ranks = board.map((c) => c >> 2);
  const top = Math.max(...ranks);
  const hits = (r: number) => ranks.filter((x) => x === r).length;
  if (a === b) return hits(a) ? 4 : a > top ? 2 : 1; // set, overpair, underpair
  const ha = hits(a);
  const hb = hits(b);
  if (ha >= 2 || hb >= 2) return 4;
  if (ha && hb) return 3;
  if (ha || hb) return (ha ? a : b) === top ? 2 : 1;
  return 0;
}

type PreflopChoice = 'raise' | 'call' | 'check' | 'fold';

/** The preflop rule every bot follows. `strength` is the hand's percentile (0 = best). */
export function preflopChoice(
  p: BotProfile,
  strength: number,
  ctx: { raised: boolean; canRaise: boolean; canCheck: boolean },
): PreflopChoice {
  const [raiseShare, playShare] = ctx.raised ? [p.threeBet, p.callRaise] : [p.open, p.vpip];
  if (strength < raiseShare && ctx.canRaise) return 'raise';
  if (ctx.canCheck) return 'check';
  return strength < playShare ? 'call' : 'fold';
}

/** Choose and apply a bot action. */
export function botAct(s: HandState, rng: Rng): HandState {
  const me = s.seats[s.toAct];
  const p = profileOf(me.profileId);
  const L = legal(s);
  const pot = potSize(s);
  const raiseTo = (frac: number) =>
    Math.round(Math.max(L.minTo, Math.min(L.maxTo, s.currentBet + frac * (pot + L.toCall))));

  if (s.street === 'preflop') {
    const c = preflopChoice(p, strengthPercentile(me.hole), {
      raised: s.preflopRaised,
      canRaise: L.canRaise,
      canCheck: L.canCheck,
    });
    return c === 'raise' ? act(s, 'raise', s.preflopRaised ? s.currentBet * 3 : s.bb * 3) : act(s, c);
  }

  const tier = madeTier(me.hole, s.board);
  if (L.toCall > 0) {
    if (L.canRaise && (tier >= p.raiseWith || rng() < p.bluff / 4)) return act(s, 'raise', raiseTo(0.8));
    const opponents = s.seats.filter((x, i) => i !== s.toAct && !x.folded).length;
    const eq = equityVsRandom(me.hole as [number, number], s.board, opponents, 150, rng);
    const need = L.toCall / (pot + L.toCall);
    return act(s, eq >= need - p.loose * 0.25 ? 'call' : 'fold');
  }
  if (L.canRaise && (tier >= p.betWith || rng() < p.bluff)) return act(s, 'bet', raiseTo(0.6));
  return act(s, 'check');
}

/** How likely a hand of this tier was to take this after-the-flop action under the bot's rules. */
function postflopLikelihood(p: BotProfile, rec: ActionRecord, tier: number): number {
  if (rec.toCall > 0) {
    if (rec.type === 'raise') return tier >= p.raiseWith ? 1 : p.bluff / 4;
    // Calls are decided by price; here they only rule out hands that would have raised.
    if (rec.type === 'call') return !rec.canRaise ? 1 : tier >= p.raiseWith ? 0 : 1 - p.bluff / 4;
    return 1;
  }
  if (rec.type === 'bet') return tier >= p.betWith ? 1 : p.bluff;
  if (rec.type === 'check') return !rec.canRaise ? 1 : tier >= p.betWith ? 0 : 1 - p.bluff;
  return 1;
}

const BOARD_SIZE = { flop: 3, turn: 4, river: 5 } as Record<string, number>;

/**
 * The range a bot represents, rebuilt from its actions this hand with the same rules it plays by.
 * Preflop actions keep or drop whole hand classes; each later bet, raise or check reweights the
 * remaining combos by how likely they were to act that way. `dead` = cards the viewer can see.
 */
export function representedRange(
  s: HandState,
  seat: number,
  dead: readonly number[],
): { combos: [number, number][]; weights: number[] } {
  const p = profileOf(s.seats[seat].profileId);
  const mine = s.actions.filter((a) => a.seat === seat);
  const pre = mine.filter((a) => a.street === 'preflop');
  const post = mine.filter((a) => a.street !== 'preflop');
  const deadSet = new Set(dead);
  const combos: [number, number][] = [];
  const weights: number[] = [];
  for (const cls of ALL_CLASSES) {
    const strength = PERCENTILE[cls.label];
    const fits = pre.every(
      (a) =>
        preflopChoice(p, strength, {
          raised: a.preflopRaised,
          canRaise: a.canRaise,
          canCheck: a.toCall === 0,
        }) === (a.type === 'bet' ? 'raise' : a.type),
    );
    if (!fits) continue;
    for (const c of combosOf(cls)) {
      if (deadSet.has(c[0]) || deadSet.has(c[1])) continue;
      let w = 1;
      for (const a of post)
        w *= postflopLikelihood(p, a, madeTier(c, s.board.slice(0, BOARD_SIZE[a.street])));
      if (w > 0) {
        combos.push(c);
        weights.push(w);
      }
    }
  }
  return { combos, weights };
}

/** In plain words, what a bot's latest bet or raise this street says about its hand. */
export function describeAggression(s: HandState, seat: number): string | null {
  const a = [...s.actions].reverse().find((x) => x.seat === seat && x.street === s.street);
  if (!a || (a.type !== 'bet' && a.type !== 'raise')) return null;
  const p = profileOf(s.seats[seat].profileId);
  const name = s.seats[seat].name;
  if (a.street === 'preflop')
    return a.preflopRaised
      ? `${name} re-raises only with the top ${pct(p.threeBet)} of hands.`
      : `${name} opens with the top ${pct(p.open)} of hands.`;
  return a.toCall > 0
    ? `${name} raises with ${TIER_NAMES[p.raiseWith]} or better, and ${bluffs(p.bluff / 4)}.`
    : `${name} bets with ${TIER_NAMES[p.betWith]} or better, and ${bluffs(p.bluff)}.`;
}

/** One line per action describing a profile's ranges, for the table's "How the bots play" notes. */
export function describeProfile(p: BotProfile): string[] {
  return [
    `Opens with the top ${pct(p.open)} of hands and just calls with the next ${pct(p.vpip - p.open)}.`,
    `Facing a raise: re-raises the top ${pct(p.threeBet)}, calls with the next ${pct(p.callRaise - p.threeBet)}.`,
    `After the flop: bets with ${TIER_NAMES[p.betWith]} or better and ${bluffs(p.bluff)}; raises with ${TIER_NAMES[p.raiseWith]} or better and ${bluffs(p.bluff / 4)}.`,
  ];
}

/**
 * Hero equity against what the live opponents represent, and against random hands for comparison.
 * Monte Carlo with a fixed sample count; `rng` makes it reproducible.
 */
export function equityVsRanges(
  s: HandState,
  heroIdx: number,
  samples: number,
  rng: Rng,
): { vsRanges: number; vsRandom: number } {
  const hero = s.seats[heroIdx].hole as [number, number];
  const opp = s.seats.map((x, i) => (i !== heroIdx && !x.folded ? i : -1)).filter((i) => i >= 0);
  const dead = [...hero, ...s.board];
  const vsRanges = equity({
    hero,
    board: s.board,
    villains: opp.map((i) => ({ kind: 'weighted' as const, ...representedRange(s, i, dead) })),
    samples,
    seed: Math.floor(rng() * 2 ** 31),
  }).equity;
  const vsRandom =
    s.street === 'preflop'
      ? preflopEquity(hero, opp.length)
      : equityVsRandom(hero, s.board, opp.length, samples, rng);
  return { vsRanges, vsRandom };
}
