/**
 * The redesigned results screen (§3.4): stars pop in one by one, decision quality as a ring, and
 * luck vs skill side by side, bigger than before. Confetti only for a new ★★★ or a boss clear.
 * Grading is untouched: this only displays a GradeResult computed from the decision log. Ace's
 * look comes from decision accuracy, never from chips; a run without stars lists what was missed.
 */
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ACE_LINES } from '../../content/ace';
import { celebrate } from '../../design/celebrate';
import type { WorldId } from '../../design/worlds';
import { PASS_ACCURACY } from '../../features/campaign/grading';
import type { GradeResult, LevelDef, SessionLog } from '../../features/campaign/types';
import { isDecisionCorrect } from '../../features/trainer/types';
import { playSound } from '../../store/sound';
import { Ace, type AceMood, type AcePose } from '../mascot/Ace';
import { ProgressRing } from './GamePieces';
import { IconBrain, IconDice, Star } from './Icons';

const STAR_GAP_MS = 450;
/** How many missed decisions the review lists before summarising the rest. */
const MAX_MISSES = 8;

/** A missed decision in words: what was asked and what was chosen (when known), and the best choice. */
export interface MissedDecision {
  what?: ReactNode;
  chose?: string;
  best: string;
}

/** Ace's look on the results screen: from decision accuracy (and whether the run passed), never chips. */
export function resultsLook(accuracy: number, passed: boolean): { mood: AceMood; pose: AcePose } {
  if (passed && accuracy >= 0.9) return { mood: 'celebrating', pose: 'cheer' };
  if (accuracy >= 0.66) return { mood: 'proud', pose: 'thumbsUp' };
  return { mood: 'encouraging', pose: 'idle' };
}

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
  misses,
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
  /** Missed decisions in readable words (falls back to the raw decision log). */
  misses?: MissedDecision[];
  /** Extra content between the luck/skill cards and the buttons (objectives, badges, links). */
  children?: ReactNode;
}) {
  const chips = log.chips;
  const net = chips ? chips.end - chips.start : 0;
  const luck = chips ? net - chips.expected : 0;
  const stars = grade.stars;
  const world = level.world as WorldId;
  const boss = level.type === 'boss';
  const look = resultsLook(grade.accuracy, stars > 0);
  const total = log.decisions.length;
  const right = log.decisions.filter(isDecisionCorrect).length;
  const belowFloor = total > 0 && grade.accuracy < PASS_ACCURACY - 1e-9;
  const missed =
    misses ??
    log.decisions
      .filter((d) => !isDecisionCorrect(d))
      .map((d) => ({ what: undefined, chose: d.choice, best: d.bestChoice }));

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
          {stars > 0 ? 'Level complete' : 'Not passed yet: retry'}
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
          <Ace size={120} mood={look.mood} pose={look.pose} world={world} animate={!reducedMotion} />
          <div className="mb-6 max-w-[16rem] space-y-1 rounded-2xl rounded-bl-sm border border-border bg-surface2 px-3 py-2 text-left text-sm font-semibold">
            <span className="sr-only">Ace says: </span>
            {(stars === 0
              ? [ACE_LINES.notPassed]
              : outro?.length
                ? outro
                : [ACE_LINES.results[stars as 1 | 2 | 3]]
            ).map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>
        </div>
      </section>

      {/* Luck vs skill, side by side: the honest part, made bigger. No chips: skill only. */}
      <section
        className={`grid gap-3 ${chips ? 'sm:grid-cols-2' : ''}`}
        aria-label={chips ? 'Luck versus skill' : 'Skill'}
      >
        {chips && (
          <div className="card flex flex-col gap-2 !p-5" data-testid="luck-card">
            <span className="flex items-center gap-2 font-display text-lg font-semibold">
              <span className="rounded-xl bg-pop2/20 p-1.5 text-pop2">
                <IconDice />
              </span>
              Luck
            </span>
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
            <p className="mt-auto text-xs font-semibold uppercase tracking-wider text-muted">
              Doesn’t affect stars
            </p>
          </div>
        )}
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

      {stars === 0 && total > 0 && (
        <section className="card space-y-3" aria-labelledby="results-review" data-testid="results-review">
          <h3 id="results-review" className="font-display text-lg font-semibold">
            What to review
          </h3>
          <p className="text-sm">
            <strong className="num">
              {right} of {total}
            </strong>{' '}
            decision{total === 1 ? '' : 's'} right.
            {belowFloor &&
              ` ★ needs at least ${Math.round(PASS_ACCURACY * 100)}% right: ${Math.ceil(total * PASS_ACCURACY - 1e-9)} of ${total}.`}
          </p>
          {missed.length > 0 && (
            <ul className="space-y-2 text-sm" aria-label="Missed decisions">
              {missed.slice(0, MAX_MISSES).map((m, i) => (
                <li key={i} className="rounded-2xl border border-border bg-surface2 px-3 py-2">
                  {m.what && <p className="font-semibold">{m.what}</p>}
                  {m.chose !== undefined && (
                    <p>
                      <span className="text-muted">You chose:</span> {m.chose}
                    </p>
                  )}
                  <p>
                    <span className="text-muted">Best choice:</span> <strong>{m.best}</strong>
                  </p>
                </li>
              ))}
              {missed.length > MAX_MISSES && (
                <li className="text-muted">…and {missed.length - MAX_MISSES} more.</li>
              )}
            </ul>
          )}
        </section>
      )}

      {children}

      <div className="flex flex-wrap gap-3">
        <button type="button" className={stars > 0 ? 'btn-secondary' : 'btn-primary'} onClick={onRetry}>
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
