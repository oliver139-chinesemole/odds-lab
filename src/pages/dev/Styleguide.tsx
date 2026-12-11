/**
 * DEV ONLY (redesign spec §7, step A): the "Midnight Card Club" style tile and four mocked screens,
 * built from the real components with real engine data. Not in the production build: App.tsx only
 * registers these routes when import.meta.env.DEV is true.
 *
 *   /styleguide                tokens, type, buttons, Ace, chip nodes, table corner, feedback
 *   /styleguide/home           Home
 *   /styleguide/map            Blackjack world map
 *   /styleguide/hand           a blackjack hand in progress with feedback
 *   /styleguide/results        a ★★★ results screen
 *
 * Query: ?theme=dark|light, ?motion=reduce.
 */
import '../../design/club.css';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { parseCards } from '../../core/cards';
import { formatSigned } from '../../core/format';
import {
  ChipNode,
  ChipStack,
  ClubCard,
  FeltTable,
  ProgressRing,
  blackjackFeltText,
} from '../../components/club/GamePieces';
import { AceDialogue, FeedbackCard, StreakChip } from '../../components/club/Feedback';
import { HomeHero, QuickPlay, WorldTiles } from '../../components/club/Home';
import { ResultsPanel } from '../../components/club/Results';
import { ClubShell, type TabId } from '../../components/club/Shell';
import { Star } from '../../components/club/Icons';
import { Ace, AceHead, ACE_MOODS, ACE_POSES } from '../../components/mascot/Ace';
import { ACE_LINES } from '../../content/ace';
import type { WorldId } from '../../design/worlds';
import { gradeSession } from '../../features/campaign/grading';
import { getLevel, getWorld, worldStars, WORLDS } from '../../features/campaign/levels';
import { WorldMap } from '../../features/campaign/map/WorldMap';
import type { SessionLog } from '../../features/campaign/types';
import type { DecisionLog } from '../../features/trainer/types';
import { DEFAULT_RULES } from '../../games/blackjack/rules';
import type { StrategyTable } from '../../games/blackjack/strategy';
import { loadStrategy } from '../../games/blackjack/strategyClient';
import { EMPTY_PROGRESS, useApp, type ProgressState } from '../../store/appStore';
import { useReducedMotion } from '../../store/hooks';

/** A mid-campaign player: Basics done, some Baccarat, Blackjack up to "Soft hands". */
const lv = (stars: 1 | 2 | 3) => ({ stars, bestAccuracy: 0.9, completions: 1, lastPlayed: 1765400000000 });
const FIXTURE: ProgressState = {
  ...EMPTY_PROGRESS,
  campaign: {
    badges: ['badge-basics'],
    levels: {
      'basics-01': lv(3),
      'basics-02': lv(3),
      'basics-03': lv(3),
      'basics-04': lv(2),
      'basics-05': lv(3),
      'basics-06': lv(2),
      'bac-01': lv(3),
      'bac-02': lv(2),
      'bac-03': lv(3),
      'bj-01': lv(3),
      'bj-02': lv(3),
      'bj-03': lv(2),
      'bj-04': lv(3),
      'bj-05': lv(1),
      'bj-06': lv(2),
      'rl-01': lv(2),
    },
  },
};

/** Applies the new design to <html> while a dev page is open. */
function DesignScope({ world, children }: { world?: WorldId; children: ReactNode }) {
  const [q] = useSearchParams();
  const settingTheme = useApp((s) => s.settings.theme);
  const settingReduced = useReducedMotion();
  const theme = q.get('theme') ?? settingTheme;
  const reduced = q.get('motion') === 'reduce' || settingReduced;
  // Set before the first child renders, so children that measure colors see the new tokens.
  useState(() => {
    document.documentElement.dataset.design = 'club';
    document.documentElement.dataset.theme = theme === 'light' ? 'light' : 'dark';
  });
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.design = 'club';
    el.dataset.theme = theme === 'light' ? 'light' : 'dark';
    el.dataset.motion = reduced ? 'reduce' : 'full';
    if (world) el.dataset.world = world;
    return () => {
      delete el.dataset.design;
      delete el.dataset.world;
    };
  }, [theme, reduced, world]);
  return <>{children}</>;
}

const useReduced = () => {
  const [q] = useSearchParams();
  const settingReduced = useReducedMotion();
  return q.get('motion') === 'reduce' || settingReduced;
};

export default function Styleguide() {
  const { '*': sub } = useParams();
  const page = sub?.split('/')[0] ?? '';
  const world: WorldId | undefined =
    page === 'map' || page === 'hand' || page === 'results' ? 'blackjack' : undefined;
  return (
    <DesignScope world={world}>
      {page === 'home' ? (
        <MockHome />
      ) : page === 'map' ? (
        <MockMap />
      ) : page === 'hand' ? (
        <MockHand />
      ) : page === 'results' ? (
        <MockResults />
      ) : (
        <StyleTile />
      )}
    </DesignScope>
  );
}

function Shell({ tab, children }: { tab?: TabId; children: ReactNode }) {
  return (
    <ClubShell progress={FIXTURE} tab={tab}>
      {children}
    </ClubShell>
  );
}

// ---- Mock 1: Home ----------------------------------------------------------------------------

function MockHome() {
  const reduced = useReduced();
  return (
    <Shell tab="home">
      <div className="space-y-10">
        <HomeHero progress={FIXTURE} reducedMotion={reduced} />
        <section aria-labelledby="worlds-h" className="space-y-3">
          <h2 id="worlds-h" className="text-3xl font-bold">
            Worlds
          </h2>
          <WorldTiles progress={FIXTURE} />
        </section>
        <section aria-labelledby="path-h" className="space-y-3">
          <h2 id="path-h" className="text-3xl font-bold">
            Recommended learning path
          </h2>
          <p className="text-sm text-muted">
            Every step is open; this is just the order we suggest.{' '}
            <Link
              to="/placement"
              className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4"
            >
              Know some already? Take the 2-minute placement check
            </Link>
          </p>
          <ol className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0">
            {(['basics', 'baccarat', 'roulette', 'blackjack', 'poker'] as const).map((id, i) => {
              const w = getWorld(id)!;
              const done = worldStars(FIXTURE, w) > 0;
              return (
                <li key={id} data-world={id} className="card flex shrink-0 items-center gap-3 !p-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-lg font-bold ${done ? 'bg-best text-bg' : 'bg-surface2 text-ink'}`}
                    aria-hidden="true"
                  >
                    {done ? '✓' : i + 1}
                  </span>
                  <span className="font-display font-semibold leading-tight">{w.title}</span>
                </li>
              );
            })}
          </ol>
        </section>
        <section aria-labelledby="quick-h" className="space-y-3">
          <h2 id="quick-h" className="text-3xl font-bold">
            Quick play
          </h2>
          <QuickPlay />
        </section>
      </div>
    </Shell>
  );
}

// ---- Mock 2: Blackjack world map ------------------------------------------------------------

function MockMap() {
  const reduced = useReduced();
  const world = getWorld('blackjack')!;
  const stars = worldStars(FIXTURE, world);
  return (
    <Shell tab="campaign">
      <div className="space-y-4" data-world="blackjack">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <Link to="/campaign" className="underline">
            Campaign
          </Link>{' '}
          / {world.title}
        </nav>
        <header
          className="gold-foil suit-texture relative overflow-hidden rounded-[28px] p-5 text-white shadow-lg sm:p-7"
          style={{
            background:
              'radial-gradient(100% 120% at 100% 0%, rgb(255 255 255 / 0.25), transparent 45%), linear-gradient(150deg, rgb(var(--world-1)) 0%, rgb(var(--world-1)) 35%, rgb(var(--world-3)) 100%)',
          }}
        >
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-white/90">
            World 2
          </p>
          <h1 className="text-4xl font-bold sm:text-5xl">{world.title}</h1>
          <p className="mt-1 max-w-md text-white/90">{world.subtitle}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="num flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1 font-display text-lg font-semibold">
              <Star filled size={20} /> {stars} / {world.levels.length * 3}
            </span>
            <span className="rounded-full bg-black/30 px-3 py-1 text-sm font-semibold">
              Badge: {world.badge.name}
            </span>
          </div>
        </header>
        <WorldMap world={world} progress={FIXTURE} reducedMotion={reduced} />
      </div>
    </Shell>
  );
}

// ---- Mock 3: a blackjack hand in progress, with feedback -----------------------------------

function useStrategy(): StrategyTable | null {
  const [t, setT] = useState<StrategyTable | null>(null);
  useEffect(() => {
    let live = true;
    void loadStrategy(DEFAULT_RULES).then((x) => live && setT(x));
    return () => {
      live = false;
    };
  }, []);
  return t;
}

function MockHand() {
  const reduced = useReduced();
  const t = useStrategy();
  const cell = t?.hard[11][6];
  const ev = (k: 'double' | 'hit' | 'stand') => cell?.evs[k] ?? 0;
  return (
    <Shell tab="practice">
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h1 className="text-4xl font-bold">Blackjack</h1>
          <StreakChip count={5} />
        </div>
        <nav aria-label="Blackjack sections" className="flex gap-1 overflow-x-auto">
          {['Learn', 'Odds', 'Strategy', 'Train', 'Play'].map((x) => (
            <span
              key={x}
              className={`rounded-full px-3 py-1.5 font-display text-sm font-semibold sm:px-4 sm:text-base ${x === 'Play' ? 'bg-goldFill text-onAccent' : 'bg-surface2 text-ink/85'}`}
            >
              {x}
            </span>
          ))}
        </nav>
        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <FeltTable print={blackjackFeltText(DEFAULT_RULES)} printTop="36%">
            <div className="flex min-h-[400px] flex-col justify-between gap-24 py-2">
              <div className="flex flex-col items-center gap-1">
                <span className="rounded-full bg-black/30 px-3 py-0.5 text-sm font-semibold">
                  Dealer shows 6
                </span>
                <div className="flex gap-2">
                  <ClubCard card={parseCards('6s')[0]} />
                  <ClubCard faceDown />
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-end gap-2">
                  {parseCards('6d 5c').map((c, i) => (
                    <ClubCard key={i} card={c} />
                  ))}
                  <ClubCard card={parseCards('9h')[0]} sideways className="ml-4" />
                  <span className="ml-1 flex flex-col items-center">
                    <ChipStack amount={100} label="Bet: 50, doubled to 100" />
                  </span>
                </div>
                <span className="rounded-full bg-black/30 px-3 py-0.5 text-sm font-semibold">
                  You · 20 · doubled
                </span>
              </div>
            </div>
          </FeltTable>
          <aside className="glass space-y-2 p-4" aria-label="Odds for this hand">
            <p className="font-display text-sm font-semibold uppercase tracking-widest text-accent">
              Your hand
            </p>
            <p className="font-display text-2xl font-semibold">Hard 11 vs dealer 6</p>
            {t ? (
              <ul className="num space-y-1.5">
                {(['double', 'hit', 'stand'] as const).map((k) => (
                  <li
                    key={k}
                    className={`flex justify-between rounded-xl px-3 py-1.5 ${k === cell!.ranked[0] ? 'bg-best/20 font-bold' : 'bg-surface2/70'}`}
                  >
                    <span className="capitalize">{k}</span>
                    <span>{formatSigned(ev(k), 3)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex items-center gap-2">
                <Ace size={56} pose="shuffle" mood="thinking" animate={!reduced} />
                <span className="text-sm text-muted">{ACE_LINES.busy}</span>
              </div>
            )}
            <p className="text-xs text-muted">
              EV per hand, in units of your starting bet. 6 decks, S17, DAS.
            </p>
            <p className="rounded-xl bg-mistake/15 px-3 py-2 text-xs font-semibold">
              House edge with perfect play: {t ? `${(-t.overallEV * 100).toFixed(2)}%` : '…'}. The house still
              wins over time.
            </p>
          </aside>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Your action">
          {['Hit', 'Stand', 'Double', 'Split'].map((a) => (
            <button key={a} type="button" disabled className="btn-secondary min-w-[5.5rem]">
              {a}
            </button>
          ))}
          <span className="self-center text-sm text-muted">Dealer’s turn…</span>
        </div>
        <FeedbackCard
          correct
          title="Double down on 11 against a 6"
          streak={5}
          world="blackjack"
          reducedMotion={reduced}
        >
          {t ? (
            <>
              Doubling is worth <strong>{formatSigned(ev('double'), 3)}</strong> per hand, against{' '}
              {formatSigned(ev('hit'), 3)} for hitting. A 6 is the dealer’s worst upcard, so you put more on
              the table.
            </>
          ) : (
            '…'
          )}
        </FeedbackCard>
      </div>
    </Shell>
  );
}

// ---- Mock 4: a ★★★ results screen -----------------------------------------------------------

function MockResults() {
  const reduced = useReduced();
  const level = getLevel('bj-15')!;
  const log: SessionLog = useMemo(() => {
    const decisions: DecisionLog[] = Array.from({ length: 30 }, (_, i) => ({
      spot: `hand-${i}`,
      choice: i % 15 === 7 ? 'stand' : 'hit',
      bestChoice: 'hit',
      evLoss: i % 15 === 7 ? 0.21 : 0,
      timeMs: 2400 + ((i * 397) % 2000),
    }));
    return {
      levelId: level.id,
      decisions,
      hintsUsed: 0,
      roundsCompleted: 30,
      roundsPlanned: 30,
      timerSec: level.setup.timerSec,
      chips: { start: 1000, end: 940, expected: -6.4 },
    };
  }, [level]);
  const grade = gradeSession(level, log);
  return (
    <Shell tab="campaign">
      <ResultsPanel level={level} grade={grade} log={log} newBest reducedMotion={reduced} />
    </Shell>
  );
}

// ---- The style tile ---------------------------------------------------------------------------

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

const SWATCHES: [string, string][] = [
  ['bg', 'Page'],
  ['surface', 'Card'],
  ['surface-2', 'Raised'],
  ['felt', 'Table felt'],
  ['rail', 'Table rail'],
  ['gold-fill', 'Gold (buttons)'],
  ['accent', 'Gold (text, stars)'],
  ['best', 'Correct'],
  ['mistake', 'Mistake'],
  ['pop-1', 'Pop: pink'],
  ['pop-2', 'Pop: sky'],
  ['pop-3', 'Pop: violet'],
  ['pop-4', 'Pop: tangerine'],
  ['ink', 'Text'],
  ['muted', 'Muted text'],
];
const PAIRS: [string, string, number][] = [
  ['ink', 'bg', 4.5],
  ['muted', 'bg', 4.5],
  ['muted', 'surface-2', 4.5],
  ['best', 'surface', 4.5],
  ['mistake', 'surface', 4.5],
  ['accent', 'bg', 4.5],
  ['on-accent', 'gold-fill', 4.5],
  ['felt-ink', 'felt', 4.5],
];

function rgbOf(el: Element, v: string): number[] {
  return getComputedStyle(el).getPropertyValue(`--${v}`).trim().split(/\s+/).map(Number);
}
function contrast(a: number[], b: number[]): number {
  const lum = (c: number[]) => {
    const [r, g, bl] = c.map((x) => {
      const s = x / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function Palette({ theme }: { theme: 'dark' | 'light' }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ratios, setRatios] = useState<string[]>([]);
  const [hex, setHex] = useState<Record<string, string>>({});
  useEffect(() => {
    // Measure after the stylesheet and the design attribute have both applied (dev CSS loads async).
    let raf = 0;
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      if (!getComputedStyle(el).getPropertyValue('--on-accent').trim()) {
        raf = requestAnimationFrame(measure);
        return;
      }
      const hexOf = (v: string) =>
        `#${rgbOf(el, v)
          .map((x) => x.toString(16).padStart(2, '0'))
          .join('')}`;
      setRatios(PAIRS.map(([f, b]) => contrast(rgbOf(el, f), rgbOf(el, b)).toFixed(2)));
      setHex(Object.fromEntries(SWATCHES.map(([v]) => [v, hexOf(v)])));
    };
    raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div
      ref={ref}
      className={`theme-${theme} rounded-[24px] border border-border p-4`}
      style={{ background: 'rgb(var(--bg))', color: 'rgb(var(--ink))' }}
    >
      <p className="font-display text-xl font-semibold">
        {theme === 'dark' ? 'Midnight (dark)' : 'Cream (light)'}
      </p>
      <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {SWATCHES.map(([v, name]) => (
          <li key={v} className="text-xs">
            <span
              className="block h-12 rounded-xl ring-1 ring-black/10"
              style={{ background: `rgb(var(--${v}))` }}
            />
            <span className="mt-1 block font-semibold">{name}</span>
            <span className="num block opacity-80">{hex[v]}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm font-semibold">Contrast (WCAG AA needs 4.5 for text)</p>
      <ul className="num mt-1 grid grid-cols-2 gap-x-4 text-sm">
        {PAIRS.map(([f, b, min], i) => (
          <li key={f + b} className="flex justify-between">
            <span>
              {f} on {b}
            </span>
            <span className={Number(ratios[i]) >= min ? '' : 'font-bold underline'}>{ratios[i]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StyleTile() {
  const reduced = useReduced();
  const [q] = useSearchParams();
  const { pathname } = useLocation();
  const theme = q.get('theme') === 'light' ? 'light' : 'dark';
  const link = (params: string) => `${pathname}?${params}`;
  return (
    <Shell>
      <div className="space-y-10">
        <header className="space-y-2">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-accent">
            Style tile · dev only
          </p>
          <h1 className="text-5xl font-bold">Midnight Card Club</h1>
          <p className="max-w-2xl text-muted">
            A cozy card club at night: warm, colorful and game-like, but not a slot machine. Rewards celebrate
            decisions, never winnings.
          </p>
          <p className="flex flex-wrap gap-2 text-sm">
            <Link
              className="btn-secondary !min-h-0 py-1"
              to={link(`theme=${theme === 'dark' ? 'light' : 'dark'}`)}
            >
              Switch to {theme === 'dark' ? 'cream' : 'midnight'}
            </Link>
            {['home', 'map', 'hand', 'results'].map((m) => (
              <Link
                key={m}
                className="btn-ghost !min-h-0 py-1 underline"
                to={`/styleguide/${m}?theme=${theme}`}
              >
                Mock: {m}
              </Link>
            ))}
          </p>
        </header>

        <Section title="Color">
          <div className="grid gap-4 lg:grid-cols-2">
            <Palette theme="dark" />
            <Palette theme="light" />
          </div>
          <p className="text-sm text-muted">
            World palettes (they drive the map, the world header and Ace’s visor):
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {WORLDS.map((w) => (
              <li
                key={w.id}
                data-world={w.id}
                className="card flex flex-col items-center gap-2 !p-3 text-center"
              >
                <span className="flex gap-1">
                  {[1, 2, 3].map((n) => (
                    <span
                      key={n}
                      className="h-6 w-6 rounded-full ring-1 ring-black/20"
                      style={{ background: `rgb(var(--world-${n}))` }}
                    />
                  ))}
                </span>
                <Ace size={56} world={w.id as WorldId} animate={false} />
                <span className="text-xs font-bold">{w.title}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Type">
          <div className="card space-y-2">
            <p className="font-display text-6xl font-bold leading-none">Odds Lab</p>
            <p className="font-display text-4xl font-bold">World 2: Blackjack</p>
            <p className="font-display text-2xl font-semibold">Hit or stand on hard totals</p>
            <p className="text-lg">Body, Nunito 18: the dealer must hit until 17, so a 6 up busts often.</p>
            <p>Body, Nunito 16: every probability on this site comes from the game engines.</p>
            <p className="text-sm text-muted">Small, Nunito 14 muted: hands per hour is your estimate.</p>
            <p className="num font-display text-3xl font-bold">
              1,326 · 42.28% · −0.540 · 2,598,960{' '}
              <span className="text-base font-normal text-muted">(tabular numerals)</span>
            </p>
          </div>
        </Section>

        <Section title="Buttons, cards and badges">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={`btn-primary px-6 py-3 text-lg ${reduced ? '' : 'anim-glow'}`}>
              Continue campaign ›
            </button>
            <button type="button" className="btn-primary">
              Next level ›
            </button>
            <button type="button" className="btn-secondary">
              Retry
            </button>
            <button type="button" className="btn-ghost">
              World map
            </button>
            <button type="button" className="btn-secondary" disabled>
              Disabled
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card">
              <p className="font-display text-xl font-semibold">Card</p>
              <p className="text-sm text-muted">Lifted indigo surface, soft inner highlight, 20px radius.</p>
            </div>
            <div className="felt-surface p-4">
              <div className="glass p-3">
                <p className="font-display font-semibold">Glass HUD</p>
                <p className="text-sm">Odds and EV overlays on tables.</p>
              </div>
            </div>
            <div className="card flex items-center gap-4">
              <ProgressRing value={0.62} size={72} stroke={8}>
                <span className="num text-sm font-extrabold">28/45</span>
              </ProgressRing>
              <div className="space-y-2">
                <StreakChip count={5} />
                <p className="flex gap-0.5">
                  <Star filled size={22} />
                  <Star filled size={22} />
                  <Star filled={false} size={22} />
                </p>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Ace: 8 moods">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ACE_MOODS.map((m, i) => (
              <li key={m} className="card flex flex-col items-center !p-3">
                <Ace mood={m} size={110} animate={!reduced} blinkDelay={i * 0.6} />
                <span className="font-display font-semibold">{m}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Ace: 6 poses">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {ACE_POSES.map((p, i) => (
              <li key={p} className="card flex flex-col items-center !p-3">
                <Ace
                  pose={p}
                  mood={p === 'cheer' ? 'celebrating' : p === 'point' ? 'teaching' : 'happy'}
                  size={110}
                  animate={!reduced}
                  blinkDelay={i * 0.7}
                />
                <span className="font-display font-semibold">{p}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
            <AceHead size={40} /> Header logo head
          </div>
        </Section>

        <Section title="Ace: dialogue (level intro), with typing and a talking mouth">
          <AceDialogue
            world="blackjack"
            reducedMotion={reduced}
            lines={[
              'Welcome to the Blackjack table! The dealer has no choices: they hit until 17.',
              'You do have choices, and every one of them has an expected value. Let’s find the best ones.',
            ]}
          />
        </Section>

        <Section title="Map nodes">
          <div className="card flex flex-wrap items-end justify-around gap-6" data-world="blackjack">
            <Labeled label="lesson · 3★">
              <ChipNode kind="lesson" state="done" stars={3} />
            </Labeled>
            <Labeled label="drill · 2★">
              <ChipNode kind="drill" state="done" stars={2} />
            </Labeled>
            <Labeled label="scenario · current">
              <ChipNode kind="scenario" state="current" stars={0} />
            </Labeled>
            <Labeled label="lesson · open">
              <ChipNode kind="lesson" state="open" stars={0} />
            </Labeled>
            <Labeled label="drill · locked">
              <ChipNode kind="drill" state="locked" />
            </Labeled>
            <Labeled label="boss · locked">
              <ChipNode kind="boss" state="locked" requirement={20} />
            </Labeled>
          </div>
        </Section>

        <Section title="Table corner">
          <div data-world="blackjack">
            <FeltTable print={blackjackFeltText(DEFAULT_RULES)} printTop="36%">
              <div className="flex flex-col items-center gap-24 py-2">
                <div className="flex gap-2">
                  <ClubCard card={parseCards('10d')[0]} />
                  <ClubCard card={parseCards('7c')[0]} />
                  <ClubCard faceDown />
                </div>
                <div className="flex items-end gap-2">
                  <ClubCard card={parseCards('As')[0]} />
                  <ClubCard card={parseCards('Kh')[0]} />
                  <span className="ml-2">
                    <ChipStack amount={130} />
                  </span>
                </div>
              </div>
            </FeltTable>
          </div>
          <p className="text-sm text-muted">
            Printed felt text comes from the active rules ({blackjackFeltText(DEFAULT_RULES).join(' · ')}).
          </p>
        </Section>

        <Section title="Decision feedback">
          <div className="grid gap-4 lg:grid-cols-2">
            <FeedbackCard correct title="Stand on 12 against a 4" streak={3} reducedMotion={reduced}>
              A dealer 4 busts often, so let them take the risk.
            </FeedbackCard>
            <FeedbackCard
              correct={false}
              title="Hitting 16 against a 10 was the better play"
              reducedMotion={reduced}
            >
              Standing costs a little on average here. Close call, and the math says hit.
            </FeedbackCard>
          </div>
        </Section>
      </div>
    </Shell>
  );
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      {children}
      <span className="text-xs font-semibold text-muted">{label}</span>
    </div>
  );
}
