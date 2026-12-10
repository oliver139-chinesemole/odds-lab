import { useMemo, useState } from 'react';
import { newShoe, drawFromShoe, type Card } from '../../../core/cards';
import { formatInt, formatPercent } from '../../../core/format';
import { formatSeed, mulberry32, randInt, randomSeed } from '../../../core/rng';
import { confidenceInterval95 } from '../../../core/stats';
import { SimpleBars } from '../../../components/charts';
import { Hand } from '../../../components/PlayingCard';
import { ProbabilityBar } from '../../../components/ProbabilityBar';
import { ProgressBar } from '../../../components/ui';
import { announce } from '../../../store/announce';
import { useTask } from '../../../workers/runTask';
import { cardWithPoints } from '../drills';
import {
  bankerDraws,
  cardPoints,
  dealRound,
  explainBanker,
  handTotal,
  playerDraws,
  type BaccaratRound,
} from '../engine';
import { enumerateBaccarat } from '../probability';
import { dealShoeOutcomes, longestStreak, type Short } from '../streaks';

/** Deal one round from a seeded 8-deck shoe. Exported for tests: same seed → same cards. */
export function dealSeededRound(seed: number): BaccaratRound {
  let shoe = newShoe(8, mulberry32(seed));
  return dealRound(() => {
    const [c, s] = drawFromShoe(shoe);
    shoe = s;
    return c;
  });
}

interface Frame {
  p: number;
  b: number;
  text: string;
}

/** Turn a finished round into a step-by-step reveal. */
export function roundFrames(r: BaccaratRound): Frame[] {
  const p2 = handTotal(r.player.slice(0, 2));
  const b2 = handTotal(r.banker.slice(0, 2));
  const frames: Frame[] = [
    {
      p: 2,
      b: 2,
      text: `Two cards each, dealt Player, Banker, Player, Banker. Player has ${p2}, Banker has ${b2}. (Add the points and keep only the last digit.)`,
    },
  ];
  if (r.natural) {
    frames.push({
      p: 2,
      b: 2,
      text: `${p2 >= 8 ? 'Player' : 'Banker'} has a natural ${Math.max(p2, b2)}. With a natural 8 or 9, nobody draws.`,
    });
  } else {
    const p3 = r.player.length === 3 ? cardPoints(r.player[2]) : null;
    frames.push(
      playerDraws(p2)
        ? {
            p: 3,
            b: 2,
            text: `Player has ${p2}, so the Player draws (0–5 draws). The third card counts ${p3}; Player now has ${handTotal(r.player)}.`,
          }
        : { p: 2, b: 2, text: `Player has ${p2}, so the Player stands (6–7 stands).` },
    );
    frames.push({
      p: r.player.length,
      b: r.banker.length,
      text: explainBanker(b2, p3) + (r.banker.length === 3 ? ` Banker now has ${handTotal(r.banker)}.` : ''),
    });
  }
  frames.push({
    p: r.player.length,
    b: r.banker.length,
    text:
      r.outcome === 'tie'
        ? `Tie at ${r.playerTotal}. Player and Banker bets push; Tie bets win 8 to 1.`
        : `${r.outcome === 'player' ? 'Player' : 'Banker'} wins ${Math.max(r.playerTotal, r.bankerTotal)} to ${Math.min(r.playerTotal, r.bankerTotal)}.`,
  });
  return frames;
}

export function GuidedHandDemo() {
  const [seed, setSeed] = useState(() => 0x0b4cca7a);
  const round = useMemo(() => dealSeededRound(seed), [seed]);
  const frames = useMemo(() => roundFrames(round), [round]);
  const [step, setStep] = useState(0);
  const f = frames[step];
  const go = (s: number) => {
    setStep(s);
    announce(frames[s].text);
  };
  return (
    <div className="space-y-3">
      <div className="felt flex flex-wrap gap-8 p-4">
        <Hand
          label={`Player${step > 0 || f.p ? ` · ${handTotal(round.player.slice(0, f.p))}` : ''}`}
          cards={round.player.slice(0, f.p)}
          size="md"
        />
        <Hand
          label={`Banker · ${handTotal(round.banker.slice(0, f.b))}`}
          cards={round.banker.slice(0, f.b)}
          size="md"
        />
      </div>
      <p className="min-h-[3rem]" aria-live="off">
        <span className="chip-label mr-2">
          Step {step + 1} / {frames.length}
        </span>
        {f.text}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-secondary" disabled={step === 0} onClick={() => go(step - 1)}>
          ← Back
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={step === frames.length - 1}
          onClick={() => go(step + 1)}
        >
          Next step →
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setSeed(randomSeed());
            setStep(0);
          }}
        >
          Deal a new hand
        </button>
        <span className="num text-xs text-muted">Hand #{formatSeed(seed)}</span>
      </div>
    </div>
  );
}

export function TableauDemo() {
  const [cell, setCell] = useState<{ bt: number; p3: number | null }>({ bt: 3, p3: 8 });
  const cols: (number | null)[] = [null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        Hover, tap or tab to any cell to see why the Banker draws (D) or stands (S).
      </p>
      <div className="overflow-x-auto">
        <table className="num border-separate border-spacing-0.5 text-center text-sm">
          <caption className="sr-only">
            Banker drawing rules: rows are the banker total, columns the player's third card
          </caption>
          <thead>
            <tr>
              <th scope="col" className="px-2 text-left text-xs text-muted">
                Banker ↓ / Player's 3rd →
              </th>
              {cols.map((c) => (
                <th key={String(c)} scope="col" className="px-1 text-xs text-muted">
                  {c === null ? 'Stood' : c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((bt) => (
              <tr key={bt}>
                <th scope="row" className="px-2 text-left">
                  {bt}
                </th>
                {cols.map((p3) => {
                  const draw = bankerDraws(bt, p3);
                  const active = cell.bt === bt && cell.p3 === p3;
                  return (
                    <td key={String(p3)}>
                      <button
                        type="button"
                        aria-label={`Banker ${bt}, ${p3 === null ? 'player stood' : `player third card ${p3}`}: ${draw ? 'draw' : 'stand'}`}
                        onMouseEnter={() => setCell({ bt, p3 })}
                        onFocus={() => setCell({ bt, p3 })}
                        onClick={() => setCell({ bt, p3 })}
                        className={`h-9 w-9 rounded font-bold ${draw ? 'bg-best/80 text-bg' : 'bg-surface2 text-ink'} ${active ? 'ring-2 ring-accent' : ''}`}
                      >
                        {draw ? 'D' : 'S'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rounded-lg bg-surface2 p-3 text-sm" role="status">
        <strong>
          Banker {cell.bt}, {cell.p3 === null ? 'Player stood' : `Player's third card ${cell.p3}`}:
        </strong>{' '}
        {explainBanker(cell.bt, cell.p3)}
      </p>
      <p className="text-xs text-muted">
        Banker 8 or 9 on two cards is a natural and never draws. The Player draws on 0–5 and stands on 6–7.
      </p>
    </div>
  );
}

export function ScoringDemo() {
  const [seed, setSeed] = useState(randomSeed);
  const cards = useMemo<Card[]>(() => {
    const rng = mulberry32(seed);
    return Array.from({ length: 2 + randInt(rng, 2) }, () => cardWithPoints(randInt(rng, 10), rng));
  }, [seed]);
  const [guess, setGuess] = useState<number | null>(null);
  const raw = cards.reduce((s, c) => s + cardPoints(c), 0);
  const total = raw % 10;
  return (
    <div className="space-y-3">
      <div className="felt p-4">
        <Hand label="What is this hand worth?" cards={cards} />
      </div>
      <div role="group" aria-label="Choose the total" className="flex flex-wrap gap-1">
        {Array.from({ length: 10 }, (_, i) => (
          <button
            key={i}
            type="button"
            disabled={guess !== null}
            onClick={() => setGuess(i)}
            className={`num h-11 w-11 rounded-lg font-bold disabled:opacity-100 ${guess === null ? 'bg-surface2 hover:ring-2 hover:ring-best' : i === total ? 'bg-best text-bg' : i === guess ? 'bg-mistake text-bg' : 'bg-surface2 opacity-60'}`}
          >
            {i}
          </button>
        ))}
      </div>
      {guess !== null && (
        <p role="status" className="text-sm">
          {guess === total ? '✓ ' : '✗ '}
          {cards.map((c) => cardPoints(c)).join(' + ')} = {raw}
          {raw >= 10 ? `; drop the tens digit → ${total}` : ''}. Tens and face cards count 0, aces count 1.
        </p>
      )}
      <button
        type="button"
        className="btn-secondary"
        onClick={() => {
          setSeed(randomSeed());
          setGuess(null);
        }}
      >
        Another hand
      </button>
    </div>
  );
}

const BEAD: Record<Short, string> = { B: 'bg-mistake text-bg', P: 'bg-best text-bg', T: 'bg-accent text-bg' };

export function StreaksDemo() {
  const [seed, setSeed] = useState(randomSeed);
  const shoe = useMemo(() => dealShoeOutcomes(mulberry32(seed)), [seed]);
  const ls = longestStreak(shoe);
  const { run, status, progress, result } = useTask('baccaratStreakStats');
  const exact = enumerateBaccarat(8).probs;
  const hist = result
    ? Object.entries(result.longest)
        .map(([k, v]) => ({ length: Number(k), share: v / result.shoes }))
        .sort((a, b) => a.length - b.length)
        .filter((d) => d.length <= 16)
    : [];
  const after = result ? result.afterBankerRun.B + result.afterBankerRun.P + result.afterBankerRun.T : 0;
  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-muted">
          One simulated 8-deck shoe ({shoe.length} hands). B = Banker, P = Player, T = Tie. Longest streak:{' '}
          <strong>
            {ls.length} {ls.side === 'B' ? 'Banker' : 'Player'}
          </strong>{' '}
          wins in a row.
        </p>
        <ol className="mt-2 flex flex-wrap gap-1" aria-label="Scoreboard of results">
          {shoe.map((o, i) => (
            <li
              key={i}
              className={`num flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${BEAD[o]}`}
            >
              {o}
            </li>
          ))}
        </ol>
        <button type="button" className="btn-secondary mt-2" onClick={() => setSeed(randomSeed())}>
          Deal another shoe
        </button>
      </div>
      <div className="border-t border-border pt-3">
        <button
          type="button"
          className="btn-primary"
          disabled={status === 'running'}
          onClick={() => run({ shoes: 10000, seed: randomSeed() })}
        >
          Simulate 10,000 shoes
        </button>
        {status === 'running' && <ProgressBar value={progress} label="Simulating shoes" />}
        {result && (
          <div className="mt-3 space-y-3">
            <SimpleBars
              label="Longest streak per shoe"
              data={hist.map((d) => ({ length: d.length, share: d.share }))}
              x="length"
              bars={[{ key: 'share', name: 'Share of shoes' }]}
              yFormat={(v) => `${Math.round(v * 100)}%`}
              height={200}
            />
            <p className="text-sm">
              A streak of 6 or more happened in{' '}
              <strong>
                {formatPercent(
                  Object.entries(result.longest)
                    .filter(([k]) => Number(k) >= 6)
                    .reduce((s, [, v]) => s + v, 0) / result.shoes,
                )}
              </strong>{' '}
              of {formatInt(result.shoes)} shoes. Long streaks are normal.
            </p>
            <ProbabilityBar
              label="Banker wins right after 3+ Banker wins (simulated)"
              p={result.afterBankerRun.B / after}
              ci={confidenceInterval95(result.afterBankerRun.B / after, after)}
              tone="accent"
            />
            <ProbabilityBar label="Banker wins on any hand (exact)" p={exact.banker} />
          </div>
        )}
      </div>
    </div>
  );
}

export function BetsDemo() {
  const ex = enumerateBaccarat(8);
  const pPair = Number(ex.pairProb.numerator) / Number(ex.pairProb.denominator);
  const rows = [
    { name: 'Banker', pays: '0.95 : 1 (5% commission)', pWin: ex.probs.banker, edge: ex.houseEdge.banker },
    { name: 'Player', pays: '1 : 1', pWin: ex.probs.player, edge: ex.houseEdge.player },
    { name: 'Tie', pays: '8 : 1', pWin: ex.probs.tie, edge: ex.houseEdge.tie },
    { name: 'Player Pair / Banker Pair', pays: '11 : 1', pWin: pPair, edge: ex.houseEdge.playerPair },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="num w-full min-w-[34rem] text-left text-sm">
        <caption className="mb-2 text-left text-muted">
          8-deck shoe, exact enumeration. Expected loss assumes 100 bets of $10.
        </caption>
        <thead className="text-muted">
          <tr>
            <th scope="col" className="py-2">
              Bet
            </th>
            <th scope="col">Pays</th>
            <th scope="col">Wins</th>
            <th scope="col">House edge</th>
            <th scope="col">Expected loss</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.name} className="border-t border-border">
              <th scope="row" className="py-2 font-semibold">
                {r.name}{' '}
                {i === 0 && (
                  <span className="ml-1 rounded bg-best/20 px-1.5 text-xs text-best">lowest edge</span>
                )}
              </th>
              <td>{r.pays}</td>
              <td>{formatPercent(r.pWin)}</td>
              <td className={r.edge > 0.05 ? 'font-bold text-mistake' : ''}>{formatPercent(r.edge)}</td>
              <td>${(1000 * r.edge).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
