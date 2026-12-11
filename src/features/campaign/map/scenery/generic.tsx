/** Default map scenery: soft world-colored islands and floating suit symbols. Decorative only. */
export default function GenericScenery({ height }: { height: number }) {
  const rows = Math.ceil(height / 260);
  return (
    <g aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => {
        const y = 140 + i * 260;
        const left = i % 2 === 0;
        return (
          <g key={i}>
            <ellipse cx={left ? 40 : 360} cy={y} rx="90" ry="70" fill="rgb(var(--world-1) / 0.18)" />
            <text
              x={left ? 30 : 352}
              y={y + 90}
              fontSize="34"
              fill="rgb(var(--world-2) / 0.22)"
              className="anim-float"
              style={{ animationDelay: `${i * 0.7}s` }}
            >
              {['♠', '♥', '♦', '♣'][i % 4]}
            </text>
          </g>
        );
      })}
    </g>
  );
}
