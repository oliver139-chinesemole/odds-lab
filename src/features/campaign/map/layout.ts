/** Pure geometry for the campaign map: node positions on a winding road, and the road's path. */
export const MAP_W = 400;
const TOP = 96;
const GAP = 186;
const BOSS_GAP = 40;

export interface MapPoint {
  x: number;
  y: number;
}

/** Positions for n levels; the last one (the boss) gets extra room. */
export function nodePositions(n: number, bossLast: boolean): { points: MapPoint[]; height: number } {
  const points: MapPoint[] = [];
  for (let i = 0; i < n; i++) {
    const extra = bossLast && i === n - 1 ? BOSS_GAP : 0;
    points.push({ x: MAP_W / 2 + 104 * Math.sin(i * 0.95), y: TOP + i * GAP + extra });
  }
  return { points, height: (points.at(-1)?.y ?? TOP) + 160 };
}

/** A smooth path through the points (Catmull–Rom converted to cubic Béziers). */
export function roadPath(p: MapPoint[]): string {
  if (p.length === 0) return '';
  let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i];
    const b = p[i];
    const c = p[i + 1];
    const e = p[i + 2] ?? c;
    const c1 = { x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6 };
    const c2 = { x: c.x - (e.x - b.x) / 6, y: c.y - (e.y - b.y) / 6 };
    d += ` C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
  }
  return d;
}
