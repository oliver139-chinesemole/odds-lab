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

/** A fake chip. Chips have no real-world value and can never be bought. */
export function Chip({ value, size = 44 }: { value: number; size?: number }) {
  const { fill, ink } = colorsFor(value);
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={`${formatInt(value)} chip`}>
      <circle cx="24" cy="24" r="22" fill={fill} stroke="#00000055" strokeWidth="1.5" />
      <circle
        cx="24"
        cy="24"
        r="17"
        fill="none"
        stroke={ink}
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeDasharray="5 4"
      />
      <text
        x="24"
        y="28.5"
        textAnchor="middle"
        fontSize={value >= 1000 ? 10 : 13}
        fontWeight="700"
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
          className={`rounded-full p-0.5 transition-transform disabled:opacity-30 ${value === v ? 'scale-110 ring-4 ring-accent' : ''}`}
        >
          <Chip value={v} size={40} />
        </button>
      ))}
    </div>
  );
}
