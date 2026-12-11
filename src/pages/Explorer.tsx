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
import { CountUpProvider } from '../components/pages/CountUp';
import {
  IconBrain,
  IconCompass,
  IconDice,
  IconPractice,
  IconSpark,
  IconTarget,
} from '../components/club/Icons';

const TOOLS = [
  { id: 'outs', label: 'Poker outs', Icon: IconTarget, tone: 'pop2' },
  { id: 'equity', label: 'Poker equity', Icon: IconBrain, tone: 'pop3' },
  { id: 'potodds', label: 'Pot odds', Icon: IconCompass, tone: 'pop1' },
  { id: 'bust', label: 'Blackjack bust chance', Icon: IconPractice, tone: 'best' },
  { id: 'dice', label: 'Dice sums', Icon: IconDice, tone: 'pop4' },
  { id: 'roulette', label: 'Roulette bets', Icon: IconSpark, tone: 'mistake' },
  { id: 'craps', label: 'Craps bets', Icon: IconDice, tone: 'accent' },
] as const;
/** Icon bubble colors per tool (theme tokens). */
const TONE: Record<(typeof TOOLS)[number]['tone'], string> = {
  pop1: 'bg-pop1/20 text-pop1',
  pop2: 'bg-pop2/20 text-pop2',
  pop3: 'bg-pop3/20 text-pop3',
  pop4: 'bg-pop4/20 text-pop4',
  best: 'bg-best/20 text-best',
  mistake: 'bg-mistake/20 text-mistake',
  accent: 'bg-accent/20 text-accent',
};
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
          <h1 className="text-4xl font-bold">Probability Explorer</h1>
          <p className="mt-1 max-w-2xl text-muted">
            Every calculator in one place. The link updates as you change inputs, so you can share exactly
            what you see.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={copy}>
          {copied ? 'Link copied ✓' : 'Copy link'}
        </button>
      </header>
      <nav aria-label="Calculators">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {TOOLS.map(({ id, label, Icon, tone }) => (
            <li key={id}>
              <Link
                to={`/explorer?tool=${id}`}
                aria-current={tool === id ? 'page' : undefined}
                className={`flex h-full items-center gap-2 rounded-[18px] border-2 p-2.5 font-display text-[15px] font-semibold leading-tight transition-transform hover:-translate-y-0.5 ${
                  tool === id
                    ? 'border-goldFill bg-surface shadow-[0_4px_0_rgb(var(--gold-deep))]'
                    : 'border-border/70 bg-surface2/70 hover:border-goldFill/70'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${TONE[tone]}`}
                >
                  <Icon size={20} />
                </span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <CountUpProvider>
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
      </CountUpProvider>
      <p className="text-xs text-muted">Shared links contain only the calculator inputs.</p>
    </div>
  );
}
