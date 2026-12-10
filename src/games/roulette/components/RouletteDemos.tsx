import { useState } from 'react';
import { fracToNumber, fracToString } from '../../../core/combinatorics';
import { formatInt, formatPercent, formatSigned } from '../../../core/format';
import { randomSeed } from '../../../core/rng';
import { C, SimpleBars } from '../../../components/charts';
import { NumberField, ProgressBar, Segmented, StatCard } from '../../../components/ui';
import { useTask } from '../../../workers/runTask';
import { BET_INFO, betEV, winFraction, type BetType } from '../engine';
import { SYSTEM_INFO, type System } from '../systems';
import type { WheelType } from '../wheel';

export function BetsTableDemo() {
  const [wheel, setWheel] = useState<WheelType>('european');
  const types = (Object.keys(BET_INFO) as BetType[]).filter(
    (t) => wheel === 'american' || !BET_INFO[t].americanOnly,
  );
  return (
    <div className="space-y-3">
      <Segmented
        label="Wheel"
        value={wheel}
        onChange={setWheel}
        options={[
          { value: 'european', label: 'European (0)' },
          { value: 'american', label: 'American (0, 00)' },
        ]}
      />
      <div className="overflow-x-auto">
        <table className="num w-full min-w-[32rem] text-left text-sm">
          <caption className="mb-2 text-left text-muted">
            Exact: numbers covered ÷ {wheel === 'european' ? 37 : 38} pockets.
          </caption>
          <thead className="text-muted">
            <tr>
              <th scope="col" className="py-1">
                Bet
              </th>
              <th scope="col">Pays</th>
              <th scope="col">Chance to win</th>
              <th scope="col">House edge</th>
            </tr>
          </thead>
          <tbody>
            {types.map((t) => {
              const edge = -fracToNumber(betEV(t, wheel));
              return (
                <tr key={t} className="border-t border-border">
                  <th scope="row" className="py-1.5 font-medium">
                    {BET_INFO[t].label}
                  </th>
                  <td>{BET_INFO[t].pays}:1</td>
                  <td>
                    {formatPercent(fracToNumber(winFraction(t, wheel)))}{' '}
                    <span className="text-muted">({fracToString(winFraction(t, wheel))})</span>
                  </td>
                  <td className={edge > 0.06 ? 'font-bold text-mistake' : ''}>{formatPercent(edge)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SystemsDemo() {
  const [system, setSystem] = useState<System>('martingale');
  const [wheel, setWheel] = useState<WheelType>('european');
  const [bankroll, setBankroll] = useState(500);
  const [spins, setSpins] = useState(100);
  const [tableMax, setTableMax] = useState(500);
  const { run, status, progress, result } = useTask('rouletteSystems');
  const base = 5;
  const hist = (() => {
    if (!result) return [];
    const lo = Math.max(result.worst, -bankroll);
    const hi = Math.max(result.best, 1);
    const bins = 24;
    const w = (hi - lo) / bins || 1;
    const counts = new Array(bins).fill(0);
    for (const f of result.finals) counts[Math.min(bins - 1, Math.max(0, Math.floor((f - lo) / w)))]++;
    return counts.map((c, i) => ({ result: Math.round(lo + i * w), share: c / result.finals.length }));
  })();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4">
        <Segmented
          label="System"
          value={system}
          onChange={setSystem}
          options={(Object.keys(SYSTEM_INFO) as System[]).map((s) => ({
            value: s,
            label: SYSTEM_INFO[s].label,
          }))}
        />
        <Segmented
          label="Wheel"
          value={wheel}
          onChange={setWheel}
          options={[
            { value: 'european', label: 'European' },
            { value: 'american', label: 'American' },
          ]}
        />
      </div>
      <p className="text-sm text-muted">
        {SYSTEM_INFO[system].rule} Base bet {base} on red.
      </p>
      <div className="grid max-w-xl gap-3 sm:grid-cols-3">
        <NumberField
          label="Bankroll"
          value={bankroll}
          min={20}
          onChange={(v) => setBankroll(Math.round(v))}
        />
        <NumberField
          label="Spins per session"
          value={spins}
          min={10}
          max={1000}
          onChange={(v) => setSpins(Math.round(v))}
        />
        <NumberField
          label="Table maximum"
          value={tableMax}
          min={10}
          onChange={(v) => setTableMax(Math.round(v))}
        />
      </div>
      <button
        type="button"
        className="btn-primary"
        disabled={status === 'running'}
        onClick={() =>
          run({ system, wheel, base, bankroll, spins, tableMax, sessions: 10_000, seed: randomSeed() })
        }
      >
        Simulate 10,000 sessions
      </button>
      {status === 'running' && <ProgressBar value={progress} label="Simulation progress" />}
      {result && (
        <>
          <div className="grid gap-2 sm:grid-cols-4">
            <StatCard label="Sessions ahead" value={formatPercent(result.pAhead, 1)} tone="best" />
            <StatCard label="Ran out of money" value={formatPercent(result.pBroke, 1)} tone="mistake" />
            <StatCard
              label="Average result"
              value={formatSigned(result.meanNet, 1)}
              sub={`Average wagered ${formatInt(Math.round(result.meanWagered))}`}
            />
            <StatCard
              label="Loss per unit wagered"
              value={formatPercent(result.lossPerUnit, 2)}
              sub={`House edge: ${formatPercent(result.edge, 2)}`}
            />
          </div>
          <SimpleBars
            label="Distribution of session results"
            data={hist}
            x="result"
            bars={[{ key: 'share', name: 'Share of sessions', color: C.accent }]}
            yFormat={(v) => `${Math.round(v * 100)}%`}
            height={220}
          />
          <p className="text-sm">
            Worst session: <strong className="text-mistake">{formatSigned(result.worst, 0)}</strong>. Best:{' '}
            <strong>{formatSigned(result.best, 0)}</strong>. However the bets are sized, the loss per unit
            wagered lands near the house edge.
          </p>
        </>
      )}
    </div>
  );
}
