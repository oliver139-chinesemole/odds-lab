/** Ace's walk along the map road: sample points on the road's curve and turn them into keyframes. */
import { roadSegments, type Bezier, type MapPoint } from './layout';

function bezierAt([a, b, c, d]: Bezier, t: number): MapPoint {
  const u = 1 - t;
  const [k0, k1, k2, k3] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return { x: k0 * a.x + k1 * b.x + k2 * c.x + k3 * d.x, y: k0 * a.y + k1 * b.y + k2 * c.y + k3 * d.y };
}

/** Points on the road from node `from` to node `to` (either direction), `perSegment` per road segment. */
export function walkSamples(points: MapPoint[], from: number, to: number, perSegment = 12): MapPoint[] {
  if (from === to) return [];
  const segments = roadSegments(points);
  const dir = to > from ? 1 : -1;
  const out: MapPoint[] = [];
  for (let i = from; i !== to; i += dir) {
    const segment = segments[dir > 0 ? i : i - 1];
    for (let k = 0; k < perSegment; k++)
      out.push(bezierAt(segment, dir > 0 ? k / perSegment : 1 - k / perSegment));
  }
  out.push(points[to]);
  return out;
}

/** Samples per little hop; a 12-sample segment takes three hops. */
const HOP_EVERY = 4;

/**
 * Transform-only keyframes (redesign rule 10): offsets from samples[0] in pixels, with a small hop
 * folded into Y. The hop count is rounded so the walk starts and ends on the ground.
 */
export function walkKeyframes(samples: MapPoint[], scale: number, hopPx = 4): Keyframe[] {
  if (samples.length === 0) return [];
  const [o] = samples;
  const steps = samples.length - 1;
  const hops = Math.max(1, Math.round(steps / HOP_EVERY));
  return samples.map((p, i) => {
    const hop = steps ? hopPx * Math.abs(Math.sin((Math.PI * i * hops) / steps)) : 0;
    const x = (p.x - o.x) * scale;
    const y = (p.y - o.y) * scale - hop;
    return { transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` };
  });
}

/** 350 ms per road segment, but a long jump never takes more than 1.6 s. */
export function walkDuration(segments: number): number {
  return Math.min(350 * segments, 1600);
}
