import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { cardIndex, parseCards } from '../core/cards';
import { ProbabilityBar } from '../components/ProbabilityBar';
import { NumberField, Section, Segmented, Toggle } from '../components/ui';
import { DiceGridDemo } from '../features/lessons/demos/BasicsDemos';
import { bustIfHit } from '../games/blackjack/probability';
import { EquityCalculator, OutsCalculator, type EquityState } from '../games/poker/components/OddsTools';
import { PotOddsDemo } from '../games/poker/components/PokerDemos';
import { intToCode } from '../games/poker/ranges';
import { BetsTableDemo } from '../games/roulette/components/RouletteDemos';
import { BetsDemo as CrapsBets } from '../games/craps/components/CrapsDemos';
import { STATIC_META, usePageMeta } from '../seo';

const TOOLS = [
  { id: 'outs', label: 'Poker outs' },
  { id: 'equity', label: 'Poker equity' },
  { id: 'potodds', label: 'Pot odds' },
  { id: 'bust', label: 'Blackjack bust chance' },
  { id: 'dice', label: 'Dice sums' },
  { id: 'roulette', label: 'Roulette bets' },
  { id: 'craps', label: 'Craps bets' },
] as const;
type ToolId = (typeof TOOLS)[number]['id'];

const toCodes = (xs: number[]) => xs.map(intToCode).join('');
function fromCodes(s: string | null, max: number): number[] | undefined {
  if (!s) return undefined;
  try {
    const ids = parseCards(s).map(cardIndex);
    return [...new Set(ids)].slice(0, max);
  } catch {
    return undefined;
  }
}

function BustCalc({ params, set }: { params: URLSearchParams; set: (p: Record<string, string>) => void }) {
  const total = Math.min(21, Math.max(4, Number(params.get('total') ?? 16) || 16));
  const soft = params.get('soft') === '1';
  const decks = (
    ['1', '2', '6', '8'].includes(params.get('decks') ?? '') ? Number(params.get('decks')) : 'infinite'
  ) as number | 'infinite';
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-4">
        <NumberField
          label="Your total"
          value={total}
          min={4}
          max={21}
          onChange={(v) => set({ total: String(Math.round(v)) })}
        />
        <Toggle label="Soft hand" checked={soft} onChange={(v) => set({ soft: v ? '1' : '0' })} />
        <Segmented
          label="Shoe"
          value={String(decks)}
          onChange={(v) => set({ decks: v })}
          options={['infinite', '1', '2', '6', '8'].map((d) => ({
            value: d,
            label: d === 'infinite' ? 'Infinite' : `${d} deck${d === '1' ? '' : 's'}`,
          }))}
        />
      </div>
      <ProbabilityBar
        label={`${soft ? 'Soft' : 'Hard'} ${total}: the next card busts you`}
        p={bustIfHit(total, soft, decks)}
        tone="mistake"
        detail={
          decks === 'infinite'
            ? 'Infinite deck: tens are 4/13.'
            : 'Fresh shoe; your own cards are not removed in this quick calculator.'
        }
      />
    </div>
  );
}

export default function Explorer() {
  usePageMeta(STATIC_META.explorer);
  const [params, setParams] = useSearchParams();
  const tool = (TOOLS.some((t) => t.id === params.get('tool')) ? params.get('tool') : 'outs') as ToolId;
  const [copied, setCopied] = useState(false);

  const set = useCallback(
    (patch: Record<string, string>) =>
      setParams(
        (p) => {
          const next = new URLSearchParams(p);
          for (const [k, v] of Object.entries(patch)) next.set(k, v);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  // Initial values are read once per tool so typing doesn't fight the URL.
  const initial = useMemo(
    () => ({
      hero: fromCodes(params.get('hero'), 2),
      board: fromCodes(params.get('board'), tool === 'outs' ? 4 : 5),
      villain: fromCodes(params.get('villain'), 2),
      mode: (['hand', 'range', 'random'].includes(params.get('mode') ?? '')
        ? params.get('mode')
        : undefined) as EquityState['mode'] | undefined,
      range: params.get('range') ?? undefined,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tool],
  );

  const onOuts = useCallback(
    (s: { hero: number[]; board: number[] }) => set({ hero: toCodes(s.hero), board: toCodes(s.board) }),
    [set],
  );
  const onEquity = useCallback(
    (s: EquityState) =>
      set({
        hero: toCodes(s.hero),
        villain: toCodes(s.villain),
        board: toCodes(s.board),
        mode: s.mode,
        range: s.range,
      }),
    [set],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Probability Explorer</h1>
          <p className="text-muted">
            Every calculator in one place. The link updates as you change inputs, so you can share exactly
            what you see.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={copy}>
          {copied ? 'Link copied ✓' : 'Copy link'}
        </button>
      </header>
      <nav aria-label="Calculators" className="flex flex-wrap gap-1">
        {TOOLS.map((t) => (
          <Link
            key={t.id}
            to={`/explorer?tool=${t.id}`}
            aria-current={tool === t.id ? 'page' : undefined}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${tool === t.id ? 'bg-best text-bg' : 'bg-surface2 hover:bg-surface'}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <Section title={TOOLS.find((t) => t.id === tool)!.label}>
        {tool === 'outs' && (
          <OutsCalculator
            key="outs"
            initialHero={initial.hero}
            initialBoard={initial.board}
            onState={onOuts}
          />
        )}
        {tool === 'equity' && <EquityCalculator key="equity" initial={initial} onState={onEquity} />}
        {tool === 'potodds' && <PotOddsDemo />}
        {tool === 'bust' && <BustCalc params={params} set={set} />}
        {tool === 'dice' && <DiceGridDemo />}
        {tool === 'roulette' && <BetsTableDemo />}
        {tool === 'craps' && <CrapsBets />}
      </Section>
      <p className="text-xs text-muted">Shared links contain only the calculator inputs.</p>
    </div>
  );
}
