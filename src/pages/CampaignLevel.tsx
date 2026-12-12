import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { IconLock } from '../components/club/Icons';
import { weakSpots } from '../features/trainer/adaptive';
import {
  getLevel,
  getWorld,
  isUnlocked,
  lockReason,
  openedByPlacement,
  starsFor,
} from '../features/campaign/levels';
import { LevelRunner } from '../features/campaign/LevelRunner';
import type { LevelDef, WorldDef } from '../features/campaign/types';
import { useApp, type ProgressState } from '../store/appStore';
import { levelMeta, STATIC_META, usePageMeta, worldMeta } from '../seo';

export default function CampaignLevel() {
  const { world: worldId, levelId } = useParams();
  const world = getWorld(worldId ?? '');
  const progress = useApp((s) => s.progress);
  const lvl = levelId ? getLevel(levelId) : undefined;
  usePageMeta(
    world && lvl
      ? levelMeta(world.title, lvl.title)
      : world && levelId === 'weak-spot'
        ? levelMeta(world.title, `${world.title} weak-spot drill`)
        : world
          ? worldMeta(world.title, world.subtitle)
          : STATIC_META.campaign,
  );
  if (!world) return <Navigate to="/campaign" replace />;

  if (levelId === 'weak-spot' && world.weakSpot) return <WeakSpot worldId={world.id} />;

  const level = getLevel(levelId ?? '');
  if (!level || level.world !== world.id) return <Navigate to={`/campaign/${world.id}`} replace />;
  if (!isUnlocked(level, progress)) return <LockedLevel world={world} level={level} progress={progress} />;
  const idx = world.levels.findIndex((l) => l.id === level.id);
  const next = world.levels[idx + 1];
  return (
    <Shell world={world.title} worldId={world.id} title={level.title}>
      <LevelRunner
        key={level.id}
        level={level}
        nextHref={next ? `/campaign/${world.id}/${next.id}` : '/campaign'}
      />
    </Shell>
  );
}

/** A deep link to a locked level: say why it's locked and link to what opens it. */
function LockedLevel({
  world,
  level,
  progress,
}: {
  world: WorldDef;
  level: LevelDef;
  progress: ProgressState;
}) {
  // Same order as lockReason: unfinished required levels first, then the world-star requirement.
  const missing = openedByPlacement(level, progress)
    ? []
    : level.unlock.requires.filter((id) => starsFor(progress, id) < 1);
  const first = missing.length ? getLevel(missing[0]) : undefined;
  return (
    <Shell world={world.title} worldId={world.id} title={level.title}>
      <section
        className="card mx-auto max-w-xl space-y-3"
        data-world={world.id}
        data-testid="level-locked"
        aria-labelledby="locked-heading"
      >
        <h2 id="locked-heading" className="flex items-center gap-2 font-display text-xl font-semibold">
          <span className="rounded-full bg-surface2 p-1.5 text-ink" aria-hidden="true">
            <IconLock size={20} />
          </span>
          Locked
        </h2>
        <p>{lockReason(level, progress)}</p>
        <div className="flex flex-wrap gap-3">
          {first && (
            <Link to={`/campaign/${first.world}/${first.id}`} className="btn-primary">
              Go to “{first.title}”
            </Link>
          )}
          <Link to={`/campaign/${world.id}`} className={first ? 'btn-ghost' : 'btn-primary'}>
            {world.title} map
          </Link>
        </div>
      </section>
    </Shell>
  );
}

function WeakSpot({ worldId }: { worldId: string }) {
  const world = getWorld(worldId)!;
  // Freeze the list when the drill starts, so improving mid-drill doesn't change it.
  const [ids] = useState(() => weakSpots(useApp.getState().progress.drills[world.weakSpot!.drillKey]));
  if (!ids.length) return <Navigate to={`/campaign/${world.id}`} replace />;
  const level: LevelDef = {
    id: `${world.id}-weak-spot`,
    world: world.id,
    title: 'Weak-spot drill',
    type: 'drill',
    coach: {
      intro: [
        'These are the spots you have missed most often.',
        'Get them right and they will show up less.',
      ],
      outro: ['Nice work. Your weak spots list updates as you improve.'],
    },
    setup: {
      game: world.id,
      spotFilter: { pool: world.weakSpot!.pool, ids },
      rounds: Math.min(15, Math.max(5, ids.length * 2)),
    },
    objectives: {
      complete: [],
      accuracy: [{ kind: 'accuracyAtLeast', value: 0.8 }],
      bonus: [{ kind: 'noHints' }, { kind: 'accuracyAtLeast', value: 1 }],
    },
    unlock: { requires: [] },
  };
  return (
    <Shell world={world.title} worldId={world.id} title={level.title}>
      <LevelRunner level={level} practiceOnly />
    </Shell>
  );
}

function Shell({
  world,
  worldId,
  title,
  children,
}: {
  world: string;
  worldId: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link to="/campaign" className="underline">
          Campaign
        </Link>{' '}
        /{' '}
        <Link to={`/campaign/${worldId}`} className="underline">
          {world}
        </Link>
      </nav>
      <h1 className="text-2xl font-extrabold">{title}</h1>
      {children}
    </div>
  );
}
