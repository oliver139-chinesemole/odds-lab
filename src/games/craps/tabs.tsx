import { useState } from 'react';
import { Link } from 'react-router-dom';
import { STARTING_CHIPS } from '../../config';
import { fracToNumber, fracToString } from '../../core/combinatorics';
import { randomSeed } from '../../core/rng';
import { ProbabilityBar } from '../../components/ProbabilityBar';
import { Callout, Section, StatCard } from '../../components/ui';
import { LessonPage } from '../../features/lessons/LessonPage';
import { DrillPlayer } from '../../features/trainer/DrillPlayer';
import { DiceGridDemo } from '../../features/lessons/demos/BasicsDemos';
import { BetsDemo } from './components/CrapsDemos';
import { CrapsTable, type CrapsSummary } from './components/CrapsTable';
import { CRAPS_LEARN, CRAPS_STRATEGY } from './content';
import { crapsPool } from './drills';
import { pPointBefore7, pSum, POINTS } from './engine';

export function LearnTab() {
  return <LessonPage lessons={CRAPS_LEARN} />;
}

export function OddsTab() {
  return (
    <div className="space-y-6">
      <Section title="The 36 rolls">
        <DiceGridDemo />
      </Section>
      <Section title="Each sum">
        {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => (
          <ProbabilityBar
            key={s}
            label={`Sum ${s}`}
            p={fracToNumber(pSum(s))}
            max={6 / 36}
            tone={s === 7 ? 'accent' : 'neutral'}
            detail={`${fracToString(pSum(s))}`}
          />
        ))}
      </Section>
      <Section title="Making the point before a 7">
        {POINTS.map((p) => (
          <ProbabilityBar
            key={p}
            label={`Point ${p}`}
            p={fracToNumber(pPointBefore7(p))}
            detail={`ways(${p}) ÷ (ways(${p}) + 6) = ${fracToString(pPointBefore7(p))}`}
          />
        ))}
      </Section>
      <Section title="House edge of every bet">
        <BetsDemo />
        <p className="mt-3 text-sm">
          <Link to="/bankroll?game=craps" className="text-best underline">
            See it over an evening →
          </Link>
        </p>
      </Section>
    </div>
  );
}

export function StrategyTab() {
  return <LessonPage lessons={CRAPS_STRATEGY} />;
}

export function TrainTab() {
  const [seed] = useState(randomSeed);
  return <DrillPlayer pool={crapsPool} seed={seed} />;
}

export function PlayTab() {
  const [session, setSession] = useState(randomSeed);
  const [summary, setSummary] = useState<CrapsSummary | null>(null);
  return (
    <div className="space-y-4">
      <Callout title="Fake chips, real math">
        Each bet is graded by its house edge: pass, don’t pass, odds and place 6/8 are the sound bets; the
        center of the table is where the casino earns most.
      </Callout>
      {summary ? (
        <Section title="Session summary">
          <div className="grid gap-2 sm:grid-cols-3">
            <StatCard label="Rolls" value={summary.rolls} />
            <StatCard
              label="Actual result"
              value={summary.end - summary.start}
              tone={summary.end >= summary.start ? 'best' : 'mistake'}
            />
            <StatCard label="Expected result" value={summary.expected.toFixed(1)} />
          </div>
          <button
            type="button"
            className="btn-primary mt-3"
            onClick={() => (setSummary(null), setSession(randomSeed()))}
          >
            New session
          </button>
        </Section>
      ) : (
        <CrapsTable
          key={session}
          seed={session}
          start={STARTING_CHIPS}
          recordPractice
          onFinish={setSummary}
        />
      )}
    </div>
  );
}
