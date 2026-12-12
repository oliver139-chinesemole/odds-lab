import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cardName, cutCardReached, newShoe, type ShoeState } from '../../../core/cards';
import { formatChips, formatPercent, formatSigned } from '../../../core/format';
import { deriveSeed, formatSeed, mulberry32 } from '../../../core/rng';
import { ChipSelector } from '../../../components/Chip';
import { Hand, PlayingCard } from '../../../components/PlayingCard';
import { StatCard } from '../../../components/ui';
import type { TableEvent } from '../../../features/campaign/types';
import type { DecisionLog } from '../../../features/trainer/types';
import { announce } from '../../../store/announce';
import { setSeed } from '../../../store/diagnostics';
import { EMPTY_PRACTICE, useApp } from '../../../store/appStore';
import { useDealDelay } from '../../../store/hooks';
import { playSound, playTone } from '../../../store/sound';
import { blackjackFeltText } from '../../../components/club/GamePieces';
import { BetChips, FeltPrint } from '../../../components/club/TablePieces';
import {
  ACTION_LABEL,
  activeHand,
  applyAction,
  cardValue,
  dealRound,
  describeHand,
  handValue,
  legalActions,
  settle,
  splitCount,
  takeInsurance,
  dealerShouldHit,
  type Action,
  type RoundState,
} from '../engine';
import { bustIfHit, insuranceEV } from '../probability';
import { describeRules, type RuleConfig } from '../rules';
import { cellFor, chooseAction, type StrategyTable } from '../strategy';
import { useIndexTable, useStrategy } from '../strategyClient';
import { signedCount } from '../cardFaces';
import { applyIndex, gradeCountCheck, gradeCountedInsurance, indexRule, tableCount } from '../countTable';
import type { IndexResult, IndexTable } from '../indices';
import { emitDecision } from '../../../store/sessionLog';

export interface BJSummary {
  roundsCompleted: number;
  start: number;
  end: number;
  expected: number;
  decisions: DecisionLog[];
  lossLimitHit: boolean;
  walkedAway: boolean;
}

export interface BlackjackTableProps {
  rules: RuleConfig;
  seed: number;
  start: number;
  seats?: number;
  rounds?: number;
  lossLimit?: number;
  minBet?: number;
  maxBet?: number;
  timerSec?: number;
  overlay?: boolean;
  events?: TableEvent[];
  sideBet?: boolean;
  recordPractice?: boolean;
  allowSeatChange?: boolean;
  /**
   * Counting table (bj-30): every `checkEvery` rounds the player is asked for the running and true
   * count, and index plays and insurance are graded by the true count (countTable.ts).
   */
  count?: { checkEvery: number };
  onDecision?: (d: DecisionLog) => void;
  onFinish?: (s: BJSummary) => void;
}

const HOTKEYS: Record<Action, string> = { hit: 'h', stand: 's', double: 'd', split: 'p', surrender: 'r' };
const TIE = 0.0005;
/** Side bet offered at some tables: the player's first two cards form a pair. Pays 10:1. */
const PAIR_PAYS = 10;

function pairSideEdge(decks: number): number {
  const p = (4 * decks - 1) / (52 * decks - 1);
  return 1 - p * (PAIR_PAYS + 1);
}

const decksText = (d: number) => `${d} deck${d === 1 ? '' : 's'}`;

/** Grade an action against the computed strategy for this exact situation. */
export function gradeAction(table: StrategyTable, round: RoundState, action: Action) {
  const h = activeHand(round)!;
  const legal = legalActions(round);
  const values = h.cards.map(cardValue);
  const up = cardValue(round.dealer[0]);
  const { cell } = cellFor(table, values, up, legal.includes('split'));
  const best = chooseAction(cell, legal);
  const evOf = (a: Action) => cell.evs[a] ?? (a === 'stand' ? cell.evs.stand : -Infinity);
  const bestEV = evOf(best);
  const chosenEV = evOf(action);
  const evLoss = Number.isFinite(chosenEV) ? Math.max(0, bestEV - chosenEV) : 0;
  return { best, evLoss, correct: action === best || evLoss <= TIE, evs: cell.evs, legal };
}

export function BlackjackTable(props: BlackjackTableProps) {
  const table = useStrategy(props.rules);
  const idx = useIndexTable(props.rules, !!props.count);
  if (!table || (props.count && !idx)) {
    return (
      <div role="status" className="card text-center text-muted">
        Computing basic strategy{props.count ? ' and the count-based plays' : ''} for this table's rules…
      </div>
    );
  }
  return <Table {...props} table={table} idx={idx ?? undefined} />;
}

function Table({
  rules,
  seed,
  start,
  seats: initialSeats = 1,
  rounds,
  lossLimit,
  minBet = 10,
  maxBet = 500,
  timerSec,
  overlay = true,
  events = [],
  sideBet = false,
  recordPractice,
  allowSeatChange,
  count,
  onDecision,
  onFinish,
  table,
  idx,
}: BlackjackTableProps & { table: StrategyTable; idx?: IndexTable }) {
  const shoeNo = useRef(0);
  const freshShoe = useCallback(
    () => newShoe(rules.decks, mulberry32(deriveSeed(seed, shoeNo.current++)), rules.penetration),
    [rules, seed],
  );
  const shoe = useRef<ShoeState>(freshShoe());
  const [shoeLabel, setShoeLabel] = useState(formatSeed(deriveSeed(seed, 0)));
  useEffect(() => setSeed(`blackjack shoe #${shoeLabel}`), [shoeLabel]);
  const [chips, setChips] = useState(start);
  const [bet, setBet] = useState(Math.max(minBet, 10));
  const [seats, setSeats] = useState(initialSeats);
  const [side, setSide] = useState(0);
  const [round, setRound] = useState<RoundState | null>(null);
  const [phase, setPhase] = useState<
    'betting' | 'insurance' | 'player' | 'dealer' | 'result' | 'limit' | 'count' | 'done'
  >('betting');
  const [countText, setCountText] = useState({ running: '', true: '' });
  const [dealerShown, setDealerShown] = useState(1);
  const [toasts, setToasts] = useState<{ ok: boolean; text: string }[]>([]);
  const [lastNet, setLastNet] = useState(0);
  const [n, setN] = useState(0);
  const [stats, setStats] = useState({ decisions: 0, correct: 0, mistakeCost: 0, expected: 0 });
  const decisions = useRef<DecisionLog[]>([]);
  const lastRecorded = useRef(0);
  const sidePair = useRef(false);
  const expected = useRef(0);
  const limitHit = useRef(false);
  const walked = useRef(false);
  const startedAt = useRef(performance.now());
  const [now, setNow] = useState(performance.now());
  const dealDelay = useDealDelay();
  const updateProgress = useApp((s) => s.updateProgress);
  const sound = useApp((s) => s.settings.sound);
  const sideEdge = pairSideEdge(rules.decks);
  const activeEvents = useMemo(() => events.filter((e) => e.at === n), [events, n]);
  const hand = round ? activeHand(round) : undefined;
  const legal = round && phase === 'player' ? legalActions(round) : [];

  const log = useCallback(
    (d: Omit<DecisionLog, 'timeMs'>) => {
      const full = { ...d, timeMs: performance.now() - startedAt.current };
      decisions.current.push(full);
      emitDecision(onDecision, full);
      setStats((s) => ({
        ...s,
        decisions: s.decisions + 1,
        correct: s.correct + (full.correct ? 1 : 0),
        mistakeCost: s.mistakeCost + full.evLoss,
      }));
      startedAt.current = performance.now();
      setNow(performance.now());
      return full;
    },
    [onDecision],
  );

  const finish = useCallback(
    (end: number, done: number) => {
      setPhase('done');
      onFinish?.({
        roundsCompleted: done,
        start,
        end,
        expected: expected.current,
        decisions: decisions.current,
        lossLimitHit: limitHit.current,
        walkedAway: walked.current,
      });
    },
    [onFinish, start],
  );

  // Dealer pace timer (re-render every 200 ms while a decision is pending).
  useEffect(() => {
    if (!timerSec || (phase !== 'player' && phase !== 'insurance')) return;
    const t = setInterval(() => setNow(performance.now()), 200);
    return () => clearInterval(t);
  }, [timerSec, phase]);

  const deal = useCallback(() => {
    if (phase !== 'betting') return;
    const total = bet * seats + side;
    if (total > chips) {
      setToasts([
        {
          ok: false,
          text: `Not enough chips for ${seats} × ${bet}${side ? ` plus a ${side} side bet` : ''}.`,
        },
      ]);
      return;
    }
    const fb: { ok: boolean; text: string }[] = [];
    if (cutCardReached(shoe.current)) {
      shoe.current = freshShoe();
      setShoeLabel(formatSeed(deriveSeed(seed, shoeNo.current - 1)));
      announce(
        count
          ? 'The cut card came out. New shoe: the count starts again at 0.'
          : 'The cut card came out. New shoe.',
      );
      if (count) fb.push({ ok: true, text: 'New shoe: the count starts again at 0.' });
    }
    // Each round is worth bet × (EV of perfect play) on average; mistakes subtract from that.
    expected.current += seats * bet * table.overallEV;
    if (side) {
      const l = log({
        spot: 'side-bet',
        choice: 'pair-side',
        bestChoice: 'none',
        evLoss: (sideEdge * side) / minBet,
        correct: false,
      });
      expected.current -= sideEdge * side;
      fb.push({
        ok: false,
        text: `✗ The pair side bet pays ${PAIR_PAYS}:1 but has a ${formatPercent(sideEdge)} house edge (cost ${l.evLoss.toFixed(2)} units).`,
      });
    }
    const r = dealRound(
      rules,
      shoe.current,
      Array.from({ length: seats }, () => bet),
    );
    shoe.current = r.shoe;
    sidePair.current = r.hands[0].cards[0].rank === r.hands[0].cards[1].rank;
    if (sound) {
      playSound('clack');
      playSound('flick');
    }
    setRound(r);
    setToasts(fb);
    setDealerShown(1);
    startedAt.current = performance.now();
    const up = r.dealer[0];
    announce(
      `Dealer shows ${cardName(up)}. ${r.hands.map((h, i) => `Hand ${i + 1}: ${h.cards.map(cardName).join(' and ')}, ${describeHand(h.cards)}`).join('. ')}`,
    );
    if (r.phase === 'insurance') setPhase('insurance');
    else if (r.phase === 'player') setPhase('player');
    else setPhase('dealer');
  }, [
    phase,
    bet,
    seats,
    side,
    chips,
    freshShoe,
    seed,
    rules,
    table.overallEV,
    log,
    sideEdge,
    minBet,
    sound,
    count,
  ]);

  const insurance = useCallback(
    (take: boolean) => {
      if (!round || phase !== 'insurance') return;
      const amount = take ? bet / 2 : 0;
      if (count && idx) {
        // At the counting table the true count decides, by the engine's insurance index.
        const tc = tableCount(round.shoe, [round.dealer[1]]).trueCount;
        const g = gradeCountedInsurance(idx, tc, take);
        const l = log({
          spot: `insurance at TC ${signedCount(tc, 1)}`,
          choice: take ? 'take' : 'decline',
          bestChoice: g.best,
          evLoss: (g.evLoss * (bet / 2) * seats) / minBet,
          correct: g.correct,
        });
        if (take) expected.current += (3 * g.pTen - 1) * amount * seats;
        const tens = `about ${formatPercent(g.pTen, 0)} of the unseen cards are tens`;
        const index = signedCount(g.index ?? 0);
        setToasts((t) => [
          ...t,
          {
            ok: g.correct,
            text: g.correct
              ? `✓ True count ${signedCount(tc, 1)}: ${tens}, so insurance ${take ? 'is worth taking' : 'still loses'}. (Odds Lab's index: insure at ${index} or higher.)`
              : `✗ True count ${signedCount(tc, 1)}: ${tens}. Odds Lab's index is ${index}, so ${g.best === 'take' ? 'take' : 'decline'} it (cost ${l.evLoss.toFixed(2)} units).`,
          },
        ]);
      } else {
        const known = [cardValue(round.dealer[0]), ...round.hands.flatMap((h) => h.cards.map(cardValue))];
        const ins = insuranceEV(rules.decks, known);
        const l = log({
          spot: 'insurance',
          choice: take ? 'take' : 'decline',
          bestChoice: 'decline',
          evLoss: take ? (-ins.ev * amount * seats) / minBet : 0,
          correct: !take,
        });
        if (take) expected.current += ins.ev * amount * seats;
        setToasts((t) => [
          ...t,
          take
            ? {
                ok: false,
                text: `✗ Insurance is a side bet that the hole card is a ten (chance ${formatPercent(ins.pTen)}). It pays 2:1, so its EV is ${formatSigned(ins.ev, 3)} per unit (cost ${l.evLoss.toFixed(2)} units).`,
              }
            : { ok: true, text: '✓ No insurance. It is a losing side bet for a basic-strategy player.' },
        ]);
      }
      const next = takeInsurance(
        round,
        round.hands.map(() => amount),
      );
      setRound(next);
      if (next.phase === 'settled') {
        setDealerShown(2);
        announce(`Dealer has blackjack: ${cardName(next.dealer[1])}.`);
        setPhase('dealer');
      } else {
        if (next.peeked) announce('Dealer checked: no blackjack.');
        setPhase(next.phase === 'player' ? 'player' : 'dealer');
      }
    },
    [round, phase, rules.decks, bet, seats, log, minBet, count, idx],
  );

  const act = useCallback(
    (a: Action) => {
      if (!round || phase !== 'player' || !legalActions(round).includes(a)) return;
      const h = activeHand(round)!;
      const up = cardValue(round.dealer[0]);
      // At the counting table the true count (the hole card still face down) can override the chart.
      const tc = count && idx ? tableCount(round.shoe, [round.dealer[1]]).trueCount : 0;
      const chart = gradeAction(table, round, a);
      const g: typeof chart & { index?: IndexResult } =
        count && idx ? applyIndex(chart, idx, h.cards.map(cardValue), up, a, tc) : chart;
      const index = g.index;
      const units = h.bet / minBet;
      const l = log({
        spot: `${describeHand(h.cards)} vs ${up === 1 ? 'A' : up}${index ? ` at TC ${signedCount(tc, 1)}` : ''}`,
        choice: a,
        bestChoice: g.best,
        evLoss: g.evLoss * units,
        correct: g.correct,
      });
      expected.current -= l.evLoss * minBet;
      const late = timerSec && l.timeMs > timerSec * 1000;
      const rule = index && g.best === index.deviation ? indexRule(index).toLowerCase() : null;
      const text = g.correct
        ? `✓ Correct${rule ? `: at true count ${signedCount(tc, 1)}, ${rule} (Odds Lab's index)` : a !== g.best ? ` (${ACTION_LABEL[g.best]} is equally good)` : ''}.`
        : rule
          ? `✗ At true count ${signedCount(tc, 1)} the count says ${ACTION_LABEL[g.best]} (Odds Lab's index: ${rule}): ${ACTION_LABEL[a]} costs you ${(g.evLoss * units).toFixed(2)} units here.`
          : `✗ Basic strategy says ${ACTION_LABEL[g.best]}: ${ACTION_LABEL[a]} costs you ${(g.evLoss * units).toFixed(2)} units here.`;
      setToasts((t) => [
        ...t.slice(-3),
        { ok: g.correct, text: late ? `${text} (The dealer had to wait.)` : text },
      ]);
      if (sound) playTone(g.correct);
      announce(text);
      const next = applyAction(round, a);
      setRound(next);
      if (next.phase !== 'player') setPhase('dealer');
    },
    [round, phase, table, log, minBet, timerSec, sound, count, idx],
  );

  /** After a round: the count check-in when one is due (not right before a reshuffle), else betting. */
  const nextRound = useCallback(() => {
    const due =
      !!count &&
      n > 0 &&
      n % count.checkEvery === 0 &&
      !cutCardReached(shoe.current) &&
      !(rounds && n >= rounds);
    if (due) {
      setCountText({ running: '', true: '' });
      startedAt.current = performance.now();
      setPhase('count');
    } else setPhase('betting');
  }, [count, n, rounds]);

  const submitCount = useCallback(() => {
    const num = (t: string) => parseFloat(t.replace(/[−–]/g, '-').replace(/[+\s]/g, ''));
    const running = num(countText.running);
    const tc = num(countText.true);
    if (!Number.isFinite(running) || !Number.isFinite(tc)) return;
    const c = tableCount(shoe.current);
    const g = gradeCountCheck(c, running, tc);
    log({
      spot: 'running-count',
      choice: signedCount(running),
      bestChoice: signedCount(c.running),
      evLoss: 0,
      correct: g.runningOk,
    });
    log({
      spot: 'true-count',
      choice: signedCount(tc, 1),
      bestChoice: signedCount(c.trueCount, 1),
      evLoss: 0,
      correct: g.trueOk,
    });
    const how = `${signedCount(c.running)} ÷ ${c.decksLeft} = ${signedCount(c.trueCount, 1)}`;
    const fb = [
      g.runningOk
        ? { ok: true, text: `✓ Running count ${signedCount(c.running)}.` }
        : {
            ok: false,
            text: `✗ The running count is ${signedCount(c.running)} (you said ${signedCount(running)}).`,
          },
      g.trueOk
        ? { ok: true, text: `✓ True count: ${how}.` }
        : { ok: false, text: `✗ True count: ${how} (you said ${signedCount(tc, 1)}).` },
    ];
    setToasts(fb);
    announce(fb.map((x) => x.text).join(' '));
    setPhase('betting');
  }, [countText, log]);

  // Dealer reveals the hole card and draws, one card per step; then settle.
  useEffect(() => {
    if (phase !== 'dealer' || !round) return;
    let cancelled = false;
    let r = round;
    const live = r.hands.some(
      (h) =>
        !h.surrendered &&
        handValue(h.cards).total <= 21 &&
        !(h.cards.length === 2 && handValue(h.cards).total === 21 && !h.fromSplit),
    );
    const steps: (() => void)[] = [];
    steps.push(() => {
      setDealerShown(2);
      announce(`Dealer's hole card: ${cardName(r.dealer[1])}. Dealer has ${describeHand(r.dealer)}.`);
    });
    if (r.phase === 'dealer' && live) {
      let sim = r;
      while (dealerShouldHit(rules, sim.dealer)) {
        const [c, s] = [sim.shoe.cards[sim.shoe.next], { ...sim.shoe, next: sim.shoe.next + 1 }];
        sim = { ...sim, dealer: [...sim.dealer, c], shoe: s };
        const count = sim.dealer.length;
        const snapshot = sim;
        steps.push(() => {
          setDealerShown(count);
          announce(`Dealer draws ${cardName(snapshot.dealer[count - 1])}: ${describeHand(snapshot.dealer)}.`);
        });
      }
      r = { ...sim, phase: 'settled' };
    } else r = { ...r, phase: 'settled' };
    const final = r;
    steps.push(() => {
      shoe.current = final.shoe;
      setRound(final);
      const res = settle(final);
      const net =
        res.hands.reduce((s, h) => s + h.net, 0) +
        res.insurance.reduce((s, x) => s + x, 0) +
        (side ? (sidePair.current ? side * PAIR_PAYS : -side) : 0);
      const after = chips + net;
      setChips(after);
      setLastNet(net);
      const done = n + 1;
      setN(done);
      setStats((s) => ({ ...s, expected: expected.current }));
      announce(
        `${res.hands.map((h, i) => `Hand ${i + 1}: ${h.outcome}`).join('. ')}. Net ${net >= 0 ? '+' : '−'}${formatChips(Math.abs(net))}. Chips ${formatChips(after)}.`,
      );
      if (recordPractice) {
        const fresh = decisions.current.slice(lastRecorded.current);
        lastRecorded.current = decisions.current.length;
        const cost = fresh.reduce((a, d) => a + d.evLoss, 0);
        updateProgress((p) => {
          const cur = p.practice.blackjack ?? EMPTY_PRACTICE;
          return {
            ...p,
            practice: {
              ...p.practice,
              blackjack: {
                hands: cur.hands + final.hands.length,
                decisions: cur.decisions + fresh.length,
                correct: cur.correct + fresh.filter((d) => d.correct).length,
                mistakeCost: cur.mistakeCost + cost,
                net: cur.net + net,
                expected: cur.expected + seats * bet * table.overallEV - cost * minBet,
              },
            },
          };
        });
      }
      if (lossLimit && !limitHit.current && start - after >= lossLimit) {
        limitHit.current = true;
        setPhase('limit');
      } else if ((rounds && done >= rounds) || after < minBet) finish(after, done);
      else setPhase('result');
    });
    let i = 0;
    const tick = () => {
      if (cancelled) return;
      steps[i++]();
      if (i < steps.length) timer = setTimeout(tick, dealDelay);
    };
    let timer = setTimeout(tick, dealDelay);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Keyboard: H/S/D/P/R act; I/N answer insurance; Enter deals; N next hand.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;
      const k = e.key.toLowerCase();
      if (phase === 'player') {
        const a = (Object.entries(HOTKEYS) as [Action, string][]).find(([, h]) => h === k)?.[0];
        if (a) {
          e.preventDefault();
          act(a);
        }
      } else if (phase === 'insurance') {
        if (k === 'i' || k === 'y') insurance(true);
        if (k === 'n') insurance(false);
      } else if (phase === 'betting' && k === 'enter') {
        if (
          document.activeElement instanceof HTMLButtonElement &&
          document.activeElement.dataset.deal === undefined
        )
          return;
        e.preventDefault();
        deal();
      } else if (phase === 'result' && (k === 'n' || k === 'enter')) {
        if (k === 'enter' && document.activeElement instanceof HTMLButtonElement) return;
        e.preventDefault();
        nextRound();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, act, insurance, deal, nextRound]);

  const up = round ? cardValue(round.dealer[0]) : 0;
  // What the discard tray shows: cards dealt since the shuffle (the hole card counts once it's turned).
  const tray = count ? tableCount(round?.shoe ?? shoe.current) : null;
  const trayCount = {
    decksLeft: tray?.decksLeft ?? rules.decks,
    dealtDecks: Math.max(0, rules.decks - (tray?.decksLeft ?? rules.decks)),
  };
  const cellInfo =
    round && hand && phase === 'player'
      ? cellFor(table, hand.cards.map(cardValue), up, legal.includes('split'))
      : null;
  const elapsed = (now - startedAt.current) / 1000;
  const remaining = timerSec ? Math.max(0, timerSec - elapsed) : 0;
  const showDealer = round ? round.dealer.slice(0, dealerShown) : [];
  const accuracy = stats.decisions ? stats.correct / stats.decisions : 0;

  return (
    <div className="space-y-4" data-testid="blackjack-table" data-world="blackjack">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard label="Chips" value={formatChips(chips)} sub={`Started with ${formatChips(start)}`} />
        <StatCard
          label={rounds ? 'Round' : 'Rounds'}
          value={rounds ? `${Math.min(n + (phase === 'betting' ? 1 : 0), rounds)} / ${rounds}` : n}
        />
        <StatCard
          label="Decision accuracy"
          value={stats.decisions ? `${Math.round(accuracy * 100)}%` : '—'}
          sub={`Mistake cost ${stats.mistakeCost.toFixed(2)} units`}
        />
        <StatCard
          label="Result vs expected"
          value={formatSigned(chips - start, 0)}
          sub={`Expected ${formatSigned(stats.expected, 1)}`}
        />
      </div>

      <div className="card !rounded-2xl !p-3 text-sm">
        <span className="chip-label mr-2">Table rules</span>
        {describeRules(rules)} · min {minBet} · max {maxBet}
        {count && (
          <span className="block">
            Count every card you see. Discard tray: about {decksText(trayCount.dealtDecks)} dealt,{' '}
            {decksText(trayCount.decksLeft)} to go.
          </span>
        )}
      </div>

      {activeEvents.length > 0 && phase === 'betting' && (
        <div className="space-y-2" role="status">
          {activeEvents.map((e, i) => (
            <div key={i} className="flex gap-2 rounded-xl border border-accent/60 bg-surface p-3 text-sm">
              <span aria-hidden="true">
                {e.kind === 'advice' ? '🗣️' : e.kind === 'sideBetOffer' ? '✨' : '🎩'}
              </span>
              <p>
                <strong>{e.kind === 'advice' ? e.speaker : 'Dealer'}:</strong> “{e.text}”
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="felt space-y-5 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          {/* min-w-0 + wrap: a five- or six-card dealer hand wraps instead of pushing the page sideways on a phone. */}
          <div className="min-w-0 flex-1">
            <span className="chip-label text-feltInk/80">
              Dealer
              {round && dealerShown >= 2 ? ` · ${describeHand(round.dealer.slice(0, dealerShown))}` : ''}
            </span>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {round ? (
                <>
                  {showDealer.map((c, i) => (
                    <PlayingCard key={i} card={c} dealt />
                  ))}
                  {dealerShown < 2 && <PlayingCard faceDown />}
                </>
              ) : (
                <span className="text-sm text-feltInk/70">Place your bet to deal.</span>
              )}
            </div>
          </div>
          <span className="num shrink-0 text-xs text-feltInk/70">Shoe #{shoeLabel}</span>
        </div>

        <FeltPrint lines={blackjackFeltText(rules)} />

        <div className="flex flex-wrap gap-6">
          {round?.hands.map((h, i) => {
            const isActive = phase === 'player' && i === round.active;
            return (
              <div
                key={i}
                className={`rounded-xl p-2 ${isActive ? 'bg-black/25 ring-2 ring-accent' : ''}`}
                aria-current={isActive ? 'true' : undefined}
              >
                <div className="flex items-end gap-3">
                  <Hand
                    label={`${seats > 1 || splitCount(round, h.seat) > 1 ? `Seat ${h.seat + 1}${h.fromSplit ? ' (split)' : ''} · ` : ''}${describeHand(h.cards)} · bet ${h.bet}`}
                    cards={h.cards}
                  />
                  <BetChips amount={h.bet} />
                </div>
              </div>
            );
          })}
        </div>

        {phase === 'result' && round && (
          <p className="text-lg font-bold" role="status">
            {settle(round)
              .hands.map((h) => h.outcome)
              .join(' · ')}{' '}
            {/* Same neutral look for a win and a loss: the app celebrates decisions, not chips. */}
            <span className="result-chip">
              {lastNet >= 0 ? '+' : '−'}
              {formatChips(Math.abs(lastNet))}
            </span>
          </p>
        )}

        {phase === 'player' && timerSec !== undefined && (
          <div className="flex items-center gap-2 text-sm" aria-hidden="true">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/30">
              <div
                className={`h-full ${remaining > 0 ? 'bg-accent' : 'bg-mistake'}`}
                style={{ width: `${(remaining / timerSec) * 100}%` }}
              />
            </div>
            <span className="num w-28 text-right">
              {remaining > 0 ? `${remaining.toFixed(1)}s` : 'Dealer waiting…'}
            </span>
          </div>
        )}

        {phase === 'insurance' && (
          <div className="felt-hud p-3">
            <p className="font-semibold">
              Dealer shows an ace. Insurance? (costs half your bet, pays 2:1 if the dealer has blackjack)
            </p>
            <div className="mt-2 flex gap-2">
              <button type="button" className="btn-secondary" onClick={() => insurance(true)}>
                Take insurance <kbd className="text-xs opacity-70">I</kbd>
              </button>
              <button type="button" className="btn-secondary" onClick={() => insurance(false)} autoFocus>
                No insurance <kbd className="text-xs opacity-70">N</kbd>
              </button>
            </div>
          </div>
        )}

        {phase === 'player' && (
          <div role="group" aria-label="Your action" className="flex flex-wrap gap-2">
            {(['hit', 'stand', 'double', 'split', 'surrender'] as Action[]).map((a) => (
              <button
                key={a}
                type="button"
                disabled={!legal.includes(a)}
                onClick={() => act(a)}
                aria-keyshortcuts={HOTKEYS[a]}
                className="btn felt-action min-w-[5.5rem] disabled:opacity-30"
              >
                {ACTION_LABEL[a]} <kbd className="text-xs opacity-70">{HOTKEYS[a].toUpperCase()}</kbd>
                {overlay && cellInfo && cellInfo.cell.evs[a] !== undefined && legal.includes(a) && (
                  <span className="num text-xs opacity-80">
                    {formatSigned(cellInfo.cell.evs[a] as number, 2)}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        {phase === 'player' && overlay && hand && (
          <p className="felt-hud num inline-block px-3 py-2 text-xs">
            Overlay: bust if you hit{' '}
            {formatPercent(
              bustIfHit(handValue(hand.cards).total, handValue(hand.cards).soft, rules.decks, [
                up,
                ...hand.cards.map(cardValue),
              ]),
            )}{' '}
            · EVs per unit shown on the buttons.
          </p>
        )}
      </div>

      {phase === 'count' && (
        <form
          className="card space-y-3 border-2 border-accent"
          aria-labelledby="bj-count-h"
          onSubmit={(e) => {
            e.preventDefault();
            submitCount();
          }}
        >
          <h3 id="bj-count-h" className="text-lg font-bold">
            Count check
          </h3>
          <p className="text-sm text-muted">
            What is the count right now? Decks left: about {decksText(trayCount.decksLeft)}. The true count
            only needs to be within half a point.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1">
              <span className="chip-label">Running count</span>
              {/* No inputMode: the iOS decimal keypad has no minus key, and counts go negative. */}
              <input
                autoFocus
                autoComplete="off"
                value={countText.running}
                onChange={(e) => setCountText((c) => ({ ...c, running: e.target.value }))}
                className="num w-32 rounded-lg border border-border bg-surface2 px-3 py-2 text-ink"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="chip-label">True count</span>
              <input
                autoComplete="off"
                value={countText.true}
                onChange={(e) => setCountText((c) => ({ ...c, true: e.target.value }))}
                className="num w-32 rounded-lg border border-border bg-surface2 px-3 py-2 text-ink"
              />
            </label>
            <button
              type="submit"
              className="btn-primary"
              disabled={!countText.running.trim() || !countText.true.trim()}
            >
              Check
            </button>
          </div>
        </form>
      )}

      {toasts.length > 0 && (
        <ul className="space-y-1" aria-label="Feedback">
          {toasts.map((t, i) => (
            <li
              key={i}
              className={`rounded-lg border-l-4 p-2 text-sm ${t.ok ? 'border-best bg-best/10' : 'border-mistake bg-mistake/10'}`}
            >
              {t.text}
            </li>
          ))}
        </ul>
      )}

      {phase === 'limit' && (
        <div
          className="rounded-xl border-2 border-warn bg-surface p-4"
          role="alertdialog"
          aria-labelledby="bj-limit-h"
        >
          <h3 id="bj-limit-h" className="text-lg font-bold">
            You've reached your loss limit ({formatChips(lossLimit!)} chips)
          </h3>
          <p className="mt-1 text-sm text-muted">You set this limit before sitting down. What do you do?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              autoFocus
              onClick={() => {
                walked.current = true;
                finish(chips, n);
              }}
            >
              Stick to my limit and leave
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() =>
                (rounds && n >= rounds) || chips < minBet ? finish(chips, n) : setPhase('result')
              }
            >
              Keep playing
            </button>
          </div>
        </div>
      )}

      {(phase === 'betting' || phase === 'result') && (
        <div className="flex flex-wrap items-center gap-3">
          <ChipSelector
            value={bet}
            onChange={setBet}
            values={[5, 10, 25, 50, 100, 500].filter((v) => v >= minBet && v <= maxBet)}
            max={chips}
          />
          {allowSeatChange && phase === 'betting' && (
            <label className="flex items-center gap-2 text-sm">
              Hands
              <select
                className="min-h-[40px] rounded-lg border border-border bg-surface2 px-2"
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
              >
                {[1, 2, 3].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          )}
          {sideBet && phase === 'betting' && (
            <button
              type="button"
              aria-pressed={side > 0}
              className={`btn border text-sm ${side ? 'border-accent bg-accent/15' : 'border-border'}`}
              onClick={() => setSide(side ? 0 : minBet)}
            >
              Pair side bet {side ? `(${side})` : ''} · pays {PAIR_PAYS}:1
              {overlay ? ` · edge ${formatPercent(sideEdge)}` : ''}
            </button>
          )}
          {phase === 'result' ? (
            <button type="button" className="btn-primary" autoFocus onClick={nextRound}>
              Next round <kbd className="text-xs opacity-70">N</kbd>
            </button>
          ) : (
            <button type="button" className="btn-primary" data-deal="" onClick={deal} autoFocus={n > 0}>
              Deal {seats > 1 ? `${seats} × ` : ''}
              {bet} <kbd className="text-xs opacity-70">↵</kbd>
            </button>
          )}
          {onFinish && (
            <button type="button" className="btn-ghost ml-auto" onClick={() => finish(chips, n)}>
              Leave the table
            </button>
          )}
        </div>
      )}
      <p className="text-xs text-muted">
        Keys: <kbd>H</kbd> hit · <kbd>S</kbd> stand · <kbd>D</kbd> double · <kbd>P</kbd> split · <kbd>R</kbd>{' '}
        surrender · <kbd>I</kbd>/<kbd>N</kbd> insurance · <kbd>Enter</kbd> deal · <kbd>N</kbd> next round.
      </p>
    </div>
  );
}
