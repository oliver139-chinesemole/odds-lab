import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cardName, drawFromShoe, newShoe, cutCardReached, type ShoeState } from '../../../core/cards';
import { formatChips, formatPercent, formatSigned } from '../../../core/format';
import { deriveSeed, formatSeed, mulberry32 } from '../../../core/rng';
import { ChipSelector } from '../../../components/Chip';
import { BetChips, FeltPrint } from '../../../components/club/TablePieces';
import { Hand } from '../../../components/PlayingCard';
import { StatCard } from '../../../components/ui';
import type { TableEvent } from '../../../features/campaign/types';
import type { DecisionLog } from '../../../features/trainer/types';
import { announce } from '../../../store/announce';
import { setSeed } from '../../../store/diagnostics';
import { EMPTY_PRACTICE, useApp } from '../../../store/appStore';
import { useDealDelay } from '../../../store/hooks';
import { playSound, playTone } from '../../../store/sound';
import {
  BET_LABELS,
  dealRound,
  handTotal,
  PAYOUTS,
  settleBet,
  type BaccaratBet,
  type BaccaratRound,
} from '../engine';
import { enumerateBaccarat } from '../probability';
import { emitDecision } from '../../../store/sessionLog';

export interface TableSummary {
  roundsCompleted: number;
  start: number;
  end: number;
  expected: number;
  decisions: DecisionLog[];
  lossLimitHit: boolean;
  walkedAway: boolean;
}

export interface BaccaratTableProps {
  seed: number;
  start: number;
  rounds?: number;
  lossLimit?: number;
  minBet?: number;
  maxBet?: number;
  sideBets?: boolean;
  events?: TableEvent[];
  overlay?: boolean;
  decks?: number;
  recordPractice?: boolean;
  onDecision?: (d: DecisionLog) => void;
  onFinish?: (s: TableSummary) => void;
}

const MAIN: BaccaratBet[] = ['player', 'banker', 'tie'];
const SIDE: BaccaratBet[] = ['playerPair', 'bankerPair'];
const HOTKEYS: Partial<Record<BaccaratBet, string>> = { player: 'p', banker: 'b', tie: 't' };
type Bets = Record<BaccaratBet, number>;
const NO_BETS: Bets = { player: 0, banker: 0, tie: 0, playerPair: 0, bankerPair: 0 };
/** Player is within this many units per unit bet of Banker, so it counts as a sound choice. */
const CLOSE_CALL = 0.0025;

export function gradeBaccaratBets(
  bets: Bets,
  unit: number,
  decks = 8,
): { logs: Omit<DecisionLog, 'timeMs'>[]; expected: number } {
  const ex = enumerateBaccarat(decks);
  const logs: Omit<DecisionLog, 'timeMs'>[] = [];
  let expected = 0;
  for (const b of MAIN) {
    if (!bets[b]) continue;
    expected += bets[b] * ex.ev[b];
    const gap = ex.ev.banker - ex.ev[b];
    logs.push({
      spot: 'main-bet',
      choice: b,
      bestChoice: 'banker',
      evLoss: (gap * bets[b]) / unit,
      correct: gap <= CLOSE_CALL,
    });
  }
  for (const b of SIDE) {
    if (!bets[b]) continue;
    expected += bets[b] * ex.ev[b];
    logs.push({
      spot: 'side-bet',
      choice: b,
      bestChoice: 'none',
      evLoss: (-ex.ev[b] * bets[b]) / unit,
      correct: false,
    });
  }
  return { logs, expected };
}

export function BaccaratTable({
  seed,
  start,
  rounds,
  lossLimit,
  minBet = 10,
  maxBet = 500,
  sideBets = true,
  events = [],
  overlay = true,
  decks = 8,
  recordPractice,
  onDecision,
  onFinish,
}: BaccaratTableProps) {
  const ex = enumerateBaccarat(decks);
  const shoeNo = useRef(0);
  const freshShoe = useCallback(
    () => newShoe(decks, mulberry32(deriveSeed(seed, shoeNo.current++)), 0.9),
    [decks, seed],
  );
  const shoe = useRef<ShoeState>(freshShoe());
  const [chips, setChips] = useState(start);
  const [chip, setChip] = useState(Math.max(minBet, 10));
  const [bets, setBets] = useState<Bets>(NO_BETS);
  const [lastBets, setLastBets] = useState<Bets>(NO_BETS);
  const [round, setRound] = useState<BaccaratRound | null>(null);
  const [shown, setShown] = useState({ p: 0, b: 0 });
  const [phase, setPhase] = useState<'betting' | 'dealing' | 'result' | 'limit' | 'done'>('betting');
  const [n, setN] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string }[]>([]);
  const [lastNet, setLastNet] = useState(0);
  const [beads, setBeads] = useState<string[]>([]);
  const decisions = useRef<DecisionLog[]>([]);
  const expected = useRef(0);
  const [stats, setStats] = useState({ decisions: 0, correct: 0, mistakeCost: 0, expected: 0 });
  const limitHit = useRef(false);
  const walked = useRef(false);
  const betStart = useRef(performance.now());
  const dealDelay = useDealDelay();
  const updateProgress = useApp((s) => s.updateProgress);
  const sound = useApp((s) => s.settings.sound);
  const handSeedLabel = formatSeed(deriveSeed(seed, shoeNo.current));
  useEffect(() => setSeed(`baccarat shoe #${handSeedLabel}`), [handSeedLabel]);
  const total = MAIN.concat(SIDE).reduce((s, b) => s + bets[b], 0);
  const activeEvents = useMemo(() => events.filter((e) => e.at === n), [events, n]);
  const finished = phase === 'done';

  const finish = useCallback(
    (end: number, roundsDone: number) => {
      setPhase('done');
      onFinish?.({
        roundsCompleted: roundsDone,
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

  const addBet = useCallback(
    (b: BaccaratBet) => {
      if (phase !== 'betting') return;
      if (SIDE.includes(b) && !sideBets) return;
      setBets((cur) => {
        const room = chips - MAIN.concat(SIDE).reduce((s, k) => s + cur[k], 0);
        const add = Math.min(chip, room, maxBet - cur[b]);
        return add > 0 ? { ...cur, [b]: cur[b] + add } : cur;
      });
      if (sound) playSound('clack');
    },
    [phase, sideBets, chips, chip, maxBet, sound],
  );

  const deal = useCallback(() => {
    if (phase !== 'betting' || total === 0) return;
    const mainTotal = MAIN.reduce((s, b) => s + bets[b], 0);
    if (mainTotal > 0 && mainTotal < minBet) {
      setFeedback([{ ok: false, text: `The table minimum is ${minBet}.` }]);
      return;
    }
    if (cutCardReached(shoe.current)) shoe.current = freshShoe();
    const r = dealRound(() => {
      const [c, s] = drawFromShoe(shoe.current);
      shoe.current = s;
      return c;
    });
    const timeMs = performance.now() - betStart.current;
    const graded = gradeBaccaratBets(bets, minBet, decks);
    const logs = graded.logs.map((l) => ({ ...l, timeMs }));
    for (const l of logs) {
      decisions.current.push(l);
      emitDecision(onDecision, l);
    }
    expected.current += graded.expected;
    setStats((s) => ({
      decisions: s.decisions + logs.length,
      correct: s.correct + logs.filter((l) => l.correct).length,
      mistakeCost: s.mistakeCost + logs.reduce((a, l) => a + l.evLoss, 0),
      expected: s.expected + graded.expected,
    }));
    const fb = logs.map((l) =>
      l.spot === 'side-bet'
        ? {
            ok: false,
            text: `✗ ${BET_LABELS[l.choice as BaccaratBet]} side bet: house edge ${formatPercent(ex.houseEdge[l.choice as BaccaratBet])}. Skipping it was the better choice (cost ${l.evLoss.toFixed(2)} units).`,
          }
        : l.choice === 'banker'
          ? { ok: true, text: '✓ Banker: the lowest house edge on the table.' }
          : l.choice === 'player'
            ? {
                ok: true,
                text: `✓ Player is a sound bet. Banker is slightly better (${formatPercent(ex.houseEdge.player - ex.houseEdge.banker)} less edge).`,
              }
            : {
                ok: false,
                text: `✗ Tie has a ${formatPercent(ex.houseEdge.tie)} house edge. Banker would have saved ${l.evLoss.toFixed(2)} units on this bet.`,
              },
    );
    setFeedback(fb);
    if (sound && fb.length) playTone(fb.every((f) => f.ok));
    if (sound) playSound('flick');
    setRound(r);
    setLastBets(bets);
    setPhase('dealing');
    setShown({ p: 0, b: 0 });
    announce(`Dealing. ${fb.map((f) => f.text).join(' ')}`);
  }, [phase, total, bets, minBet, freshShoe, decks, onDecision, ex, sound]);

  // Reveal cards one at a time, then settle.
  useEffect(() => {
    if (phase !== 'dealing' || !round) return;
    const order: ('p' | 'b')[] = ['p', 'b', 'p', 'b'];
    if (round.player.length === 3) order.push('p');
    if (round.banker.length === 3) order.push('b');
    let i = 0;
    let cancelled = false;
    const step = () => {
      if (cancelled) return;
      if (i >= order.length) {
        const net = MAIN.concat(SIDE).reduce(
          (s, b) => s + (lastBets[b] ? settleBet(b, lastBets[b], round) : 0),
          0,
        );
        const after = chips + net;
        setLastNet(net);
        setChips(after);
        setBeads((bd) => [
          ...bd.slice(-59),
          round.outcome === 'banker' ? 'B' : round.outcome === 'player' ? 'P' : 'T',
        ]);
        const done = n + 1;
        setN(done);
        announce(
          `${round.steps[round.steps.length - 1]} You ${net >= 0 ? 'won' : 'lost'} ${formatChips(Math.abs(net))}. Chips: ${formatChips(after)}.`,
        );
        if (recordPractice) {
          const g = gradeBaccaratBets(lastBets, minBet, decks);
          updateProgress((p) => {
            const cur = p.practice.baccarat ?? EMPTY_PRACTICE;
            return {
              ...p,
              practice: {
                ...p.practice,
                baccarat: {
                  hands: cur.hands + 1,
                  decisions: cur.decisions + g.logs.length,
                  correct: cur.correct + g.logs.filter((l) => l.correct).length,
                  mistakeCost: cur.mistakeCost + g.logs.reduce((a, l) => a + l.evLoss, 0),
                  net: cur.net + net,
                  expected: cur.expected + g.expected,
                },
              },
            };
          });
        }
        setBets(NO_BETS);
        betStart.current = performance.now();
        if (lossLimit && !limitHit.current && start - after >= lossLimit) {
          limitHit.current = true;
          setPhase('limit');
        } else if ((rounds && done >= rounds) || after < minBet) {
          finish(after, done);
        } else setPhase('result');
        return;
      }
      const who = order[i++];
      setShown((s) => ({ ...s, [who]: s[who] + 1 }));
      const card =
        who === 'p'
          ? round.player[order.slice(0, i).filter((x) => x === 'p').length - 1]
          : round.banker[order.slice(0, i).filter((x) => x === 'b').length - 1];
      if (dealDelay > 0) announce(`${who === 'p' ? 'Player' : 'Banker'}: ${cardName(card)}`);
      setTimeout(step, dealDelay);
    };
    const t = setTimeout(step, dealDelay);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, round]);

  // Keyboard: P/B/T add a chip, R rebet, C clear, D or Enter deals.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.metaKey ||
        e.ctrlKey
      )
        return;
      const k = e.key.toLowerCase();
      if (phase === 'result' && (k === 'enter' || k === ' ' || k === 'n')) {
        if (document.activeElement instanceof HTMLButtonElement && k !== 'n') return;
        e.preventDefault();
        setPhase('betting');
        return;
      }
      if (phase !== 'betting') return;
      const bet = (Object.entries(HOTKEYS) as [BaccaratBet, string][]).find(([, h]) => h === k)?.[0];
      if (bet) {
        e.preventDefault();
        addBet(bet);
      } else if (k === 'c') setBets(NO_BETS);
      else if (k === 'r')
        setBets(MAIN.concat(SIDE).reduce((s, b) => s + lastBets[b], 0) <= chips ? lastBets : NO_BETS);
      else if (k === 'd') {
        e.preventDefault();
        deal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, addBet, deal, lastBets, chips]);

  const accuracy = stats.decisions ? stats.correct / stats.decisions : 0;
  const showResult = phase === 'result' || phase === 'limit' || finished;

  return (
    <div className="space-y-4" data-testid="baccarat-table" data-world="baccarat">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard label="Chips" value={formatChips(chips)} sub={`Started with ${formatChips(start)}`} />
        <StatCard
          label={rounds ? 'Hand' : 'Hands'}
          value={rounds ? `${Math.min(n + (phase === 'betting' ? 1 : 0), rounds)} / ${rounds}` : n}
        />
        <StatCard label="Decision quality" value={stats.decisions ? `${Math.round(accuracy * 100)}%` : '—'} />
        <StatCard
          label="Result vs expected"
          value={formatChips(chips - start)}
          sub={`Expected ${formatSigned(stats.expected, 1)}`}
        />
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

      <div className="felt p-4 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="grid flex-1 grid-cols-2 gap-4">
            <Hand
              label={`Player${shown.p ? ` · ${handTotal(round!.player.slice(0, shown.p))}` : ''}`}
              cards={round ? round.player.slice(0, shown.p) : []}
              size="md"
            />
            <Hand
              label={`Banker${shown.b ? ` · ${handTotal(round!.banker.slice(0, shown.b))}` : ''}`}
              cards={round ? round.banker.slice(0, shown.b) : []}
              size="md"
            />
          </div>
          <span className="num text-xs text-feltInk/70">Shoe #{handSeedLabel}</span>
        </div>
        {showResult && round && (
          <p className="mt-3 text-lg font-bold" role="status">
            {round.outcome === 'tie'
              ? `Tie ${round.playerTotal}–${round.bankerTotal}`
              : `${round.outcome === 'player' ? 'Player' : 'Banker'} wins ${Math.max(round.playerTotal, round.bankerTotal)}–${Math.min(round.playerTotal, round.bankerTotal)}`}
            {/* Same neutral look for a win and a loss: the app celebrates decisions, not chips. */}
            <span className="result-chip ml-2">
              {lastNet >= 0 ? '+' : '−'}
              {formatChips(Math.abs(lastNet))}
            </span>
          </p>
        )}

        <FeltPrint
          className="mt-3"
          lines={[
            `BANKER PAYS ${PAYOUTS.banker} TO 1 · PLAYER PAYS ${PAYOUTS.player} TO 1`,
            `TIE PAYS ${PAYOUTS.tie} TO 1`,
          ]}
        />
        <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Bets">
          {MAIN.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => addBet(b)}
              disabled={phase !== 'betting'}
              aria-keyshortcuts={HOTKEYS[b]}
              data-active={bets[b] > 0}
              className="bet-spot flex min-h-[88px] flex-col items-center justify-center gap-1 p-2 disabled:cursor-default"
            >
              <span className="font-bold">
                {BET_LABELS[b]} <kbd className="text-xs opacity-70">{HOTKEYS[b]?.toUpperCase()}</kbd>
              </span>
              <span className="text-xs opacity-80">
                {b === 'banker' ? 'pays 0.95:1' : b === 'tie' ? 'pays 8:1' : 'pays 1:1'}
              </span>
              {overlay && (
                <span className="num text-xs opacity-80">
                  wins {formatPercent(ex.probs[b as 'player'])} · edge {formatPercent(ex.houseEdge[b])}
                </span>
              )}
              {bets[b] > 0 && (
                <span className="flex items-center gap-1">
                  <BetChips amount={bets[b]} />
                  <span className="sr-only">Bet: {bets[b]}</span>
                </span>
              )}
            </button>
          ))}
        </div>
        {sideBets && (
          <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Side bets">
            {SIDE.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => addBet(b)}
                disabled={phase !== 'betting'}
                data-active={bets[b] > 0}
                className="bet-spot p-2 text-sm"
              >
                {BET_LABELS[b]} · pays 11:1
                {overlay && <span className="num opacity-80"> · edge {formatPercent(ex.houseEdge[b])}</span>}
                {bets[b] > 0 && <span className="num ml-1 font-semibold">({bets[b]})</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {feedback.length > 0 && showResult && (
        <ul className="space-y-1" aria-label="Feedback on your bets">
          {feedback.map((f, i) => (
            <li
              key={i}
              className={`rounded-lg border-l-4 p-2 text-sm ${f.ok ? 'border-best bg-best/10' : 'border-mistake bg-mistake/10'}`}
            >
              {f.text}
            </li>
          ))}
        </ul>
      )}

      {phase === 'limit' && (
        <div
          className="rounded-xl border-2 border-warn bg-surface p-4"
          role="alertdialog"
          aria-labelledby="limit-h"
        >
          <h3 id="limit-h" className="text-lg font-bold">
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

      {!finished && phase !== 'limit' && (
        <div className="flex flex-wrap items-center gap-3">
          <ChipSelector
            value={chip}
            onChange={setChip}
            values={[5, 10, 25, 100, 500].filter((v) => v >= Math.min(minBet, 5))}
            max={chips}
          />
          {phase === 'result' ? (
            <button type="button" className="btn-primary" autoFocus onClick={() => setPhase('betting')}>
              Next hand <kbd className="text-xs opacity-70">N</kbd>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn-primary"
                disabled={phase !== 'betting' || total === 0}
                onClick={deal}
              >
                Deal <kbd className="text-xs opacity-70">D</kbd>
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={phase !== 'betting' || total === 0}
                onClick={() => setBets(NO_BETS)}
              >
                Clear <kbd className="text-xs opacity-70">C</kbd>
              </button>
              <button
                type="button"
                className="btn-ghost"
                disabled={phase !== 'betting'}
                onClick={() =>
                  setBets(
                    MAIN.concat(SIDE).reduce((s, b) => s + lastBets[b], 0) <= chips ? lastBets : NO_BETS,
                  )
                }
              >
                Rebet <kbd className="text-xs opacity-70">R</kbd>
              </button>
            </>
          )}
          {onFinish && phase !== 'dealing' && (
            <button type="button" className="btn-ghost ml-auto" onClick={() => finish(chips, n)}>
              Leave the table
            </button>
          )}
        </div>
      )}

      {beads.length > 0 && (
        <div>
          <span className="chip-label">Scoreboard (it doesn't predict anything)</span>
          <ol className="mt-1 flex flex-wrap gap-1" aria-label="Recent results">
            {beads.map((b, i) => (
              <li
                key={i}
                className={`num flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-bg ${b === 'B' ? 'bg-mistake' : b === 'P' ? 'bg-best' : 'bg-accent'}`}
              >
                {b}
              </li>
            ))}
          </ol>
        </div>
      )}
      <p className="text-xs text-muted">
        Keys: <kbd>P</kbd> <kbd>B</kbd> <kbd>T</kbd> add a chip · <kbd>D</kbd> deal · <kbd>C</kbd> clear ·{' '}
        <kbd>R</kbd> rebet · <kbd>N</kbd> next hand. Mistake cost so far: {stats.mistakeCost.toFixed(2)}{' '}
        units.
      </p>
    </div>
  );
}
