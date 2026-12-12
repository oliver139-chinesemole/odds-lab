/** Basics world scenery: chalkboards with chalk drawings (a die, a coin, a bell curve, fractions, tallies). */
import { awayFromRoad, type MapPoint } from '../layout';

const CHALK = 'rgb(var(--world-2) / 0.6)';
const line = {
  fill: 'none',
  stroke: CHALK,
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const fraction = (d: number) => (
  <g {...line}>
    <text x="0" y="-5" fontSize="15" textAnchor="middle" fill={CHALK} stroke="none">
      1
    </text>
    <path d="M-9 0 H9" />
    <text x="0" y="16" fontSize="15" textAnchor="middle" fill={CHALK} stroke="none">
      {d}
    </text>
  </g>
);

/** Chalk drawings, each about 40 units across and centred on the origin. */
const DRAWINGS = [
  // a die showing five
  <g key="die" {...line}>
    <rect x="-15" y="-15" width="30" height="30" rx="6" />
    {[
      [-7, -7],
      [7, -7],
      [0, 0],
      [-7, 7],
      [7, 7],
    ].map(([x, y]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" fill={CHALK} stroke="none" />
    ))}
  </g>,
  // a little bell curve on an axis
  <g key="bell" {...line}>
    <path d="M-24 12 H24" />
    <path d="M-22 11 C-10 11 -8 -14 0 -14 C8 -14 10 11 22 11" />
  </g>,
  <g key="half">{fraction(2)}</g>,
  // a coin, heads up
  <g key="coin" {...line}>
    <circle r="15" />
    <circle r="10.5" strokeWidth="1.2" />
    <text y="5" fontSize="13" textAnchor="middle" fill={CHALK} stroke="none">
      H
    </text>
  </g>,
  <g key="sixth">{fraction(6)}</g>,
  // a tally of five
  <g key="tally" {...line}>
    <path d="M-12 -12 V12 M-5 -12 V12 M2 -12 V12 M9 -12 V12 M-17 8 L14 -8" />
  </g>,
];

const board = (cx: number, y: number, k: number, wide: boolean) => {
  const dir = cx < 200 ? 1 : -1; // toward the middle of the map
  const w = wide ? 190 : 150;
  return (
    <g key={k} transform={`translate(${cx} ${y}) rotate(${dir * (k % 2 ? 3 : -2)})`}>
      <ellipse cy="60" rx={w * 0.62} ry="22" fill="rgb(var(--world-1) / 0.16)" />
      <rect
        x={-w / 2}
        y="-50"
        width={w}
        height="100"
        rx="10"
        fill="rgb(var(--world-3) / 0.55)"
        stroke="rgb(var(--world-1) / 0.45)"
        strokeWidth="6"
      />
      {/* the chalk ledge, with a stick of chalk */}
      <path d={`M${-w / 2 + 12} 56 H${w / 2 - 12}`} stroke="rgb(var(--world-1) / 0.4)" strokeWidth="5" />
      <rect x={dir * 20} y="50" width="14" height="4" rx="2" fill={CHALK} />
      {/* faint smudges of old chalk */}
      <ellipse cx={-dir * 30} cy="-24" rx="30" ry="9" fill="rgb(var(--world-2) / 0.06)" />
      {(wide ? [-55, 0, 55] : [-38, 30]).map((dx, j) => (
        <g key={j} transform={`translate(${dir * dx} ${j % 2 ? 6 : -4})`}>
          {DRAWINGS[(k * 2 + j) % DRAWINGS.length]}
        </g>
      ))}
    </g>
  );
};

export default function BasicsScenery({ height, points }: { height: number; points: MapPoint[] }) {
  const rows = Math.ceil(height / 340);
  return (
    <g aria-hidden="true">
      {/* inner boards beside the road, on the side away from it; outer ones for wide screens */}
      {Array.from({ length: rows * 2 }, (_, k) => {
        const i = k % rows;
        const outer = k >= rows;
        const y = 250 + i * 340 + (outer ? 170 : 0);
        if (k > 0 && y + 60 > height) return null;
        const side = outer ? (i % 2 ? 1 : -1) : awayFromRoad(y, points);
        return board(200 + side * (outer ? 350 : 150), y, k, outer);
      })}
      {/* loose chalk marks in the gaps */}
      {Array.from({ length: Math.ceil((height - 150) / 300) }, (_, i) => (
        <text
          key={i}
          x={[-150, 560, -60, 470][i % 4]}
          y={120 + i * 300}
          fontSize="26"
          fill="rgb(var(--world-2) / 0.16)"
        >
          {['½', '×', '¼', '÷'][i % 4]}
        </text>
      ))}
    </g>
  );
}
