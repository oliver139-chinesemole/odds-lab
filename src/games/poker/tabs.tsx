import { useState } from 'react';
import { fracToNumber, fracToString } from '../../core/combinatorics';
import { randomSeed } from '../../core/rng';
import { ProbabilityBar } from '../../components/ProbabilityBar';
import { Callout, Section, Segmented, StatCard } from '../../components/ui';
import { LessonPage } from '../../features/lessons/LessonPage';
import { DrillPlayer } from '../../features/trainer/DrillPlayer';
import { EquityCalculator, OutsCalculator, StartingHandsGrid } from './components/OddsTools';
import { PokerTable, type PokerSummary } from './components/PokerTable';
import { POKER_LEARN, POKER_STRATEGY } from './content';
import { callFoldPool, equityPool, outsPool, showdownPool } from './drills';
import { PREFLOP_FACTS } from './probability';

export function LearnTab() {
  return <LessonPage lessons={POKER_LEARN} />;
}

export function OddsTab() {
  return (
    <div className="space-y-6">
      <Section id="pk-preflop" title="Starting-hand probabilities">
        {PREFLOP_FACTS.map((f) => (
          <ProbabilityBar
            key={f.label}
            label={f.label}
            p={fracToNumber(f.frac)}
            detail={`Exact: ${fracToString(f.frac)}`}
            derivation={f.derivation}
          />
        ))}
      </Section>
      <Section id="pk-grid" title="All 169 starting hands: equity against random opponents">
        <StartingHandsGrid />
      </Section>
      <Section id="pk-outs" title="Outs calculator">
        <OutsCalculator />
      </Section>
      <Section id="pk-equity" title="Equity calculator">
        <EquityCalculator />
      </Section>
    </div>
  );
}

export function StrategyTab() {
  return <LessonPage lessons={POKER_STRATEGY} />;
}

const POOLS = { showdown: showdownPool, outs: outsPool, callfold: callFoldPool, equity: equityPool };

export function TrainTab() {
  const [mode, setMode] = useState<keyof typeof POOLS>('showdown');
  const [seed] = useState(randomSeed);
  return (
    <div className="space-y-4">
      <Segmented
        label="Drill"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'showdown', label: 'Which hand wins?' },
          { value: 'outs', label: 'Count the outs' },
          { value: 'callfold', label: 'Call or fold?' },
          { value: 'equity', label: 'Estimate equity' },
        ]}
      />
      <DrillPlayer key={mode} pool={POOLS[mode]} seed={seed} />
    </div>
  );
}

export function PlayTab() {
  const [players, setPlayers] = useState<2 | 6>(6);
  const [overlay, setOverlay] = useState(true);
  const [session, setSession] = useState(randomSeed);
  const [summary, setSummary] = useState<PokerSummary | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4">
        <Segmented
          label="Table"
          value={players}
          onChange={(v) => (setPlayers(v), setSession(randomSeed()), setSummary(null))}
          options={[
            { value: 2, label: 'Heads-up' },
            { value: 6, label: '6-max' },
          ]}
        />
        <Segmented
          label="Odds overlay"
          value={overlay ? 'on' : 'off'}
          onChange={(v) => setOverlay(v === 'on')}
          options={[
            { value: 'on', label: 'On' },
            { value: 'off', label: 'Off' },
          ]}
        />
      </div>
      <Callout title="Play against simple bots">
        Opponents follow visible, rule-based styles. They are believable, not strong. Preflop decisions are
        graded against simplified opening ranges, and every call or fold against a bet is graded by pot odds.
      </Callout>
      {summary ? (
        <Section title="Session summary">
          <div className="grid gap-2 sm:grid-cols-3">
            <StatCard label="Hands" value={summary.hands} />
            <StatCard
              label="Result"
              value={summary.end - summary.start}
              tone={summary.end >= summary.start ? 'best' : 'mistake'}
            />
            <StatCard
              label="Graded decisions correct"
              value={
                summary.decisions.length
                  ? `${Math.round((summary.decisions.filter((d) => d.correct).length / summary.decisions.length) * 100)}%`
                  : '—'
              }
            />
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
        <PokerTable
          key={`${session}-${players}`}
          seed={session}
          players={players}
          overlay={overlay}
          recordPractice
          rebuy
          onFinish={setSummary}
        />
      )}
    </div>
  );
}
