import { useCallback, useEffect, useRef, useState } from 'react';
import { fracToNumber } from '../../../core/combinatorics';
import { formatChips, formatPercent, formatSigned } from '../../../core/format';
import { formatSeed, mulberry32 } from '../../../core/rng';
import { Chip, ChipSelector } from '../../../components/Chip';
import { StatCard } from '../../../components/ui';
import type { TableEvent } from '../../../features/campaign/types';
import type { DecisionLog } from '../../../features/trainer/types';
import { announce } from '../../../store/announce';
import { setSeed } from '../../../store/diagnostics';
import { EMPTY_PRACTICE, useApp } from '../../../store/appStore';
import { useDealDelay } from '../../../store/hooks';
import { BET_INFO, betEV, outsideNumbers, settle, type BetType, type PlacedBet } from '../engine';
import { colorOf, DOUBLE_ZERO, pocketLabel, spinWheel, type WheelType } from '../wheel';
import { emitDecision } from '../../../store/sessionLog';
import { playSound } from '../../../store/sound';
import { FeltPrint, RouletteWheel } from '../../../components/club/TablePieces';

export interface RouletteSummary {
  spins: number;
  start: number;
  end: number;
  expected: number;
  decisions: DecisionLog[];
  lossLimitHit: boolean;
  walkedAway: boolean;
}

export interface RouletteTableProps {
  seed: number;
  wheel: WheelType;
  start: number;
  spins?: number;
  lossLimit?: number;
  minBet?: number;
  /** Max share of the starting budget per spin before it counts as over-betting (campaign). */
  maxShare?: number;
  events?: TableEvent[];
  overlay?: boolean;
  recordPractice?: boolean;
  onDecision?: (d: DecisionLog) => void;
  onFinish?: (s: RouletteSummary) => void;
}

const POCKET_CLS = {
  red: 'bg-[#b91c1c] text-white',
  black: 'bg-[#111827] text-white',
  green: 'bg-[#15803d] text-white',
};

export function RouletteTable({
  seed,
  wheel,
  start,
  spins: spinLimit,
  lossLimit,
  minBet = 5,
  maxShare,
  events = [],
  overlay = true,
  recordPractice,
  onDecision,
  onFinish,
}: RouletteTableProps) {
  const rng = useRef(mulberry32(seed));
  useEffect(() => setSeed(`roulette session #${formatSeed(seed)}`), [seed]);
  const [chips, setChips] = useState(start);
  const [chip, setChip] = useState(Math.max(5, minBet));
  const [bets, setBets] = useState<Record<string, PlacedBet>>({});
  const [last, setLast] = useState<Record<string, PlacedBet>>({});
  const [history, setHistory] = useState<number[]>([]);
  const [phase, setPhase] = useState<'betting' | 'spinning' | 'result' | 'limit' | 'done'>('betting');
  const [result, setResult] = useState<{
    pocket: number;
    net: number;
    expected: number;
    notes: { ok: boolean; text: string }[];
  } | null>(null);
  const [n, setN] = useState(0);
  const expected = useRef(0);
  const decisions = useRef<DecisionLog[]>([]);
  const limitHit = useRef(false);
  const walked = useRef(false);
  const betStart = useRef(performance.now());
  const dealDelay = useDealDelay();
  const updateProgress = useApp((s) => s.updateProgress);
  const sound = useApp((s) => s.settings.sound);
  // What the wheel shows: the pocket the engine chose for the latest spin, and how many spins so far.
  const [wheelView, setWheelView] = useState<{ pocket: number | null; spins: number }>({
    pocket: null,
    spins: 0,
  });
  const edge = -fracToNumber(betEV('red', wheel));
  const total = Object.values(bets).reduce((s, b) => s + b.amount, 0);
  const activeEvents = events.filter((e) => e.at === n);

  const add = useCallback(
    (key: string, type: BetType, numbers: number[], label: string) => {
      if (phase !== 'betting' && phase !== 'result') return;
      if (phase === 'result') setPhase('betting');
      setBets((b) => {
        const room = chips - Object.values(b).reduce((s, x) => s + x.amount, 0);
        const amt = Math.min(chip, room);
        if (amt <= 0) return b;
        const cur = b[key];
        return { ...b, [key]: { type, numbers, label, amount: (cur?.amount ?? 0) + amt } };
      });
      if (sound) playSound('clack');
    },
    [phase, chips, chip, sound],
  );

  const finish = useCallback(
    (end: number, done: number) => {
      setPhase('done');
      onFinish?.({
        spins: done,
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

  const spin = useCallback(() => {
    if ((phase !== 'betting' && phase !== 'result') || total === 0) return;
    const placed = Object.values(bets);
    const timeMs = performance.now() - betStart.current;
    const notes: { ok: boolean; text: string }[] = [];
    let exp = 0;
    for (const b of placed) exp += b.amount * fracToNumber(betEV(b.type, wheel));
    const logs: DecisionLog[] = [];
    const five = placed.find((b) => b.type === 'fiveNumber');
    if (five) {
      const extra = (3 / 38 - 2 / 38) * (five.amount / minBet);
      logs.push({
        spot: 'five-number',
        choice: 'fiveNumber',
        bestChoice: 'any-other',
        evLoss: extra,
        timeMs,
        correct: false,
      });
      notes.push({
        ok: false,
        text: `✗ The five-number bet has a 7.89% house edge, the worst on the table (every other bet here: 5.26%).`,
      });
    }
    if (maxShare) {
      const ok = total <= start * maxShare;
      logs.push({
        spot: 'bet-size',
        choice: String(total),
        bestChoice: `≤ ${start * maxShare}`,
        evLoss: 0,
        timeMs,
        correct: ok,
      });
      notes.push(
        ok
          ? {
              ok: true,
              text: `✓ Bet size ${total} fits your plan (≤ ${Math.round(start * maxShare)} per spin).`,
            }
          : {
              ok: false,
              text: `✗ ${total} is more than ${Math.round(maxShare * 100)}% of your budget on one spin. Big bets don’t change the edge; they just make the session shorter and swingier.`,
            },
      );
    }
    for (const l of logs) {
      decisions.current.push(l);
      emitDecision(onDecision, l);
    }
    expected.current += exp;
    const pocket = spinWheel(rng.current, wheel);
    setLast(bets);
    // The result is already decided; the wheel animation only shows it.
    setWheelView((v) => ({ pocket, spins: v.spins + 1 }));
    setPhase('spinning');
    const finishSpin = () => {
      const net = placed.reduce((s, b) => s + settle(b, pocket), 0);
      const after = chips + net;
      setChips(after);
      setHistory((h) => [pocket, ...h].slice(0, 20));
      setResult({ pocket, net, expected: exp, notes });
      setBets({});
      const done = n + 1;
      setN(done);
      betStart.current = performance.now();
      announce(
        `${pocketLabel(pocket)} ${colorOf(pocket)}. You ${net >= 0 ? 'won' : 'lost'} ${formatChips(Math.abs(net))}. Chips ${formatChips(after)}.`,
      );
      if (recordPractice)
        updateProgress((p) => {
          const cur = p.practice.roulette ?? EMPTY_PRACTICE;
          return {
            ...p,
            practice: {
              ...p.practice,
              roulette: {
                hands: cur.hands + 1,
                decisions: cur.decisions + logs.length,
                correct: cur.correct + logs.filter((l) => l.correct).length,
                mistakeCost: cur.mistakeCost + logs.reduce((a, l) => a + l.evLoss, 0),
                net: cur.net + net,
                expected: cur.expected + exp,
              },
            },
          };
        });
      if (lossLimit && !limitHit.current && start - after >= lossLimit) {
        limitHit.current = true;
        setPhase('limit');
      } else if ((spinLimit && done >= spinLimit) || after < minBet) finish(after, done);
      else setPhase('result');
    };
    if (dealDelay > 0) setTimeout(finishSpin, dealDelay * 3);
    else finishSpin();
  }, [
    phase,
    total,
    bets,
    wheel,
    minBet,
    maxShare,
    start,
    onDecision,
    chips,
    n,
    recordPractice,
    updateProgress,
    lossLimit,
    spinLimit,
    finish,
    dealDelay,
  ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (phase !== 'betting' && phase !== 'result') return;
      if (k === 'enter' || k === ' ') {
        if (
          document.activeElement instanceof HTMLButtonElement &&
          document.activeElement.dataset.spin === undefined
        )
          return;
        e.preventDefault();
        spin();
      } else if (k === 'c') setBets({});
      else if (k === 'r') {
        const t = Object.values(last).reduce((s, b) => s + b.amount, 0);
        if (t <= chips) setBets(last);
      } else if (k === 'b') add('red', 'red', outsideNumbers('red'), 'Red');
      else if (k === 'k') add('black', 'black', outsideNumbers('black'), 'Black');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, spin, last, chips, add]);

  const pocketBtn = (num: number) => {
    const key = `n${num}`;
    const amt = bets[key]?.amount;
    return (
      <button
        key={num}
        type="button"
        onClick={() => add(key, 'straight', [num], `Number ${pocketLabel(num)}`)}
        aria-label={`${pocketLabel(num)} ${colorOf(num)}${amt ? `, bet ${amt}` : ''}`}
        className={`num relative h-10 rounded text-sm font-bold ${POCKET_CLS[colorOf(num)]} ${amt ? 'ring-2 ring-accent' : ''}`}
      >
        {pocketLabel(num)}
        {amt ? (
          <span className="absolute -right-1 -top-1 rounded-full bg-accent px-1 text-[10px] text-bg">
            {amt}
          </span>
        ) : null}
      </button>
    );
  };
  const outside = (key: string, type: BetType, label: string, index = 0) => {
    const amt = bets[key]?.amount;
    return (
      <button
        key={key}
        type="button"
        onClick={() => add(key, type, outsideNumbers(type, index), label)}
        data-active={!!amt}
        className="bet-spot min-h-[40px] px-1 text-xs font-semibold"
      >
        {label}
        {amt ? ` (${amt})` : ''}
        {amt ? (
          <span aria-hidden="true" className="anim-bet-in ml-1 inline-flex align-middle">
            <Chip value={amt} size={18} />
          </span>
        ) : null}
        {overlay && (
          <span className="block text-[10px] font-normal opacity-80">pays {BET_INFO[type].pays}:1</span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-4" data-testid="roulette-table" data-world="roulette">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard label="Chips" value={formatChips(chips)} sub={`Started with ${formatChips(start)}`} />
        <StatCard
          label={spinLimit ? 'Spin' : 'Spins'}
          value={spinLimit ? `${Math.min(n + 1, spinLimit)} / ${spinLimit}` : n}
        />
        <StatCard
          label="Wheel"
          value={wheel === 'european' ? 'European' : 'American'}
          sub={`House edge ${formatPercent(edge)}`}
        />
        <StatCard
          label="Result vs expected"
          value={formatSigned(chips - start, 0)}
          sub={`Expected ${formatSigned(expected.current, 1)}`}
        />
      </div>
      {activeEvents.length > 0 && phase !== 'spinning' && (
        <div role="status" className="space-y-2">
          {activeEvents.map((e, i) => (
            <p key={i} className="rounded-xl border border-accent/60 bg-surface p-3 text-sm">
              <strong>{e.kind === 'advice' ? e.speaker : 'Dealer'}:</strong> “{e.text}”
            </p>
          ))}
        </div>
      )}
      <div className="felt space-y-3 p-3 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <RouletteWheel
            wheel={wheel}
            pocket={wheelView.pocket}
            spins={wheelView.spins}
            durationMs={Math.max(0, dealDelay * 3 - 100)}
          />
          <div
            className={`num flex h-14 w-14 items-center justify-center rounded-full text-2xl font-extrabold shadow ${result && phase !== 'spinning' ? POCKET_CLS[colorOf(result.pocket)] : 'bg-black/30'}`}
            aria-live="off"
          >
            {phase === 'spinning' ? '…' : result ? pocketLabel(result.pocket) : '–'}
          </div>
          <div className="text-sm">
            {phase === 'spinning' ? (
              'Spinning…'
            ) : result ? (
              <>
                <strong>
                  {pocketLabel(result.pocket)} {colorOf(result.pocket)}
                </strong>{' '}
                · you {result.net >= 0 ? 'won' : 'lost'} {formatChips(Math.abs(result.net))}
                <span className="block opacity-80">
                  Expected result of those bets: {formatSigned(result.expected, 2)}
                </span>
              </>
            ) : (
              'Place bets, then spin.'
            )}
          </div>
          <span className="num text-xs opacity-70">Session #{formatSeed(seed)}</span>
          <ol
            className="ml-auto flex flex-wrap gap-1"
            aria-label="Last results (they don't predict the next spin)"
          >
            {history.map((h, i) => (
              <li
                key={i}
                className={`num flex h-6 w-7 items-center justify-center rounded text-[11px] font-bold ${POCKET_CLS[colorOf(h)]}`}
              >
                {pocketLabel(h)}
              </li>
            ))}
          </ol>
        </div>
        <FeltPrint
          lines={[
            `SINGLE NUMBER PAYS ${BET_INFO.straight.pays} TO 1 · RED OR BLACK PAYS ${BET_INFO.red.pays} TO 1`,
            wheel === 'european' ? 'SINGLE-ZERO WHEEL' : 'DOUBLE-ZERO WHEEL',
          ]}
        />
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: wheel === 'american' ? 'repeat(2, minmax(0, 1fr))' : '1fr' }}
        >
          {pocketBtn(0)}
          {wheel === 'american' && pocketBtn(DOUBLE_ZERO)}
        </div>
        <div className="grid grid-cols-3 gap-1">{Array.from({ length: 36 }, (_, i) => pocketBtn(i + 1))}</div>
        <div className="grid grid-cols-3 gap-1">
          {outside('c0', 'column', '1st column', 0)}
          {outside('c1', 'column', '2nd column', 1)}
          {outside('c2', 'column', '3rd column', 2)}
          {outside('d0', 'dozen', '1–12', 0)}
          {outside('d1', 'dozen', '13–24', 1)}
          {outside('d2', 'dozen', '25–36', 2)}
          {outside('low', 'low', '1–18')}
          {outside('even', 'even', 'Even')}
          {outside('red', 'red', 'Red (B)')}
          {outside('black', 'black', 'Black (K)')}
          {outside('odd', 'odd', 'Odd')}
          {outside('high', 'high', '19–36')}
          {wheel === 'american' && outside('five', 'fiveNumber', '0-00-1-2-3')}
        </div>
      </div>
      {result && result.notes.length > 0 && phase !== 'spinning' && (
        <ul className="space-y-1">
          {result.notes.map((t, i) => (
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
          aria-labelledby="rl-limit-h"
        >
          <h3 id="rl-limit-h" className="text-lg font-bold">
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
                (spinLimit && n >= spinLimit) || chips < minBet ? finish(chips, n) : setPhase('result')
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
            value={chip}
            onChange={setChip}
            values={[1, 5, 10, 25, 100].filter((v) => v >= Math.min(minBet, 5))}
            max={chips}
          />
          <button type="button" className="btn-primary" data-spin="" disabled={total === 0} onClick={spin}>
            Spin ({total}) <kbd className="text-xs opacity-70">↵</kbd>
          </button>
          <button type="button" className="btn-secondary" disabled={total === 0} onClick={() => setBets({})}>
            Clear <kbd className="text-xs opacity-70">C</kbd>
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => Object.values(last).reduce((s, b) => s + b.amount, 0) <= chips && setBets(last)}
          >
            Rebet <kbd className="text-xs opacity-70">R</kbd>
          </button>
          {onFinish && (
            <button type="button" className="btn-ghost ml-auto" onClick={() => finish(chips, n)}>
              Leave the table
            </button>
          )}
        </div>
      )}
      <p className="text-xs text-muted">
        Keys: <kbd>B</kbd> red · <kbd>K</kbd> black · <kbd>Enter</kbd> spin · <kbd>C</kbd> clear ·{' '}
        <kbd>R</kbd> rebet. Tap numbers or outside bets to add the selected chip.
      </p>
    </div>
  );
}
