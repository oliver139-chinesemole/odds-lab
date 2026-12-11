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
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{info.name}</h1>
          <p className="mt-1 text-muted">{info.blurb}</p>
        </div>
        {info.houseBanked && (
          <Link
            to={`/bankroll?game=${game}`}
            className="rounded-xl border border-border bg-surface px-4 py-2 text-sm hover:border-best"
            data-testid="house-edge-banner"
          >
            <span className="chip-label block">House edge</span>
            {/* The number is its own small block: when an async value arrives, only it repaints. */}
            <span className="num block min-h-[1.75rem] text-lg font-bold">
              {edge !== null ? formatPercent(edge) : '…'}
            </span>
            <span className="block">{mod.houseEdge?.label}</span>
            <span className="block text-xs text-best underline">What to expect after N hands →</span>
          </Link>
        )}
      </div>
      <nav
        aria-label={`${info.name} sections`}
        className="mb-5 flex gap-1 overflow-x-auto border-b border-border"
      >
        {GAME_TABS.map((t) => (
          <NavLink
            key={t}
            to={t === 'learn' ? `/${game}` : `/${game}/${t}`}
            end
            className={({ isActive }) =>
              `-mb-px whitespace-nowrap border-b-2 px-2.5 py-2.5 text-[15px] font-semibold sm:px-4 sm:text-base ${
                isActive || (t === active && !tab && t === 'learn')
                  ? 'border-best text-best'
                  : 'border-transparent text-muted hover:text-ink'
              }`
            }
          >
            {TAB_LABELS[t]}
          </NavLink>
        ))}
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
