/** Pure geometry for the campaign map: node positions on a winding road, and the road's path. */
export const MAP_W = 400;
const TOP = 96;
const GAP = 186;
const BOSS_GAP = 40;
/**
 * Room under the last node, in map units. Labels and star rows are sized in CSS pixels while the
 * map scales with its width (0.82 px per unit on a 360px phone), so a boss at the bottom, with its
 * platform, star row and a label of up to three lines (~170px), needs more than a plain node.
 */
const BOTTOM = 160;
const BOSS_BOTTOM = 230;
/**
 * Extra room above the first node of a new tier, for its signpost, which sits SIGN_ABOVE units above
 * that node. Labels are sized in CSS pixels while the map scales (0.72 px per unit on a 320px phone),
 * so this is sized for that case: the previous boss's item (chip, stars and a three-line ribbon label)
 * reaches ~170px below its point, the sign is ~52px tall and the next chip starts 38px above its point,
 * with 8px to spare on each side. A unit test checks those margins.
 */
const SIGN_GAP = 200;
const SIGN_ABOVE = 101;
/** How the road winds: x = 200 + SWING_X · sin(level · SWING). */
const SWING = 0.95;
const SWING_X = 104;

export interface MapPoint {
  x: number;
  y: number;
}

/** One node on the map: is it a boss, and does a new tier start here (with a signpost above it)? */
export interface MapStop {
  boss?: boolean;
  tierStart?: boolean;
}

/**
 * Positions for the map's nodes. Every boss gets extra room above it, and every tier start gets room
 * for its signpost (`signs`: the node index and the sign's y). The road winds by node index.
 */
export function nodePositions(stops: MapStop[]): {
  points: MapPoint[];
  height: number;
  signs: { index: number; y: number }[];
} {
  const points: MapPoint[] = [];
  const signs: { index: number; y: number }[] = [];
  let y = TOP - GAP;
  stops.forEach((stop, i) => {
    y += GAP;
    if (stop.tierStart) y += SIGN_GAP;
    if (stop.boss) y += BOSS_GAP;
    if (stop.tierStart) signs.push({ index: i, y: y - (stop.boss ? BOSS_GAP : 0) - SIGN_ABOVE });
    points.push({ x: MAP_W / 2 + SWING_X * Math.sin(i * SWING), y });
  });
  const bottom = stops.at(-1)?.boss ? BOSS_BOTTOM : BOTTOM;
  return { points, height: (points.at(-1)?.y ?? TOP) + bottom, signs };
}

export type Bezier = [MapPoint, MapPoint, MapPoint, MapPoint];

/** The road as cubic Béziers, one per pair of neighbouring nodes (Catmull–Rom converted). */
export function roadSegments(p: MapPoint[]): Bezier[] {
  const segments: Bezier[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i];
    const b = p[i];
    const c = p[i + 1];
    const e = p[i + 2] ?? c;
    const c1 = { x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6 };
    const c2 = { x: c.x - (e.x - b.x) / 6, y: c.y - (e.y - b.y) / 6 };
    segments.push([b, c1, c2, c]);
  }
  return segments;
}

/** A smooth path through the points: the same curve Ace walks along. */
export function roadPath(p: MapPoint[]): string {
  if (p.length === 0) return '';
  const f = (q: MapPoint) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
  return (
    `M${f(p[0])}` +
    roadSegments(p)
      .map(([, c1, c2, c]) => ` C${f(c1)} ${f(c2)} ${f(c)}`)
      .join('')
  );
}

/** How far along the road (in nodes, fractional) height y is; extrapolated past either end. */
function roadIndexAt(y: number, p: MapPoint[]): number {
  if (p.length < 2 || y <= p[0].y) return (y - (p[0]?.y ?? TOP)) / GAP;
  for (let i = 1; i < p.length; i++) if (y <= p[i].y) return i - 1 + (y - p[i - 1].y) / (p[i].y - p[i - 1].y);
  return p.length - 1 + (y - p[p.length - 1].y) / GAP;
}

/**
 * Which side of the map (−1 left, 1 right) is away from the road at height y, for scenery motifs.
 * Follows the real node positions, so boss and signpost gaps don't put motifs on the road.
 */
export const awayFromRoad = (y: number, points: MapPoint[]): -1 | 1 =>
  Math.sin(roadIndexAt(y, points) * SWING) > 0 ? -1 : 1;
