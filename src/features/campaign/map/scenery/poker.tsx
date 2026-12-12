/** Hold'em world scenery: felt tables with five community cards, a dealer button and small chip stacks. */
import { awayFromRoad, type MapPoint } from '../layout';

const BOARDS = [
  ['K♠', '9♥', '9♣', '4♦', '2♠'],
  ['A♦', 'J♣', '7♥', '7♠', '3♣'],
  ['Q♥', 'T♠', '8♦', '5♣', '5♥'],
];

const card = (x: number, y: number, label: string, key: string) => {
  const red = label.endsWith('♥') || label.endsWith('♦');
  return (
    <g key={key} transform={`translate(${x} ${y})`}>
      <rect x="-10" y="-14" width="20" height="28" rx="3" fill="#fffaf0" stroke="rgb(0 0 0 / 0.25)" />
      <text y="-1" fontSize="10" textAnchor="middle" fontWeight="700" fill={red ? '#c8233a' : '#1d1530'}>
        {label[0]}
      </text>
      <text y="10" fontSize="10" textAnchor="middle" fill={red ? '#c8233a' : '#1d1530'}>
        {label[1]}
      </text>
    </g>
  );
};

const stack = (x: number, y: number, n: number, color: string) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(0 ${-i * 4})`}>
        <rect x="-10" y="-1" width="20" height="4" fill={color} />
        <ellipse rx="10" ry="4" fill={color} stroke="rgb(0 0 0 / 0.25)" />
        <ellipse
          rx="10"
          ry="4"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.8"
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />
      </g>
    ))}
  </g>
);

const table = (cx: number, y: number, k: number, outer: boolean) => {
  const d = cx < 200 ? 1 : -1; // toward the middle of the map
  const mid = cx + d * 26;
  return (
    <g key={k}>
      <ellipse
        cx={cx}
        cy={y}
        rx={outer ? 138 : 122}
        ry={outer ? 92 : 80}
        fill="rgb(var(--world-1) / 0.3)"
        stroke="rgb(var(--world-2) / 0.35)"
        strokeWidth="6"
      />
      <ellipse
        cx={cx}
        cy={y}
        rx={outer ? 124 : 108}
        ry={outer ? 78 : 66}
        fill="none"
        stroke="rgb(var(--world-2) / 0.2)"
        strokeDasharray="3 6"
      />
      {BOARDS[k % BOARDS.length].map((c, j) => card(mid + (j - 2) * 23, y - 12, c, `${k}${j}`))}
      {/* dealer button */}
      <g transform={`translate(${mid - d * 40} ${y + 30})`}>
        <circle r="9" fill="#fffaf0" stroke="rgb(0 0 0 / 0.3)" />
        <text y="3.5" fontSize="10" fontWeight="700" textAnchor="middle" fill="#1d1530">
          D
        </text>
      </g>
      {stack(mid + d * 2, y + 38, 2 + (k % 3), ['#2f6fdc', '#d83a4a', '#2a2540'][k % 3])}
      {stack(mid + d * 28, y + 40, 3, '#e8e2f2')}
    </g>
  );
};

export default function PokerScenery({ height, points }: { height: number; points: MapPoint[] }) {
  const rows = Math.ceil(height / 380);
  return (
    <g aria-hidden="true">
      {/* inner tables beside the road, on the side away from it; outer ones for wide screens */}
      {Array.from({ length: rows * 2 }, (_, k) => {
        const i = k % rows;
        const outer = k >= rows;
        const y = 250 + i * 380 + (outer ? 190 : 0);
        if (k > 0 && y + 80 > height) return null;
        const side = outer ? (i % 2 ? 1 : -1) : awayFromRoad(y, points);
        return table(200 + side * (outer ? 370 : 166), y, k, outer);
      })}
      {Array.from({ length: Math.ceil((height - 170) / 320) }, (_, i) => (
        <text
          key={i}
          x={[-160, 540, -50, 460][i % 4]}
          y={140 + i * 320}
          fontSize="28"
          fill="rgb(var(--world-2) / 0.16)"
        >
          {['♠', '♦', '♣', '♥'][i % 4]}
        </text>
      ))}
    </g>
  );
}
