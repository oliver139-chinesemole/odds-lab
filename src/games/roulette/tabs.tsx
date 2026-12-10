import { useState } from 'react';
import { Link } from 'react-router-dom';
import { STARTING_CHIPS } from '../../config';
import { randomSeed } from '../../core/rng';
import { Callout, Section, Segmented, StatCard } from '../../components/ui';
import { LessonPage } from '../../features/lessons/LessonPage';
import { DrillPlayer } from '../../features/trainer/DrillPlayer';
import { BetsTableDemo } from './components/RouletteDemos';
import { RouletteTable, type RouletteSummary } from './components/RouletteTable';
import { ROULETTE_LEARN, ROULETTE_STRATEGY } from './content';
import { roulettePool } from './drills';
import type { WheelType } from './wheel';

export function LearnTab() {
  return <LessonPage lessons={ROULETTE_LEARN} />;
}

export function OddsTab() {
  return (
    <div className="space-y-6">
      <Section title="Every bet, both wheels">
        <BetsTableDemo />
        <p className="mt-3 text-sm">
          <Link to="/bankroll?game=roulette" className="text-best underline">
            See what 2.70% vs 5.26% means over an evening →
          </Link>
        </p>
      </Section>
    </div>
  );
}

export function StrategyTab() {
  return <LessonPage lessons={ROULETTE_STRATEGY} />;
}

export function TrainTab() {
  const [seed] = useState(randomSeed);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Payouts, chances and house edges. Answers are computed from the wheel.
      </p>
      <DrillPlayer pool={roulettePool} seed={seed} />
    </div>
  );
}

export function PlayTab() {
  const [wheel, setWheel] = useState<WheelType>('european');
  const [session, setSession] = useState(randomSeed);
  const [summary, setSummary] = useState<RouletteSummary | null>(null);
  return (
    <div className="space-y-4">
      <Segmented
        label="Wheel"
        value={wheel}
        onChange={(v) => (setWheel(v), setSession(randomSeed()), setSummary(null))}
        options={[
          { value: 'european', label: 'European (2.70%)' },
          { value: 'american', label: 'American (5.26%)' },
        ]}
      />
      <Callout title="Fake chips, real math">
        Every bet on a wheel has the same house edge, except the American five-number bet. Each spin shows
        what your bets were expected to lose.
      </Callout>
      {summary ? (
        <Section title="Session summary">
          <div className="grid gap-2 sm:grid-cols-3">
            <StatCard label="Spins" value={summary.spins} />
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
        <RouletteTable
          key={`${session}-${wheel}`}
          seed={session}
          wheel={wheel}
          start={STARTING_CHIPS}
          recordPractice
          onFinish={setSummary}
        />
      )}
    </div>
  );
}
