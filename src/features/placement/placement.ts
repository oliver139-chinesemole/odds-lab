/**
 * The optional placement check: ten quick questions (about two minutes) that suggest where to start
 * in each campaign world. It only recommends. Opening the suggested levels is a separate choice,
 * it never awards stars, and bosses still need stars earned by playing.
 *
 * Every correct answer is computed from the game engines, not typed in.
 */
import { parseCards } from '../../core/cards';
import { fracToNumber } from '../../core/combinatorics';
import { formatPercent } from '../../core/format';
import { handTotal } from '../../games/baccarat/engine';
import { enumerateBaccarat } from '../../games/baccarat/probability';
import { DBUST, dealerTable } from '../../games/blackjack/probability';
import { DEFAULT_RULES } from '../../games/blackjack/rules';
import type { StrategyTable } from '../../games/blackjack/strategy';
import { oddsEV, oneRollEV, passEV } from '../../games/craps/engine';
import { hitByRiver, requiredEquity } from '../../games/poker/probability';
import { betEV } from '../../games/roulette/engine';

export interface PlacementContext {
  /** The blackjack strategy table for DEFAULT_RULES (loaded in the worker on the page). */
  strategy: StrategyTable;
}

export interface PlacementQuestion {
  id: string;
  world: string;
  prompt: string;
  options: string[];
  /** Index of the correct option, computed from the engine. */
  answer: (ctx: PlacementContext) => number;
  /** Shown on the results screen. */
  explain: (ctx: PlacementContext) => string;
}

/** The option whose value is closest to `x` (for "about N%" choices). */
const nearest = (values: number[], x: number) =>
  values.reduce((best, v, i) => (Math.abs(v - x) < Math.abs(values[best] - x) ? i : best), 0);

const DIE_FACES = [1, 2, 3, 4, 5, 6];
const pFiveOrSix = () => DIE_FACES.filter((f) => f >= 5).length / DIE_FACES.length;
const evExample = () => 0.4 * 10 - 0.6 * 10;
const bacEdges = () => {
  const e = enumerateBaccarat(8).houseEdge;
  return [e.banker, e.player, e.tie];
};
const bust6 = () => dealerTable(DEFAULT_RULES.decks, DEFAULT_RULES.dealerHitsSoft17)[6][DBUST];
const BUST_OPTIONS = [0.12, 0.24, 0.42, 0.64];
const OUTS_OPTIONS = [0.18, 0.35, 0.5];
const rouletteEdge = () => -fracToNumber(betEV('red', 'european'));
const ROULETTE_OPTIONS = [0, 0.027, 0.0526];
const crapsEdges = () => [passEV(), oddsEV(6), oneRollEV([7], 4)].map((ev) => -fracToNumber(ev));
const BJ_ACTIONS = ['hit', 'stand', 'double'] as const;

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'basics-dice',
    world: 'basics',
    prompt: 'You roll one fair die. What is the chance of rolling a 5 or a 6?',
    options: ['1 in 6', '1 in 3', '1 in 2'],
    answer: () => nearest([1 / 6, 1 / 3, 1 / 2], pFiveOrSix()),
    explain: () => 'Two of the six equally likely faces: 2 ÷ 6 = 1 in 3.',
  },
  {
    id: 'basics-ev',
    world: 'basics',
    prompt: 'A bet wins $10 with a 40% chance and loses $10 otherwise. What is its expected value?',
    options: ['−$2', '$0', '+$2'],
    answer: () => nearest([-2, 0, 2], evExample()),
    explain: () => '0.4 × $10 − 0.6 × $10 = −$2 per bet.',
  },
  {
    id: 'bac-score',
    world: 'baccarat',
    prompt: 'A baccarat hand holds a 7 and an 8. What is it worth?',
    options: ['5', '15', '8'],
    answer: () => [5, 15, 8].indexOf(handTotal(parseCards('7h 8d'))),
    explain: () => 'Only the last digit of the total counts: 7 + 8 = 15, which is worth 5.',
  },
  {
    id: 'bac-bet',
    world: 'baccarat',
    prompt: 'Which main baccarat bet has the smallest house edge?',
    options: ['Banker', 'Player', 'Tie'],
    answer: () => {
      const e = bacEdges();
      return e.indexOf(Math.min(...e));
    },
    explain: () => {
      const [b, p, t] = bacEdges();
      return `Banker ${formatPercent(b, 2)}, Player ${formatPercent(p, 2)}, Tie ${formatPercent(t, 2)} (8 decks).`;
    },
  },
  {
    id: 'bj-12v4',
    world: 'blackjack',
    prompt: 'Blackjack, 6 decks: you have hard 12 and the dealer shows a 4. What is the best play?',
    options: ['Hit', 'Stand', 'Double down'],
    answer: ({ strategy }) => {
      const best = strategy.hard[12][4].ranked.find((a) => a === 'hit' || a === 'stand' || a === 'double');
      return BJ_ACTIONS.findIndex((a) => a === best);
    },
    explain: ({ strategy }) => {
      const ev = strategy.hard[12][4].evs;
      return `Stand: EV ${ev.stand.toFixed(3)} per unit, versus ${ev.hit.toFixed(3)} for hitting. A dealer 4 busts often, so let the dealer take the risk.`;
    },
  },
  {
    id: 'bj-bust6',
    world: 'blackjack',
    prompt: 'The blackjack dealer shows a 6. About how often does the dealer bust?',
    options: BUST_OPTIONS.map((x) => `About ${formatPercent(x, 0)}`),
    answer: () => nearest(BUST_OPTIONS, bust6()),
    explain: () => `${formatPercent(bust6(), 1)} of the time (6 decks, dealer stands on soft 17).`,
  },
  {
    id: 'pk-potodds',
    world: 'poker',
    prompt: 'The pot is 100 and your opponent bets 50. How much equity do you need to call?',
    options: ['25%', '33%', '50%'],
    answer: () => nearest([0.25, 1 / 3, 0.5], requiredEquity(150, 50)),
    explain: () => `Call 50 to win a pot of 200: 50 ÷ 200 = ${formatPercent(requiredEquity(150, 50), 0)}.`,
  },
  {
    id: 'pk-outs',
    world: 'poker',
    prompt: 'On the flop you have 9 outs to a flush. About how often will you make it by the river?',
    options: OUTS_OPTIONS.map((x) => `About ${formatPercent(x, 0)}`),
    answer: () => nearest(OUTS_OPTIONS, hitByRiver(9)),
    explain: () =>
      `${formatPercent(hitByRiver(9), 1)} with two cards to come (the rule of 4 says about 36%).`,
  },
  {
    id: 'rl-edge',
    world: 'roulette',
    prompt: 'European roulette has a single zero. What is the house edge on a red or black bet?',
    options: ROULETTE_OPTIONS.map((x) => formatPercent(x, 2)),
    answer: () => nearest(ROULETTE_OPTIONS, rouletteEdge()),
    explain: () => `1 ÷ 37 = ${formatPercent(rouletteEdge(), 2)}: the zero is the house's edge.`,
  },
  {
    id: 'cr-odds',
    world: 'craps',
    prompt: 'Which craps bet has no house edge at all?',
    options: ['The pass line', 'The odds bet behind the pass line', 'Any 7'],
    answer: () => crapsEdges().findIndex((e) => e === 0),
    explain: () => {
      const [pass, , seven] = crapsEdges();
      return `The odds bet pays true odds (0%). Pass line ${formatPercent(pass, 2)}, any 7 ${formatPercent(seven, 1)}.`;
    },
  },
];

/** Where each world's suggested start moves to when its questions are all answered correctly. */
export const SKIP_TO: Record<string, string> = {
  basics: 'basics-04',
  baccarat: 'bac-02',
  blackjack: 'bj-05',
  poker: 'pk-09',
  roulette: 'rl-03',
  craps: 'cr-04',
};

/** `answers[i]` = chosen option index for question i, or null for "Not sure". */
export function scorePlacement(answers: (number | null)[], ctx: PlacementContext) {
  const correct = PLACEMENT_QUESTIONS.map((q, i) => answers[i] === q.answer(ctx));
  const worlds = Object.keys(SKIP_TO).map((world) => {
    const qs = PLACEMENT_QUESTIONS.map((q, i) => ({ q, ok: correct[i] })).filter((x) => x.q.world === world);
    const right = qs.filter((x) => x.ok).length;
    return { world, right, total: qs.length, skipTo: right === qs.length ? SKIP_TO[world] : null };
  });
  return { correct, worlds };
}
