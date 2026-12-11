/**
 * The redesigned results screen (§3.4): stars pop in one by one, decision quality as a ring, and
 * luck vs skill side by side, bigger than before. Confetti only for a new ★★★ or a boss clear.
 * Grading is untouched: this only displays a GradeResult computed from the decision log.
 */
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ACE_LINES } from '../../content/ace';
import { celebrate } from '../../design/celebrate';
import type { WorldId } from '../../design/worlds';
import type { GradeResult, LevelDef, SessionLog } from '../../features/campaign/types';
import { playSound } from '../../store/sound';
import { Ace } from '../mascot/Ace';
import { ProgressRing } from './GamePieces';
import { IconBrain, IconDice, Star } from './Icons';

const STAR_GAP_MS = 450;

export function ResultsPanel({
  level,
  grade,
  log,
  newBest,
  nextHref,
  outro,
  sound,
  reducedMotion,
  onRetry,
  children,
}: {
  level: LevelDef;
  grade: GradeResult;
  log: SessionLog;
  newBest: boolean;
  nextHref?: string;
  /** Ace's lines (from the level data). Falls back to a generic line for the star count. */
  outro?: string[];
  sound?: boolean;
  reducedMotion?: boolean;
  onRetry?: () => void;
  /** Extra content between the luck/skill cards and the buttons (objectives, badges, links). */
  children?: ReactNode;
}) {
  const chips = log.chips;
  const net = chips ? chips.end - chips.start : 0;
  const luck = chips ? net - chips.expected : 0;
  const stars = grade.stars;
  const world = level.world as WorldId;
  const boss = level.type === 'boss';

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (sound)
      for (let i = 0; i < stars; i++)
        timers.push(setTimeout(() => playSound('pop'), reducedMotion ? 0 : i * STAR_GAP_MS + 300));
    const end = reducedMotion ? 0 : stars * STAR_GAP_MS + 200;
    if (sound && stars > 0) timers.push(setTimeout(() => playSound('clear'), end + 100));
    if (!reducedMotion && ((stars === 3 && newBest) || (boss && stars > 0)))
      timers.push(setTimeout(() => void celebrate(), end));
    return () => timers.forEach(clearTimeout);
  }, [stars, newBest, boss, reducedMotion, sound]);

  return (
    <div className="mx-auto max-w-2xl space-y-5" data-testid="level-results" data-world={world}>
      <section className="card gold-foil suit-texture relative overflow-hidden text-center">
        <p className="ribbon font-display text-sm font-semibold uppercase tracking-[0.18em]">
          {stars > 0 ? 'Level complete' : 'Not quite: try again'}
        </p>
        <h2 className="mt-2 text-3xl font-bold">{level.title}</h2>
        <div
          className="mt-3 flex items-end justify-center gap-2"
          role="img"
          aria-label={`${stars} of 3 stars`}
        >
          {[1, 2, 3].map((i) => (
            <span
              key={i}
              className={reducedMotion ? '' : 'anim-star-pop'}
              style={{
                animationDelay: `${(i - 1) * STAR_GAP_MS}ms`,
                transform: i === 2 ? 'translateY(-10px)' : undefined,
              }}
            >
              <Star filled={i <= stars} size={i === 2 ? 76 : 62} />
            </span>
          ))}
        </div>
        {newBest && <p className="mt-1 font-display text-lg font-semibold text-accent">New best!</p>}
        <div className="mt-4 flex items-end justify-center gap-3">
          <Ace
            size={120}
            mood={stars === 3 ? 'celebrating' : stars === 2 ? 'proud' : 'encouraging'}
            pose={stars === 3 ? 'cheer' : stars === 2 ? 'thumbsUp' : 'idle'}
            world={world}
            animate={!reducedMotion}
          />
          <div className="mb-6 max-w-[16rem] space-y-1 rounded-2xl rounded-bl-sm border border-border bg-surface2 px-3 py-2 text-left text-sm font-semibold">
            <span className="sr-only">Ace says: </span>
            {(outro?.length ? outro : [ACE_LINES.results[Math.max(1, stars) as 1 | 2 | 3]]).map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>
        </div>
      </section>

      {/* Luck vs skill, side by side: the honest part, made bigger. */}
      <section className="grid gap-3 sm:grid-cols-2" aria-label="Luck versus skill">
        <div className="card flex flex-col gap-2 !p-5">
          <span className="flex items-center gap-2 font-display text-lg font-semibold">
            <span className="rounded-xl bg-pop2/20 p-1.5 text-pop2">
              <IconDice />
            </span>
            Luck
          </span>
          {chips ? (
            <>
              <p className="num text-3xl font-extrabold">
                {net >= 0 ? '+' : '−'}
                {Math.abs(net)} chips
              </p>
              <p className="text-sm text-muted">
                Expected for your bets: {chips.expected >= 0 ? '+' : '−'}
                {Math.abs(chips.expected).toFixed(1)}. The difference ({luck >= 0 ? '+' : '−'}
                {Math.abs(luck).toFixed(1)}) is{' '}
                {Math.abs(luck) < 0.5 ? 'about zero' : luck < 0 ? 'bad luck' : 'good luck'}.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">No chips in this level: nothing was left to chance.</p>
          )}
          <p className="mt-auto text-xs font-semibold uppercase tracking-wider text-muted">
            Doesn’t affect stars
          </p>
        </div>
        <div className="card flex items-center gap-4 !p-5">
          <ProgressRing
            value={grade.accuracy}
            size={96}
            stroke={10}
            color="rgb(var(--best))"
            animate={!reducedMotion}
          >
            <span className="num font-display text-2xl font-bold">{Math.round(grade.accuracy * 100)}%</span>
          </ProgressRing>
          <div className="flex flex-col gap-1">
            <span className="flex items-center gap-2 font-display text-lg font-semibold">
              <span className="rounded-xl bg-best/20 p-1.5 text-best">
                <IconBrain />
              </span>
              Skill
            </span>
            <p className="text-sm" data-testid="result-line">
              Decision quality: <strong>{Math.round(grade.accuracy * 100)}%</strong>
            </p>
            {grade.mistakeCost > 0 && (
              <p className="text-sm text-muted">Mistake cost: {grade.mistakeCost.toFixed(2)} units of EV</p>
            )}
            <p className="text-xs font-semibold uppercase tracking-wider text-best">Stars come from this</p>
          </div>
        </div>
      </section>

      {children}

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-secondary" onClick={onRetry}>
          Retry
        </button>
        {nextHref && stars > 0 && (
          <Link to={nextHref} className="btn-primary">
            Next level ›
          </Link>
        )}
        <Link to={`/campaign/${level.world}`} className="btn-ghost">
          World map
        </Link>
      </div>
    </div>
  );
}
