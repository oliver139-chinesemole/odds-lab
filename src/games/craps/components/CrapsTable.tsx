import { useCallback, useEffect, useRef, useState } from 'react';
import { fracToNumber } from '../../../core/combinatorics';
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
import {
  big6EV,
  fieldEV,
  hardwayEV,
  ODDS_PAYS,
  oneRollEV,
  passEV,
  dontPassEV,
  placeEV,
  rollDice,
  type Roll,
} from '../engine';
import { ClubDice, FeltPrint } from '../../../components/club/TablePieces';
import { Chip } from '../../../components/Chip';
import { playSound } from '../../../store/sound';
import { emitDecision } from '../../../store/sessionLog';

type BetId = 'pass' | 'dontpass' | 'odds' | 'place6' | 'place8' | 'field' | 'any7' | 'hard8' | 'yo' | 'big8';

const INFO: Record<BetId, { label: string; pays: string; ev: () => number; hotkey?: string }> = {
  pass: { label: 'Pass line', pays: '1:1', ev: () => fracToNumber(passEV()), hotkey: 'p' },
  dontpass: { label: "Don't pass", pays: '1:1', ev: () => fracToNumber(dontPassEV()), hotkey: 'd' },
  odds: { label: 'Odds (behind pass)', pays: 'true odds', ev: () => 0, hotkey: 'o' },
  place6: { label: 'Place 6', pays: '7:6', ev: () => fracToNumber(placeEV(6)) },
  place8: { label: 'Place 8', pays: '7:6', ev: () => fracToNumber(placeEV(8)) },
  field: { label: 'Field', pays: '1:1 (2, 12: 2:1)', ev: () => fracToNumber(fieldEV(2)) },
  big8: { label: 'Big 8', pays: '1:1', ev: () => fracToNumber(big6EV()) },
  hard8: { label: 'Hard 8', pays: '9:1', ev: () => fracToNumber(hardwayEV(8)) },
  any7: { label: 'Any seven', pays: '4:1', ev: () => fracToNumber(oneRollEV([7], 4)) },
  yo: { label: 'Yo (11)', pays: '15:1', ev: () => fracToNumber(oneRollEV([11], 15)) },
};
/** Bets at or below the place-6/8 edge (≈1.52%) count as sound choices. */
const SOUND: BetId[] = ['pass', 'dontpass', 'odds', 'place6', 'place8'];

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
  onDecision,
  onFinish,
}: CrapsTableProps) {
  const rng = useRef(mulberry32(seed));
  useEffect(() => setSeed(`craps session #${formatSeed(seed)}`), [seed]);
  const [chips, setChips] = useState(start);
  const [chip, setChip] = useState(Math.max(minBet, 5));
  const [bets, setBets] = useState<Partial<Record<BetId, number>>>({});
  const [point, setPoint] = useState<number | null>(null);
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
  const onTable = Object.values(bets).reduce((s, x) => s + (x ?? 0), 0);
  const activeEvents = events.filter((e) => e.at === n);
  const passEdge = -fracToNumber(passEV());

  const canPlace = (id: BetId) => {
    if ((id === 'pass' || id === 'dontpass') && point !== null) return false;
    if (id === 'odds')
      return point !== null && (bets.pass ?? 0) > 0 && (bets.odds ?? 0) < 3 * (bets.pass ?? 0);
    return true;
  };

  const add = useCallback(
    (id: BetId) => {
      if (phase !== 'play' || !canPlace(id)) return;
      setBets((b) => {
        const room = chips - Object.values(b).reduce((s, x) => s + (x ?? 0), 0);
        const cap = id === 'odds' ? 3 * (b.pass ?? 0) - (b.odds ?? 0) : Infinity;
        const amt = Math.min(chip, room, cap);
        return amt > 0 ? { ...b, [id]: (b[id] ?? 0) + amt } : b;
      });
      if (sound) playSound('clack');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, chips, chip, point, bets.pass, bets.odds, sound],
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
      const edge = -INFO[id].ev();
      expected.current -= edge * added;
      const ok = SOUND.includes(id);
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
              text: `✓ ${INFO[id].label}: ${edge === 0 ? '0% house edge, the best bet in the casino' : `${formatPercent(edge)} house edge, one of the cheapest bets`}.`,
            }
          : {
              ok: false,
              text: `✗ ${INFO[id].label}: ${formatPercent(edge)} house edge. The pass line costs ${formatPercent(passEdge)} and odds cost 0%.`,
            },
      );
    }
    graded.current = { ...bets };
    setNotes(fb);
    setPhase('rolling');
    const r = rollDice(rng.current);
    const resolve = () => {
      let net = 0;
      const nb: Partial<Record<BetId, number>> = { ...bets };
      const pay = (id: BetId, mult: number) => {
        const a = nb[id] ?? 0;
        if (!a) return;
        net += a * mult;
        nb[id] = 0;
        graded.current[id] = 0; // the bet came off the table; new chips there get graded again
      };
      const lose = (id: BetId) => pay(id, -1);
      const keepWin = (id: BetId, mult: number) => {
        const a = nb[id] ?? 0;
        if (a) net += a * mult;
      };
      const s = r.sum;
      let text: string;
      // One-roll bets
      if (nb.field) {
        if (s === 2 || s === 12) pay('field', 2);
        else if ([3, 4, 9, 10, 11].includes(s)) pay('field', 1);
        else lose('field');
      }
      if (nb.any7) {
        if (s === 7) pay('any7', 4);
        else lose('any7');
      }
      if (nb.yo) {
        if (s === 11) pay('yo', 15);
        else lose('yo');
      }
      // Hard 8
      if (nb.hard8) {
        if (s === 8 && r.d1 === 4) pay('hard8', 9);
        else if (s === 8 || s === 7) lose('hard8');
      }
      if (nb.big8) {
        if (s === 8) pay('big8', 1);
        else if (s === 7) lose('big8');
      }
      let newPoint = point;
      if (point === null) {
        if (s === 7 || s === 11) {
          pay('pass', 1);
          lose('dontpass');
          text = `${s} on the come-out: pass wins.`;
        } else if (s === 2 || s === 3 || s === 12) {
          lose('pass');
          if (s === 12) text = '12: craps. Pass loses, don’t pass pushes.';
          else {
            pay('dontpass', 1);
            text = `${s}: craps. Pass loses, don’t pass wins.`;
          }
        } else {
          newPoint = s;
          text = `The point is ${s}.`;
        }
        // Place bets are off on the come-out roll.
      } else {
        if (s === point) {
          const [a, b] = ODDS_PAYS[point];
          pay('pass', 1);
          pay('odds', a / b);
          lose('dontpass');
          newPoint = null;
          text = `${s}: point made! Pass and odds win.`;
        } else if (s === 7) {
          lose('pass');
          lose('odds');
          pay('dontpass', 1);
          lose('place6');
          lose('place8');
          newPoint = null;
          text = '7: seven out. Pass, odds and place bets lose; don’t pass wins.';
        } else text = `${s}: no decision on the line.`;
        if (s === 6 && nb.place6) keepWin('place6', 7 / 6);
        if (s === 8 && nb.place8) keepWin('place8', 7 / 6);
      }
      net = Math.round(net * 100) / 100;
      const after = Math.round((chips + net) * 100) / 100;
      const cleaned = Object.fromEntries(Object.entries(nb).filter(([, v]) => v)) as Partial<
        Record<BetId, number>
      >;
      // Chips on the table are not in `chips`; only settled results move it.
      setBets(cleaned);
      setChips(after);
      setPoint(newPoint);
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
      const id = (Object.entries(INFO) as [BetId, (typeof INFO)[BetId]][]).find(
        ([, v]) => v.hotkey === k,
      )?.[0];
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
  }, [phase, add, roll]);

  const betBtn = (id: BetId) => {
    const amt = bets[id];
    const edge = -INFO[id].ev();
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
          {INFO[id].label}{' '}
          {INFO[id].hotkey && <kbd className="text-xs opacity-70">{INFO[id].hotkey.toUpperCase()}</kbd>}
        </span>
        <span className="block text-xs opacity-80">
          pays {INFO[id].pays}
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
            `PASS LINE PAYS ${INFO.pass.pays.replace(':', ' TO ')} · ODDS PAY TRUE ODDS`,
            'SEVEN OUT ENDS THE ROUND',
          ]}
        />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(
            [
              'pass',
              'dontpass',
              'odds',
              'place6',
              'place8',
              'field',
              'big8',
              'hard8',
              'any7',
              'yo',
            ] as BetId[]
          ).map(betBtn)}
        </div>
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
        Keys: <kbd>P</kbd> pass · <kbd>D</kbd> don’t pass · <kbd>O</kbd> odds (up to 3× pass) ·{' '}
        <kbd>Enter</kbd> roll. Place bets are off on the come-out roll.
      </p>
    </div>
  );
}
