import { useEffect, useMemo, useState } from 'react';
import { cardFromIndex, cardName } from '../../../core/cards';
import { formatInt, formatPercent } from '../../../core/format';
import { randomSeed } from '../../../core/rng';
import { CardPicker } from '../../../components/CardPicker';
import { PlayingCard } from '../../../components/PlayingCard';
import { ProbabilityBar } from '../../../components/ProbabilityBar';
import { ProgressBar, Segmented } from '../../../components/ui';
import { useTask } from '../../../workers/runTask';
import gridData from '../data/grid.json';
import { useHeatScale } from '../../../components/colorScale';
import { CATEGORY_NAMES, categoryOf, evaluate } from '../evaluator';
import { outsFor, ruleOf2, ruleOf4 } from '../probability';
import { ALL_CLASSES, parseRange, rangePercent } from '../ranges';

const grid = gridData as {
  meta: { samplesPerCell: number; maxHalfWidth95: number };
  classes: string[];
  equity: number[][];
};

export function StartingHandsGrid() {
  const [k, setK] = useState(1);
  const [sel, setSel] = useState('AKs');
  const vals = grid.equity.map((r) => r[k - 1]);
  const max = Math.max(...vals);
  const min = Math.min(...vals);
  const selIdx = grid.classes.indexOf(sel);
  const heat = useHeatScale();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="chip-label">Random opponents: {k}</span>
          <input
            type="range"
            min={1}
            max={9}
            value={k}
            onChange={(e) => setK(Number(e.target.value))}
            className="w-56 accent-[rgb(var(--best))]"
            aria-label="Number of random opponents"
          />
        </label>
        <p className="text-sm" role="status">
          <strong>{sel}</strong>: {formatPercent(grid.equity[selIdx][k - 1], 1)} equity against {k} random
          hand{k > 1 ? 's' : ''} (±{formatPercent(grid.meta.maxHalfWidth95, 1)},{' '}
          {formatInt(grid.meta.samplesPerCell)} deals per cell). Fair share: {formatPercent(1 / (k + 1), 1)}.
        </p>
      </div>
      {/* Cells never shrink below 24px (WCAG 2.5.8 target size); on narrow phones the grid scrolls
          sideways inside this box instead of the page. */}
      <div className="w-full max-w-xl overflow-x-auto">
        <div
          className="grid min-w-[324px] gap-px"
          style={{ gridTemplateColumns: 'repeat(13, minmax(24px, 1fr))' }}
        >
          {ALL_CLASSES.map((c, i) => {
            const t = (vals[i] - min) / (max - min || 1);
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => setSel(c.label)}
                onFocus={() => setSel(c.label)}
                onMouseEnter={() => setSel(c.label)}
                aria-label={`${c.label}: ${formatPercent(vals[i], 1)}`}
                className={`flex aspect-square items-center justify-center rounded-sm text-[9px] font-bold sm:text-[10px] ${c.label === sel ? 'ring-2 ring-accent' : ''}`}
                style={heat(0.1 + t * 0.9)}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-muted">
        Pairs on the diagonal, suited hands above it, offsuit below. Darker = more equity.
      </p>
    </div>
  );
}

export function OutsCalculator({
  initialHero,
  initialBoard,
  onState,
}: {
  initialHero?: number[];
  initialBoard?: number[];
  onState?: (s: { hero: number[]; board: number[] }) => void;
} = {}) {
  const [hero, setHero] = useState<number[]>(initialHero ?? [48, 44]); // A♠ K♠
  const [board, setBoard] = useState<number[]>(initialBoard ?? [40, 20, 2]); // Q♠ 7♠ 2♦: a nut flush draw
  useEffect(() => onState?.({ hero, board }), [hero, board, onState]);
  const [target, setTarget] = useState<number | 'next'>('next');
  const ready = hero.length === 2 && (board.length === 3 || board.length === 4);
  const res = useMemo(
    () => (ready ? outsFor(hero, board, target === 'next' ? undefined : target) : null),
    [hero, board, target, ready],
  );
  const cur = ready ? categoryOf(evaluate([...hero, ...board])) : 0;
  const n = res?.outs.length ?? 0;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <CardPicker label="Your hole cards" value={hero} onChange={setHero} max={2} disabled={board} />
        <CardPicker label="Board (flop or turn)" value={board} onChange={setBoard} max={4} disabled={hero} />
      </div>
      {!ready ? (
        <p className="text-muted">Pick 2 hole cards and 3 or 4 board cards.</p>
      ) : (
        res && (
          <div className="space-y-3">
            <p>
              You have <strong>{CATEGORY_NAMES[cur].toLowerCase()}</strong>.
            </p>
            <Segmented
              label="Count outs to"
              value={target}
              onChange={setTarget}
              options={[
                { value: 'next', label: 'Any improvement' },
                { value: 2, label: 'Two pair+' },
                { value: 3, label: 'Trips+' },
                { value: 4, label: 'Straight+' },
                { value: 5, label: 'Flush+' },
              ]}
            />
            <div className="flex flex-wrap gap-1" aria-label={`${n} outs`}>
              {res.outs.map((c) => (
                <span key={c} title={cardName(cardFromIndex(c))}>
                  <PlayingCard card={cardFromIndex(c)} size="xs" />
                </span>
              ))}
            </div>
            <ul className="text-sm text-muted">
              {res.byCategory.map((g) => (
                <li key={g.category}>
                  {g.name}: {g.cards.length} card{g.cards.length === 1 ? '' : 's'}
                </li>
              ))}
            </ul>
            <ProbabilityBar
              label={`${n} outs: hit on the next card (exact)`}
              p={res.pNext}
              detail={`Rule of 2: ${formatPercent(ruleOf2(n))}`}
            />
            {board.length === 3 && (
              <ProbabilityBar
                label="Reach the target by the river (exact, all turn+river pairs)"
                p={res.pByRiver}
                tone="best"
                detail={`Rule of 4: ${formatPercent(ruleOf4(n))}. Exact counts runner-runner draws too.`}
              />
            )}
          </div>
        )
      )}
    </div>
  );
}

export interface EquityState {
  hero: number[];
  mode: 'hand' | 'range' | 'random';
  villain: number[];
  range: string;
  board: number[];
}

export function EquityCalculator({
  initial,
  onState,
}: { initial?: Partial<EquityState>; onState?: (s: EquityState) => void } = {}) {
  const [hero, setHero] = useState<number[]>(initial?.hero ?? [48, 49]); // A♠ A♥
  const [mode, setMode] = useState<'hand' | 'range' | 'random'>(initial?.mode ?? 'hand');
  const [villain, setVillain] = useState<number[]>(initial?.villain ?? [44, 45]); // K♠ K♥
  const [rangeText, setRangeText] = useState(initial?.range ?? 'QQ+, AKs, AKo');
  const [board, setBoard] = useState<number[]>(initial?.board ?? []);
  useEffect(
    () => onState?.({ hero, mode, villain, range: rangeText, board }),
    [hero, mode, villain, rangeText, board, onState],
  );
  const task = useTask('pokerEquity');
  let rangeErr: string | null = null;
  let labels: string[] = [];
  try {
    labels = parseRange(rangeText);
  } catch (e) {
    rangeErr = (e as Error).message;
  }
  const ready =
    hero.length === 2 &&
    (mode !== 'hand' || villain.length === 2) &&
    [0, 3, 4, 5].includes(board.length) &&
    !(mode === 'range' && (rangeErr || !labels.length));
  const run = () =>
    task.run({
      hero: hero as [number, number],
      villains: [
        mode === 'hand'
          ? { kind: 'hand', cards: villain as [number, number] }
          : mode === 'range'
            ? { kind: 'range', labels }
            : { kind: 'random' },
      ],
      board,
      samples: 200_000,
      seed: randomSeed(),
    });
  const r = task.result;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <CardPicker
          label="Your hand"
          value={hero}
          onChange={setHero}
          max={2}
          disabled={[...board, ...(mode === 'hand' ? villain : [])]}
        />
        <div className="space-y-2">
          <Segmented
            label="Opponent"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'hand', label: 'A hand' },
              { value: 'range', label: 'A range' },
              { value: 'random', label: 'Random' },
            ]}
          />
          {mode === 'hand' && (
            <CardPicker
              label="Opponent's hand"
              value={villain}
              onChange={setVillain}
              max={2}
              disabled={[...hero, ...board]}
            />
          )}
          {mode === 'range' && (
            <label className="block text-sm">
              <span className="chip-label">Range (e.g. QQ+, AKs, ATs+, 77-99)</span>
              <input
                value={rangeText}
                onChange={(e) => setRangeText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface2 px-3 py-2 font-mono"
              />
              <span className={`mt-1 block text-xs ${rangeErr ? 'text-mistake' : 'text-muted'}`}>
                {rangeErr ?? `${labels.length} classes · ${formatPercent(rangePercent(labels), 1)} of hands`}
              </span>
            </label>
          )}
        </div>
        <CardPicker
          label="Board (optional: 0, 3, 4 or 5 cards)"
          value={board}
          onChange={setBoard}
          max={5}
          disabled={[...hero, ...(mode === 'hand' ? villain : [])]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-primary"
          disabled={!ready || task.status === 'running'}
          onClick={run}
        >
          Calculate equity
        </button>
        {task.status === 'running' && (
          <ProgressBar value={task.progress} label="Equity calculation progress" />
        )}
        {task.error && <span className="text-sm text-mistake">{task.error}</span>}
      </div>
      {r && (
        <div>
          <ProbabilityBar label="You win" p={r.win} tone="best" />
          <ProbabilityBar label="Split pot" p={r.tie} tone="accent" />
          <ProbabilityBar label="You lose" p={r.lose} tone="mistake" />
          <p className="num mt-2 text-lg">
            Equity: <strong>{formatPercent(r.equity, 2)}</strong>
            {r.exact ? ' (exact)' : ` ± ${formatPercent(r.halfWidth, 2)} (95% CI)`}
          </p>
          <p className="text-xs text-muted">
            {r.exact
              ? `Exact: every one of ${formatInt(r.n)} possible boards.`
              : `Monte Carlo: ${formatInt(r.n)} random deals.`}{' '}
            {(r.ms / 1000).toFixed(2)} s.
          </p>
        </div>
      )}
    </div>
  );
}
