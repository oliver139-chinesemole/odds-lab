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
/** How the road winds: x = 200 + SWING_X · sin(level · SWING). */
const SWING = 0.95;
const SWING_X = 104;

export interface MapPoint {
  x: number;
  y: number;
}

/** Positions for n levels; the last one (the boss) gets extra room. */
export function nodePositions(n: number, bossLast: boolean): { points: MapPoint[]; height: number } {
  const points: MapPoint[] = [];
  for (let i = 0; i < n; i++) {
    const extra = bossLast && i === n - 1 ? BOSS_GAP : 0;
    points.push({ x: MAP_W / 2 + SWING_X * Math.sin(i * SWING), y: TOP + i * GAP + extra });
  }
  return { points, height: (points.at(-1)?.y ?? TOP) + (bossLast ? BOSS_BOTTOM : BOTTOM) };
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

/** Which side of the map (−1 left, 1 right) is away from the road at height y, for scenery motifs. */
export const awayFromRoad = (y: number): -1 | 1 => (Math.sin(((y - TOP) / GAP) * SWING) > 0 ? -1 : 1);
