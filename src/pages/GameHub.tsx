import { Suspense } from 'react';
import { Link, NavLink, Navigate, useParams } from 'react-router-dom';
import { GAME_TABS, GAMES, TAB_LABELS, type GameId, type GameTab } from '../config';
import { formatPercent } from '../core/format';
import { GAME_MODULES } from '../games/modules';

export function Loading() {
  return (
    <div role="status" className="py-10 text-center text-muted">
      Loading…
    </div>
  );
}

export default function GameHub({ game }: { game: GameId }) {
  const { tab } = useParams();
  const info = GAMES.find((g) => g.id === game)!;
  if (tab && !(GAME_TABS as readonly string[]).includes(tab)) return <Navigate to={`/${game}`} replace />;
  const active = (tab ?? 'learn') as GameTab;
  const mod = GAME_MODULES[game];
  const Tab = mod.tabs[active];
  const edge = mod.houseEdge?.();

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{info.name}</h1>
          <p className="mt-1 text-muted">{info.blurb}</p>
        </div>
        {info.houseBanked && (
          <Link to={`/bankroll?game=${game}`} className="rounded-xl border border-border bg-surface px-4 py-2 text-sm hover:border-best" data-testid="house-edge-banner">
            <span className="chip-label block">House edge</span>
            <span className="num text-lg font-bold">{edge ? `${formatPercent(edge.value)} ${edge.label}` : 'Always positive'}</span>
            <span className="block text-xs text-best underline">What to expect after N hands →</span>
          </Link>
        )}
      </div>
      <nav aria-label={`${info.name} sections`} className="mb-5 flex gap-1 overflow-x-auto border-b border-border">
        {GAME_TABS.map((t) => (
          <NavLink
            key={t}
            to={t === 'learn' ? `/${game}` : `/${game}/${t}`}
            end
            className={({ isActive }) =>
              `-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 font-semibold ${
                isActive || (t === active && !tab && t === 'learn') ? 'border-best text-best' : 'border-transparent text-muted hover:text-ink'
              }`
            }
          >
            {TAB_LABELS[t]}
          </NavLink>
        ))}
      </nav>
      <Suspense fallback={<Loading />}>
        {Tab ? <Tab /> : <p className="py-8 text-muted">The {TAB_LABELS[active]} section for {info.name} is being built.</p>}
      </Suspense>
    </div>
  );
}
