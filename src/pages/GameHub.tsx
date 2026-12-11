import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useParams } from 'react-router-dom';
import { GAME_TABS, GAMES, TAB_LABELS, type GameId, type GameTab } from '../config';
import { formatPercent } from '../core/format';
import { GAME_MODULES } from '../games/modules';
import { useApp } from '../store/appStore';
import { Loading } from '../components/ui';
import { gameMeta, usePageMeta } from '../seo';

function useHouseEdge(game: GameId): number | null {
  const rules = useApp((s) => s.settings.bjRules);
  // Synchronous values render on the first paint (no "…" flash, no layout shift).
  const [edge, setEdge] = useState<number | null>(() => {
    const v = GAME_MODULES[game].houseEdge?.value();
    return typeof v === 'number' ? v : null;
  });
  useEffect(() => {
    let live = true;
    const v = GAME_MODULES[game].houseEdge?.value();
    if (v === undefined) return;
    if (typeof v === 'number') setEdge(v);
    else v.then((e) => live && setEdge(e));
    return () => {
      live = false;
    };
  }, [game, rules]);
  return edge;
}

export default function GameHub({ game }: { game: GameId }) {
  const { tab } = useParams();
  const info = GAMES.find((g) => g.id === game)!;
  const edge = useHouseEdge(game);
  usePageMeta(
    gameMeta(game, (GAME_TABS as readonly string[]).includes(tab ?? '') ? (tab as GameTab) : 'learn'),
  );
  if (tab && !(GAME_TABS as readonly string[]).includes(tab)) return <Navigate to={`/${game}`} replace />;
  const active = (tab ?? 'learn') as GameTab;
  const mod = GAME_MODULES[game];
  const Tab = mod.tabs[active];

  return (
    <div data-world={game}>
      <header className="world-hero gold-foil suit-texture relative mb-5 overflow-hidden rounded-[28px] p-5 shadow-lg sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-white/90">
              {info.houseBanked ? 'Against the house' : 'Against other players'}
            </p>
            <h1 className="text-4xl font-bold sm:text-5xl">{info.name}</h1>
            <p className="on-hero-muted mt-1 max-w-xl">{info.blurb}</p>
          </div>
          {info.houseBanked && (
            <Link
              to={`/bankroll?game=${game}`}
              className="sticker block rounded-[22px] px-5 py-3 transition-transform hover:-translate-y-0.5"
              data-testid="house-edge-banner"
            >
              <span className="block font-display text-xs font-semibold uppercase tracking-[0.16em]">
                House edge
              </span>
              {/* The number is its own block with a fixed height: when an async value arrives, only it repaints. */}
              <span className="num block min-h-[2.5rem] font-display text-4xl font-bold leading-tight">
                {edge !== null ? formatPercent(edge) : '…'}
              </span>
              <span className="block text-sm">{mod.houseEdge?.label}</span>
              <span className="block text-xs font-bold underline decoration-2 underline-offset-2">
                What to expect after N hands →
              </span>
            </Link>
          )}
        </div>
      </header>
      <nav aria-label={`${info.name} sections`} className="mb-5 overflow-x-auto">
        <div className="inline-flex gap-1 rounded-full border border-border/70 bg-surface2/70 p-1">
          {GAME_TABS.map((t) => (
            <NavLink
              key={t}
              to={t === 'learn' ? `/${game}` : `/${game}/${t}`}
              end
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-3.5 py-1.5 font-display text-[15px] font-semibold sm:px-5 sm:text-base ${
                  isActive || (t === active && !tab && t === 'learn')
                    ? 'bg-goldFill text-onAccent shadow-[0_3px_0_rgb(var(--gold-deep))]'
                    : 'text-ink/90 hover:bg-surface'
                }`
              }
            >
              {TAB_LABELS[t]}
            </NavLink>
          ))}
        </div>
      </nav>
      <Suspense fallback={<Loading />}>
        {Tab ? (
          <Tab />
        ) : (
          <p className="py-8 text-muted">
            The {TAB_LABELS[active]} section for {info.name} is being built.
          </p>
        )}
      </Suspense>
    </div>
  );
}
