/** Hold'em drills: which hand wins, count the outs, call or fold, estimate your equity. */
import { cardFromIndex, type Card } from '../../core/cards';
import { formatPercent, formatSigned } from '../../core/format';
import { randInt, shuffle, type Rng } from '../../core/rng';
import type { DrillPool } from '../../features/trainer/types';
import { equity, equityVsCombos } from './equity';
import {
  categoryOf,
  CATEGORY_NAMES,
  describeScore,
  evaluate,
  FLUSH,
  HIGH_CARD,
  ONE_PAIR,
  STRAIGHT,
  THREE_OF_A_KIND,
  TWO_PAIR,
} from './evaluator';
import {
  getMatchup,
  MATCHUP_KINDS,
  MATCHUPS,
  matchupCards,
  matchupEquity,
  matchupId,
  PREFLOP_BOARDS,
} from './matchups';
import { callEV, outsFor, requiredEquity, ruleOf2, ruleOf4 } from './probability';
import { intToCode, OPENING_RANGES, parseRange, rangeCombos } from './ranges';

const toCards = (xs: number[]): Card[] => xs.map(cardFromIndex);
const deck = (rng: Rng) =>
  shuffle(
    Array.from({ length: 52 }, (_, i) => i),
    rng,
  );

export const showdownPool: DrillPool = {
  id: 'poker-showdown',
  title: 'Which hand wins?',
  drillKey: 'poker-showdown',
  generate: (rng) => {
    let a: number[] = [];
    let b: number[] = [];
    let board: number[] = [];
    let sa = 0;
    let sb = 0;
    for (let tries = 0; tries < 40; tries++) {
      const d = deck(rng);
      a = d.slice(0, 2);
      b = d.slice(2, 4);
      board = d.slice(4, 9);
      sa = evaluate([...a, ...board]);
      sb = evaluate([...b, ...board]);
      // Prefer spots where both players have at least a pair: those are the instructive ones.
      if (categoryOf(sa) >= ONE_PAIR && categoryOf(sb) >= ONE_PAIR) break;
    }
    const best = sa > sb ? 'a' : sb > sa ? 'b' : 'split';
    return {
      id: `sd:${Math.min(categoryOf(sa), categoryOf(sb))}`,
      prompt: 'Which hand wins at showdown?',
      cards: [
        { label: 'Hand A', cards: toCards(a) },
        { label: 'Hand B', cards: toCards(b) },
        { label: 'Board', cards: toCards(board) },
      ],
      options: [
        { key: 'a', label: 'Hand A', hotkey: '1' },
        { key: 'b', label: 'Hand B', hotkey: '2' },
        { key: 'split', label: 'Split pot', hotkey: '3' },
      ],
      best,
      explain: `A makes ${describeScore(sa).toLowerCase()}; B makes ${describeScore(sb).toLowerCase()}. ${best === 'split' ? 'The best five cards are equal, so the pot is split.' : `Hand ${best.toUpperCase()} wins.`}`,
    };
  },
};

interface DrawSpot {
  hero: number[];
  flop: number[];
  target: number;
  outs: ReturnType<typeof outsFor>;
  rest: number[];
}

/** A random hand + flop where the hero is drawing to a flush or a straight. */
export function drawSpot(rng: Rng): DrawSpot {
  for (let tries = 0; tries < 5000; tries++) {
    const d = deck(rng);
    const hero = d.slice(0, 2);
    const flop = d.slice(2, 5);
    const cur = categoryOf(evaluate([...hero, ...flop]));
    if (cur >= STRAIGHT) continue;
    const fl = outsFor(hero, flop, FLUSH);
    if (fl.outs.length >= 8 && fl.outs.length <= 9) {
      const st = outsFor(hero, flop, STRAIGHT);
      const combo = st.outs.length > fl.outs.length;
      return { hero, flop, target: combo ? STRAIGHT : FLUSH, outs: combo ? st : fl, rest: d.slice(5) };
    }
    const st = outsFor(hero, flop, STRAIGHT);
    if (st.outs.length === 4 || st.outs.length === 8)
      return { hero, flop, target: STRAIGHT, outs: st, rest: d.slice(5) };
  }
  throw new Error('Could not build a draw');
}

const targetName = (t: number) => (t === FLUSH ? 'a flush or better' : 'a straight or better');

export const outsPool: DrillPool = {
  id: 'poker-outs',
  title: 'Count the outs',
  drillKey: 'poker-outs',
  generate: (rng) => {
    const s = drawSpot(rng);
    const n = s.outs.outs.length;
    return {
      id: `outs:${s.target === FLUSH ? 'flush' : 'straight'}:${n}`,
      prompt: `How many outs do you have to make **${targetName(s.target)}** on the turn?`,
      cards: [
        { label: 'You', cards: toCards(s.hero) },
        { label: 'Flop', cards: toCards(s.flop) },
      ],
      numeric: { answer: n, tolerance: 0, unit: 'cards' },
      best: String(n),
      explain: `${n} outs: ${s.outs.outs.map(intToCode).join(' ')}. Exact chance by the river: ${formatPercent(s.outs.pByRiver)} (rule of 4: ${formatPercent(ruleOf4(n))}); on the turn alone: ${formatPercent(s.outs.pNext)} (rule of 2: ${formatPercent(ruleOf2(n))}).`,
    };
  },
};

/** Villain holds top pair: a pocket card matching the highest flop rank, plus a random kicker. */
function topPairVillain(flop: number[], rest: number[], rng: Rng): number[] | null {
  const top = Math.max(...flop.map((c) => c >> 2));
  const match = rest.filter((c) => c >> 2 === top);
  if (!match.length) return null;
  const v1 = match[randInt(rng, match.length)];
  const kickers = rest.filter((c) => c !== v1 && c >> 2 !== top);
  return [v1, kickers[randInt(rng, kickers.length)]];
}

const FRACTIONS = [1 / 3, 1 / 2, 2 / 3, 1, 1.5];

export interface TurnCallSpot {
  hero: [number, number];
  villain: [number, number];
  board: number[];
  /** The category the hero is drawing to (flush, or straight for straight and combo draws). */
  target: number;
  /** Exact, over the 44 rivers. */
  equity: number;
}

/** Turn: still drawing after the turn card, against a known top pair (on the 4-card board). */
export function turnCallSpot(rng: Rng): TurnCallSpot {
  for (;;) {
    const s = drawSpot(rng);
    const board = [...s.flop, s.rest[0]];
    if (categoryOf(evaluate([...s.hero, ...board])) >= s.target) continue;
    if (outsFor(s.hero, board, s.target).outs.length < 4) continue;
    const villain = topPairVillain(board, s.rest.slice(1), rng) as [number, number] | null;
    if (!villain) continue;
    const hero = s.hero as [number, number];
    const eq = equity({ hero, villains: [{ kind: 'hand', cards: villain }], board }).equity;
    return { hero, villain, board, target: s.target, equity: eq };
  }
}

export interface RiverCallSpot {
  hero: [number, number];
  board: number[];
  /** The suit of the flush draw that missed. */
  drawSuit: number;
  /** The weakest category he bets for value: two pair, or three of a kind for a tighter player. */
  valueFrom: number;
  /** His betting range: every combo that makes `valueFrom` or better, and every missed draw. */
  value: [number, number][];
  bluffs: [number, number][];
  /** Exact: your share against each combo of his betting range, equally weighted. */
  equity: number;
}

/**
 * River: you hold one pair (a bluff-catcher) on an unpaired board where a flush draw missed. He
 * bets two pair or better (or, half the time, only three of a kind or better) and bluffs every
 * missed flush draw, so your equity is the bluffs' share of his combos, counted card by card
 * (your own cards block some of them).
 */
export function riverCallSpot(rng: Rng): RiverCallSpot {
  const valueFrom = rng() < 0.5 ? TWO_PAIR : THREE_OF_A_KIND;
  for (;;) {
    const d = deck(rng);
    const hero: [number, number] = [d[0], d[1]];
    const board = d.slice(2, 7);
    if (new Set(board.map((c) => c >> 2)).size < 5) continue;
    const count = (cs: number[], suit: number) => cs.filter((c) => (c & 3) === suit).length;
    // One flush draw on the turn (two of a suit, no other pair of suits), and the river missed it.
    const turnSuits = [0, 1, 2, 3].map((s) => count(board.slice(0, 4), s));
    if (turnSuits.filter((n) => n === 2).length !== 1 || Math.max(...turnSuits) > 2) continue;
    const drawSuit = turnSuits.indexOf(2);
    if ((board[4] & 3) === drawSuit) continue;
    const mine = evaluate([...hero, ...board]);
    if (categoryOf(mine) !== ONE_PAIR) continue;
    const dead = new Set([...hero, ...board]);
    const value: [number, number][] = [];
    const bluffs: [number, number][] = [];
    let share = 0;
    for (let a = 0; a < 52; a++) {
      if (dead.has(a)) continue;
      for (let b = a + 1; b < 52; b++) {
        if (dead.has(b)) continue;
        // On an unpaired board without three of a suit, two pair or better always uses both
        // hole cards, three of a kind is a set, and "no pair" means neither card pairs the board.
        const v = evaluate([a, b, ...board]);
        const cat = categoryOf(v);
        if (cat >= valueFrom) value.push([a, b]);
        else if (cat === HIGH_CARD && (a & 3) === drawSuit && (b & 3) === drawSuit) bluffs.push([a, b]);
        else continue;
        share += mine > v ? 1 : mine === v ? 0.5 : 0;
      }
    }
    if (!bluffs.length) continue;
    const equity = share / (value.length + bluffs.length);
    return { hero, board, drawSuit, valueFrom, value, bluffs, equity };
  }
}

const SUIT_WORDS = ['spade', 'heart', 'diamond', 'club'];

/** Pot before the bet and the bet, in big blinds. */
function priceOf(rng: Rng) {
  const pot = 10 * (1 + randInt(rng, 8));
  const bet = Math.max(2, Math.round(pot * FRACTIONS[randInt(rng, FRACTIONS.length)]));
  return { pot, bet, need: requiredEquity(pot + bet, bet) };
}

const CALL_FOLD = [
  { key: 'call', label: 'Call', hotkey: 'c' },
  { key: 'fold', label: 'Fold', hotkey: 'f' },
];

/** Filters: none = the flop drill; 'turn', 'river', or 'late' (turn or river at random). */
export const callFoldPool: DrillPool = {
  id: 'poker-callfold',
  title: 'Call or fold?',
  drillKey: 'poker-callfold',
  generate: (rng, filter) => {
    const street = filter === 'late' ? (rng() < 0.5 ? 'turn' : 'river') : filter;
    if (street === 'turn') {
      const s = turnCallSpot(rng);
      const { pot, bet, need } = priceOf(rng);
      const evCall = callEV(s.equity, pot + bet, bet);
      const best = evCall >= 0 ? 'call' : 'fold';
      return {
        id: `cf:turn:${best}`,
        prompt: 'Turn, one card to come. Your opponent is all-in. Call or fold?',
        cards: [
          { label: 'You', cards: toCards(s.hero) },
          { label: 'Board', cards: toCards(s.board) },
        ],
        context: `Pot before the bet: **${pot} BB**. Opponent bets **${bet} BB** (all-in) and shows top pair.`,
        options: CALL_FOLD,
        best,
        ev: { call: evCall, fold: 0 },
        explain: `You need ${formatPercent(need)} equity (${bet} ÷ ${pot + 2 * bet}). Against top pair you have ${formatPercent(s.equity)} (exact, all 44 rivers). EV of calling: ${formatSigned(evCall, 2)} BB.`,
      };
    }
    if (street === 'river') {
      const s = riverCallSpot(rng);
      const { pot, bet, need } = priceOf(rng);
      const evCall = callEV(s.equity, pot + bet, bet);
      const best = evCall >= 0 ? 'call' : 'fold';
      const suit = SUIT_WORDS[s.drawSuit];
      const valueWords = s.valueFrom === TWO_PAIR ? 'two pair' : 'three of a kind';
      const total = s.value.length + s.bluffs.length;
      return {
        id: `cf:river:${best}`,
        prompt: 'River. Your opponent bets. Call or fold?',
        cards: [
          { label: 'You', cards: toCards(s.hero) },
          { label: 'Board', cards: toCards(s.board) },
        ],
        context: `Pot before the bet: **${pot} BB**. He bets **${bet} BB**. He bets the river only with ${valueWords} or better, and he bluffs with every missed ${suit} flush draw.`,
        options: CALL_FOLD,
        best,
        ev: { call: evCall, fold: 0 },
        explain: `Count his combos: ${s.value.length} with ${valueWords} or better and ${s.bluffs.length} missed ${suit} draws. Your pair beats only the bluffs: ${s.bluffs.length} ÷ ${total} = ${formatPercent(s.equity)}. You need ${formatPercent(need)} (${bet} ÷ ${pot + 2 * bet}). EV of calling: ${formatSigned(evCall, 2)} BB.`,
      };
    }
    for (;;) {
      const s = drawSpot(rng);
      const villain = topPairVillain(s.flop, s.rest, rng);
      if (!villain) continue;
      const eq = equity({
        hero: s.hero as [number, number],
        villains: [{ kind: 'hand', cards: villain as [number, number] }],
        board: s.flop,
      }).equity;
      const pot = 10 * (1 + randInt(rng, 8));
      const bet = Math.max(2, Math.round(pot * FRACTIONS[randInt(rng, FRACTIONS.length)]));
      const potAfterBet = pot + bet;
      const need = requiredEquity(potAfterBet, bet);
      const evCall = callEV(eq, potAfterBet, bet);
      const best = evCall >= 0 ? 'call' : 'fold';
      return {
        id: `cf:${best}`,
        prompt: 'Your opponent is all-in. Call or fold?',
        cards: [
          { label: 'You', cards: toCards(s.hero) },
          { label: 'Flop', cards: toCards(s.flop) },
        ],
        context: `Pot before the bet: **${pot} BB**. Opponent bets **${bet} BB** (all-in) and shows top pair.`,
        options: [
          { key: 'call', label: 'Call', hotkey: 'c' },
          { key: 'fold', label: 'Fold', hotkey: 'f' },
        ],
        best,
        ev: { call: evCall, fold: 0 },
        explain: `You need ${formatPercent(need)} equity (${bet} ÷ ${potAfterBet + bet}). Against top pair you have ${formatPercent(eq)} (exact, all runouts). EV of calling: ${formatSigned(evCall, 2)} BB.`,
      };
    }
  },
};

const RANGE_SEATS = ['UTG', 'MP', 'CO'] as const;

export interface RangeEquitySpot {
  position: (typeof RANGE_SEATS)[number];
  hero: [number, number];
  flop: number[];
  /** His combos that your cards and the flop don't block. */
  combos: number;
  /** Combos you beat on the flop right now. */
  ahead: number;
  /** Exact: every combo, every turn and river. */
  equity: number;
}

/** A draw or a made hand on the flop, against a whole simplified opening range. */
export function rangeEquitySpot(rng: Rng): RangeEquitySpot {
  const position = RANGE_SEATS[randInt(rng, RANGE_SEATS.length)];
  const labels = parseRange(OPENING_RANGES[position].range);
  for (;;) {
    let hero: number[];
    let flop: number[];
    if (rng() < 0.5) ({ hero, flop } = drawSpot(rng));
    else {
      const d = deck(rng);
      hero = d.slice(0, 2);
      flop = d.slice(2, 5);
      if (new Set(flop.map((c) => c >> 2)).size < 3) continue;
      if (categoryOf(evaluate([...hero, ...flop])) < ONE_PAIR) continue;
    }
    const combos = rangeCombos(labels, [...hero, ...flop]);
    const mine = evaluate([...hero, ...flop]);
    const ahead = combos.filter((c) => evaluate([...c, ...flop]) < mine).length;
    const eq = equityVsCombos(hero as [number, number], combos, flop).equity;
    return { position, hero: hero as [number, number], flop, combos: combos.length, ahead, equity: eq };
  }
}

/** Filters: none = against a known top pair; 'range' = against a whole opening range. */
export const equityPool: DrillPool = {
  id: 'poker-equity',
  title: 'Estimate your equity',
  drillKey: 'poker-equity',
  generate: (rng, filter) => {
    if (filter === 'range') {
      const s = rangeEquitySpot(rng);
      const pct = Math.round(s.equity * 1000) / 10;
      return {
        id: `eqr:${s.position}`,
        prompt:
          'Estimate your equity against his **whole range**, as if every hand in it went to the river. Within 7 points counts.',
        cards: [
          { label: 'You', cards: toCards(s.hero) },
          { label: 'Flop', cards: toCards(s.flop) },
        ],
        context: `He opened ${s.position} with the simplified range **${OPENING_RANGES[s.position].range}**.`,
        numeric: { answer: pct, tolerance: 7, unit: '%' },
        best: String(pct),
        explain: `Exact equity: ${pct}%, against all ${s.combos} combos of his range and every turn and river. On the flop you are ahead of ${s.ahead} of them (${formatPercent(s.ahead / s.combos, 0)}).`,
      };
    }
    for (;;) {
      const s = drawSpot(rng);
      const villain = topPairVillain(s.flop, s.rest, rng);
      if (!villain) continue;
      const r = equity({
        hero: s.hero as [number, number],
        villains: [{ kind: 'hand', cards: villain as [number, number] }],
        board: s.flop,
      });
      const pct = Math.round(r.equity * 1000) / 10;
      const n = s.outs.outs.length;
      return {
        id: `eq:${s.target === FLUSH ? 'flush' : 'straight'}`,
        prompt:
          'Estimate your equity (your share of the pot if all the cards are dealt). Within 7 points counts.',
        cards: [
          { label: 'You', cards: toCards(s.hero) },
          { label: 'Opponent', cards: toCards(villain) },
          { label: 'Flop', cards: toCards(s.flop) },
        ],
        numeric: { answer: pct, tolerance: 7, unit: '%' },
        best: String(pct),
        explain: `Exact equity: ${pct}%. You have about ${n} outs to ${CATEGORY_NAMES[s.target].toLowerCase()}; the rule of 4 says about ${Math.round(ruleOf4(n) * 100)}%. Other outs (like pairing up) and your opponent's redraws explain the difference.`,
      };
    }
  },
};

/**
 * Who's ahead preflop: a classic matchup from the exact table, with suits relabeled and the two
 * hands in either order (neither changes the equity). Spot ids are matchup ids, so spaced
 * repetition and the weak-spot drill bring back the matchups a player misses.
 */
export const matchupPool: DrillPool = {
  id: 'poker-matchups',
  title: 'Who’s ahead preflop?',
  drillKey: 'poker-matchups',
  ids: (filter) => MATCHUPS.filter((m) => !filter || m.kind === filter).map(matchupId),
  label: (id) => {
    const m = getMatchup(id);
    return m ? `${id.replace('-', ' vs ')} (${MATCHUP_KINDS[m.kind].name})` : id;
  },
  fromId: (id, rng) => {
    const m = getMatchup(id);
    if (!m) throw new Error(`Unknown matchup: ${id}`);
    const suits = shuffle([0, 1, 2, 3], rng);
    const relabel = (c: number) => (c & ~3) | suits[c & 3];
    const [a, b] = matchupCards(m).map((h) => h.map(relabel));
    const swap = rng() < 0.5;
    const lose = PREFLOP_BOARDS - m.win - m.tie;
    const win = (swap ? lose : m.win) / PREFLOP_BOARDS;
    const tie = m.tie / PREFLOP_BOARDS;
    const eq = swap ? 1 - matchupEquity(m) : matchupEquity(m);
    const answer = Math.round(eq * 1000) / 10;
    return {
      id,
      prompt: 'Before the flop, what is **Hand A’s equity** against Hand B? Within 5 points counts.',
      cards: [
        { label: 'Hand A', cards: toCards(swap ? b : a) },
        { label: 'Hand B', cards: toCards(swap ? a : b) },
      ],
      numeric: { answer, tolerance: 5, unit: '%' },
      best: String(answer),
      explain: `Hand A's equity is ${answer}%. Over all 1,712,304 boards it wins ${formatPercent(win)} and ties ${formatPercent(tie)}; a tie is worth half the pot. ${MATCHUP_KINDS[m.kind].note}`,
    };
  },
};

export const POKER_POOLS = [showdownPool, outsPool, callFoldPool, equityPool, matchupPool];
