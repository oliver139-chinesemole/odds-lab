import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatChips } from '../../core/format';
import { randomSeed } from '../../core/rng';
import { Loading, NumberField } from '../../components/ui';
import { announce } from '../../store/announce';
import { useApp, type LevelProgress, type Stars } from '../../store/appStore';
import { useReducedMotion } from '../../store/hooks';
import { DrillPlayer } from '../trainer/DrillPlayer';
import { DRILL_POOLS } from '../trainer/pools';
import type { DecisionLog } from '../trainer/types';
import { CoachBubble } from './Coach';
import { describeObjective, gradeSession } from './grading';
import { earnedBadges, getWorld } from './levels';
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

export function StarRequirements({ level }: { level: LevelDef }) {
  const text = level.starText ?? [
    describeObjective(level.objectives.complete),
    describeObjective(level.objectives.accuracy),
    describeObjective(level.objectives.bonus),
  ];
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
  const world = getWorld(level.world);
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
        `Level finished. ${grade.stars} of 3 stars. Decision quality ${Math.round(grade.accuracy * 100)} percent.`,
      );
    },
    [level, hintsUsed, practiceOnly, updateProgress],
  );

  if (phase === 'intro') {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <CoachBubble lines={level.coach.intro} />
        <div className="card space-y-3">
          <h2 className="text-lg font-bold">How to earn stars</h2>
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
  const log = result!.log;
  const chips = log.chips;
  const luck = chips ? chips.end - chips.start - chips.expected : 0;
  return (
    <div className="mx-auto max-w-2xl space-y-5" data-testid="level-results">
      <div className="card text-center">
        <p className="chip-label">{g.stars > 0 ? 'Level complete' : 'Not quite: try again'}</p>
        <div className={`mt-2 ${reduced ? '' : 'deal-in'}`}>
          <StarRow stars={g.stars} size="text-5xl" />
        </div>
        {result!.newBest && !practiceOnly && (
          <p className="mt-1 text-sm font-semibold text-accent">New best!</p>
        )}
        <p className="num mt-4 text-lg" data-testid="result-line">
          {chips && (
            <>
              Result: {chips.end - chips.start >= 0 ? '+' : '−'}
              {formatChips(Math.abs(chips.end - chips.start))} chips{' '}
              <span className="text-muted">
                ({Math.abs(luck) < 0.5 ? 'about as expected' : luck < 0 ? 'bad luck' : 'good luck'})
              </span>{' '}
              ·{' '}
            </>
          )}
          Decision quality: <strong>{Math.round(g.accuracy * 100)}%</strong>
        </p>
        {chips && (
          <p className="text-sm text-muted">
            Expected result for your bets: {chips.expected >= 0 ? '+' : '−'}
            {Math.abs(chips.expected).toFixed(1)} chips. The difference is luck; stars only count decisions.
          </p>
        )}
        {g.mistakeCost > 0 && (
          <p className="text-sm text-muted">Mistake cost: {g.mistakeCost.toFixed(2)} units of EV.</p>
        )}
      </div>

      <div className="card">
        <ul className="space-y-1 text-sm">
          {(
            [
              ['complete', level.starText?.[0] ?? describeObjective(level.objectives.complete)],
              ['accuracy', level.starText?.[1] ?? describeObjective(level.objectives.accuracy)],
              ['bonus', level.starText?.[2] ?? describeObjective(level.objectives.bonus)],
            ] as const
          ).map(([k, text], i) => (
            <li key={k} className="flex gap-2">
              <span aria-hidden="true" className={g.checks[k] ? 'text-best' : 'text-mistake'}>
                {g.checks[k] ? '✓' : '✗'}
              </span>
              <span>
                <span className="sr-only">{g.checks[k] ? 'Passed: ' : 'Not passed: '}</span>
                {'★'.repeat(i + 1)} {text}
              </span>
            </li>
          ))}
          {g.cappedByHints && <li className="text-mistake">A hint was used, so this run is capped at ★★.</li>}
        </ul>
      </div>

      {result!.newBadges.map((b) => (
        <div key={b} className="rounded-xl border-2 border-accent bg-surface p-4 text-center" role="status">
          🏅 Badge earned: <strong>{world?.badge.id === b ? world.badge.name : b}</strong>
        </div>
      ))}

      <CoachBubble lines={level.coach.outro} mood={g.stars >= 2 ? 'proud' : 'thinking'} />

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={start}>
          Retry
        </button>
        {nextHref && g.stars > 0 && (
          <Link to={nextHref} className="btn-primary">
            Next level →
          </Link>
        )}
        <Link to={`/campaign/${level.world}`} className="btn-ghost">
          World map
        </Link>
        {level.setup.game === 'casino-night' && g.stars > 0 && (
          <Link to="/certificate" className="btn-primary">
            🎓 View your certificate
          </Link>
        )}
      </div>
    </div>
  );
}
