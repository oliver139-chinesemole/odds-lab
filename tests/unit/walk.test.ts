import { describe, expect, it } from 'vitest';
import {
  nodePositions,
  roadPath,
  roadSegments,
  type Bezier,
  type MapPoint,
} from '../../src/features/campaign/map/layout';
import { walkDuration, walkKeyframes, walkSamples } from '../../src/features/campaign/map/walk';

const { points } = nodePositions(Array.from({ length: 7 }, (_, i) => ({ boss: i === 6 })));

function cubic([a, b, c, d]: Bezier, t: number): MapPoint {
  const u = 1 - t;
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return {
    x: w[0] * a.x + w[1] * b.x + w[2] * c.x + w[3] * d.x,
    y: w[0] * a.y + w[1] * b.y + w[2] * c.y + w[3] * d.y,
  };
}

const dense = roadSegments(points).flatMap((seg) =>
  Array.from({ length: 2001 }, (_, i) => cubic(seg, i / 2000)),
);
const distanceToRoad = (p: MapPoint) => Math.min(...dense.map((q) => Math.hypot(p.x - q.x, p.y - q.y)));

describe('roadSegments', () => {
  it('has one Bézier per pair of nodes, joined at the nodes', () => {
    const segs = roadSegments(points);
    expect(segs).toHaveLength(points.length - 1);
    segs.forEach(([start, , , end], i) => {
      expect(start).toEqual(points[i]);
      expect(end).toEqual(points[i + 1]);
    });
  });

  it('is the curve roadPath draws', () => {
    const numbers = roadPath(points)
      .match(/-?\d+\.\d/g)!
      .map(Number);
    const expected = [points[0], ...roadSegments(points).flatMap(([, c1, c2, c]) => [c1, c2, c])];
    expect(numbers).toEqual(expected.flatMap((p) => [+p.x.toFixed(1), +p.y.toFixed(1)]));
  });
});

describe('walkSamples', () => {
  it.each([
    [0, 1],
    [2, 5],
    [5, 6],
    [4, 1],
  ])('runs from node %i to node %i along the road', (from, to) => {
    const samples = walkSamples(points, from, to);
    expect(samples[0]).toEqual(points[from]);
    expect(samples.at(-1)).toEqual(points[to]);
    expect(samples).toHaveLength(Math.abs(to - from) * 12 + 1);
    for (const p of samples) expect(distanceToRoad(p)).toBeLessThan(1);
  });

  it('is empty when Ace is already there', () => {
    expect(walkSamples(points, 3, 3)).toEqual([]);
  });
});

describe('walkKeyframes', () => {
  const samples = walkSamples(points, 1, 3);

  it('animates only transform, relative to the first sample, scaled to pixels', () => {
    const frames = walkKeyframes(samples, 2);
    expect(frames).toHaveLength(samples.length);
    for (const f of frames) expect(Object.keys(f)).toEqual(['transform']);
    expect(frames[0].transform).toBe('translate(0.00px, 0.00px)');
    const [x, y] = (frames.at(-1)!.transform as string).match(/-?\d+\.\d+/g)!.map(Number);
    expect(x).toBeCloseTo((points[3].x - points[1].x) * 2, 1);
    expect(y).toBeCloseTo((points[3].y - points[1].y) * 2, 1);
  });

  it('hops at most hopPx above the road', () => {
    const flat = walkKeyframes(samples, 1, 0);
    const hopping = walkKeyframes(samples, 1, 4);
    const y = (f: Keyframe) => Number((f.transform as string).match(/-?\d+\.\d+/g)![1]);
    const lifts = hopping.map((f, i) => y(flat[i]) - y(f));
    expect(Math.max(...lifts)).toBeGreaterThan(3);
    for (const lift of lifts) expect(lift).toBeLessThanOrEqual(4.01);
  });

  it('is empty without samples', () => {
    expect(walkKeyframes([], 1)).toEqual([]);
  });
});

describe('walkDuration', () => {
  it('takes 350 ms per segment, capped at 1.6 s', () => {
    expect(walkDuration(1)).toBe(350);
    expect(walkDuration(4)).toBe(1400);
    expect(walkDuration(9)).toBe(1600);
  });
});
