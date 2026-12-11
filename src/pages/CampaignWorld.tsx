import { Link, Navigate, useParams } from 'react-router-dom';
import { Star } from '../components/club/Icons';
import { weakSpots } from '../features/trainer/adaptive';
import { getWorld, TIER_NAMES, worldStars, WORLDS } from '../features/campaign/levels';
import { WorldMap } from '../features/campaign/map/WorldMap';
import { useApp } from '../store/appStore';
import { useReducedMotion } from '../store/hooks';
import { STATIC_META, usePageMeta, worldMeta } from '../seo';

export default function CampaignWorld() {
  const { world: worldId } = useParams();
  const world = getWorld(worldId ?? '');
  const progress = useApp((s) => s.progress);
  const reduced = useReducedMotion();
  usePageMeta(world ? worldMeta(world.title, world.subtitle) : STATIC_META.campaign);
  if (!world) return <Navigate to="/campaign" replace />;
  const stars = worldStars(progress, world);
  const weak = world.weakSpot ? weakSpots(progress.drills[world.weakSpot.drillKey]) : [];
  const index = WORLDS.indexOf(world);

  return (
    <div className="space-y-5" data-world={world.id}>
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
            'linear-gradient(180deg, transparent 10%, rgb(var(--world-3) / 0.6) 100%), radial-gradient(100% 120% at 100% 0%, rgb(255 255 255 / 0.25), transparent 45%), linear-gradient(150deg, rgb(var(--world-1)) 0%, rgb(var(--world-1)) 35%, rgb(var(--world-3)) 100%)',
        }}
      >
        <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-white/90">
          World {index}
        </p>
        <h1 className="text-4xl font-bold [text-shadow:0_2px_10px_rgb(0_0_0/0.35)] sm:text-5xl">
          {world.title}
        </h1>
        <p className="mt-1 max-w-md text-white/95 [text-shadow:0_1px_4px_rgb(0_0_0/0.45)]">
          {world.subtitle}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="num flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1 font-display text-lg font-semibold">
            <Star filled size={20} /> {stars} / {world.levels.length * 3}
            <span className="sr-only">stars</span>
          </span>
          {world.weakSpot &&
            (weak.length ? (
              <Link to={`/campaign/${world.id}/weak-spot`} className="btn-primary !min-h-0 py-1.5">
                🎯 Weak-spot drill ({weak.length})
              </Link>
            ) : (
              <span className="rounded-full bg-black/30 px-3 py-1 text-sm font-semibold">
                No weak spots yet
              </span>
            ))}
        </div>
      </header>

      <WorldMap world={world} progress={progress} reducedMotion={reduced} />

      <div className="space-y-1 text-center text-sm text-muted">
        <p>
          Badge: <strong className="text-ink">{world.badge.name}</strong>: {world.badge.description}.
        </p>
        {(['intermediate', 'advanced'] as const).map((t) => {
          const b = world.tierBadges?.[t];
          return (
            b && (
              <p key={t}>
                {TIER_NAMES[t]} badge: <strong className="text-ink">{b.name}</strong>: {b.description}.
              </p>
            )
          );
        })}
      </div>
    </div>
  );
}
