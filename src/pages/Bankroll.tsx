import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { C } from '../components/charts';
import { Callout, NumberField, ProgressBar, Section, Select, StatCard } from '../components/ui';
import { formatChips, formatPercent, formatSigned } from '../core/format';
import { randomSeed } from '../core/rng';
import { BANKROLL_OPTIONS } from '../features/bankroll-sim/games';
import { useTask } from '../workers/runTask';
import { STATIC_META, usePageMeta } from '../seo';

export default function Bankroll() {
  usePageMeta(STATIC_META.bankroll);
  const [params] = useSearchParams();
  const initial =
    BANKROLL_OPTIONS.find((o) => o.id === params.get('bet')) ??
    BANKROLL_OPTIONS.find((o) => o.game === params.get('game')) ??
    BANKROLL_OPTIONS[0];
  const [optId, setOptId] = useState(initial.id);
  const [bet, setBet] = useState(10);
  const [perHour, setPerHour] = useState(60);
  const [hours, setHours] = useState(4);
  const [start, setStart] = useState(500);
  const task = useTask('bankroll');
  const opt = BANKROLL_OPTIONS.find((o) => o.id === optId) ?? BANKROLL_OPTIONS[0];
  const rounds = Math.max(1, Math.round(perHour * hours));
  const r = task.result;

  const [preparing, setPreparing] = useState(false);
  const run = async () => {
    setPreparing(true);
    const outcomes = await opt.outcomes();
    setPreparing(false);
    return task.run({
      outcomes,
      bet,
      rounds,
      paths: 1000,
      start,
      seed: randomSeed(),
      checkpoints: 80,
      samplePaths: 15,
    });
  };

  const data = useMemo(() => {
    if (!r) return [];
    return r.bands.map((b, i) => {
      const row: Record<string, number | number[]> = {
        x: b.x,
        outer: [b.p5, b.p95],
        inner: [b.p25, b.p75],
        median: b.p50,
      };
      r.samples.forEach((s, j) => (row[`s${j}`] = s[i]));
      return row;
    });
  }, [r]);

  const last = r?.bands[r.bands.length - 1];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold">What to expect at the table</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Simulate 1,000 independent evenings of flat betting and see the real spread of results: how often
          you'd be ahead, how often you'd go broke, and the expected loss the house edge predicts.
        </p>
      </header>

      <Section title="Your evening">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select
            label="Game and bet"
            value={optId}
            onChange={setOptId}
            options={BANKROLL_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
          />
          <NumberField label="Bet size" value={bet} min={1} onChange={setBet} />
          <NumberField
            label="Bets per hour (your estimate)"
            value={perHour}
            min={1}
            max={1000}
            onChange={(v) => setPerHour(Math.round(v))}
          />
          <NumberField label="Hours" value={hours} min={0.25} max={48} step={0.25} onChange={setHours} />
          <NumberField label="Starting bankroll" value={start} min={1} onChange={setStart} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn-primary"
            onClick={() => void run()}
            disabled={task.status === 'running' || preparing}
          >
            {preparing ? 'Preparing payoffs…' : 'Simulate 1,000 evenings'}
          </button>
          <span className="text-sm text-muted">
            {rounds.toLocaleString()} bets each · payoffs from: {opt.source}
          </span>
        </div>
        {task.status === 'running' && (
          <div className="mt-3">
            <ProgressBar value={task.progress} label="Simulation progress" />
          </div>
        )}
      </Section>

      {r && last && (
        <>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Expected loss"
              value={formatChips(r.expectedLoss)}
              sub={`= ${bet} × ${rounds.toLocaleString()} bets × ${formatPercent(r.edge)} edge`}
              tone="mistake"
            />
            <StatCard label="Chance of ending ahead" value={formatPercent(r.pAhead, 1)} />
            <StatCard
              label="Chance of going broke"
              value={formatPercent(r.pBroke, 1)}
              sub="Couldn't cover the next bet"
            />
            <StatCard
              label="Median result"
              value={formatSigned(last.p50 - start, 0)}
              sub={`Middle 90%: ${formatSigned(last.p5 - start, 0)} to ${formatSigned(last.p95 - start, 0)}`}
            />
          </div>

          <Section title="1,000 evenings, side by side">
            <figure aria-label="Fan chart of simulated bankroll paths">
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data} margin={{ top: 8, right: 12, bottom: 18, left: 0 }}>
                    <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="x"
                      stroke={C.muted}
                      tick={{ fill: C.muted, fontSize: 12 }}
                      label={{
                        value: 'Bets made',
                        position: 'insideBottom',
                        offset: -10,
                        fill: C.muted,
                        fontSize: 12,
                      }}
                    />
                    <YAxis stroke={C.muted} tick={{ fill: C.muted, fontSize: 12 }} width={60} />
                    <Tooltip
                      contentStyle={{
                        background: C.surface,
                        border: `1px solid ${C.grid}`,
                        borderRadius: 8,
                        color: C.ink,
                      }}
                      formatter={(v) =>
                        Array.isArray(v)
                          ? `${Math.round(v[0])} to ${Math.round(v[1])}`
                          : String(Math.round(Number(v)))
                      }
                    />
                    <Area
                      dataKey="outer"
                      name="5th–95th percentile"
                      stroke="none"
                      fill={C.best}
                      fillOpacity={0.15}
                      isAnimationActive={false}
                    />
                    <Area
                      dataKey="inner"
                      name="25th–75th percentile"
                      stroke="none"
                      fill={C.best}
                      fillOpacity={0.3}
                      isAnimationActive={false}
                    />
                    {r.samples.map((_, j) => (
                      <Line
                        key={j}
                        dataKey={`s${j}`}
                        stroke={C.muted}
                        strokeOpacity={0.45}
                        strokeWidth={1}
                        dot={false}
                        isAnimationActive={false}
                        legendType="none"
                        name={`Evening ${j + 1}`}
                      />
                    ))}
                    <Line
                      dataKey="median"
                      name="Median"
                      stroke={C.best}
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <ReferenceLine
                      y={start}
                      stroke={C.accent}
                      strokeDasharray="6 4"
                      label={{ value: 'Start', fill: C.accent, fontSize: 12, position: 'insideTopLeft' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <figcaption className="mt-2 text-sm text-muted">
                Shaded bands: the middle 50% and 90% of evenings. Thick line: median. Thin lines: 15
                individual evenings. Dashed: where you started.
              </figcaption>
            </figure>
          </Section>

          <Callout tone="warn" title="The pattern to remember">
            Over a short evening, luck dominates and many players finish ahead. As the number of bets grows,
            the bands drift down at the rate of the house edge. No betting pattern changes the drift; only the
            bet you choose (and how much you bet in total) does.
          </Callout>
        </>
      )}
    </div>
  );
}
