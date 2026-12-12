import { useCallback, useEffect, useRef, useState } from 'react';
import { formatChips, formatPercent, formatSigned } from '../../../core/format';
import { formatSeed, mulberry32 } from '../../../core/rng';
import { ChipSelector } from '../../../components/Chip';
import { StatCard } from '../../../components/ui';
import type { TableEvent } from '../../../features/campaign/types';
import type { DecisionLog } from '../../../features/trainer/types';
import { announce } from '../../../store/announce';
import { setSeed } from '../../../store/diagnostics';
import { EMPTY_PRACTICE, useApp } from '../../../store/appStore';
import { useDealDelay } from '../../../store/hooks';
import { rollDice, type Roll } from '../engine';
import {
  BET_INFO,
  CLASSIC_BETS,
  FULL_BETS,
  betEdge,
  canPlace as allowed,
  isSound,
  room,
  settleRoll,
  type BetId,
  type ComeBet,
  type OddsRule,
} from '../table';
import { ClubDice, FeltPrint } from '../../../components/club/TablePieces';
import { Chip } from '../../../components/Chip';
import { playSound } from '../../../store/sound';
import { emitDecision } from '../../../store/sessionLog';

export interface CrapsSummary {
  rolls: number;
  start: number;
  end: number;
  expected: number;
  decisions: DecisionLog[];
  lossLimitHit: boolean;
  walkedAway: boolean;
}

export interface CrapsTableProps {
  seed: number;
  start: number;
  rolls?: number;
  lossLimit?: number;
  minBet?: number;
  events?: TableEvent[];
  overlay?: boolean;
  recordPractice?: boolean;
  /** Which bets the table offers: the original ten, or every bet (come, lay, place 4–10, buy 4/10). */
  layout?: 'classic' | 'full';
  /** Odds limit behind the line: a multiple of the line bet, or 3-4-5×. */
  odds?: OddsRule;
  onDecision?: (d: DecisionLog) => void;
  onFinish?: (s: CrapsSummary) => void;
}

export function CrapsTable({
  seed,
  start,
  rolls: rollLimit,
  lossLimit,
  minBet = 5,
  events = [],
  overlay = true,
  recordPractice,
  layout = 'classic',
  odds = 3,
  onDecision,
  onFinish,
}: CrapsTableProps) {
  const offered = layout === 'full' ? FULL_BETS : CLASSIC_BETS;
  const rng = useRef(mulberry32(seed));
  useEffect(() => setSeed(`craps session #${formatSeed(seed)}`), [seed]);
  const [chips, setChips] = useState(start);
  const [chip, setChip] = useState(Math.max(minBet, 5));
  const [bets, setBets] = useState<Partial<Record<BetId, number>>>({});
  const [point, setPoint] = useState<number | null>(null);
  const [come, setCome] = useState<ComeBet[]>([]);
  const [last, setLast] = useState<{ roll: Roll; net: number; text: string } | null>(null);
  const [notes, setNotes] = useState<{ ok: boolean; text: string }[]>([]);
  const [history, setHistory] = useState<number[]>([]);
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<'play' | 'rolling' | 'limit' | 'done'>('play');
  const graded = useRef<Partial<Record<BetId, number>>>({});
  const decisions = useRef<DecisionLog[]>([]);
  const expected = useRef(0);
  const limitHit = useRef(false);
  const walked = useRef(false);
  const t0 = useRef(performance.now());
  const dealDelay = useDealDelay();
  const updateProgress = useApp((s) => s.updateProgress);
  const sound = useApp((s) => s.settings.sound);
  const onComeBets = come.reduce((s, c) => s + c.amount, 0);
  const onTable = Object.values(bets).reduce((s, x) => s + (x ?? 0), 0) + onComeBets;
  const activeEvents = events.filter((e) => e.at === n);
  const passEdge = betEdge('pass');

  const canPlace = (id: BetId) => offered.includes(id) && allowed(id, { point, bets, come }, odds);

  const add = useCallback(
    (id: BetId) => {
      if (phase !== 'play' || !canPlace(id)) return;
      setBets((b) => {
        const free = chips - Object.values(b).reduce((s, x) => s + (x ?? 0), 0) - onComeBets;
        const cap = room(id, { point, bets: b, come }, odds);
        const amt = Math.min(chip, free, cap);
        return amt > 0 ? { ...b, [id]: (b[id] ?? 0) + amt } : b;
      });
      if (sound) playSound('clack');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, chips, chip, point, bets, come, onComeBets, odds, sound],
  );

  const finish = useCallback(
    (end: number, done: number) => {
      setPhase('done');
      onFinish?.({
        rolls: done,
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

  const roll = useCallback(() => {
    if (phase !== 'play' || onTable === 0) return;
    // Grade newly added chips on each bet.
    const fb: { ok: boolean; text: string }[] = [];
    const newLogs: DecisionLog[] = [];
    for (const [id, amt] of Object.entries(bets) as [BetId, number][]) {
      const added = amt - (graded.current[id] ?? 0);
      if (added <= 0) continue;
      const edge = betEdge(id);
      expected.current -= edge * added;
      const ok = isSound(id);
      const log: DecisionLog = {
        spot: `bet:${id}`,
        choice: id,
        bestChoice: id === 'odds' ? 'odds' : 'pass/odds',
        evLoss: ok ? 0 : ((edge - passEdge) * added) / minBet,
        timeMs: performance.now() - t0.current,
        correct: ok,
      };
      decisions.current.push(log);
      newLogs.push(log);
      emitDecision(onDecision, log);
      fb.push(
        ok
          ? {
              ok: true,
              text: `✓ ${BET_INFO[id].label}: ${edge === 0 ? '0% house edge, the best bet in the casino' : `${formatPercent(edge)} house edge, one of the cheapest bets`}.`,
            }
          : {
              ok: false,
              text: `✗ ${BET_INFO[id].label}: ${formatPercent(edge)} house edge. The pass line costs ${formatPercent(passEdge)} and odds cost 0%.`,
            },
      );
    }
    graded.current = { ...bets };
    setNotes(fb);
    setPhase('rolling');
    const r = rollDice(rng.current);
    const resolve = () => {
      const settled = settleRoll({ point, bets, come }, r);
      // Bets that came off the table: new chips there get graded again.
      for (const id of settled.off) graded.current[id] = 0;
      const { text } = settled;
      const s = r.sum;
      const net = Math.round(settled.net * 100) / 100;
      const after = Math.round((chips + net) * 100) / 100;
      // Chips on the table are not in `chips`; only settled results move it.
      setBets(settled.state.bets);
      setCome(settled.state.come);
      setChips(after);
      setPoint(settled.state.point);
      setLast({ roll: r, net, text });
      setHistory((h) => [s, ...h].slice(0, 20));
      const done = n + 1;
      setN(done);
      t0.current = performance.now();
      announce(`Rolled ${r.d1} and ${r.d2}: ${s}. ${text} Net ${net >= 0 ? '+' : '−'}${Math.abs(net)}.`);
      if (recordPractice)
        updateProgress((p) => {
          const cur = p.practice.craps ?? EMPTY_PRACTICE;
          return {
            ...p,
            practice: {
              ...p.practice,
              craps: {
                hands: cur.hands + 1,
                decisions: cur.decisions + newLogs.length,
                correct: cur.correct + newLogs.filter((x) => x.correct).length,
                mistakeCost: cur.mistakeCost + newLogs.reduce((a, l) => a + l.evLoss, 0),
                net: cur.net + net,
                expected: cur.expected - newLogs.reduce((a, l) => a + l.evLoss, 0) * minBet,
              },
            },
          };
        });
      if (lossLimit && !limitHit.current && start - after >= lossLimit) {
        limitHit.current = true;
        setPhase('limit');
      } else if ((rollLimit && done >= rollLimit) || after < minBet) finish(after, done);
      else setPhase('play');
    };
    if (dealDelay > 0) setTimeout(resolve, dealDelay * 2);
    else resolve();
  }, [
    phase,
    onTable,
    bets,
    minBet,
    passEdge,
    onDecision,
    point,
    come,
    chips,
    n,
    recordPractice,
    updateProgress,
    lossLimit,
    start,
    rollLimit,
    finish,
    dealDelay,
  ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || phase !== 'play') return;
      const k = e.key.toLowerCase();
      const id = offered.find((b) => BET_INFO[b].hotkey === k);
      if (id) add(id);
      else if (k === 'enter' || k === ' ') {
        if (
          document.activeElement instanceof HTMLButtonElement &&
          document.activeElement.dataset.roll === undefined
        )
          return;
        e.preventDefault();
        roll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, add, roll, offered]);

  const betBtn = (id: BetId) => {
    const amt = bets[id];
    const edge = betEdge(id);
    const info = BET_INFO[id];
    return (
      <button
        key={id}
        type="button"
        disabled={phase !== 'play' || !canPlace(id)}
        onClick={() => add(id)}
        data-active={!!amt}
        className="bet-spot min-h-[56px] p-2 text-left text-sm disabled:opacity-40"
      >
        <span className="font-bold">
          {info.label} {info.hotkey && <kbd className="text-xs opacity-70">{info.hotkey.toUpperCase()}</kbd>}
        </span>
        <span className="block text-xs opacity-80">
          pays {info.pays}
          {overlay && ` · edge ${formatPercent(edge)}`}
        </span>
        {amt ? (
          <span className="num flex items-center gap-1 text-xs font-bold">
            <span aria-hidden="true" className="anim-bet-in inline-flex">
              <Chip value={amt} size={18} />
            </span>
            bet {amt}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <div className="space-y-4" data-testid="craps-table" data-world="craps">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard
          label="Chips (not on table)"
          value={formatChips(chips - onTable)}
          sub={`On the table: ${onTable}`}
        />
        <StatCard
          label={rollLimit ? 'Roll' : 'Rolls'}
          value={rollLimit ? `${Math.min(n + 1, rollLimit)} / ${rollLimit}` : n}
        />
        <StatCard
          label="Point"
          value={point ?? 'OFF'}
          sub={point ? 'Shooter needs the point before a 7' : 'Next roll is a come-out'}
        />
        <StatCard
          label="Result vs expected"
          value={formatSigned(chips - start, 0)}
          sub={`Expected ${formatSigned(expected.current, 1)}`}
        />
      </div>
      {activeEvents.length > 0 && (
        <div role="status" className="space-y-2">
          {activeEvents.map((e, i) => (
            <p key={i} className="rounded-xl border border-accent/60 bg-surface p-3 text-sm">
              <strong>{e.kind === 'advice' ? e.speaker : 'Stickman'}:</strong> “{e.text}”
            </p>
          ))}
        </div>
      )}
      <div className="felt space-y-3 p-3 sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          {last ? (
            <ClubDice d1={last.roll.d1} d2={last.roll.d2} rollKey={n} />
          ) : (
            <span className="text-sm opacity-80">Place a pass-line bet and roll.</span>
          )}
          {last && (
            <p className="text-sm">
              {last.text}{' '}
              {/* Same neutral look for a win and a loss: the app celebrates decisions, not chips. */}
              <span className="result-chip">{formatSigned(last.net, 0)}</span>
            </p>
          )}
          <span className="num text-xs opacity-70">Session #{formatSeed(seed)}</span>
          <ol className="ml-auto flex flex-wrap gap-1 text-xs" aria-label="Recent rolls">
            {history.map((h, i) => (
              <li key={i} className="num rounded bg-black/25 px-1.5 py-0.5">
                {h}
              </li>
            ))}
          </ol>
        </div>
        <FeltPrint
          lines={[
            `PASS LINE PAYS ${BET_INFO.pass.pays.replace(':', ' TO ')} · ODDS PAY TRUE ODDS`,
            'SEVEN OUT ENDS THE ROUND',
          ]}
        />
        {come.length > 0 && (
          <p className="text-sm" data-testid="come-bets">
            <strong>On the numbers:</strong>{' '}
            {come
              .map((c) => `${c.side === 'do' ? 'come' : 'don’t come'} ${c.amount} on ${c.point}`)
              .join(' · ')}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{offered.map(betBtn)}</div>
      </div>
      {notes.length > 0 && (
        <ul className="space-y-1">
          {notes.map((t, i) => (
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
          aria-labelledby="cr-limit-h"
        >
          <h3 id="cr-limit-h" className="text-lg font-bold">
            You've reached your loss limit ({formatChips(lossLimit!)} chips)
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              autoFocus
              onClick={() => ((walked.current = true), finish(chips, n))}
            >
              Stick to my limit and leave
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() =>
                (rollLimit && n >= rollLimit) || chips < minBet ? finish(chips, n) : setPhase('play')
              }
            >
              Keep playing
            </button>
          </div>
        </div>
      )}
      {phase === 'play' && (
        <div className="flex flex-wrap items-center gap-3">
          <ChipSelector
            value={chip}
            onChange={setChip}
            values={[5, 10, 25, 100].filter((v) => v >= minBet)}
            max={chips - onTable}
          />
          <button type="button" className="btn-primary" data-roll="" disabled={onTable === 0} onClick={roll}>
            Roll <kbd className="text-xs opacity-70">↵</kbd>
          </button>
          {onFinish && (
            <button type="button" className="btn-ghost ml-auto" onClick={() => finish(chips, n)}>
              Leave the table
            </button>
          )}
        </div>
      )}
      <p className="text-xs text-muted">
        Keys: <kbd>P</kbd> pass · <kbd>D</kbd> don’t pass · <kbd>O</kbd> odds (
        {odds === '345' ? '3-4-5×' : `up to ${odds}× pass`}) ·{' '}
        {layout === 'full' && (
          <>
            <kbd>L</kbd> lay odds · <kbd>C</kbd> come ·{' '}
          </>
        )}
        <kbd>Enter</kbd> roll. Place{layout === 'full' ? ' and buy' : ''} bets are off on the come-out roll.
      </p>
    </div>
  );
}
