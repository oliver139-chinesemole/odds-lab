/** Interactive demos for the Probability Basics lessons ("show, then tell"). */
import { useMemo, useRef, useState } from 'react';
import { createDeck, rankName, type Card } from '../../../core/cards';
import { nCr } from '../../../core/combinatorics';
import { formatInt, formatPercent, formatSigned } from '../../../core/format';
import { mulberry32, randInt, randomSeed, shuffle, type Rng } from '../../../core/rng';
import { confidenceInterval95, mean, stdDev } from '../../../core/stats';
import { C, downsample, SimpleBars, SimpleLine } from '../../../components/charts';
import { PlayingCard } from '../../../components/PlayingCard';
import { ProbabilityBar } from '../../../components/ProbabilityBar';
import { NumberField, ProgressBar, StatCard } from '../../../components/ui';
import { enumerateBaccarat } from '../../../games/baccarat/probability';
import { useTask } from '../../../workers/runTask';
import { announce } from '../../../store/announce';

function useSeededRng(): [Rng, () => void] {
  const ref = useRef<Rng>(mulberry32(randomSeed()));
  return [ref.current, () => (ref.current = mulberry32(randomSeed()))];
}

/* ---------------- Coin flips: long-run frequency ---------------- */
export function CoinFlipDemo() {
  const [rng] = useSeededRng();
  const [flips, setFlips] = useState<number[]>([]); // running count of heads after each flip
  const heads = flips.length ? flips[flips.length - 1] : 0;
  const n = flips.length;
  const flip = (k: number) => {
    const next = flips.slice();
    let h = heads;
    for (let i = 0; i < k && next.length < 20000; i++) {
      if (rng() < 0.5) h++;
      next.push(h);
    }
    setFlips(next);
    announce(`${next.length} flips, ${formatPercent(h / next.length)} heads`);
  };
  const data = downsample(flips.map((h, i) => ({ flips: i + 1, share: h / (i + 1) })));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {[1, 10, 100, 1000].map((k) => (
          <button key={k} type="button" className="btn-secondary" onClick={() => flip(k)}>
            Flip {formatInt(k)}
          </button>
        ))}
        <button type="button" className="btn-ghost" onClick={() => setFlips([])}>
          Reset
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Flips" value={formatInt(n)} />
        <StatCard label="Heads" value={formatInt(heads)} />
        <StatCard label="Share heads" value={n ? formatPercent(heads / n) : '—'} />
      </div>
      {n > 1 ? (
        <SimpleLine
          label="Share of heads after each flip"
          data={data}
          x="flips"
          lines={[{ key: 'share', name: 'Share of heads' }]}
          reference={{ y: 0.5, label: '50%' }}
          yDomain={[0, 1]}
          yFormat={(v) => `${Math.round(v * 100)}%`}
          xLabel="Number of flips"
        />
      ) : (
        <p className="text-sm text-muted">Flip a few coins to start the chart.</p>
      )}
    </div>
  );
}

/* ---------------- Dice grid ---------------- */
export function DiceGridDemo() {
  const [sum, setSum] = useState(7);
  const ways = 6 - Math.abs(7 - sum);
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Choose a sum" className="flex flex-wrap gap-1">
        {Array.from({ length: 11 }, (_, i) => i + 2).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={sum === s}
            onClick={() => setSum(s)}
            className={`num h-11 w-11 rounded-lg font-bold ${sum === s ? 'bg-best text-bg' : 'bg-surface2'}`}
          >
            {s}
          </button>
        ))}
      </div>
      <table className="num mx-auto border-separate border-spacing-1 text-center text-sm">
        <caption className="mb-2 text-muted">
          All 36 equally likely rolls of two dice. Highlighted: rolls that sum to {sum}.
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-10 text-muted">
              <span className="sr-only">Die 1 \ Die 2</span>
            </th>
            {[1, 2, 3, 4, 5, 6].map((b) => (
              <th key={b} scope="col" className="w-10 text-muted">
                {b}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[1, 2, 3, 4, 5, 6].map((a) => (
            <tr key={a}>
              <th scope="row" className="text-muted">
                {a}
              </th>
              {[1, 2, 3, 4, 5, 6].map((b) => (
                <td
                  key={b}
                  className={`h-10 w-10 rounded-md ${a + b === sum ? 'bg-best font-bold text-bg' : 'bg-surface2'}`}
                >
                  {a + b}
                  {a + b === sum && <span className="sr-only"> (match)</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ProbabilityBar
        label={`P(sum = ${sum})`}
        p={ways / 36}
        detail={`${ways} of 36 equally likely rolls`}
        derivation={{ steps: [{ tex: `P(\\text{sum}=${sum}) = \\frac{${ways}}{36}` }] }}
      />
    </div>
  );
}

/* ---------------- Drawing cards: dependent events ---------------- */
export function DrawCardsDemo() {
  const [seed, setSeed] = useState(randomSeed);
  const deck = useMemo(() => shuffle(createDeck(), mulberry32(seed)), [seed]);
  const [drawn, setDrawn] = useState(0);
  const remaining = 52 - drawn;
  const acesLeft = 4 - deck.slice(0, drawn).filter((c) => c.rank === 14).length;
  const last: Card | undefined = deck[drawn - 1];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <PlayingCard card={last} faceDown={!last} size="lg" />
          <div className="text-sm">
            <p>
              Cards drawn: <strong className="num">{drawn}</strong>
            </p>
            {last && <p>Last card: {rankName(last.rank)}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary"
            disabled={remaining === 0}
            onClick={() => setDrawn((d) => d + 1)}
          >
            Draw a card
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setSeed(randomSeed());
              setDrawn(0);
            }}
          >
            New deck
          </button>
        </div>
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">Dependent: next card from this deck</h3>
        <ProbabilityBar
          label="P(next card is an ace)"
          p={remaining ? acesLeft / remaining : 0}
          detail={`${acesLeft} aces left among ${remaining} cards`}
          tone="best"
        />
        <h3 className="pt-2 font-semibold">Independent: next roulette spin</h3>
        <ProbabilityBar
          label="P(next spin is red)"
          p={18 / 37}
          detail="18 of 37 pockets, no matter what came before"
        />
      </div>
    </div>
  );
}

/* ---------------- Combinations calculator ---------------- */
export function CombinationsDemo() {
  const [n, setN] = useState(52);
  const [k, setK] = useState(5);
  const kk = Math.min(k, n);
  const small = n <= 6;
  const letters = 'ABCDEF'.slice(0, n).split('');
  const combos = useMemo(() => {
    if (!small) return [];
    const out: string[] = [];
    const rec = (start: number, cur: string) => {
      if (cur.length === kk) return void out.push(cur);
      for (let i = start; i < letters.length; i++) rec(i + 1, cur + letters[i]);
    };
    rec(0, '');
    return out;
  }, [small, kk, letters]);
  return (
    <div className="space-y-3">
      <div className="grid max-w-sm grid-cols-2 gap-3">
        <NumberField label="Items (n)" value={n} min={1} max={52} onChange={(v) => setN(Math.round(v))} />
        <NumberField label="Choose (k)" value={k} min={0} max={52} onChange={(v) => setK(Math.round(v))} />
      </div>
      <p className="num text-2xl font-bold">
        C({n}, {kk}) = {formatInt(nCr(n, kk))}
      </p>
      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" className="btn-secondary" onClick={() => (setN(52), setK(5))}>
          5-card poker hands
        </button>
        <button type="button" className="btn-secondary" onClick={() => (setN(52), setK(2))}>
          Hold'em starting hands
        </button>
        <button type="button" className="btn-secondary" onClick={() => (setN(4), setK(2))}>
          Choose 2 of 4
        </button>
      </div>
      {small && (
        <div>
          <p className="text-sm text-muted">
            Every way to choose {kk} of {letters.join(', ')}:
          </p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {combos.map((c) => (
              <li key={c} className="rounded bg-surface2 px-2 py-1 font-mono">
                {c || '∅'}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------------- EV builder ---------------- */
export function EVBuilderDemo() {
  const [pWin, setPWin] = useState((1 / 37) * 100);
  const [win, setWin] = useState(35);
  const [lose, setLose] = useState(1);
  const [rng] = useSeededRng();
  const [runs, setRuns] = useState<number[]>([]);
  const p = Math.min(Math.max(pWin, 0), 100) / 100;
  const ev = p * win - (1 - p) * lose;
  const play = () => {
    const out: number[] = [];
    let total = 0;
    for (let i = 0; i < 5000; i++) {
      total += rng() < p ? win : -lose;
      out.push(total / (i + 1));
    }
    setRuns(out);
  };
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <NumberField
          label="Chance to win"
          value={Math.round(pWin * 100) / 100}
          min={0}
          max={100}
          step={0.1}
          suffix="%"
          onChange={setPWin}
        />
        <NumberField label="Win amount" value={win} min={0} onChange={setWin} suffix="units" />
        <NumberField label="Loss amount" value={lose} min={0} onChange={setLose} suffix="units" />
      </div>
      <p className="num text-xl">
        EV = {formatPercent(p)} × {win} − {formatPercent(1 - p)} × {lose} ={' '}
        <strong className={ev < 0 ? 'text-mistake' : 'text-best'}>{formatSigned(ev, 4)} units per bet</strong>
      </p>
      <button type="button" className="btn-secondary" onClick={play}>
        Play this bet 5,000 times
      </button>
      {runs.length > 0 && (
        <SimpleLine
          label="Average result per bet so far"
          data={downsample(runs.map((v, i) => ({ bets: i + 1, avg: v })))}
          x="bets"
          lines={[{ key: 'avg', name: 'Average so far' }]}
          reference={{ y: ev, label: 'EV' }}
          yFormat={(v) => v.toFixed(2)}
          xLabel="Bets played"
        />
      )}
    </div>
  );
}

/* ---------------- House edge comparison ---------------- */
export function HouseEdgeDemo() {
  const bac = enumerateBaccarat(8);
  const rows = [
    { name: 'Baccarat: Banker', edge: bac.houseEdge.banker },
    { name: 'Baccarat: Player', edge: bac.houseEdge.player },
    { name: 'Roulette: red (European, 37 pockets)', edge: 1 / 37 },
    { name: 'Roulette: red (American, 38 pockets)', edge: 2 / 38 },
    { name: 'Baccarat: Pair side bet', edge: bac.houseEdge.playerPair },
    { name: 'Baccarat: Tie', edge: bac.houseEdge.tie },
  ];
  const [bet, setBet] = useState(10);
  const [n, setN] = useState(100);
  const [pick, setPick] = useState(0);
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <ProbabilityBar
          key={r.name}
          label={r.name}
          p={r.edge}
          max={0.15}
          tone={i === pick ? 'accent' : r.edge > 0.05 ? 'mistake' : 'neutral'}
        />
      ))}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="chip-label">Bet</span>
          <select
            className="min-h-[44px] rounded-lg border border-border bg-surface2 px-2"
            value={pick}
            onChange={(e) => setPick(Number(e.target.value))}
          >
            {rows.map((r, i) => (
              <option key={r.name} value={i}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <NumberField label="Bet size ($)" value={bet} min={1} onChange={setBet} />
        <NumberField label="Number of bets" value={n} min={1} onChange={(v) => setN(Math.round(v))} />
      </div>
      <p className="num text-lg">
        Expected loss = {bet} × {formatInt(n)} × {formatPercent(rows[pick].edge)} ={' '}
        <strong className="text-mistake">${(bet * n * rows[pick].edge).toFixed(2)}</strong>
      </p>
      <p className="text-xs text-muted">
        Baccarat values: exact enumeration of an 8-deck shoe. Roulette: 1/37 and 2/38.
      </p>
    </div>
  );
}

/* ---------------- Variance: same EV, different spread ---------------- */
function sessionResults(
  rng: Rng,
  spins: number,
  sessions: number,
  win: number,
  pocketsWin: number,
): number[] {
  const out: number[] = [];
  for (let s = 0; s < sessions; s++) {
    let t = 0;
    for (let i = 0; i < spins; i++) t += randInt(rng, 37) < pocketsWin ? win : -1;
    out.push(t);
  }
  return out;
}

function histogram(values: number[], lo: number, hi: number, bins: number) {
  const w = (hi - lo) / bins;
  const counts = new Array(bins).fill(0);
  for (const v of values) counts[Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / w)))]++;
  return counts.map((c, i) => ({ from: lo + i * w, count: c }));
}

export function VarianceDemo() {
  const [seed, setSeed] = useState(randomSeed);
  const spins = 100;
  const { red, single } = useMemo(() => {
    const rng = mulberry32(seed);
    return { red: sessionResults(rng, spins, 1000, 1, 18), single: sessionResults(rng, spins, 1000, 35, 1) };
  }, [seed]);
  const lo = -100;
  const hi = 120;
  const hr = histogram(red, lo, hi, 22);
  const hs = histogram(single, lo, hi, 22);
  const data = hr.map((b, i) => ({ range: `${b.from}`, red: b.count, single: hs[i].count }));
  const stat = (xs: number[]) => ({
    m: mean(xs),
    sd: stdDev(xs),
    ahead: xs.filter((x) => x > 0).length / xs.length,
  });
  const a = stat(red);
  const b = stat(single);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        1,000 simulated sessions of {spins} one-unit spins on a European wheel, for each bet.
      </p>
      <SimpleBars
        label="Distribution of session results"
        data={data}
        x="range"
        bars={[
          { key: 'red', name: 'Bet on red', color: C.best },
          { key: 'single', name: 'Bet on one number', color: C.mistake },
        ]}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <StatCard
          label="Red: average · SD · sessions ahead"
          value={`${formatSigned(a.m, 1)} · ${a.sd.toFixed(1)} · ${formatPercent(a.ahead, 0)}`}
          sub="Expected: −2.7 per session"
        />
        <StatCard
          label="One number: average · SD · sessions ahead"
          value={`${formatSigned(b.m, 1)} · ${b.sd.toFixed(1)} · ${formatPercent(b.ahead, 0)}`}
          sub="Expected: −2.7 per session"
        />
      </div>
      <button type="button" className="btn-secondary" onClick={() => setSeed(randomSeed())}>
        Run 1,000 new sessions
      </button>
    </div>
  );
}

/* ---------------- Law of large numbers with dice ---------------- */
export function LLNDiceDemo() {
  const [rng] = useSeededRng();
  const [rolls, setRolls] = useState<number[]>([]);
  const roll = (k: number) => {
    const next = rolls.slice();
    for (let i = 0; i < k && next.length < 20000; i++) next.push(randInt(rng, 6) + 1);
    setRolls(next);
  };
  const data = useMemo(() => {
    let s = 0;
    const pts = rolls.map((r, i) => {
      s += r;
      return { rolls: i + 1, avg: s / (i + 1), gap: s - 3.5 * (i + 1) };
    });
    return downsample(pts);
  }, [rolls]);
  const lastAvg = data.length ? data[data.length - 1].avg : NaN;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {[10, 100, 1000, 10000].map((k) => (
          <button key={k} type="button" className="btn-secondary" onClick={() => roll(k)}>
            Roll {formatInt(k)}
          </button>
        ))}
        <button type="button" className="btn-ghost" onClick={() => setRolls([])}>
          Reset
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <StatCard label="Rolls" value={formatInt(rolls.length)} />
        <StatCard
          label="Average"
          value={Number.isFinite(lastAvg) ? lastAvg.toFixed(3) : '—'}
          sub="Expected 3.5"
        />
      </div>
      {rolls.length > 1 && (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold">The average settles near 3.5…</h3>
            <SimpleLine
              label="Running average"
              data={data}
              x="rolls"
              lines={[{ key: 'avg', name: 'Average' }]}
              reference={{ y: 3.5, label: '3.5' }}
              yDomain={[1, 6]}
              yFormat={(v) => v.toFixed(1)}
              height={200}
            />
          </div>
          <div>
            <h3 className="text-sm font-semibold">…but the total doesn't "even out"</h3>
            <SimpleLine
              label="Total minus expected total"
              data={data}
              x="rolls"
              lines={[{ key: 'gap', name: 'Total − 3.5 × rolls', color: C.mistake }]}
              reference={{ y: 0, label: '0' }}
              yFormat={(v) => v.toFixed(0)}
              height={200}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Gambler's fallacy ---------------- */
export function GamblersFallacyDemo() {
  const [streak, setStreak] = useState(6);
  const { run, status, progress, result, cancel } = useTask('streakNext');
  const runs = useTask('longestRuns');
  const total = result ? result.occurrences : 0;
  const pBlack = total ? result!.next.black / total : 0;
  const longest = runs.result;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <NumberField
          label="Red streak length"
          value={streak}
          min={2}
          max={12}
          onChange={(v) => setStreak(Math.round(v))}
        />
        <button
          type="button"
          className="btn-primary"
          disabled={status === 'running'}
          onClick={() => run({ streak, spins: 3_000_000, seed: randomSeed() })}
        >
          Spin 3,000,000 times
        </button>
        {status === 'running' && (
          <button type="button" className="btn-ghost" onClick={cancel}>
            Cancel
          </button>
        )}
      </div>
      {status === 'running' && <ProgressBar value={progress} label="Simulation progress" />}
      {result && total > 0 && (
        <div>
          <p className="text-sm text-muted">
            Found {formatInt(total)} moments right after {streak}+ reds in a row. What came next?
          </p>
          <ProbabilityBar
            label="Black on the next spin (simulated)"
            p={pBlack}
            ci={confidenceInterval95(pBlack, total)}
            tone="best"
          />
          <ProbabilityBar
            label="Black on any spin (exact)"
            p={18 / 37}
            detail="18/37: the wheel has no memory"
          />
        </div>
      )}
      <div className="border-t border-border pt-3">
        <button
          type="button"
          className="btn-secondary"
          disabled={runs.status === 'running'}
          onClick={() => runs.run({ sessions: 10000, spins: 200, seed: randomSeed() })}
        >
          How long are streaks in 200 spins? (10,000 sessions)
        </button>
        {longest && (
          <p className="mt-2 text-sm">
            A run of 6+ of one color happened in{' '}
            <strong>{formatPercent(longest.filter((x) => x >= 6).length / longest.length)}</strong> of
            sessions. Median longest run:{' '}
            <strong>{[...longest].sort((x, y) => x - y)[Math.floor(longest.length / 2)]}</strong>.
          </p>
        )}
      </div>
    </div>
  );
}
