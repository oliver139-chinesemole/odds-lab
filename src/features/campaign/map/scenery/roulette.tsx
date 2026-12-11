/** Roulette world scenery: a still wheel with the ball resting in a pocket, and pieces of the number layout. */
import { awayFromRoad, type MapPoint } from '../layout';

const BRASS = 'rgb(var(--world-2) / 0.5)';
const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

/** A static wheel seen from above: 37 pockets drawn as one dashed ring over a solid one. */
const wheel = (x: number, y: number, r: number) => {
  const ring = r * 0.78;
  const pocket = (2 * Math.PI * ring) / 37;
  return (
    <g transform={`translate(${x} ${y})`} opacity="0.85">
      <circle r={r} fill="rgb(var(--world-3) / 0.6)" stroke={BRASS} strokeWidth="4" />
      <circle r={ring} fill="none" stroke="rgb(var(--world-1) / 0.45)" strokeWidth={r * 0.2} />
      <circle
        r={ring}
        fill="none"
        stroke="rgb(0 0 0 / 0.4)"
        strokeWidth={r * 0.2}
        strokeDasharray={`${pocket} ${pocket}`}
      />
      <circle r={r * 0.62} fill="rgb(var(--world-3) / 0.7)" stroke={BRASS} strokeWidth="2" />
      {/* the turret in the middle */}
      <path
        d={`M${-r * 0.3} 0 H${r * 0.3} M0 ${-r * 0.3} V${r * 0.3}`}
        stroke={BRASS}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle r={r * 0.09} fill="rgb(var(--world-2) / 0.7)" />
      {/* the ball, resting in a pocket */}
      <circle cx={ring * 0.71} cy={-ring * 0.71} r={r * 0.07} fill="rgb(var(--sticker) / 0.9)" />
    </g>
  );
};

/** Four columns of the number layout, starting at column c (numbers 3c+1 … 3c+12). */
const layout = (x: number, y: number, c: number) => (
  <g transform={`translate(${x} ${y})`} opacity="0.65">
    {Array.from({ length: 12 }, (_, j) => {
      const col = Math.floor(j / 3);
      const row = j % 3;
      const n = 3 * (c + col) + 3 - row;
      return (
        <g key={j} transform={`translate(${col * 22} ${row * 20})`}>
          <rect width="22" height="20" fill="none" stroke="rgb(var(--world-2) / 0.35)" />
          <rect
            x="4"
            y="3"
            width="14"
            height="14"
            rx="3"
            fill={RED.has(n) ? '#c8233a' : '#1d1530'}
            opacity="0.75"
          />
          <text x="11" y="13.5" fontSize="9" fontWeight="700" textAnchor="middle" fill="#fffaf0">
            {n}
          </text>
        </g>
      );
    })}
  </g>
);

export default function RouletteScenery({ height, points }: { height: number; points: MapPoint[] }) {
  const rows = Math.ceil(height / 360);
  return (
    <g aria-hidden="true">
      {/* inner pieces beside the road, on the side away from it; outer ones for wide screens */}
      {Array.from({ length: rows * 2 }, (_, k) => {
        const i = k % rows;
        const outer = k >= rows;
        const y = 250 + i * 360 + (outer ? 180 : 0);
        if (k > 0 && y + 80 > height) return null;
        const side = outer ? (i % 2 ? 1 : -1) : awayFromRoad(y, points);
        const cx = 200 + side * (outer ? 370 : 168);
        const d = -side; // toward the middle of the map
        return (
          <g key={k}>
            <ellipse
              cx={cx}
              cy={y}
              rx={outer ? 138 : 118}
              ry={outer ? 96 : 82}
              fill="rgb(var(--world-1) / 0.2)"
            />
            {k % 2 === 0 ? (
              <>
                {wheel(cx + d * 22, y - 16, outer ? 58 : 50)}
                {layout(cx + d * 30 - 44, y + 40, (k * 4) % 9)}
              </>
            ) : (
              <>
                {layout(cx + d * 20 - 44, y - 40, (k * 4) % 9)}
                {wheel(cx + d * 40, y + 52, 30)}
              </>
            )}
          </g>
        );
      })}
      {/* faint brass rings, like the bowl of a wheel seen from far off */}
      {Array.from({ length: Math.ceil((height - 170) / 300) }, (_, i) => (
        <circle
          key={i}
          cx={[-140, 550, -50, 460][i % 4]}
          cy={140 + i * 300}
          r="16"
          fill="none"
          stroke="rgb(var(--world-2) / 0.2)"
          strokeWidth="3"
        />
      ))}
    </g>
  );
}
