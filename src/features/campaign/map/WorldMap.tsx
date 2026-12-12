/**
 * The campaign world map (redesign §3.3): a winding road over the world's scenery, levels as big
 * chips, and Ace standing on the current level. Underneath it is still an ordered list of links
 * with the same accessible names; the road and scenery are decorative.
 *
 * Worlds with tiers: a signpost marks where each tier starts, and a finished tier (its boss cleared)
 * folds into one summary row above the map when a later tier follows, so long worlds stay short.
 */
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ace } from '../../../components/mascot/Ace';
import { ChipNode, type NodeState } from '../../../components/club/GamePieces';
import type { WorldId } from '../../../design/worlds';
import type { ProgressState } from '../../../store/appStore';
import { isUnlocked, lockReason, starsFor, TIER_NAMES, TIERS, tierLevels, tierOf } from '../levels';
import type { Tier, WorldDef } from '../types';
import { MAP_W, nodePositions, roadPath, type MapPoint } from './layout';
import { GenericScenery, SCENERY } from './scenery';
import { walkDuration, walkKeyframes, walkSamples } from './walk';

/** The level Ace stood at the last time each world's map was shown (memory only, for this visit). */
const lastSeen = new Map<string, string>();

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
  const groups = useMemo(
    () => TIERS.map((tier) => ({ tier, levels: tierLevels(world, tier) })).filter((g) => g.levels.length),
    [world],
  );
  // Tiers the learner opened again after they folded (memory only).
  const [opened, setOpened] = useState<ReadonlySet<Tier>>(() => new Set());
  const finished = groups
    .slice(0, -1)
    .filter((g) => starsFor(progress, g.levels[g.levels.length - 1].id) > 0);
  const foldedKey = finished
    .filter((g) => !opened.has(g.tier))
    .map((g) => g.tier)
    .join(' ');
  const levels = useMemo(() => {
    const folded = foldedKey.split(' ');
    return world.levels.filter((l) => !folded.includes(tierOf(l)));
  }, [world, foldedKey]);
  const stops = useMemo(
    () =>
      levels.map((l, i) => ({
        boss: l.type === 'boss',
        tierStart: tierOf(l) !== 'beginner' && (i === 0 || tierOf(levels[i - 1]) !== tierOf(l)),
      })),
    [levels],
  );
  const { points, height, signs } = useMemo(() => nodePositions(stops), [stops]);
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
    const from = levels.findIndex((l) => l.id === lastSeen.get(world.id));
    return !reducedMotion && from >= 0 && from < current ? { from, to: current } : null;
  });
  const active = reducedMotion ? null : walk;
  const [reached, setReached] = useState(walk?.from ?? current);
  const currentId = current >= 0 ? levels[current].id : undefined;
  useEffect(() => {
    if (currentId) lastSeen.set(world.id, currentId);
    else lastSeen.delete(world.id);
  }, [world.id, currentId]);
  const toggleTier = (tier: Tier) => {
    setWalk(null); // the node indices are about to change under the walk
    setOpened((o) => {
      const next = new Set(o);
      if (next.has(tier)) next.delete(tier);
      else next.add(tier);
      return next;
    });
  };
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
      {finished.length > 0 && (
        <ul className="mx-auto mb-4 max-w-lg space-y-2" aria-label="Finished tiers">
          {finished.map((g) => {
            const stars = g.levels.reduce((sum, l) => sum + starsFor(progress, l.id), 0);
            const open = opened.has(g.tier);
            return (
              <li key={g.tier}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggleTier(g.tier)}
                  className="card flex w-full items-center justify-between gap-3 !p-3 text-left"
                  data-testid={`tier-summary-${g.tier}`}
                >
                  <span>
                    <span className="block font-display text-lg font-semibold">
                      {TIER_NAMES[g.tier]} cleared
                    </span>
                    <span className="num block text-sm text-muted">
                      {g.levels.length} levels · <span aria-hidden="true">★</span> {stars} /{' '}
                      {g.levels.length * 3}
                      <span className="sr-only"> stars</span>
                    </span>
                  </span>
                  <span className="shrink-0 font-display font-semibold text-accent">
                    {open ? 'Hide levels' : 'Show levels'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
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
            <Scene height={height} points={points} />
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

        {/* Tier signposts: decorative; the first level of each tier says it in words. */}
        {signs.map((sign) => (
          <div
            key={sign.index}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ top: `${(sign.y / height) * 100}%` }}
            data-testid="tier-sign"
          >
            <span className="rounded-full border-2 border-goldFill bg-surface px-4 py-1.5 font-display text-sm font-bold uppercase tracking-[0.16em] text-accent shadow-lg">
              {TIER_NAMES[tierOf(levels[sign.index])]}
            </span>
            <span className="h-4 w-1.5 rounded-b bg-goldFill/80" />
          </div>
        ))}

        <ol className="absolute inset-0" aria-label="Levels">
          {levels.map((l, i) => {
            const s = progress.campaign.levels[l.id]?.stars ?? 0;
            const state = states[i];
            const node = (
              <>
                <ChipNode
                  kind={l.type}
                  state={state}
                  stars={s}
                  requirement={l.unlock.minTierStars ?? l.unlock.minWorldStars}
                />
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
                  {stops[i].tierStart ? `, first ${TIER_NAMES[tierOf(l)]} level` : ''}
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
