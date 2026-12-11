import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatChips } from '../../core/format';
import { mulberry32, randomSeed } from '../../core/rng';
import { Loading, NumberField } from '../../components/ui';
import { announce } from '../../store/announce';
import { useApp, type LevelProgress, type Stars } from '../../store/appStore';
import { useReducedMotion } from '../../store/hooks';
import { DrillPlayer } from '../trainer/DrillPlayer';
import { DRILL_POOLS } from '../trainer/pools';
import {
  isDecisionCorrect,
  type DecisionLog,
  type DrillContext,
  type DrillPool,
  type DrillSpot,
} from '../trainer/types';
import { renderInline } from '../lessons/Markdown';
import { CoachBubble } from './Coach';
import { AceDialogue } from '../../components/club/Feedback';
import { ResultsPanel, type MissedDecision } from '../../components/club/Results';
import type { WorldId } from '../../design/worlds';
import { describeObjective, gradeSession, oneStarText } from './grading';
import { badgeById, earnedBadges } from './levels';
import { certificateFor } from './certificates';
import { BOSS_PLAYERS, type BossResult } from './players';
import { StepsPlayer } from './StepsPlayer';
import type { GradeResult, LevelDef, SessionLog } from './types';

const HINTS_PER_LEVEL = 3;

export function StarRow({
  stars,
  size = 'text-2xl',
  label,
}: {
  stars: number;
  size?: string;
  label?: string;
}) {
  return (
    <span className={`${size} tracking-wider`} role="img" aria-label={label ?? `${stars} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= stars ? 'text-accent' : 'text-muted/40'} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}

/** The three star requirements in words; ★ always includes the accuracy floor. */
const starTexts = (level: LevelDef): [string, string, string] => [
  oneStarText(level),
  level.starText?.[1] ?? describeObjective(level.objectives.accuracy),
  level.starText?.[2] ?? describeObjective(level.objectives.bonus),
];

/**
 * A missed drill decision in words. The spot is rebuilt from its id with several seeds, and a label
 * is used only when every rebuild agrees: some pools shuffle their options under positional keys,
 * so a key alone can't always name what was on screen. Then only the best answer (the same in
 * every rebuild) is named.
 */
function drillMiss(pool: DrillPool, d: DecisionLog, context: DrillContext): MissedDecision {
  const builds = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => pool.fromId!(d.spot, mulberry32(seed), context));
  const what = pool.label?.(d.spot) ?? builds[0].prompt;
  if (!builds[0].options) return { what, chose: d.choice, best: d.bestChoice };
  const agreed = (key: (b: DrillSpot) => string) => {
    const labels = new Set(builds.map((b) => b.options?.find((o) => o.key === key(b))?.label));
    labels.delete(undefined);
    return labels.size === 1 ? [...labels][0] : undefined;
  };
  return {
    what,
    chose: agreed(() => d.choice),
    best: agreed(() => d.bestChoice) ?? agreed((b) => b.best) ?? d.bestChoice,
  };
}

/**
 * The missed decisions of a run in words. Step levels log option labels and are matched to their
 * prompt by spot; drill spots are rebuilt from their id (drillMiss). Anything else (table levels,
 * generated drill spots) keeps the logged strings.
 */
function missedDecisions(level: LevelDef, decisions: DecisionLog[], context: DrillContext): MissedDecision[] {
  const prompts = new Map<string, string>();
  level.setup.steps?.forEach((s, i) => {
    if (s.kind === 'question') prompts.set(s.spot ?? `${level.id}-q${i}`, s.q.prompt);
    else if (s.kind === 'choice') prompts.set(s.spot, s.prompt);
  });
  const pool = level.setup.spotFilter ? DRILL_POOLS[level.setup.spotFilter.pool] : undefined;
  return decisions
    .filter((d) => !isDecisionCorrect(d))
    .map((d) => {
      if (pool?.fromId) {
        try {
          return drillMiss(pool, d, context);
        } catch {
          // Not rebuildable from its id: fall through to the logged strings.
        }
      }
      const prompt = prompts.get(d.spot);
      return { what: prompt ? renderInline(prompt) : undefined, chose: d.choice, best: d.bestChoice };
    });
}

export function StarRequirements({ level }: { level: LevelDef }) {
  const text = starTexts(level);
  return (
    <ul className="space-y-1 text-sm">
      {text.map((t, i) => (
        <li key={i} className="flex gap-2">
          <StarRow stars={i + 1} size="text-sm" label={`${i + 1} star${i ? 's' : ''}`} />
          <span>{i === 0 ? t : i === 1 ? `★ plus: ${t}` : `★★ plus: ${t}`}</span>
        </li>
      ))}
      <li className="text-xs text-muted">
        Stars are graded on decisions, never on chips won. Using a hint caps the run at ★★.
      </li>
    </ul>
  );
}

type Phase = 'intro' | 'budget' | 'play' | 'results';

export function LevelRunner({
  level,
  practiceOnly,
  nextHref,
}: {
  level: LevelDef;
  practiceOnly?: boolean;
  nextHref?: string;
}) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [attempt, setAttempt] = useState(0);
  const [seed, setSeed] = useState(() => level.setup.seed ?? randomSeed());
  const decisions = useRef<DecisionLog[]>([]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [lossLimit, setLossLimit] = useState(level.setup.bankroll?.lossLimit ?? 0);
  const [result, setResult] = useState<{
    grade: GradeResult;
    log: SessionLog;
    newBest: boolean;
    newBadges: string[];
  } | null>(null);
  const prev = useApp((s) => s.progress.campaign.levels[level.id]);
  const updateProgress = useApp((s) => s.updateProgress);
  const reduced = useReducedMotion();
  const sound = useApp((s) => s.settings.sound);
  const BossPlayer = BOSS_PLAYERS[level.setup.game];
  const drillContext = useMemo(() => ({ rules: level.setup.rules ?? {} }), [level]);

  const start = () => {
    decisions.current = [];
    setHintsUsed(0);
    setResult(null);
    if (attempt > 0 && level.setup.seed === undefined) setSeed(randomSeed());
    setAttempt((a) => a + 1);
    setPhase(level.setup.bankroll ? 'budget' : 'play');
  };

  const onDecision = useCallback((d: DecisionLog) => {
    decisions.current.push(d);
  }, []);
  const hints = { remaining: HINTS_PER_LEVEL - hintsUsed, onUse: () => setHintsUsed((h) => h + 1) };

  const finish = useCallback(
    (extra: Partial<SessionLog> & { roundsCompleted: number }) => {
      const log: SessionLog = {
        levelId: level.id,
        decisions: decisions.current.slice(),
        hintsUsed,
        roundsPlanned: level.setup.rounds,
        timerSec: level.setup.timerSec,
        ...extra,
      };
      const grade = gradeSession(level, log);
      let newBest = false;
      let newBadges: string[] = [];
      if (!practiceOnly) {
        updateProgress((p) => {
          const old = p.campaign.levels[level.id];
          const stars = Math.max(old?.stars ?? 0, grade.stars) as Stars;
          newBest = grade.stars > (old?.stars ?? 0);
          const entry: LevelProgress = {
            stars,
            bestAccuracy: Math.max(old?.bestAccuracy ?? 0, grade.accuracy),
            completions: (old?.completions ?? 0) + (grade.stars >= 1 ? 1 : 0),
            lastPlayed: Date.now(),
          };
          const next = {
            ...p,
            campaign: { ...p.campaign, levels: { ...p.campaign.levels, [level.id]: entry } },
          };
          const badges = earnedBadges(next);
          newBadges = badges.filter((b) => !p.campaign.badges.includes(b));
          return {
            ...next,
            campaign: { ...next.campaign, badges: Array.from(new Set([...p.campaign.badges, ...badges])) },
          };
        });
      }
      setResult({ grade, log, newBest, newBadges });
      setPhase('results');
      announce(
        `${grade.stars > 0 ? 'Level complete' : 'Not passed yet'}. ${grade.stars} of 3 stars. Decision quality ${Math.round(grade.accuracy * 100)} percent.`,
      );
    },
    [level, hintsUsed, practiceOnly, updateProgress],
  );

  if (phase === 'intro') {
    return (
      <div className="mx-auto max-w-2xl space-y-5" data-world={level.world}>
        <AceDialogue lines={level.coach.intro} world={level.world as WorldId} reducedMotion={reduced} />
        <div className="card space-y-3">
          <h2 className="text-xl font-bold">How to earn stars</h2>
          <StarRequirements level={level} />
          {prev && (
            <p className="text-sm text-muted">
              Your best: <StarRow stars={prev.stars} size="text-base" /> · best accuracy{' '}
              {Math.round(prev.bestAccuracy * 100)}%
            </p>
          )}
        </div>
        <button type="button" className="btn-primary px-8 py-3 text-lg" onClick={start} autoFocus>
          {prev ? 'Play again' : 'Start level'}
        </button>
      </div>
    );
  }

  if (phase === 'budget' && level.setup.bankroll) {
    const b = level.setup.bankroll;
    return (
      <div className="mx-auto max-w-xl space-y-5">
        <CoachBubble
          lines={[
            'Before you sit down: decide how much you can lose tonight, and promise to walk away when you hit it.',
            '★★★ requires keeping that promise.',
          ]}
        />
        <div className="card space-y-3">
          <p>
            Budget for this table: <strong className="num">{formatChips(b.start)}</strong> chips
          </p>
          <NumberField
            label="My loss limit (chips)"
            value={lossLimit}
            min={Math.round(b.start * 0.1)}
            max={b.start}
            step={10}
            onChange={(v) => setLossLimit(Math.round(v))}
          />
          <p className="text-xs text-muted">
            If you lose this much, you'll be asked whether to leave. Leaving keeps your ★★★ chance; it never
            costs you the level.
          </p>
          <button type="button" className="btn-primary" onClick={() => setPhase('play')} autoFocus>
            Sit down at the table
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'play') {
    const pool = level.setup.spotFilter ? DRILL_POOLS[level.setup.spotFilter.pool] : undefined;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">
            {level.type === 'boss' ? 'Boss level' : level.type[0].toUpperCase() + level.type.slice(1)}
          </p>
          <button type="button" className="btn-ghost text-sm" onClick={() => setPhase('intro')}>
            Quit level
          </button>
        </div>
        <Suspense fallback={<Loading />}>
          {level.setup.steps ? (
            <StepsPlayer
              key={attempt}
              level={level}
              onDecision={onDecision}
              onFinish={(n) => finish({ roundsCompleted: n })}
            />
          ) : pool ? (
            <DrillPlayer
              key={attempt}
              pool={pool}
              seed={seed}
              rounds={level.setup.rounds ?? 10}
              filter={level.setup.spotFilter?.filter}
              ids={level.setup.spotFilter?.ids}
              timerSec={level.setup.timerSec}
              hints={hints}
              mistakeNote={level.coach.onMistake}
              context={drillContext}
              onDecision={onDecision}
              onFinish={() => finish({ roundsCompleted: decisions.current.length })}
            />
          ) : BossPlayer ? (
            <BossPlayer
              key={attempt}
              level={level}
              seed={seed}
              bankroll={level.setup.bankroll ? { start: level.setup.bankroll.start, lossLimit } : undefined}
              hints={hints}
              onDecision={onDecision}
              onFinish={(r: BossResult) => finish(r)}
            />
          ) : (
            <p className="text-muted">This level type isn't available yet.</p>
          )}
        </Suspense>
      </div>
    );
  }

  // results
  const g = result!.grade;
  const texts = starTexts(level);
  const cert = certificateFor(level.id);
  return (
    <ResultsPanel
      level={level}
      grade={g}
      log={result!.log}
      newBest={result!.newBest && !practiceOnly}
      nextHref={nextHref}
      outro={level.coach.outro}
      sound={sound}
      reducedMotion={reduced}
      onRetry={start}
      misses={g.stars === 0 ? missedDecisions(level, result!.log.decisions, drillContext) : undefined}
    >
      <div className="card">
        <ul className="space-y-1.5 text-sm">
          {(['complete', 'accuracy', 'bonus'] as const).map((k, i) => (
            <li key={k} className="flex gap-2">
              <span aria-hidden="true" className={`font-bold ${g.checks[k] ? 'text-best' : 'text-mistake'}`}>
                {g.checks[k] ? '✓' : '✗'}
              </span>
              <span>
                <span className="sr-only">{g.checks[k] ? 'Passed: ' : 'Not passed: '}</span>
                <span className="text-accent">{'★'.repeat(i + 1)}</span> {texts[i]}
              </span>
            </li>
          ))}
          {g.cappedByHints && <li className="text-mistake">A hint was used, so this run is capped at ★★.</li>}
        </ul>
      </div>

      {result!.newBadges.map((b) => (
        <div key={b} className="card gold-foil text-center font-display text-lg font-semibold" role="status">
          🏅 Badge earned: <strong>{badgeById(b)?.name ?? b}</strong>
        </div>
      ))}

      {cert && g.stars > 0 && (
        <Link to={cert.path} className="btn-primary">
          🎓 View your {cert.level === 'cn-03' ? 'Advanced certificate' : 'certificate'}
        </Link>
      )}
    </ResultsPanel>
  );
}
