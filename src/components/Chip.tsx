import { formatInt } from '../core/format';

const CHIP_COLORS: Record<number, { fill: string; ink: string }> = {
  1: { fill: '#f3f4f6', ink: '#111827' },
  5: { fill: '#b91c1c', ink: '#ffffff' },
  10: { fill: '#1d4ed8', ink: '#ffffff' },
  25: { fill: '#15803d', ink: '#ffffff' },
  100: { fill: '#111827', ink: '#ffffff' },
  500: { fill: '#6d28d9', ink: '#ffffff' },
  1000: { fill: '#c2410c', ink: '#ffffff' },
};

export const CHIP_VALUES = [1, 5, 10, 25, 100, 500];

function colorsFor(value: number) {
  const key =
    [...Object.keys(CHIP_COLORS)]
      .map(Number)
      .filter((v) => v <= value)
      .pop() ?? 1;
  return CHIP_COLORS[key];
}

/** A fake chip (original art: edge inserts and a gloss). Chips have no real-world value and can never be bought. */
export function Chip({ value, size = 44 }: { value: number; size?: number }) {
  const { fill, ink } = colorsFor(value);
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={`${formatInt(value)} chip`}>
      <circle cx="24" cy="25.5" r="22" fill="#00000040" />
      <circle cx="24" cy="24" r="22" fill={fill} stroke="#00000055" strokeWidth="1.5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <rect
          key={a}
          x="21"
          y="2.5"
          width="6"
          height="7"
          rx="2"
          fill={ink}
          opacity="0.85"
          transform={`rotate(${a} 24 24)`}
        />
      ))}
      <circle
        cx="24"
        cy="24"
        r="15.5"
        fill={fill}
        stroke={ink}
        strokeOpacity="0.6"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <path
        d="M11 17 Q15 9 24 8"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.45"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <text
        x="24"
        y="28.5"
        textAnchor="middle"
        fontSize={value >= 1000 ? 10 : 13}
        fontWeight="700"
        fontFamily="var(--font-display), ui-rounded, system-ui, sans-serif"
        fill={ink}
        aria-hidden="true"
      >
        {value >= 1000 ? `${value / 1000}K` : value}
      </text>
    </svg>
  );
}

/** Pick a chip denomination. Keyboard and screen-reader friendly (radio-like buttons). */
export function ChipSelector({
  value,
  onChange,
  values = CHIP_VALUES,
  max,
}: {
  value: number;
  onChange: (v: number) => void;
  values?: number[];
  max?: number;
}) {
  return (
    <div role="group" aria-label="Chip size" className="flex flex-wrap gap-1">
      {values.map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          disabled={max !== undefined && v > max}
          onClick={() => onChange(v)}
          className={`rounded-full p-0.5 transition-transform hover:-translate-y-0.5 disabled:opacity-30 ${value === v ? 'scale-110 ring-4 ring-accent' : ''}`}
        >
          <Chip value={v} size={40} />
        </button>
      ))}
    </div>
  );
}
