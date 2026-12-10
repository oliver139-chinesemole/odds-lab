import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatInt, formatPercent } from '../../core/format';
import { randomSeed } from '../../core/rng';
import { proportion } from '../../core/simulate';
import { MathPanel } from '../../components/MathPanel';
import { ProbabilityBar } from '../../components/ProbabilityBar';
import { Callout, ProgressBar, Section, Segmented, StatCard } from '../../components/ui';
import { LessonPage } from '../../features/lessons/LessonPage';
import { DrillPlayer } from '../../features/trainer/DrillPlayer';
import { useApp } from '../../store/appStore';
import { useTask } from '../../workers/runTask';
import { BaccaratTable } from './components/BaccaratTable';
import { BACCARAT_LEARN, BACCARAT_STRATEGY, OUTCOME_DERIVATION, PAIR_DERIVATION } from './content';
import { baccaratBankerPool, baccaratPlayerPool, baccaratScorePool, baccaratTableauPool } from './drills';
import { enumerateBaccarat } from './probability';
import { STARTING_CHIPS } from '../../config';

export function LearnTab() {
  return <LessonPage lessons={BACCARAT_LEARN} />;
}

export function StrategyTab() {
  return <LessonPage lessons={BACCARAT_STRATEGY} />;
}

export function OddsTab() {
  const [decks, setDecks] = useState<1 | 6 | 8>(8);
  const ex = enumerateBaccarat(decks);
  const sim = useTask('sim');
  const r = sim.result;
  return (
    <div className="space-y-6">
      <Section
        id="bac-outcomes"
        title="Who wins a hand?"
        aside={
          <Segmented
            label="Decks in the shoe"
            value={decks}
            onChange={setDecks}
            options={[
              { value: 1, label: '1 deck' },
              { value: 6, label: '6 decks' },
              { value: 8, label: '8 decks' },
            ]}
          />
        }
      >
        <p className="mb-2 text-sm text-muted">
          Exact: every possible order of cards from a full {decks}-deck shoe, played through the drawing
          rules.
        </p>
        <ProbabilityBar label="Banker wins" p={ex.probs.banker} tone="best" />
        <ProbabilityBar label="Player wins" p={ex.probs.player} />
        <ProbabilityBar label="Tie" p={ex.probs.tie} tone="mistake" />
        <MathPanel derivation={OUTCOME_DERIVATION} />
      </Section>

      <Section id="bac-edges" title="House edge of each bet">
        <div className="grid gap-2 sm:grid-cols-3">
          <StatCard
            label="Banker (5% commission)"
            value={formatPercent(ex.houseEdge.banker, 4)}
            tone="best"
          />
          <StatCard label="Player" value={formatPercent(ex.houseEdge.player, 4)} />
          <StatCard label="Tie (pays 8:1)" value={formatPercent(ex.houseEdge.tie, 4)} tone="mistake" />
        </div>
        <div className="mt-4">
          <ProbabilityBar
            label="Player Pair or Banker Pair (first two cards share a rank)"
            p={Number(ex.pairProb.numerator) / Number(ex.pairProb.denominator)}
            detail={`Pays 11:1 · house edge ${formatPercent(ex.houseEdge.playerPair)}`}
            derivation={decks === 8 ? PAIR_DERIVATION : undefined}
          />
        </div>
        <p className="mt-3 text-sm">
          <Link to="/bankroll?game=baccarat" className="text-best underline">
            See what these edges mean over an evening →
          </Link>
        </p>
      </Section>

      <Section id="bac-sim" title="Check it with a simulation">
        <p className="text-sm text-muted">
          Deal 1,000,000 hands from a continuously reshuffled {decks}-deck shoe and compare with the exact
          numbers.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-primary"
            disabled={sim.status === 'running'}
            onClick={() =>
              sim.run({ trialId: 'baccarat', trialParams: { decks }, n: 1_000_000, seed: randomSeed() })
            }
          >
            Deal 1,000,000 hands
          </button>
          {sim.status === 'running' && (
            <button type="button" className="btn-ghost" onClick={sim.cancel}>
              Cancel
            </button>
          )}
        </div>
        {sim.status === 'running' && (
          <div className="mt-3">
            <ProgressBar value={sim.progress} label="Simulation progress" />
          </div>
        )}
        {r && (
          <div className="mt-3">
            {(['banker', 'player', 'tie'] as const).map((k) => {
              const ci = proportion(r, k);
              const inside = ci.low <= ex.probs[k] && ex.probs[k] <= ci.high;
              return (
                <ProbabilityBar
                  key={k}
                  label={`${k[0].toUpperCase()}${k.slice(1)} (simulated)`}
                  p={ci.estimate}
                  ci={ci}
                  detail={`Exact ${formatPercent(ex.probs[k], 4)} · ${inside ? 'inside' : 'outside'} the 95% interval`}
                />
              );
            })}
            <p className="text-xs text-muted">
              {formatInt(r.n)} hands in {(r.ms / 1000).toFixed(2)} s. About 1 time in 20, an exact value lands
              just outside a 95% interval by chance.
            </p>
          </div>
        )}
      </Section>
    </div>
  );
}

const POOLS = {
  tableau: baccaratTableauPool,
  player: baccaratPlayerPool,
  banker: baccaratBankerPool,
  score: baccaratScorePool,
};

export function TrainTab() {
  const [mode, setMode] = useState<keyof typeof POOLS>('tableau');
  const [seed] = useState(randomSeed);
  return (
    <div className="space-y-4">
      <Segmented
        label="Drill"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'tableau', label: 'All drawing rules' },
          { value: 'player', label: 'Player rule' },
          { value: 'banker', label: 'Banker tableau' },
          { value: 'score', label: 'Count the hand' },
        ]}
      />
      <p className="text-sm text-muted">
        Spots you miss come back more often. Use the keys shown on the buttons.
      </p>
      <DrillPlayer key={mode} pool={POOLS[mode]} seed={seed} />
    </div>
  );
}

export function PlayTab() {
  const [session, setSession] = useState(() => randomSeed());
  const [summary, setSummary] = useState<null | {
    hands: number;
    net: number;
    expected: number;
    accuracy: number;
    mistakeCost: number;
  }>(null);
  const lifetime = useApp((s) => s.progress.practice.baccarat);
  return (
    <div className="space-y-4">
      <Callout title="Fake chips, real math">
        You start with {formatInt(STARTING_CHIPS)} practice chips (no value, can't be bought). Each bet is
        graded against Banker, the lowest-edge bet. Turn the overlay off in the campaign's boss table.
      </Callout>
      {summary ? (
        <Section title="Session summary">
          <div className="grid gap-2 sm:grid-cols-4">
            <StatCard label="Hands played" value={summary.hands} />
            <StatCard label="Decision accuracy" value={`${Math.round(summary.accuracy * 100)}%`} />
            <StatCard
              label="Actual result"
              value={summary.net.toFixed(0)}
              tone={summary.net >= 0 ? 'best' : 'mistake'}
            />
            <StatCard
              label="Expected result"
              value={summary.expected.toFixed(1)}
              sub={`Mistake cost ${summary.mistakeCost.toFixed(2)} units`}
            />
          </div>
          <p className="mt-3 text-sm text-muted">
            The gap between actual and expected is luck. The expected result is what these bets cost on
            average.
          </p>
          <button
            type="button"
            className="btn-primary mt-3"
            onClick={() => {
              setSummary(null);
              setSession(randomSeed());
            }}
          >
            New session
          </button>
        </Section>
      ) : (
        <BaccaratTable
          key={session}
          seed={session}
          start={STARTING_CHIPS}
          recordPractice
          onFinish={(s) =>
            setSummary({
              hands: s.roundsCompleted,
              net: s.end - s.start,
              expected: s.expected,
              accuracy: s.decisions.length
                ? s.decisions.filter((d) => d.correct).length / s.decisions.length
                : 0,
              mistakeCost: s.decisions.reduce((a, d) => a + d.evLoss, 0),
            })
          }
        />
      )}
      {lifetime && lifetime.hands > 0 && (
        <p className="text-xs text-muted">
          All-time practice: {formatInt(lifetime.hands)} hands · result {lifetime.net.toFixed(0)} vs expected{' '}
          {lifetime.expected.toFixed(1)} chips.
        </p>
      )}
    </div>
  );
}
