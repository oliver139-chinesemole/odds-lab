/**
 * Redesign pieces for the game tables (§3.5): printed felt text, bet chip stacks, an SVG roulette
 * wheel and tumbling dice. Every animation only displays a result the seeded engine already chose,
 * and all of them are anim-* classes, so reduced motion shows the final state at once.
 */
import { colorOf, DOUBLE_ZERO, pocketLabel, type WheelType } from '../../games/roulette/wheel';
import { ChipStack } from './GamePieces';

/**
 * Rule text printed on the felt, on gentle arcs. Each "·"-separated phrase gets its own arc, and the
 * type shrinks to fit the arc, so nothing is clipped on a phone. Decorative: the rules are also in text.
 */
export function FeltPrint({ lines, className = '' }: { lines: string[]; className?: string }) {
  const phrases = lines.flatMap((l) => l.split(' · '));
  const h = 24 + phrases.length * 19;
  return (
    <svg
      viewBox={`0 0 400 ${h}`}
      className={`pointer-events-none mx-auto block w-full max-w-xl ${className}`}
      aria-hidden="true"
    >
      {phrases.map((line, i) => {
        const y = 18 + i * 19;
        const inset = 26 + i * 22;
        // Roughly 0.8 em per character with the wide letter spacing; keep within the arc.
        const size = Math.min(i === 0 ? 16 : 11, (400 - 2 * inset) / (line.length * 0.8));
        const id = `felt-arc-${i}-${line.length}`;
        return (
          <g key={i}>
            <path id={id} d={`M${inset} ${y} Q200 ${y + 34} ${400 - inset} ${y}`} fill="none" />
            <text className="felt-print" fontSize={size.toFixed(1)}>
              <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
                {line}
              </textPath>
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A bet as a chip stack sliding onto its spot. Decorative: the amount is always in the text too. */
export function BetChips({ amount, className = '' }: { amount: number; className?: string }) {
  if (amount <= 0) return null;
  return (
    <span aria-hidden="true" className={`anim-bet-in inline-flex ${className}`} key={amount}>
      <ChipStack amount={amount} />
    </span>
  );
}

/** Physical pocket order around each wheel (a display layout; outcomes come from the engine). */
export const WHEEL_ORDER: Record<WheelType, number[]> = {
  european: [
    0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9,
    22, 18, 29, 7, 28, 12, 35, 3, 26,
  ],
  american: [
    0,
    28,
    9,
    26,
    30,
    11,
    7,
    20,
    32,
    17,
    5,
    22,
    34,
    15,
    3,
    24,
    36,
    13,
    1,
    DOUBLE_ZERO,
    27,
    10,
    25,
    29,
    12,
    8,
    19,
    31,
    18,
    6,
    21,
    33,
    16,
    4,
    23,
    35,
    14,
    2,
  ],
};

const POCKET_FILL = { red: '#d63447', black: '#1f1b2e', green: '#14945e' };

/**
 * The wheel turns so the pocket the engine chose ends at the top, under the ball. Each new spin adds
 * three full turns, so the CSS transition always spins forward. Decorative: the result is announced
 * in text by the table.
 */
export function RouletteWheel({
  wheel,
  pocket,
  spins,
  durationMs,
}: {
  wheel: WheelType;
  /** The pocket to show at the top (null before the first spin). */
  pocket: number | null;
  /** How many spins so far: each one adds three full turns. */
  spins: number;
  durationMs: number;
}) {
  const order = WHEEL_ORDER[wheel];
  const step = 360 / order.length;
  const idx = pocket === null ? 0 : Math.max(0, order.indexOf(pocket));
  const turn = -idx * step - spins * 1080;
  const ballTurn = spins * 720;
  const transition = durationMs > 0 ? `transform ${durationMs}ms cubic-bezier(0.12, 0.7, 0.18, 1)` : 'none';
  return (
    <svg
      viewBox="-110 -110 220 220"
      className="h-36 w-36 shrink-0 drop-shadow-[0_8px_14px_rgb(0_0_0/0.45)] sm:h-44 sm:w-44"
      aria-hidden="true"
    >
      <circle r="108" fill="rgb(var(--rail))" />
      <circle r="102" fill="none" stroke="rgb(255 222 150 / 0.6)" strokeWidth="2" strokeDasharray="3 4" />
      <g style={{ transform: `rotate(${turn}deg)`, transition }}>
        {order.map((p, i) => {
          const a0 = ((i - 0.5) * step - 90) * (Math.PI / 180);
          const a1 = ((i + 0.5) * step - 90) * (Math.PI / 180);
          const R = 96;
          const r = 64;
          const d = `M${R * Math.cos(a0)} ${R * Math.sin(a0)} A${R} ${R} 0 0 1 ${R * Math.cos(a1)} ${R * Math.sin(a1)} L${r * Math.cos(a1)} ${r * Math.sin(a1)} A${r} ${r} 0 0 0 ${r * Math.cos(a0)} ${r * Math.sin(a0)} Z`;
          return (
            <g key={p}>
              <path d={d} fill={POCKET_FILL[colorOf(p)]} stroke="rgb(255 222 150 / 0.55)" strokeWidth="0.8" />
              <text
                transform={`rotate(${i * step}) translate(0 -84)`}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#fff"
                fontFamily="var(--font-display), system-ui, sans-serif"
              >
                {pocketLabel(p)}
              </text>
            </g>
          );
        })}
        <circle r="64" fill="rgb(var(--rail-deep))" />
        <circle r="52" fill="rgb(var(--rail))" stroke="rgb(255 222 150 / 0.5)" strokeWidth="2" />
        {[0, 90, 180, 270].map((a) => (
          <rect
            key={a}
            x="-3"
            y="-46"
            width="6"
            height="34"
            rx="3"
            fill="rgb(255 222 150 / 0.85)"
            transform={`rotate(${a})`}
          />
        ))}
        <circle r="11" fill="rgb(255 222 150)" stroke="rgb(var(--rail-deep))" strokeWidth="2" />
      </g>
      {/* The ball circles the other way and settles at the top, on the chosen pocket. */}
      <g style={{ transform: `rotate(${ballTurn}deg)`, transition }}>
        <circle cy="-90" r="6" fill="#fff" stroke="rgb(0 0 0 / 0.35)" />
      </g>
      <path d="M-7 -110 L7 -110 L0 -100 Z" fill="rgb(var(--gold-fill))" />
    </svg>
  );
}

const PIPS: Record<number, [number, number][]> = {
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

function Die({ value }: { value: number }) {
  return (
    <svg viewBox="-24 -24 48 48" className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden="true">
      <rect
        x="-22"
        y="-22"
        width="44"
        height="44"
        rx="10"
        fill="#fffaf0"
        stroke="rgb(0 0 0 / 0.3)"
        strokeWidth="1.5"
      />
      <rect
        x="-22"
        y="-22"
        width="44"
        height="44"
        rx="10"
        fill="none"
        stroke="rgb(255 255 255 / 0.8)"
        strokeWidth="1"
        transform="translate(-1 -1)"
      />
      {PIPS[value].map(([x, y], i) => (
        <circle key={i} cx={x * 11} cy={y * 11} r="4.6" fill={value === 1 ? '#d63447' : '#1d1530'} />
      ))}
    </svg>
  );
}

/**
 * Two dice that tumble onto the roll the engine already made. Same accessible name as before
 * ("3 and 4, total 7"); the tumble is visual only and restarts on each new roll.
 */
export function ClubDice({ d1, d2, rollKey }: { d1: number; d2: number; rollKey: number }) {
  return (
    <span
      className="inline-flex items-center gap-2"
      role="img"
      aria-label={`${d1} and ${d2}, total ${d1 + d2}`}
    >
      <span key={`a${rollKey}`} className="anim-dice-tumble inline-flex">
        <Die value={d1} />
      </span>
      <span key={`b${rollKey}`} className="anim-dice-tumble inline-flex" style={{ animationDelay: '80ms' }}>
        <Die value={d2} />
      </span>
    </span>
  );
}
