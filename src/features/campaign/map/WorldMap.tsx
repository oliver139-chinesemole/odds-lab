/**
 * The campaign world map (redesign §3.3): a winding road over the world's scenery, levels as big
 * chips, and Ace standing on the current level. Underneath it is still an ordered list of links
 * with the same accessible names; the road and scenery are decorative.
 */
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ace } from '../../../components/mascot/Ace';
import { ChipNode, type NodeState } from '../../../components/club/GamePieces';
import type { WorldId } from '../../../design/worlds';
import type { ProgressState } from '../../../store/appStore';
import { isUnlocked, lockReason } from '../levels';
import type { WorldDef } from '../types';
import { MAP_W, nodePositions, roadPath, type MapPoint } from './layout';
import { GenericScenery, SCENERY } from './scenery';
import { walkDuration, walkKeyframes, walkSamples } from './walk';

/** Where Ace stood the last time each world's map was shown (memory only, for this visit). */
const lastSeen = new Map<string, number>();

/** Ace stands beside the chip, on the side facing the middle of the map (pixels, not map units). */
const sidePx = (p: MapPoint) => (p.x > MAP_W / 2 ? -78 : 78);
const ACE_SIZE = 74;
const PER_SEGMENT = 12;
/** A beat at the old level before he sets off, so the walk reads as a walk. */
const START_DELAY = 300;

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
  const { points, height } = useMemo(() => nodePositions(levels.length, bossLast), [levels.length, bossLast]);
  const states: NodeState[] = levels.map((l) => {
    if ((progress.campaign.levels[l.id]?.stars ?? 0) > 0) return 'done';
    return isUnlocked(l, progress) ? 'open' : 'locked';
  });
  const current = states.indexOf('open');
  if (current >= 0) states[current] = 'current';
  const Scene = SCENERY[world.id as WorldId] ?? GenericScenery;
  const currentRef = useRef<HTMLLIElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const aceRef = useRef<HTMLDivElement>(null);
  // After clearing a level, Ace walks along the road from where he stood last time to the new
  // current level, lighting it node by node. Reduced motion: he's simply there.
  const [walk, setWalk] = useState(() => {
    const from = lastSeen.get(world.id);
    return !reducedMotion && from !== undefined && from >= 0 && from < current ? { from, to: current } : null;
  });
  const active = reducedMotion ? null : walk;
  const [reached, setReached] = useState(walk?.from ?? current);
  useEffect(() => {
    lastSeen.set(world.id, current);
  }, [world.id, current]);
  const litTo = active ? reached : current >= 0 ? current : states.lastIndexOf('done');

  // A layout effect so that on arrival the new resting position and the cancelled animations land
  // in the same paint. StrictMode's extra mount is cancelled here before its observer ever fires.
  useLayoutEffect(() => {
    const ace = aceRef.current;
    const map = mapRef.current;
    if (!active || !ace || !map) return;
    const { from, to } = active;
    const segments = to - from;
    const duration = walkDuration(segments) / segments;
    const samples = walkSamples(points, from, to, PER_SEGMENT);
    const animations: Animation[] = [];
    let scale = 0;
    let stopped = false;
    const step = (k: number) => {
      if (k === segments) {
        setWalk(null);
        return;
      }
      // Built per segment so a resize between segments uses the new scale. The side offset blends
      // from one node's side to the next, so the walk ends exactly where he'll stand.
      const shifted = samples.map((p, j) => {
        const s = Math.min(Math.floor(j / PER_SEGMENT), segments - 1);
        const t = j / PER_SEGMENT - s;
        const side = sidePx(points[from + s]) * (1 - t) + sidePx(points[from + s + 1]) * t;
        return { x: p.x + (side - sidePx(points[from])) / scale, y: p.y };
      });
      const frames = walkKeyframes(shifted, scale).slice(k * PER_SEGMENT, (k + 1) * PER_SEGMENT + 1);
      const a = ace.animate(frames, { duration, delay: k === 0 ? START_DELAY : 0, fill: 'forwards' });
      animations.push(a);
      a.finished.then(
        () => {
          if (stopped) return;
          setReached(from + k + 1);
          step(k + 1);
        },
        () => {}, // cancelled
      );
    };
    const ro = new ResizeObserver(([entry]) => {
      const first = scale === 0;
      scale = entry.contentRect.width / MAP_W;
      if (first && scale > 0) step(0);
    });
    ro.observe(map);
    return () => {
      stopped = true;
      ro.disconnect();
      animations.forEach((a) => a.cancel());
    };
  }, [active, points]);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [reducedMotion]);

  const aceAt = active ? active.from : current;
  const pct = (p: { x: number; y: number }) => ({
    left: `${(p.x / MAP_W) * 100}%`,
    top: `${(p.y / height) * 100}%`,
  });

  return (
    <div
      className="-mx-4 overflow-x-clip px-4 md:[mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]"
      data-world={world.id}
    >
      <div
        ref={mapRef}
        className="relative mx-auto w-full max-w-lg"
        style={{ aspectRatio: `${MAP_W} / ${height}` }}
      >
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

        {current >= 0 && (
          <div
            ref={aceRef}
            data-testid="map-ace"
            className="pointer-events-none absolute"
            // Centred with a margin, not a translate class: the walk owns this element's transform.
            style={{
              ...pct(points[aceAt]),
              marginTop: -62,
              marginLeft: sidePx(points[aceAt]) - ACE_SIZE / 2,
            }}
          >
            <Ace
              size={ACE_SIZE}
              pose={active ? 'point' : 'wave'}
              mood="happy"
              world={world.id as WorldId}
              animate={!reducedMotion}
            />
          </div>
        )}
      </div>
    </div>
  );
}
