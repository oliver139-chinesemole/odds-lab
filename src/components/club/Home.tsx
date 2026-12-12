/** Redesigned Home pieces (§3.2): hero scene with Ace, world tiles with progress rings, quick play. */
import { Link } from 'react-router-dom';
import { ACE_LINES } from '../../content/ace';
// Metadata only (Home is in the app shell; level content loads with the campaign pages).
import {
  getWorldMeta as getWorld,
  nextLevel,
  WORLD_META as WORLDS,
  worldStars,
} from '../../features/campaign/levels/rules';
import type { WorldId } from '../../design/worlds';
import { GAMES } from '../../config';
import type { ProgressState } from '../../store/appStore';
import { Ace } from '../mascot/Ace';
import { ProgressRing } from './GamePieces';
import { IconLock, IconTarget } from './Icons';

/** The hero: a felt table under a lamp, Ace waving, and one big gold button. */
export function HomeHero({ progress, reducedMotion }: { progress: ProgressState; reducedMotion?: boolean }) {
  const next = nextLevel(progress);
  const started = Object.keys(progress.campaign.levels).length > 0;
  const greeting = !started
    ? ACE_LINES.homeNew
    : next
      ? ACE_LINES.homeBack(`${getWorld(next.world)?.title} World`)
      : ACE_LINES.homeDone;
  const to = next ? `/campaign/${next.world}/${next.id}` : '/campaign';
  return (
    <section
      className="gold-foil suit-texture relative overflow-hidden rounded-[32px] px-5 pb-6 pt-5 shadow-[0_24px_60px_-28px_rgb(var(--shadow)/0.9)] sm:px-10 sm:py-10"
      style={{
        backgroundImage:
          'radial-gradient(120% 90% at 0% 0%, rgb(var(--pop-1) / 0.28), transparent 55%), radial-gradient(100% 90% at 100% 10%, rgb(var(--pop-2) / 0.28), transparent 55%), radial-gradient(90% 80% at 70% 100%, rgb(var(--gold-fill) / 0.22), transparent 60%), linear-gradient(rgb(var(--surface)), rgb(var(--surface)))',
        backgroundOrigin: 'border-box',
      }}
    >
      <div className="grid items-center gap-6 md:grid-cols-[1.1fr_1fr]">
        <div className="order-2 md:order-1">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-accent">
            Free · fake chips · real math
          </p>
          <h1 className="mt-2 text-4xl font-bold leading-[1.05] sm:text-6xl">
            Learn the math behind casino games
          </h1>
          <p className="mt-3 max-w-md text-lg text-muted">
            See where every probability comes from, then practice the best decisions with instant feedback.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to={to} className={`btn-primary px-7 py-3.5 text-xl ${reducedMotion ? '' : 'anim-glow'}`}>
              {started ? 'Continue campaign' : 'Start the campaign'} ›
            </Link>
            <Link to="/bankroll" className="btn-secondary">
              What to expect at a real table
            </Link>
          </div>
          {!started && (
            <p className="mt-3">
              <Link
                to="/placement"
                className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4"
              >
                Know some already? Take the 2-minute placement check
              </Link>
            </p>
          )}
          {next && started && (
            <p className="mt-3 text-sm text-muted">
              Next up: <strong className="text-ink">{next.title}</strong>
            </p>
          )}
        </div>
        <div className="relative order-1 mx-auto w-full max-w-md md:order-2">
          <HeroScene />
          <div className="absolute bottom-[18%] right-[4%]">
            <Ace
              size={170}
              pose="wave"
              mood="happy"
              animate={!reducedMotion}
              world={next?.world as WorldId | undefined}
            />
          </div>
          <div className="absolute left-[2%] top-[4%] max-w-[62%] rounded-2xl rounded-br-sm border border-border bg-surface px-3.5 py-2.5 text-[15px] font-semibold shadow-lg">
            <span className="sr-only">Ace says: </span>
            {greeting}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Decorative: lamp light over an oval felt table with a few cards and chips. */
function HeroScene() {
  return (
    <svg viewBox="0 0 400 300" className="w-full" aria-hidden="true">
      <defs>
        <radialGradient id="hero-light" cx="50%" cy="0%" r="90%">
          <stop offset="0%" stopColor="rgb(var(--gold-fill))" stopOpacity="0.45" />
          <stop offset="70%" stopColor="rgb(var(--gold-fill))" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hero-felt" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="rgb(30 150 100)" />
          <stop offset="100%" stopColor="rgb(var(--felt))" />
        </radialGradient>
      </defs>
      <path d="M160 0 L240 0 L380 250 L20 250 Z" fill="url(#hero-light)" />
      <path
        d="M176 6 h48 l14 26 h-76 Z"
        fill="rgb(var(--world-3, 40 30 70))"
        stroke="rgb(var(--gold-fill) / 0.7)"
        strokeWidth="2"
      />
      <ellipse cx="200" cy="34" rx="30" ry="5" fill="rgb(var(--gold-fill))" opacity="0.9" />
      <ellipse cx="200" cy="246" rx="190" ry="48" fill="rgb(0 0 0 / 0.35)" />
      <ellipse cx="200" cy="236" rx="186" ry="50" fill="rgb(var(--rail))" />
      <ellipse cx="200" cy="230" rx="170" ry="40" fill="url(#hero-felt)" />
      <ellipse
        cx="200"
        cy="230"
        rx="150"
        ry="31"
        fill="none"
        stroke="rgb(var(--gold-fill) / 0.45)"
        strokeDasharray="4 6"
      />
      <g transform="translate(118 214) rotate(-12)">
        <rect x="-16" y="-22" width="32" height="44" rx="4" fill="#fffaf0" />
        <text y="8" fontSize="22" textAnchor="middle" fill="#1d1530" fontWeight="700">
          ♠
        </text>
      </g>
      <g transform="translate(150 210) rotate(6)">
        <rect x="-16" y="-22" width="32" height="44" rx="4" fill="#fffaf0" />
        <text y="8" fontSize="22" textAnchor="middle" fill="#c8233a" fontWeight="700">
          ♥
        </text>
      </g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(232 ${236 - i * 6})`}>
          <ellipse rx="17" ry="7" cy="3" fill="rgb(0 0 0 / 0.3)" />
          <ellipse rx="17" ry="7" fill="#d83a4a" stroke="rgb(0 0 0 / 0.3)" />
          <ellipse rx="17" ry="7" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 5" />
        </g>
      ))}
    </svg>
  );
}

const MOTIF: Record<WorldId, string> = {
  basics: '⚄',
  baccarat: '♦',
  blackjack: '♠',
  poker: '♣',
  roulette: '◎',
  craps: '⚂',
  'casino-night': '★',
};

/** Big illustrated world tiles with a ★ progress ring and what's next. */
export function WorldTiles({ progress }: { progress: ProgressState }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {WORLDS.map((w) => {
        const stars = worldStars(progress, w);
        const max = w.levels.length * 3;
        const next = w.levels.find((l) => (progress.campaign.levels[l.id]?.stars ?? 0) === 0);
        const locked =
          w.id === 'casino-night' &&
          next?.unlock.requires.some((id) => !(progress.campaign.levels[id]?.stars ?? 0));
        return (
          <li key={w.id} data-world={w.id}>
            <Link
              to={`/campaign/${w.id}`}
              className="group relative flex h-full min-h-[150px] overflow-hidden rounded-[22px] p-4 text-white shadow-lg ring-1 ring-white/10 transition-transform hover:-translate-y-0.5"
              style={{
                background:
                  // A dark wash under the text keeps small white text above 4.5:1 on bright worlds.
                  'linear-gradient(180deg, transparent 30%, rgb(var(--world-3) / 0.82) 92%), radial-gradient(130% 110% at 100% 0%, rgb(255 255 255 / 0.28) 0%, transparent 40%), linear-gradient(160deg, rgb(var(--world-1)) 0%, rgb(var(--world-1)) 45%, rgb(var(--world-3)) 100%)',
              }}
            >
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-4 rotate-12 text-[96px] leading-none text-white/90 [text-shadow:0_4px_0_rgb(0_0_0/0.18)]"
              >
                {MOTIF[w.id as WorldId]}
              </span>
              <span className="relative flex flex-1 flex-col justify-end">
                <span className="font-display text-2xl font-bold [text-shadow:0_2px_8px_rgb(0_0_0/0.45)]">
                  {w.title}
                </span>
                <span className="mt-0.5 line-clamp-2 text-sm text-white/90 [text-shadow:0_1px_4px_rgb(0_0_0/0.5)]">
                  {locked ? (
                    <span className="inline-flex items-center gap-1">
                      <IconLock size={14} /> Unlocks after every world boss
                    </span>
                  ) : next ? (
                    <>Next: {next.title}</>
                  ) : (
                    'Every level cleared!'
                  )}
                </span>
              </span>
              <span className="relative ml-3 self-end">
                <ProgressRing value={stars / max} size={58} stroke={6} track="rgb(255 255 255 / 0.22)">
                  <span className="num text-xs font-extrabold [text-shadow:0_1px_3px_rgb(0_0_0/0.5)]">
                    {stars}/{max}
                  </span>
                </ProgressRing>
                <span className="sr-only">{`${stars} of ${max} stars`}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** A row of 2-minute drills, one per game (links to the existing Train tabs). */
export function QuickPlay() {
  return (
    <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
      {GAMES.map((g) => (
        <li key={g.id} className="snap-start">
          <Link
            to={`/${g.id}/train`}
            className="card flex w-44 flex-col gap-2 !p-4 hover:border-accent"
            data-world={g.id === 'poker' ? 'poker' : g.id}
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl text-white"
              style={{ background: 'rgb(var(--world-1))' }}
            >
              <IconTarget size={22} />
            </span>
            <span className="font-display text-lg font-semibold leading-tight">{g.name}</span>
            <span className="text-sm text-muted">2-minute drill</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
