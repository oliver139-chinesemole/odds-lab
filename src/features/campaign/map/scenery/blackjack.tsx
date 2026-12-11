/** Blackjack world scenery: felt islands with printed text, a card shoe, chip stacks and loose cards. */
const card = (x: number, y: number, r: number, suit: string, red: boolean, key: string) => (
  <g key={key} transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x="-13" y="-18" width="26" height="36" rx="4" fill="#fffaf0" stroke="rgb(0 0 0 / 0.25)" />
    <text x="0" y="6" fontSize="17" textAnchor="middle" fill={red ? '#c8233a' : '#1d1530'} fontWeight="700">
      {suit}
    </text>
  </g>
);

const stack = (x: number, y: number, n: number, color: string, key: string) => (
  <g key={key} transform={`translate(${x} ${y})`}>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(0 ${-i * 5})`}>
        <ellipse rx="15" ry="6" cy="3" fill="rgb(0 0 0 / 0.3)" />
        <rect x="-15" y="-1" width="30" height="4" fill={color} />
        <ellipse rx="15" ry="6" fill={color} stroke="rgb(0 0 0 / 0.25)" />
        <ellipse
          rx="15"
          ry="6"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.8"
          strokeWidth="2"
          strokeDasharray="4 5"
        />
      </g>
    ))}
  </g>
);

export default function BlackjackScenery({ height }: { height: number }) {
  const islands = Math.ceil(height / 420);
  return (
    <g aria-hidden="true">
      <defs>
        <radialGradient id="bj-lamp" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgb(var(--world-2))" stopOpacity="0.3" />
          <stop offset="100%" stopColor="rgb(var(--world-2))" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="120" rx="185" ry="105" fill="url(#bj-lamp)" />
      {/* Felt islands: an inner set beside the road, and an outer set seen on wide screens. */}
      {Array.from({ length: islands * 2 }, (_, k) => {
        const i = k % islands;
        const outer = k >= islands;
        const y = 230 + i * 420 + (outer ? 210 : 0);
        const left = (i + (outer ? 1 : 0)) % 2 === 0;
        const cx = outer ? (left ? -190 : 590) : left ? 30 : 370;
        const side = left ? 1 : -1;
        if (y + 90 > height) return null;
        return (
          <g key={k}>
            <ellipse
              cx={cx}
              cy={y}
              rx="118"
              ry="88"
              fill="rgb(var(--world-1) / 0.38)"
              stroke="rgb(var(--world-2) / 0.35)"
              strokeWidth="3"
            />
            <ellipse
              cx={cx}
              cy={y}
              rx="104"
              ry="74"
              fill="none"
              stroke="rgb(var(--world-2) / 0.25)"
              strokeDasharray="3 6"
            />
            {card(cx + 22 * side, y - 26, -14 * side, ['♠', '♥', '♦', '♣'][k % 4], k % 2 === 1, `c${k}`)}
            {card(cx + 40 * side, y - 20, 8 * side, 'A', false, `a${k}`)}
            {stack(cx, y + 34, 3 + (k % 3), ['#d83a4a', '#1f9e6e', '#2a2540'][k % 3], `s${k}`)}
          </g>
        );
      })}
      {/* the card shoe */}
      <g transform="translate(330 70) rotate(-8)">
        <path
          d="M-34 18 L-20 -18 L34 -18 L34 18 Z"
          fill="rgb(var(--world-3))"
          stroke="rgb(var(--world-2) / 0.7)"
          strokeWidth="2"
        />
        <rect x="-22" y="-26" width="44" height="10" rx="2" fill="#fffaf0" transform="rotate(-18)" />
        <path d="M-30 12 L30 12" stroke="rgb(var(--world-2) / 0.6)" strokeWidth="2" />
      </g>
      {Array.from({ length: Math.ceil(height / 300) }, (_, i) => (
        <text
          key={i}
          x={[24, 360, -150, 560][i % 4]}
          y={360 + i * 300}
          fontSize="30"
          fill="rgb(var(--world-2) / 0.2)"
          className="anim-float"
          style={{ animationDelay: `${i * 0.9}s` }}
        >
          {['♠', '♥', '♦', '♣'][(i + 1) % 4]}
        </text>
      ))}
    </g>
  );
}
