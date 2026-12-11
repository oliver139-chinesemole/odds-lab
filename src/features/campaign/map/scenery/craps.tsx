/** Craps world scenery: table ends inside a curved rail, dice pairs showing different totals, the stick and a puck. */
import { awayFromRoad, type MapPoint } from '../layout';

const PIPS: Record<number, number[][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};
/** Pairs with different totals (3, 9, 6, 11, 8, 5), never a "lucky" streak. */
const PAIRS = [
  [1, 2],
  [5, 4],
  [2, 4],
  [6, 5],
  [3, 5],
  [1, 4],
];

const die = (x: number, y: number, r: number, v: number, key: string) => (
  <g key={key} transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x="-11" y="-11" width="22" height="22" rx="5" fill="#fffaf0" stroke="rgb(0 0 0 / 0.25)" />
    {PIPS[v].map(([px, py], j) => (
      <circle key={j} cx={px * 5.5} cy={py * 5.5} r="2.2" fill="#1d1530" />
    ))}
  </g>
);

const end = (cx: number, y: number, k: number, outer: boolean) => {
  const d = cx < 200 ? 1 : -1; // toward the middle of the map
  const rx = outer ? 138 : 118;
  const ry = outer ? 92 : 80;
  const [a, b] = PAIRS[k % PAIRS.length];
  return (
    <g key={k}>
      {/* the table end inside its curved rail */}
      <ellipse
        cx={cx}
        cy={y}
        rx={rx}
        ry={ry}
        fill="rgb(var(--world-1) / 0.3)"
        stroke="rgb(var(--world-3) / 0.5)"
        strokeWidth="9"
      />
      <ellipse
        cx={cx}
        cy={y}
        rx={rx}
        ry={ry}
        fill="none"
        stroke="rgb(var(--world-2) / 0.35)"
        strokeWidth="1.5"
      />
      <ellipse
        cx={cx}
        cy={y}
        rx={rx - 16}
        ry={ry - 16}
        fill="none"
        stroke="rgb(var(--world-2) / 0.3)"
        strokeDasharray="3 6"
      />
      {die(cx + d * 30, y - 18, -12 * d, a, 'a')}
      {die(cx + d * 58, y - 8, 9 * d, b, 'b')}
      {k % 2 === 0 ? (
        // the stickman's stick, with its hooked end
        <path
          d={`M${cx - d * 30} ${y + 52} L${cx + d * 50} ${y + 30} q${d * 8} -3 ${d * 6} 6`}
          fill="none"
          stroke="rgb(var(--world-2) / 0.45)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      ) : (
        // the puck, white side up
        <g transform={`translate(${cx + d * 16} ${y + 36})`}>
          <circle r="12" fill="#fffaf0" stroke="#1d1530" strokeWidth="2.5" />
          <text y="3.5" fontSize="9" fontWeight="700" textAnchor="middle" fill="#1d1530">
            ON
          </text>
        </g>
      )}
    </g>
  );
};

export default function CrapsScenery({ height, points }: { height: number; points: MapPoint[] }) {
  const rows = Math.ceil(height / 360);
  return (
    <g aria-hidden="true">
      {/* inner table ends beside the road, on the side away from it; outer ones for wide screens */}
      {Array.from({ length: rows * 2 }, (_, k) => {
        const i = k % rows;
        const outer = k >= rows;
        const y = 250 + i * 360 + (outer ? 180 : 0);
        if (k > 0 && y + 80 > height) return null;
        const side = outer ? (i % 2 ? 1 : -1) : awayFromRoad(y, points);
        return end(200 + side * (outer ? 370 : 168), y, k, outer);
      })}
      {/* single dice resting further out */}
      {Array.from({ length: Math.ceil((height - 170) / 320) }, (_, i) => (
        <g key={i} opacity="0.35">
          {die(
            [-150, 550, -40, 450][i % 4],
            140 + i * 320,
            [14, -20, 8, -6][i % 4],
            [4, 2, 6, 3][i % 4],
            'l',
          )}
        </g>
      ))}
    </g>
  );
}
