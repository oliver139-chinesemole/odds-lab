/** Baccarat world scenery: lacquered tables with gold trim, face-down cards, a card shoe and the dealer's paddle. */
import { awayFromRoad, type MapPoint } from '../layout';

const GOLD = 'rgb(var(--world-2) / 0.5)';

/** A face-down card: lacquer-red back with a gold border and lozenge. */
const back = (x: number, y: number, r: number, key: string) => (
  <g key={key} transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x="-12" y="-17" width="24" height="34" rx="3.5" fill="#8e1a2b" stroke="#f3c860" strokeWidth="1.5" />
    <rect x="-8" y="-13" width="16" height="26" rx="2" fill="none" stroke="#f3c860" strokeOpacity="0.55" />
    <path d="M0 -7 L5 0 L0 7 L-5 0 Z" fill="#f3c860" fillOpacity="0.7" />
  </g>
);

/** The dealer's long flat paddle, lying across the table. */
const paddle = (x: number, y: number, r: number) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d="M-70 0 H40" stroke="rgb(var(--world-3) / 0.7)" strokeWidth="5" strokeLinecap="round" />
    <path d="M-70 0 H40" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" />
    <rect x="38" y="-8" width="26" height="16" rx="4" fill="rgb(var(--world-3) / 0.75)" stroke={GOLD} />
  </g>
);

/** A lacquered shoe (the box the cards are dealt from). */
const shoe = (x: number, y: number, r: number) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path
      d="M-30 16 L-18 -16 L30 -16 L30 16 Z"
      fill="rgb(var(--world-3) / 0.85)"
      stroke={GOLD}
      strokeWidth="2"
    />
    <path d="M-24 10 H24" stroke="rgb(var(--world-2) / 0.4)" strokeWidth="1.5" />
    {back(-14, -18, -70, 'top')}
  </g>
);

const table = (cx: number, y: number, k: number, outer: boolean) => {
  const d = cx < 200 ? 1 : -1; // toward the middle of the map
  const at = (dx: number) => cx + d * dx;
  return (
    <g key={k}>
      <ellipse
        cx={cx}
        cy={y}
        rx={outer ? 140 : 116}
        ry={outer ? 96 : 82}
        fill="rgb(var(--world-1) / 0.26)"
        stroke="rgb(var(--world-2) / 0.42)"
        strokeWidth="4"
      />
      <ellipse
        cx={cx}
        cy={y}
        rx={outer ? 128 : 104}
        ry={outer ? 84 : 70}
        fill="none"
        stroke="rgb(var(--world-2) / 0.22)"
        strokeWidth="1.5"
      />
      {/* two hands, each two cards face down */}
      {back(at(4), y - 22, -8, 'a')}
      {back(at(20), y - 20, 6, 'b')}
      {back(at(58), y + 8, -4, 'c')}
      {back(at(74), y + 10, 10, 'd')}
      {k % 2 === 0 ? paddle(at(14), y + 44, d * -8) : shoe(at(20), y + 40, d * 6)}
    </g>
  );
};

export default function BaccaratScenery({ height, points }: { height: number; points: MapPoint[] }) {
  const rows = Math.ceil(height / 360);
  return (
    <g aria-hidden="true">
      <defs>
        <radialGradient id="bac-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgb(var(--world-2))" stopOpacity="0.22" />
          <stop offset="100%" stopColor="rgb(var(--world-2))" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="110" rx="190" ry="100" fill="url(#bac-glow)" />
      {/* inner tables beside the road, on the side away from it; outer ones for wide screens */}
      {Array.from({ length: rows * 2 }, (_, k) => {
        const i = k % rows;
        const outer = k >= rows;
        const y = 250 + i * 360 + (outer ? 180 : 0);
        if (k > 0 && y + 80 > height) return null;
        const side = outer ? (i % 2 ? -1 : 1) : awayFromRoad(y, points);
        return table(200 + side * (outer ? 370 : 168), y, k, outer);
      })}
      {/* small gold lozenges, like inlay on the lacquer */}
      {Array.from({ length: Math.ceil((height - 160) / 280) }, (_, i) => {
        const x = [-130, 540, -40, 450][i % 4];
        const y = 130 + i * 280;
        return (
          <path
            key={i}
            d={`M${x} ${y - 10} L${x + 7} ${y} L${x} ${y + 10} L${x - 7} ${y} Z`}
            fill="rgb(var(--world-2) / 0.22)"
          />
        );
      })}
    </g>
  );
}
