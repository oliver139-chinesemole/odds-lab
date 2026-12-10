import { useMemo, useState } from 'react';
import { cardFromIndex, parseCards } from '../../../core/cards';
import { fracToNumber } from '../../../core/combinatorics';
import { formatInt, formatOneIn, formatPercent, formatSigned } from '../../../core/format';
import { formatSeed, mulberry32, randomSeed, shuffle } from '../../../core/rng';
import { MathPanel } from '../../../components/MathPanel';
import { Hand, PlayingCard } from '../../../components/PlayingCard';
import { ProbabilityBar } from '../../../components/ProbabilityBar';
import { NumberField, Segmented } from '../../../components/ui';
import { announce } from '../../../store/announce';
import { describeScore, evaluate } from '../evaluator';
import { callEV, HAND_RANKINGS, rankingFraction, requiredEquity } from '../probability';
import { ALL_CLASSES, OPENING_RANGES, parseRange, rangePercent } from '../ranges';

export function RankingsDemo() {
  return (
    <ol className="space-y-3">
      {HAND_RANKINGS.map((r, i) => {
        const p = fracToNumber(rankingFraction(r));
        return (
          <li key={r.name} className="rounded-xl border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="num w-6 text-right font-bold text-muted">{i + 1}</span>
                <span className="font-bold">{r.name}</span>
              </div>
              <div className="flex gap-1">
                {parseCards(r.example).map((c, k) => (
                  <PlayingCard key={k} card={c} size="xs" />
                ))}
              </div>
            </div>
            <p className="num mt-1 text-sm text-muted">
              {formatInt(r.count)} of 2,598,960 · {formatPercent(p)} · {formatOneIn(p)}
            </p>
            <MathPanel derivation={r.derivation} />
          </li>
        );
      })}
    </ol>
  );
}

const STREETS = ['Preflop', 'Flop', 'Turn', 'River', 'Showdown'] as const;

export function GuidedHandDemo() {
  const [seed, setSeed] = useState(0x0b0d1e55);
  const [step, setStep] = useState(0);
  const deal = useMemo(() => {
    const d = shuffle(
      Array.from({ length: 52 }, (_, i) => i),
      mulberry32(seed),
    );
    return { you: d.slice(0, 2), them: d.slice(2, 4), board: d.slice(4, 9) };
  }, [seed]);
  const shown = [0, 3, 4, 5, 5][step];
  const you = evaluate([...deal.you, ...deal.board]);
  const them = evaluate([...deal.them, ...deal.board]);
  const texts = [
    'Blinds are posted and you each get two hole cards. First betting round: fold, call or raise.',
    'The flop: three shared cards. Everyone left can use them. Second betting round.',
    'The turn: a fourth shared card. Third betting round.',
    'The river: the last shared card. Final betting round.',
    `Showdown. You: ${describeScore(you).toLowerCase()}. Opponent: ${describeScore(them).toLowerCase()}. ${you > them ? 'You win the pot.' : them > you ? 'Your opponent wins.' : 'Split pot.'}`,
  ];
  return (
    <div className="space-y-3">
      <div className="felt space-y-4 p-4">
        <div className="flex flex-wrap gap-6">
          <Hand
            label="Opponent"
            cards={deal.them.map(cardFromIndex)}
            hideFirst={step < 4}
            hideSecond={step < 4}
          />
          <Hand label="Board" cards={deal.board.slice(0, shown).map(cardFromIndex)} />
        </div>
        <Hand label="You" cards={deal.you.map(cardFromIndex)} />
      </div>
      <p className="min-h-[3rem]">
        <span className="chip-label mr-2">{STREETS[step]}</span>
        {texts[step]}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-secondary"
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
        >
          ← Back
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={step === 4}
          onClick={() => {
            setStep(step + 1);
            announce(texts[step + 1]);
          }}
        >
          Next street →
        </button>
        <button type="button" className="btn-ghost" onClick={() => (setSeed(randomSeed()), setStep(0))}>
          Deal again
        </button>
        <span className="num text-xs text-muted">Hand #{formatSeed(seed)}</span>
      </div>
    </div>
  );
}

export function PotOddsDemo() {
  const [pot, setPot] = useState(100);
  const [bet, setBet] = useState(50);
  const [eq, setEq] = useState(35);
  const potAfter = pot + bet;
  const need = requiredEquity(potAfter, bet);
  const ev = callEV(eq / 100, potAfter, bet);
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <NumberField label="Pot before the bet" value={pot} min={0} onChange={setPot} />
        <NumberField label="Bet you face" value={bet} min={1} onChange={setBet} />
        <NumberField
          label="Your equity"
          value={eq}
          min={0}
          max={100}
          step={0.5}
          suffix="%"
          onChange={setEq}
        />
      </div>
      <ProbabilityBar
        label="Equity needed to call"
        p={need}
        tone="accent"
        detail={`${bet} to call into a final pot of ${potAfter + bet}: ${bet} ÷ ${potAfter + bet}`}
      />
      <ProbabilityBar label="Your equity" p={eq / 100} tone={eq / 100 >= need ? 'best' : 'mistake'} />
      <p className="num text-lg">
        EV of calling:{' '}
        <strong className={ev >= 0 ? 'text-best' : 'text-mistake'}>{formatSigned(ev, 2)}</strong> chips →{' '}
        {ev >= 0 ? 'call' : 'fold'}
      </p>
    </div>
  );
}

export function RangesDemo() {
  const [pos, setPos] = useState<keyof typeof OPENING_RANGES>('BTN');
  const labels = useMemo(() => new Set(parseRange(OPENING_RANGES[pos].range)), [pos]);
  return (
    <div className="space-y-3">
      <Segmented
        label="Position"
        value={pos}
        onChange={setPos}
        options={(['UTG', 'MP', 'CO', 'BTN', 'SB'] as const).map((p) => ({ value: p, label: p }))}
      />
      <p className="text-sm">
        <strong>{OPENING_RANGES[pos].label}:</strong> open-raise{' '}
        <span className="font-mono">{OPENING_RANGES[pos].range}</span> (
        {formatPercent(rangePercent([...labels]), 1)} of hands). Simplified for beginners.
      </p>
      <div
        className="grid w-full max-w-md grid-cols-13 gap-px"
        style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}
        role="img"
        aria-label={`Opening range for ${pos}: ${OPENING_RANGES[pos].range}`}
      >
        {ALL_CLASSES.map((c) => (
          <div
            key={c.label}
            className={`flex aspect-square items-center justify-center rounded-sm text-[9px] font-bold sm:text-[10px] ${labels.has(c.label) ? 'bg-best text-bg' : 'bg-surface2 text-muted'}`}
            aria-hidden="true"
          >
            {c.label}
          </div>
        ))}
      </div>
    </div>
  );
}
