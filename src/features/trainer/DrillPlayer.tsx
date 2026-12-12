import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cardName, type Card } from '../../core/cards';
import { formatSigned } from '../../core/format';
import { mulberry32 } from '../../core/rng';
import { PlayingCard } from '../../components/PlayingCard';
import { StatCard } from '../../components/ui';
import { announce } from '../../store/announce';
import { useApp } from '../../store/appStore';
import { playTone } from '../../store/sound';
import { renderInline } from '../lessons/Markdown';
import { nextSpot, recordAnswer } from './adaptive';
import type { DecisionLog, DrillContext, DrillPool, DrillSpot } from './types';
import { Loading } from '../../components/ui';
import { emitDecision } from '../../store/sessionLog';
import { useReducedMotion } from '../../store/hooks';
import { StreakChip } from '../../components/club/Feedback';
import { Ace } from '../../components/mascot/Ace';
import { ACE_LINES } from '../../content/ace';

export interface DrillPlayerProps {
  pool: DrillPool;
  seed: number;
  /** Stop after this many spots (campaign); endless when omitted (Train tab). */
  rounds?: number;
  filter?: string;
  /** Restrict to these spot ids (the "weak spot" drill). */
  ids?: string[];
  timerSec?: number;
  hints?: { remaining: number; onUse: () => void };
  onDecision?: (log: DecisionLog) => void;
  onFinish?: () => void;
  mistakeNote?: string;
  context?: DrillContext;
}

function evLossOf(spot: DrillSpot, choice: string): number {
  if (!spot.ev) return 0;
  const best = spot.ev[spot.best] ?? 0;
  return Math.max(0, best - (spot.ev[choice] ?? best));
}

export function gradeSpot(
  spot: DrillSpot,
  choice: string,
  numeric?: number,
): { correct: boolean; evLoss: number } {
  if (spot.numeric) {
    const ok = numeric !== undefined && Math.abs(numeric - spot.numeric.answer) <= spot.numeric.tolerance;
    return { correct: ok, evLoss: 0 };
  }
  return {
    correct: choice === spot.best || !!spot.acceptable?.includes(choice),
    evLoss: evLossOf(spot, choice),
  };
}

/** A hand on the drill table. Cards are small on phones, so the dealer and your hand share a row. */
function TableHand({ label, cards, hideFirst }: { label: string; cards: Card[]; hideFirst?: boolean }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="chip-label text-feltInk/80">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {cards.map((c, i) => (
          <PlayingCard key={i} card={c} faceDown={hideFirst && i === 0} size="sm" className="sm:w-20" dealt />
        ))}
      </div>
    </div>
  );
}

/** The strip of the window not covered by sticky or fixed bars (the site header, the phone tab bar). */
function visibleBand(gap = 8): { top: number; bottom: number } {
  let top = 0;
  let bottom = window.innerHeight;
  for (const el of document.querySelectorAll('header, nav')) {
    const { position } = getComputedStyle(el);
    if (position !== 'sticky' && position !== 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (!r.height) continue;
    if (r.top <= 1) top = Math.max(top, r.bottom);
    else if (r.bottom >= window.innerHeight - 1) bottom = Math.min(bottom, r.top);
  }
  return { top: top + gap, bottom: bottom - gap };
}

/**
 * The window scroll position that shows the table's top and the answer buttons together, or null
 * when they already are. Shows the stats row above the table too when everything fits; when even
 * the table and the buttons don't fit, the buttons win.
 */
function scrollTargetFor(drill: Element, table: Element, actions: Element): number | null {
  const band = visibleBand();
  const tableTop = table.getBoundingClientRect().top;
  const actionsBottom = actions.getBoundingClientRect().bottom;
  if (tableTop >= band.top && actionsBottom <= band.bottom) return null;
  const room = band.bottom - band.top;
  const drillTop = drill.getBoundingClientRect().top;
  const top =
    actionsBottom - drillTop <= room
      ? drillTop
      : actionsBottom - tableTop <= room
        ? tableTop
        : actionsBottom - room;
  return Math.max(0, window.scrollY + top - band.top);
}

/** Waits for the pool's async setup (if any), then runs the drill. */
export function DrillPlayer(props: DrillPlayerProps) {
  const { pool, context } = props;
  const [ready, setReady] = useState(!pool.prepare);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!pool.prepare) return;
    let live = true;
    pool.prepare(context).then(
      () => live && setReady(true),
      (e) => live && setError(String(e)),
    );
    return () => {
      live = false;
    };
  }, [pool, context]);
  if (error) return <p className="text-mistake">Could not prepare this drill: {error}</p>;
  if (!ready) return <Loading />;
  return <DrillRunner {...props} />;
}

function DrillRunner({
  pool,
  seed,
  rounds,
  filter,
  ids,
  timerSec,
  hints,
  onDecision,
  onFinish,
  mistakeNote,
  context,
}: DrillPlayerProps) {
  const rng = useMemo(() => mulberry32(seed), [seed]);
  // The pool also sees the active filter (blackjack's hit-or-stand drill offers just those two).
  const spotContext = useMemo(() => (filter ? { ...context, filter } : context), [context, filter]);
  const updateProgress = useApp((s) => s.updateProgress);
  const sound = useApp((s) => s.settings.sound);
  const weightsRef = useRef<Record<string, number>>(
    useApp.getState().progress.drills[pool.drillKey]?.weights ?? {},
  );
  const [spot, setSpot] = useState<DrillSpot>(() =>
    nextSpot(pool, rng, weightsRef.current, { filter, ids, context: spotContext }),
  );
  const [answer, setAnswer] = useState<{
    choice: string;
    correct: boolean;
    evLoss: number;
    late: boolean;
  } | null>(null);
  const [numText, setNumText] = useState('');
  const [count, setCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const reduced = useReducedMotion();
  const [hintShown, setHintShown] = useState(false);
  const started = useRef(performance.now());
  const [now, setNow] = useState(() => performance.now());
  const nextRef = useRef<HTMLButtonElement>(null);
  const drillRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const done = rounds !== undefined && count >= rounds;

  useEffect(() => {
    if (!timerSec || answer) return;
    const t = setInterval(() => setNow(performance.now()), 200);
    return () => clearInterval(t);
  }, [timerSec, answer, spot]);

  const choose = useCallback(
    (choice: string, numeric?: number) => {
      if (answer || done) return;
      const timeMs = performance.now() - started.current;
      const { correct, evLoss } = gradeSpot(spot, choice, numeric);
      const late = !!timerSec && timeMs > timerSec * 1000;
      setAnswer({ choice, correct, evLoss, late });
      setCount((c) => c + 1);
      if (correct) setCorrectCount((c) => c + 1);
      setStreak((s) => (correct ? s + 1 : 0));
      if (sound) playTone(correct);
      updateProgress((p) => {
        const next = recordAnswer(p, pool.drillKey, spot.id, correct);
        weightsRef.current = next.drills[pool.drillKey].weights;
        return next;
      });
      emitDecision(onDecision, { spot: spot.id, choice, bestChoice: spot.best, evLoss, timeMs, correct });
      const bestLabel =
        spot.options?.find((o) => o.key === spot.best)?.label ?? String(spot.numeric?.answer ?? spot.best);
      announce(correct ? 'Correct.' : `Mistake. Best answer: ${bestLabel}.`);
      setTimeout(() => nextRef.current?.focus(), 0);
    },
    [answer, done, spot, timerSec, sound, updateProgress, pool.drillKey, onDecision],
  );

  const next = useCallback(() => {
    if (rounds !== undefined && count >= rounds) {
      onFinish?.();
      return;
    }
    setSpot(nextSpot(pool, rng, weightsRef.current, { filter, ids, avoid: spot.id, context: spotContext }));
    setAnswer(null);
    setNumText('');
    setHintShown(false);
    started.current = performance.now();
    setNow(performance.now());
  }, [rounds, count, onFinish, pool, rng, filter, ids, spot.id, spotContext]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      if (answer) {
        if (e.key === 'Enter' || e.key.toLowerCase() === 'n') {
          if (document.activeElement === nextRef.current && e.key === 'Enter') return; // the button handles it
          e.preventDefault();
          next();
        }
        return;
      }
      const opt = spot.options?.find((o) => o.hotkey && o.hotkey.toLowerCase() === e.key.toLowerCase());
      if (opt) {
        e.preventDefault();
        choose(opt.key);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answer, spot, choose, next]);

  // Each new spot: bring the table and the answer buttons into view together (phones scroll the
  // dealer's card away while you read the feedback). Instant under reduced motion.
  useEffect(() => {
    const [drill, table, actions] = [drillRef.current, tableRef.current, actionsRef.current];
    if (!drill || !table || !actions) return;
    const top = scrollTargetFor(drill, table, actions);
    if (top !== null) window.scrollTo({ top, behavior: reduced ? 'instant' : 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per spot, not when the setting changes
  }, [spot]);

  useEffect(() => {
    if (spot.cards?.length)
      announce(
        spot.cards
          .map(
            (g) =>
              `${g.label}: ${g.cards.map((c, i) => (g.hideFirst && i === 0 ? 'face-down card' : cardName(c))).join(', ')}`,
          )
          .join('. '),
      );
  }, [spot]);

  const elapsed = (now - started.current) / 1000;
  const remaining = timerSec ? Math.max(0, timerSec - elapsed) : 0;
  const bestOpt = spot.options?.find((o) => o.key === spot.best);

  return (
    <div ref={drillRef} className="space-y-4" data-testid="drill">
      <div className="grid grid-cols-3 gap-2">
        <StatCard
          label={rounds ? 'Progress' : 'Answered'}
          value={rounds ? `${Math.min(count, rounds)} / ${rounds}` : count}
        />
        <StatCard label="Accuracy" value={count ? `${Math.round((correctCount / count) * 100)}%` : '—'} />
        <StatCard label="Streak" value={streak} />
      </div>

      <div ref={tableRef} className="felt space-y-2 p-3 sm:space-y-3 sm:p-6">
        {spot.cards && (
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {spot.cards.map((g, i) => (
              <TableHand
                key={`${spot.id}-${i}-${count}`}
                label={g.label}
                cards={g.cards}
                hideFirst={g.hideFirst}
              />
            ))}
          </div>
        )}
        {spot.context && <p className="text-sm text-feltInk/90">{renderInline(spot.context)}</p>}
        <p className="text-lg font-semibold">{renderInline(spot.prompt)}</p>
        {timerSec !== undefined && !answer && (
          <div className="flex items-center gap-2 text-sm" aria-hidden="true">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/30">
              <div
                className={`h-full ${remaining > 0 ? 'bg-accent' : 'bg-mistake'}`}
                style={{ width: `${(remaining / timerSec) * 100}%` }}
              />
            </div>
            <span className="num w-20 text-right">
              {remaining > 0 ? `${remaining.toFixed(1)}s` : 'Dealer waiting'}
            </span>
          </div>
        )}
      </div>

      <div ref={actionsRef}>
        {spot.numeric ? (
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const v = parseFloat(numText.replace(/[−–]/g, '-').replace(/[,%\s]/g, ''));
              if (Number.isFinite(v)) choose(String(v), v);
            }}
          >
            <label className="flex flex-col gap-1">
              <span className="chip-label">
                Your answer{spot.numeric.unit ? ` (${spot.numeric.unit})` : ''}
              </span>
              {/* No inputMode="decimal": the iPhone's decimal keypad has no minus key (counts go negative). */}
              <input
                autoFocus
                autoComplete="off"
                value={numText}
                disabled={!!answer}
                onChange={(e) => setNumText(e.target.value)}
                className="num w-40 rounded-lg border border-border bg-surface2 px-3 py-2 text-ink"
              />
            </label>
            <button type="submit" className="btn-primary" disabled={!!answer || !numText.trim()}>
              Answer
            </button>
          </form>
        ) : (
          <div role="group" aria-label="Your decision" className="flex flex-wrap gap-2">
            {spot.options?.map((o) => {
              const state = answer
                ? o.key === spot.best
                  ? 'best'
                  : o.key === answer.choice
                    ? 'mistake'
                    : ''
                : '';
              return (
                <button
                  key={o.key}
                  type="button"
                  disabled={!!answer}
                  onClick={() => choose(o.key)}
                  aria-keyshortcuts={o.hotkey}
                  className={`btn min-w-[6.5rem] border disabled:opacity-100 ${
                    state === 'best'
                      ? 'border-best bg-best/20'
                      : state === 'mistake'
                        ? 'border-mistake bg-mistake/20'
                        : 'border-border bg-surface2 hover:border-best'
                  }`}
                >
                  {o.label}
                  {o.hotkey && (
                    <kbd
                      className="rounded border border-border px-1.5 text-xs text-muted"
                      aria-hidden="true"
                    >
                      {o.hotkey.toUpperCase()}
                    </kbd>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {hints && !answer && (
        <div>
          <button
            type="button"
            className="btn-ghost text-sm"
            disabled={hints.remaining <= 0 || hintShown}
            onClick={() => {
              setHintShown(true);
              hints.onUse();
            }}
          >
            💡 Hint ({hints.remaining} left · caps this run at ★★)
          </button>
          {hintShown && (
            <div className="mt-2 rounded-lg bg-surface2 p-3 text-sm" role="status">
              {spot.ev ? (
                <ul className="num">
                  {Object.entries(spot.ev).map(([k, v]) => (
                    <li key={k}>
                      {spot.options?.find((o) => o.key === k)?.label ?? k}: EV {formatSigned(v)} units
                    </li>
                  ))}
                </ul>
              ) : (
                renderInline(spot.explain)
              )}
            </div>
          )}
        </div>
      )}

      {answer && (
        <div
          role="status"
          className={`flex items-end gap-3 rounded-[22px] border-2 p-4 pr-3 shadow-lg ${
            answer.correct ? 'border-best/70 bg-best/15' : 'border-mistake/70 bg-mistake/15'
          } ${reduced ? '' : answer.correct ? 'anim-slide-up' : 'anim-slide-up anim-shake'}`}
          data-testid="drill-feedback"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-bold">
                {answer.correct
                  ? '✓ Correct'
                  : `✗ Best answer: ${bestOpt?.label ?? spot.numeric?.answer ?? spot.best}`}
                {!answer.correct && answer.evLoss > 0 && (
                  <span className="num font-normal">
                    {' '}
                    · this choice costs {answer.evLoss.toFixed(3)} units
                  </span>
                )}
              </p>
              {answer.correct && <StreakChip count={streak} />}
            </div>
            {answer.late && (
              <p className="text-sm text-mistake">
                The dealer had to wait: you took longer than {timerSec}s.
              </p>
            )}
            <p className="mt-1 text-sm">{renderInline(spot.explain)}</p>
            {/* On phones Ace's speech bubble is hidden, so the coach's tip shows here instead. */}
            {!answer.correct && mistakeNote && (
              <p className="mt-1 text-sm italic text-muted sm:hidden">Ace: {mistakeNote}</p>
            )}
            <button ref={nextRef} type="button" className="btn-primary mt-3" onClick={next}>
              {rounds !== undefined && count >= rounds ? 'See results' : 'Next'}{' '}
              <kbd className="text-xs opacity-70">↵</kbd>
            </button>
          </div>
          <div className="hidden shrink-0 flex-col items-center sm:flex">
            <span className="mb-1 max-w-[9rem] rounded-xl bg-surface px-2 py-1 text-center text-xs font-bold shadow">
              {answer.correct
                ? ACE_LINES.correct[count % ACE_LINES.correct.length]
                : (mistakeNote ?? ACE_LINES.mistake)}
            </span>
            <Ace
              size={74}
              mood={answer.correct ? 'happy' : 'encouraging'}
              pose={answer.correct ? 'thumbsUp' : 'idle'}
              animate={!reduced}
            />
          </div>
        </div>
      )}
    </div>
  );
}
