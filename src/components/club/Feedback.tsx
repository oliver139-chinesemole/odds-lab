/** Decision feedback (§3.4): a card that slides up, a session-only streak, and Ace's reaction. */
import { useEffect, useState, type ReactNode } from 'react';
import { ACE_LINES } from '../../content/ace';
import type { WorldId } from '../../design/worlds';
import { Ace } from '../mascot/Ace';
import { IconFlame } from './Icons';

/** Correct decisions in a row, this session only. Never saved, never a daily streak. */
export function StreakChip({ count }: { count: number }) {
  if (count < 2) return null;
  return (
    <span className="num inline-flex items-center gap-1 rounded-full bg-pop4/15 px-3 py-1 font-display font-semibold text-pop4 ring-1 ring-pop4/40">
      <IconFlame size={18} />
      {count} in a row
    </span>
  );
}

export function FeedbackCard({
  correct,
  title,
  children,
  streak = 0,
  world,
  reducedMotion,
  lineIndex = 0,
}: {
  correct: boolean;
  title: string;
  children: ReactNode;
  streak?: number;
  world?: WorldId;
  reducedMotion?: boolean;
  /** Which of Ace's "correct" lines to use (deterministic, no randomness). */
  lineIndex?: number;
}) {
  const say = correct ? ACE_LINES.correct[lineIndex % ACE_LINES.correct.length] : ACE_LINES.mistake;
  return (
    <div
      role="status"
      className={`relative flex items-end gap-3 overflow-hidden rounded-[22px] border-2 p-4 pr-3 shadow-xl ${
        correct ? 'border-best/70 bg-best/15' : 'border-mistake/70 bg-mistake/15'
      } ${reducedMotion ? '' : correct ? 'anim-slide-up' : 'anim-slide-up anim-shake'}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 font-display text-sm font-bold ${correct ? 'bg-best text-bg' : 'bg-mistake text-bg'}`}
          >
            {correct ? '✓ Best play' : '✗ Not the best play'}
          </span>
          {correct && <StreakChip count={streak} />}
        </div>
        <p className="mt-2 font-display text-xl font-semibold">{title}</p>
        <div className="mt-1 text-[15px] text-ink/90">{children}</div>
      </div>
      <div className="flex shrink-0 flex-col items-center">
        <span className="mb-1 max-w-[7.5rem] rounded-xl bg-surface px-2 py-1 text-center text-xs font-bold shadow">
          {say}
        </span>
        <Ace
          size={78}
          mood={correct ? 'happy' : 'encouraging'}
          pose={correct ? 'thumbsUp' : 'idle'}
          world={world}
          animate={!reducedMotion}
        />
      </div>
    </div>
  );
}

/**
 * Ace's dialogue (level intros): real text, typed out for show. The full line is always in the
 * DOM for screen readers; the typing is visual only and skipped under reduced motion.
 */
export function AceDialogue({
  lines,
  world,
  reducedMotion,
  onDone,
}: {
  lines: string[];
  world?: WorldId;
  reducedMotion?: boolean;
  onDone?: () => void;
}) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(reducedMotion ? Infinity : 0);
  const line = lines[i] ?? '';
  const typing = shown < line.length;
  useEffect(() => {
    if (reducedMotion) return setShown(Infinity);
    setShown(0);
    const t = setInterval(() => setShown((n) => (n >= line.length ? (clearInterval(t), n) : n + 1)), 22);
    return () => clearInterval(t);
  }, [line, reducedMotion]);
  const next = () => {
    if (typing) return setShown(Infinity);
    if (i + 1 < lines.length) setI(i + 1);
    else onDone?.();
  };
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end">
      <Ace
        size={150}
        mood="teaching"
        pose={i === 0 ? 'wave' : 'point'}
        talking={typing}
        world={world}
        animate={!reducedMotion}
      />
      <div className="card relative w-full flex-1 !rounded-[24px] !rounded-bl-md">
        <p className="font-display text-sm font-semibold uppercase tracking-widest text-accent">Ace</p>
        <p className="mt-1 min-h-[3.5em] text-lg" aria-live="polite">
          <span aria-hidden="true">{line.slice(0, shown)}</span>
          <span className="sr-only">{line}</span>
        </p>
        {onDone ? (
          <div className="mt-3 flex items-center justify-between gap-2">
            <button type="button" className="btn-ghost text-sm" onClick={() => onDone()}>
              Skip intro
            </button>
            <button type="button" className="btn-primary" onClick={next}>
              {i + 1 < lines.length || typing ? 'Next ›' : 'Let’s go ›'}
            </button>
          </div>
        ) : (
          // Without onDone the page has its own start button: the dialogue only pages through its lines.
          lines.length > 1 && (
            <div className="mt-3 flex items-center justify-end gap-3">
              <span className="num text-sm text-muted">
                {i + 1} / {lines.length}
              </span>
              {(i + 1 < lines.length || typing) && (
                <button type="button" className="btn-secondary !min-h-0 py-1.5" onClick={next}>
                  Next ›
                </button>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
