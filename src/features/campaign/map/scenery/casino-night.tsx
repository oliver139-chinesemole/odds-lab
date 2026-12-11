/** Casino Night scenery: neon-outline suits, a hanging lamp and a chandelier. All static, nothing blinks. */
import { awayFromRoad, type MapPoint } from '../layout';

/** A neon tube: a soft wide glow under a thin bright line. */
const neon = (color: string) => [
  { stroke: `rgb(var(${color}) / 0.14)`, strokeWidth: 6 },
  { stroke: `rgb(var(${color}) / 0.7)`, strokeWidth: 1.6 },
];

const suit = (x: number, y: number, s: string, size: number, color: string, key: string) => (
  <g key={key}>
    {neon(color).map((p, j) => (
      <text key={j} x={x} y={y} fontSize={size} textAnchor="middle" fill="none" strokeLinejoin="round" {...p}>
        {s}
      </text>
    ))}
  </g>
);

const chandelier = (x: number, y: number, s: number) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cy="48" rx="60" ry="40" fill="url(#cn-glow)" />
    {neon('--world-2').map((p, j) => (
      <g key={j} fill="none" strokeLinecap="round" {...p}>
        <path d="M0 0 V30 M0 40 C-8 58 -32 58 -36 42 M0 40 C8 58 32 58 36 42 M0 40 C-4 52 -16 54 -18 44 M0 40 C4 52 16 54 18 44" />
        <ellipse cy="35" rx="6" ry="5" />
        <path d="M-24 62 l3 5 l-3 5 l-3 -5 Z M0 66 l3 5 l-3 5 l-3 -5 Z M24 62 l3 5 l-3 5 l-3 -5 Z" />
      </g>
    ))}
    {[-36, -18, 18, 36].map((cx) => (
      <circle key={cx} cx={cx} cy={cx % 36 ? 40 : 38} r="3.5" fill="rgb(var(--world-2) / 0.6)" />
    ))}
  </g>
);

const lamp = (x: number, y: number, s: number) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-22 64 L-64 190 H64 L22 64 Z" fill="url(#cn-cone)" />
    {neon('--world-1').map((p, j) => (
      <g key={j} fill="none" strokeLinejoin="round" {...p}>
        <path d="M0 0 V40" />
        <path d="M-24 64 L-11 40 H11 L24 64 Z" />
      </g>
    ))}
    <path d="M-24 64 L-11 40 H11 L24 64 Z" fill="rgb(var(--world-1) / 0.18)" />
    <ellipse cy="66" rx="8" ry="3" fill="rgb(var(--world-2) / 0.55)" />
  </g>
);

export default function CasinoNightScenery({ height, points }: { height: number; points: MapPoint[] }) {
  // Below the first screen (only if the world ever grows): pairs of suits on the side away from the road.
  const more = Math.max(0, Math.ceil((height - 320) / 300));
  return (
    <g aria-hidden="true">
      <defs>
        <radialGradient id="cn-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgb(var(--world-2))" stopOpacity="0.2" />
          <stop offset="100%" stopColor="rgb(var(--world-2))" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cn-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgb(var(--world-2))" stopOpacity="0.2" />
          <stop offset="100%" stopColor="rgb(var(--world-2))" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* the top of the map: kept to the sides so the first level and its sticker stay clear */}
      {chandelier(42, 0, 1)}
      {lamp(358, 0, 1)}
      {suit(40, 200, '♠', 40, '--world-1', 's')}
      {suit(78, 236, '♥', 30, '--world-2', 'h')}
      {suit(336, 214, '♦', 32, '--world-2', 'd')}
      {suit(372, 248, '♣', 38, '--world-1', 'c')}
      {/* wide screens */}
      {chandelier(-190, 0, 1.4)}
      {lamp(600, 0, 1.3)}
      {suit(-110, 190, '♥', 64, '--world-2', 'H')}
      {suit(520, 200, '♠', 64, '--world-1', 'S')}
      {Array.from({ length: more }, (_, i) => {
        const y = 420 + i * 300;
        const x = 200 + awayFromRoad(y, points) * 160;
        return (
          <g key={i}>
            {suit(x, y, ['♣', '♦', '♠', '♥'][i % 4], 38, '--world-1', 'a')}
            {suit(x + 36, y + 30, ['♥', '♠', '♦', '♣'][i % 4], 30, '--world-2', 'b')}
          </g>
        );
      })}
    </g>
  );
}
