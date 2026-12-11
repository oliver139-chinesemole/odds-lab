import { Link, Navigate, useParams } from 'react-router-dom';
import { weakSpots } from '../features/trainer/adaptive';
import { getWorld, isUnlocked, lockReason, worldStars } from '../features/campaign/levels';
import { StarRow } from '../features/campaign/LevelRunner';
import { useApp } from '../store/appStore';
import { STATIC_META, usePageMeta, worldMeta } from '../seo';

const TYPE_ICON = { lesson: '📖', drill: '🎯', scenario: '🎭', boss: '👑' } as const;

export default function CampaignWorld() {
  const { world: worldId } = useParams();
  const world = getWorld(worldId ?? '');
  const progress = useApp((s) => s.progress);
  usePageMeta(world ? worldMeta(world.title, world.subtitle) : STATIC_META.campaign);
  if (!world) return <Navigate to="/campaign" replace />;
  const stars = worldStars(progress, world);
  const weak = world.weakSpot ? weakSpots(progress.drills[world.weakSpot.drillKey]) : [];

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link to="/campaign" className="underline">
          Campaign
        </Link>{' '}
        / {world.title}
      </nav>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{world.title}</h1>
          <p className="text-muted">{world.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="num rounded-full bg-surface2 px-3 py-1 font-semibold">
            <span className="text-accent" aria-hidden="true">
              ★
            </span>{' '}
            {stars} / {world.levels.length * 3}
          </span>
          {world.weakSpot &&
            (weak.length ? (
              <Link to={`/campaign/${world.id}/weak-spot`} className="btn-secondary">
                🎯 Weak-spot drill ({weak.length})
              </Link>
            ) : (
              <span className="text-sm text-muted">No weak spots yet</span>
            ))}
        </div>
      </header>

      <ol className="relative mx-auto max-w-xl space-y-3" aria-label="Levels">
        {world.levels.map((l, i) => {
          const unlocked = isUnlocked(l, progress);
          const s = progress.campaign.levels[l.id]?.stars ?? 0;
          const offset = ['sm:ml-0', 'sm:ml-16', 'sm:ml-32', 'sm:ml-16'][i % 4];
          const body = (
            <>
              <span
                aria-hidden="true"
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-xl font-extrabold ${
                  l.type === 'boss'
                    ? 'bg-accent text-bg'
                    : s > 0
                      ? 'bg-best text-bg'
                      : unlocked
                        ? 'bg-felt text-feltInk ring-2 ring-best'
                        : 'bg-surface2 text-muted'
                }`}
              >
                {unlocked ? (l.type === 'boss' ? '👑' : i + 1) : '🔒'}
              </span>
              <span className="flex flex-col">
                <span className="text-xs uppercase tracking-wide text-muted">
                  <span aria-hidden="true">{TYPE_ICON[l.type]}</span> {l.type}
                </span>
                <span className="font-bold">{l.title}</span>
                {unlocked ? (
                  <StarRow stars={s} size="text-base" />
                ) : (
                  <span className="text-xs text-muted">{lockReason(l, progress)}</span>
                )}
              </span>
            </>
          );
          return (
            <li key={l.id} className={offset}>
              {unlocked ? (
                <Link
                  to={`/campaign/${world.id}/${l.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 hover:border-best"
                >
                  {body}
                </Link>
              ) : (
                <div
                  className="flex items-center gap-3 rounded-2xl border border-dashed border-border p-3 opacity-80"
                  aria-disabled="true"
                >
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-center text-sm text-muted">
        Badge: <strong>{world.badge.name}</strong>: {world.badge.description}.
      </p>
    </div>
  );
}
