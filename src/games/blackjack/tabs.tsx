import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { STARTING_CHIPS } from '../../config';
import { fracToNumber, fracToString } from '../../core/combinatorics';
import { formatInt, formatPercent, formatSigned } from '../../core/format';
import { randomSeed } from '../../core/rng';
import { meanValue } from '../../core/simulate';
import { MathPanel } from '../../components/MathPanel';
import { ProbabilityBar } from '../../components/ProbabilityBar';
import {
  Callout,
  NumberField,
  ProgressBar,
  Section,
  Segmented,
  Select,
  StatCard,
  Toggle,
} from '../../components/ui';
import { LessonPage } from '../../features/lessons/LessonPage';
import { weakSpots } from '../../features/trainer/adaptive';
import { DrillPlayer } from '../../features/trainer/DrillPlayer';
import { useApp } from '../../store/appStore';
import { useTask } from '../../workers/runTask';
import { BlackjackTable } from './components/BlackjackTable';
import { StrategyChart } from './components/StrategyChart';
import { BJ_LEARN, BJ_STRATEGY, DEALER_DERIVATION, NATURAL_DERIVATION } from './content';
import { blackjackPool } from './drills';
import { bustIfHit, dealerTable, DEALER_LABELS, DBUST, naturalFraction, sixFiveCost } from './probability';
import { describeRules, type RuleConfig } from './rules';
import { useStrategy } from './strategyClient';
import { useHeatScale } from '../../components/colorScale';

const UPS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1];
const upName = (v: number) => (v === 1 ? 'A' : String(v));

export function LearnTab() {
  return <LessonPage lessons={BJ_LEARN} />;
}

function RulesEditor({ rules, onChange }: { rules: RuleConfig; onChange: (p: Partial<RuleConfig>) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <Select
        label="Decks"
        value={rules.decks}
        onChange={(v) => onChange({ decks: v })}
        options={[1, 2, 6, 8].map((d) => ({ value: d as 1 | 2 | 6 | 8, label: `${d}` }))}
      />
      <Select
        label="Soft 17"
        value={rules.dealerHitsSoft17 ? 'H17' : 'S17'}
        onChange={(v) => onChange({ dealerHitsSoft17: v === 'H17' })}
        options={[
          { value: 'S17', label: 'S17' },
          { value: 'H17', label: 'H17' },
        ]}
      />
      <Select
        label="Blackjack pays"
        value={rules.blackjackPays}
        onChange={(v) => onChange({ blackjackPays: v })}
        options={[
          { value: 1.5 as const, label: '3:2' },
          { value: 1.2 as const, label: '6:5' },
        ]}
      />
      <Select
        label="Double on"
        value={rules.doubleOn}
        onChange={(v) => onChange({ doubleOn: v })}
        options={[
          { value: 'any' as const, label: 'Any 2' },
          { value: '9-11' as const, label: '9–11' },
          { value: '10-11' as const, label: '10–11' },
        ]}
      />
      <Select
        label="DAS"
        value={rules.doubleAfterSplit ? 'yes' : 'no'}
        onChange={(v) => onChange({ doubleAfterSplit: v === 'yes' })}
        options={[
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'No' },
        ]}
      />
      <Select
        label="Late surrender"
        value={rules.lateSurrender ? 'yes' : 'no'}
        onChange={(v) => onChange({ lateSurrender: v === 'yes' })}
        options={[
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'No' },
        ]}
      />
    </div>
  );
}

export function OddsTab() {
  const rules = useApp((s) => s.settings.bjRules);
  const [natDecks, setNatDecks] = useState<1 | 2 | 6 | 8>(6);
  const nat = naturalFraction(natDecks);
  const [dealerDecks, setDealerDecks] = useState<'infinite' | 'rules'>('rules');
  const [h17, setH17] = useState(rules.dealerHitsSoft17);
  const dt = useMemo(
    () => dealerTable(dealerDecks === 'infinite' ? 'infinite' : rules.decks, h17),
    [dealerDecks, rules.decks, h17],
  );
  const heatBust = useHeatScale('best');
  const heatOther = useHeatScale('accent');
  const [bustTotal, setBustTotal] = useState(16);
  const [bustSoft, setBustSoft] = useState(false);
  const [edgeRules, setEdgeRules] = useState<RuleConfig>(rules);
  const edgeTable = useStrategy(edgeRules);
  const sim = useTask('bjEdge');
  const simCI = sim.result ? meanValue(sim.result) : null;
  return (
    <div className="space-y-6">
      <Section
        id="bj-natural"
        title="Chance of a natural blackjack"
        aside={
          <Segmented
            label="Decks"
            value={natDecks}
            onChange={setNatDecks}
            options={[1, 2, 6, 8].map((d) => ({
              value: d as 1 | 2 | 6 | 8,
              label: `${d} deck${d > 1 ? 's' : ''}`,
            }))}
          />
        }
      >
        <ProbabilityBar
          label="Your first two cards are an ace and a ten-value card"
          p={fracToNumber(nat)}
          tone="best"
          detail={`Exact: ${fracToString(nat)}`}
          derivation={NATURAL_DERIVATION(natDecks)}
        />
      </Section>

      <Section
        id="bj-dealer"
        title="How the dealer finishes, by upcard"
        aside={
          <div className="flex flex-wrap gap-3">
            <Segmented
              label="Model"
              value={dealerDecks}
              onChange={setDealerDecks}
              options={[
                { value: 'rules', label: `Exact, ${rules.decks} decks` },
                { value: 'infinite', label: 'Infinite deck' },
              ]}
            />
            <Segmented
              label="Soft 17"
              value={h17 ? 'H17' : 'S17'}
              onChange={(v) => setH17(v === 'H17')}
              options={[
                { value: 'S17', label: 'S17' },
                { value: 'H17', label: 'H17' },
              ]}
            />
          </div>
        }
      >
        <p className="mb-2 text-sm text-muted">
          {dealerDecks === 'infinite'
            ? 'Infinite-deck approximation: every card is 1/13 (tens 4/13).'
            : `Exact recursion over a ${rules.decks}-deck shoe with the upcard removed.`}{' '}
          Not conditioned on the peek, so "Blackjack" is included.
        </p>
        <div className="overflow-x-auto">
          <table className="num w-full min-w-[36rem] border-separate border-spacing-0.5 text-center text-sm">
            <caption className="sr-only">Dealer final total probabilities by upcard</caption>
            <thead>
              <tr>
                <th scope="col" className="text-left text-xs text-muted">
                  Upcard
                </th>
                {DEALER_LABELS.map((l, i) => (
                  <th key={l} scope="col" className={`text-xs ${i === DBUST ? 'text-best' : 'text-muted'}`}>
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {UPS.map((u) => (
                <tr key={u}>
                  <th scope="row" className="text-left font-bold">
                    {upName(u)}
                  </th>
                  {dt[u].map((p, i) => (
                    <td
                      key={i}
                      className={`rounded px-1 py-1.5 ${i === DBUST ? 'font-bold ring-1 ring-best' : ''}`}
                      style={(i === DBUST ? heatBust : heatOther)(Math.min(0.6, p * 1.2))}
                    >
                      {(p * 100).toFixed(1)}%
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <MathPanel derivation={DEALER_DERIVATION} />
      </Section>

      <Section id="bj-bust" title="Bust if you hit">
        <div className="flex flex-wrap items-end gap-4">
          <NumberField
            label="Your total"
            value={bustTotal}
            min={4}
            max={21}
            onChange={(v) => setBustTotal(Math.round(v))}
          />
          <Toggle label="Soft hand" checked={bustSoft} onChange={setBustSoft} />
        </div>
        <ProbabilityBar
          label={`${bustSoft ? 'Soft' : 'Hard'} ${bustTotal}: next card busts you`}
          p={bustIfHit(bustTotal, bustSoft, 'infinite')}
          tone="mistake"
          detail={
            bustSoft
              ? "A soft hand can't bust on one card."
              : `Cards that bust: any worth more than ${21 - bustTotal}. Infinite-deck probabilities (tens are 4/13).`
          }
        />
      </Section>

      <Section id="bj-edge" title="House edge by rule set">
        <RulesEditor rules={edgeRules} onChange={(p) => setEdgeRules((r) => ({ ...r, ...p }))} />
        <p className="mt-2 text-xs text-muted">{describeRules(edgeRules)}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <StatCard
            label="Computed (strategy model)"
            value={edgeTable ? formatPercent(-edgeTable.overallEV, 2) : '…'}
            sub="Sum over every deal of the best play's EV"
          />
          <StatCard
            label="Simulated"
            value={
              simCI ? `${formatPercent(-simCI.estimate, 2)} ± ${formatPercent(simCI.halfWidth, 2)}` : '—'
            }
            sub={sim.result ? `${formatInt(sim.result.n)} hands, 95% CI` : 'Run the simulation'}
          />
          <StatCard
            label="6:5 instead of 3:2 costs"
            value={`+${formatPercent(sixFiveCost(edgeRules.decks), 2)}`}
            sub="Exact: P(natural, dealer has none) × 0.3"
            tone="mistake"
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-primary"
            disabled={sim.status === 'running'}
            onClick={() => sim.run({ rules: edgeRules, n: 1_000_000, seed: randomSeed() })}
          >
            Simulate 1,000,000 hands
          </button>
          {sim.status === 'running' && <ProgressBar value={sim.progress} label="Simulation progress" />}
        </div>
        <Callout tone="warn">
          A "6:5 blackjack" sign means every natural pays 1.2 instead of 1.5. That one rule costs about{' '}
          {formatPercent(sixFiveCost(6), 1)} of everything you bet: several times the whole house edge of a
          good 3:2 game.{' '}
          <Link to="/bankroll?game=blackjack" className="text-best underline">
            See it over an evening →
          </Link>
        </Callout>
      </Section>
    </div>
  );
}

export function StrategyTab() {
  const rules = useApp((s) => s.settings.bjRules);
  const updateRules = useApp((s) => s.updateBjRules);
  const table = useStrategy(rules);
  return (
    <div className="space-y-6">
      <Section title="Basic strategy, computed for your rules">
        <RulesEditor rules={rules} onChange={updateRules} />
        <p className="mb-4 mt-2 text-sm text-muted">
          These rules are saved as your default (also in Settings). Change one and the chart is recomputed.
        </p>
        {table ? (
          <StrategyChart table={table} rules={rules} />
        ) : (
          <p role="status" className="text-muted">
            Computing the EV of every play…
          </p>
        )}
      </Section>
      <LessonPage lessons={BJ_STRATEGY} />
    </div>
  );
}

export function TrainTab() {
  const rules = useApp((s) => s.settings.bjRules);
  const stats = useApp((s) => s.progress.drills[blackjackPool.drillKey]);
  const [mode, setMode] = useState<'all' | 'hard' | 'soft' | 'pairs' | 'weak'>('all');
  const [seed] = useState(randomSeed);
  const weak = weakSpots(stats);
  const context = useMemo(() => ({ rules }), [rules]);
  return (
    <div className="space-y-4">
      <Segmented
        label="Drill"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'all', label: 'All hands' },
          { value: 'hard', label: 'Hard' },
          { value: 'soft', label: 'Soft' },
          { value: 'pairs', label: 'Pairs' },
          { value: 'weak', label: `Weak spots (${weak.length})` },
        ]}
      />
      <p className="text-sm text-muted">
        Graded against basic strategy for: {describeRules(rules)}. Spots you miss come back more often.
      </p>
      {mode === 'weak' && !weak.length ? (
        <p className="text-muted">No weak spots yet. Play a few rounds of the other drills first.</p>
      ) : (
        <DrillPlayer
          key={`${mode}-${weak.length && mode === 'weak' ? weak.join() : ''}`}
          pool={blackjackPool}
          seed={seed}
          filter={mode === 'weak' ? undefined : mode}
          ids={mode === 'weak' ? weak : undefined}
          context={context}
        />
      )}
    </div>
  );
}

export function PlayTab() {
  const rules = useApp((s) => s.settings.bjRules);
  const [session, setSession] = useState(randomSeed);
  const [overlay, setOverlay] = useState(true);
  const [summary, setSummary] = useState<null | {
    hands: number;
    net: number;
    expected: number;
    accuracy: number;
    cost: number;
  }>(null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Callout title="Fake chips, real math">
          Every decision is graded against basic strategy for this table's rules. Change the rules on the
          Strategy tab or in Settings.
        </Callout>
        <Toggle label="Odds overlay" checked={overlay} onChange={setOverlay} />
      </div>
      {summary ? (
        <Section title="Session summary">
          <div className="grid gap-2 sm:grid-cols-4">
            <StatCard label="Rounds played" value={summary.hands} />
            <StatCard label="Decision accuracy" value={`${Math.round(summary.accuracy * 100)}%`} />
            <StatCard
              label="Actual result"
              value={formatSigned(summary.net, 0)}
              tone={summary.net >= 0 ? 'best' : 'mistake'}
            />
            <StatCard
              label="Expected result"
              value={formatSigned(summary.expected, 1)}
              sub={`Mistakes cost ${summary.cost.toFixed(2)} units`}
            />
          </div>
          <p className="mt-3 text-sm text-muted">
            Expected = your bets × the computed EV of perfect play, minus the EV your mistakes gave up. The
            rest of the difference is luck.
          </p>
          <button
            type="button"
            className="btn-primary mt-3"
            onClick={() => (setSummary(null), setSession(randomSeed()))}
          >
            New session
          </button>
        </Section>
      ) : (
        <BlackjackTable
          key={session}
          rules={rules}
          seed={session}
          start={STARTING_CHIPS}
          overlay={overlay}
          allowSeatChange
          recordPractice
          onFinish={(s) =>
            setSummary({
              hands: s.roundsCompleted,
              net: s.end - s.start,
              expected: s.expected,
              accuracy: s.decisions.length
                ? s.decisions.filter((d) => d.correct).length / s.decisions.length
                : 0,
              cost: s.decisions.reduce((a, d) => a + d.evLoss, 0),
            })
          }
        />
      )}
    </div>
  );
}
