/**
 * The campaign world map (redesign §3.3): a winding road over the world's scenery, levels as big
 * chips, and Ace standing on the current level. Underneath it is still an ordered list of links
 * with the same accessible names; the road and scenery are decorative.
 */
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { Ace } from '../../../components/mascot/Ace';
import { ChipNode, type NodeState } from '../../../components/club/GamePieces';
import type { WorldId } from '../../../design/worlds';
import type { ProgressState } from '../../../store/appStore';
import { isUnlocked, lockReason } from '../levels';
import type { WorldDef } from '../types';
import { MAP_W, nodePositions, roadPath } from './layout';

type Scenery = ComponentType<{ height: number }>;
const SCENERY: Partial<Record<WorldId, Scenery>> = {
  blackjack: lazy(() => import('./scenery/blackjack')),
};
const GenericScenery = lazy(() => import('./scenery/generic'));

/** Where Ace stood the last time each world's map was shown (memory only, for this visit). */
const lastSeen = new Map<string, number>();

export function WorldMap({
  world,
  progress,
  reducedMotion,
}: {
  world: WorldDef;
  progress: ProgressState;
  reducedMotion?: boolean;
}) {
  const levels = world.levels;
  const bossLast = levels.at(-1)?.type === 'boss';
  const { points, height } = nodePositions(levels.length, bossLast);
  const states: NodeState[] = levels.map((l) => {
    if ((progress.campaign.levels[l.id]?.stars ?? 0) > 0) return 'done';
    return isUnlocked(l, progress) ? 'open' : 'locked';
  });
  const current = states.indexOf('open');
  if (current >= 0) states[current] = 'current';
  const Scene = SCENERY[world.id as WorldId] ?? GenericScenery;
  const currentRef = useRef<HTMLLIElement>(null);
  // After clearing a level, Ace starts where he stood last time and walks to the new current level,
  // lighting the road as he goes. Reduced motion: he's simply there.
  const previous = lastSeen.get(world.id);
  const [aceAt, setAceAt] = useState(() =>
    !reducedMotion && previous !== undefined && previous < current ? previous : current,
  );
  useEffect(() => {
    lastSeen.set(world.id, current);
    if (aceAt === current) return;
    const t = setTimeout(() => setAceAt(current), 450);
    return () => clearTimeout(t);
  }, [world.id, current, aceAt]);
  const litTo = current >= 0 ? Math.max(0, aceAt) : states.lastIndexOf('done');

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [reducedMotion]);

  const pct = (p: { x: number; y: number }) => ({
    left: `${(p.x / MAP_W) * 100}%`,
    top: `${(p.y / height) * 100}%`,
  });

  return (
    <div
      className="-mx-4 overflow-x-clip px-4 md:[mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]"
      data-world={world.id}
    >
      <div className="relative mx-auto w-full max-w-lg" style={{ aspectRatio: `${MAP_W} / ${height}` }}>
        {/* Scenery: three map-widths wide at the same scale, centred, clipped by the wrapper. */}
        <svg
          viewBox={`${-MAP_W} 0 ${MAP_W * 3} ${height}`}
          className="absolute top-0 h-full"
          style={{ left: '-100%', width: '300%' }}
          aria-hidden="true"
        >
          <Suspense fallback={null}>
            <Scene height={height} />
          </Suspense>
        </svg>
        <svg viewBox={`0 0 ${MAP_W} ${height}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path
            d={roadPath(points)}
            className="map-road-edge"
            fill="none"
            strokeWidth="38"
            strokeLinecap="round"
          />
          <path
            d={roadPath(points)}
            className="map-road"
            fill="none"
            strokeWidth="30"
            strokeLinecap="round"
          />
          <path
            d={roadPath(points)}
            fill="none"
            stroke="rgb(0 0 0 / 0.18)"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            d={roadPath(points)}
            className="map-road-dash"
            fill="none"
            strokeWidth="3"
            strokeDasharray="10 12"
            strokeLinecap="round"
          />
          {litTo > 0 && (
            <path
              d={roadPath(points.slice(0, litTo + 1))}
              className="map-road-lit"
              fill="none"
              strokeWidth="6"
              strokeLinecap="round"
            />
          )}
        </svg>

        <ol className="absolute inset-0" aria-label="Levels">
          {levels.map((l, i) => {
            const s = progress.campaign.levels[l.id]?.stars ?? 0;
            const state = states[i];
            const node = (
              <>
                <ChipNode kind={l.type} state={state} stars={s} requirement={l.unlock.minWorldStars} />
                <span
                  className={`mt-1.5 max-w-[9.5rem] rounded-full px-3 py-1 text-center font-display text-[13px] font-semibold leading-tight ${
                    state === 'current'
                      ? 'ribbon !rounded-none !px-5'
                      : state === 'locked'
                        ? 'sticker opacity-80'
                        : 'sticker'
                  }`}
                >
                  {l.title}
                </span>
                <span className="sr-only">
                  {`, ${l.type}`}
                  {state === 'locked' ? `, locked. ${lockReason(l, progress) ?? ''}` : `, ${s} of 3 stars`}
                  {state === 'current' ? ', next up' : ''}
                </span>
              </>
            );
            return (
              <li
                key={l.id}
                ref={state === 'current' ? currentRef : undefined}
                className="absolute flex w-40 -translate-x-1/2 -translate-y-[38px] flex-col items-center"
                style={pct(points[i])}
              >
                {state === 'locked' ? (
                  <div className="flex flex-col items-center" aria-disabled="true">
                    {node}
                  </div>
                ) : (
                  <Link
                    to={`/campaign/${world.id}/${l.id}`}
                    className="group flex flex-col items-center rounded-3xl p-1 transition-transform hover:-translate-y-0.5"
                  >
                    {node}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>

        {current >= 0 && aceAt >= 0 && (
          <div
            className="pointer-events-none absolute -translate-x-1/2"
            style={{
              ...pct(points[aceAt]),
              // Standing on the road beside the chip, on the side facing the middle of the map.
              marginTop: -62,
              marginLeft: points[aceAt].x > MAP_W / 2 ? -78 : 78,
              transition: reducedMotion ? undefined : 'left 900ms ease-in-out, top 900ms ease-in-out',
            }}
          >
            <Ace size={74} pose="wave" mood="happy" world={world.id as WorldId} animate={!reducedMotion} />
          </div>
        )}
      </div>
    </div>
  );
}
