/** Redesign building blocks: map chip nodes, progress ring, playing cards, chip stacks, felt table. */
import { useId, type ReactNode } from 'react';
import { cardName, rankLabel, SUIT_SYMBOLS, type Card } from '../../core/cards';
import type { RuleConfig } from '../../games/blackjack/rules';
import { IconBook, IconCrown, IconLock, IconMasks, IconTarget, Star } from './Icons';

export type NodeKind = 'lesson' | 'drill' | 'scenario' | 'boss';
export type NodeState = 'done' | 'current' | 'open' | 'locked';

const NODE_ICON = { lesson: IconBook, drill: IconTarget, scenario: IconMasks, boss: IconCrown };

/** A level on the map: a big chip in the world colors with a type icon and a star ribbon. */
export function ChipNode({
  kind,
  state,
  stars = 0,
  requirement,
}: {
  kind: NodeKind;
  state: NodeState;
  stars?: number;
  /** Bosses: world stars needed, shown on the platform. */
  requirement?: number;
}) {
  const boss = kind === 'boss';
  const r = boss ? 46 : 36;
  const Icon = NODE_ICON[kind];
  const locked = state === 'locked';
  return (
    <span className="relative inline-flex flex-col items-center" aria-hidden="true">
      <span
        className="relative inline-flex"
        style={locked ? { filter: 'grayscale(0.85) brightness(0.7)' } : undefined}
      >
        <svg
          width={r * 2 + 16}
          height={r * 2 + (boss ? 30 : 12)}
          viewBox={`${-r - 8} ${-r - 6} ${r * 2 + 16} ${r * 2 + (boss ? 30 : 12)}`}
          className="overflow-visible"
        >
          {boss && (
            <g>
              <ellipse cx="0" cy={r + 10} rx={r + 8} ry="11" fill="rgb(var(--world-3))" />
              <ellipse cx="0" cy={r + 4} rx={r + 4} ry="9" fill="rgb(var(--world-2) / 0.8)" />
            </g>
          )}
          {state === 'current' && (
            <circle
              className="anim-node-pulse"
              r={r + 7}
              fill="none"
              stroke="rgb(var(--gold-fill))"
              strokeWidth="5"
            />
          )}
          <circle r={r + 2} cy="4" fill="rgb(0 0 0 / 0.3)" />
          <circle r={r} fill="rgb(var(--world-1))" stroke="rgb(var(--world-3))" strokeWidth="3" />
          {Array.from({ length: 8 }, (_, i) => (
            <rect
              key={i}
              x={-5.5}
              y={-r}
              width="11"
              height={boss ? 12 : 10}
              rx="4"
              fill="rgb(var(--world-2))"
              transform={`rotate(${i * 45})`}
            />
          ))}
          <circle
            r={r * 0.68}
            fill="rgb(var(--world-3))"
            stroke="rgb(var(--world-2) / 0.7)"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <path
            d={`M${-r * 0.55} ${-r * 0.55} A ${r * 0.8} ${r * 0.8} 0 0 1 ${r * 0.2} ${-r * 0.78}`}
            stroke="rgb(255 255 255 / 0.35)"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
        <span
          className="absolute left-1/2 top-1/2 -translate-x-1/2 text-white"
          style={{ marginTop: boss ? -12 : -4, transform: 'translate(-50%, -50%)' }}
        >
          <Icon size={boss ? 34 : 26} />
        </span>
        {locked && (
          <span className="absolute -right-0 bottom-1 rounded-full bg-surface2 p-1 text-ink ring-2 ring-bg">
            <IconLock size={16} />
          </span>
        )}
        {state === 'done' && stars === 3 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-goldFill px-1.5 text-[11px] font-extrabold text-onAccent ring-2 ring-bg">
            3★
          </span>
        )}
      </span>
      {boss && requirement !== undefined && state !== 'done' && (
        <span className="num -mt-2 rounded-full bg-goldFill px-2 py-0.5 text-xs font-extrabold text-onAccent shadow">
          ★ {requirement} needed
        </span>
      )}
      {(state === 'done' || state === 'current' || state === 'open') && !boss && <StarRibbon stars={stars} />}
      {boss && state === 'done' && <StarRibbon stars={stars} />}
    </span>
  );
}

export function StarRibbon({ stars }: { stars: number }) {
  return (
    <span className="sticker -mt-1.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5">
      {[1, 2, 3].map((i) => (
        <Star key={i} filled={i <= stars} size={14} onSticker />
      ))}
    </span>
  );
}

/** A circular progress ring (decorative); the caller supplies the accessible text. */
export function ProgressRing({
  value,
  size = 56,
  stroke = 6,
  color = 'rgb(var(--gold-fill))',
  track = 'rgb(var(--ink) / 0.12)',
  children,
  animate,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
  animate?: boolean;
}) {
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true" className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - v)}
          className={animate ? 'anim-ring' : undefined}
          style={{ ['--ring-length' as string]: `${len}` }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  );
}

const CARD_SIZES = { sm: 'w-12', md: 'w-16 sm:w-20', lg: 'w-20 sm:w-24' } as const;
const INK = { S: '#1d1530', C: '#1d1530', H: '#c8233a', D: '#c8233a' };

/** The redesigned playing card: cream paper, rounded type, an original back with Ace's emblem. */
export function ClubCard({
  card,
  faceDown,
  size = 'md',
  sideways,
  className = '',
}: {
  card?: Card | null;
  faceDown?: boolean;
  size?: keyof typeof CARD_SIZES;
  sideways?: boolean;
  className?: string;
}) {
  const id = useId().replace(/:/g, '');
  const cls = `${CARD_SIZES[size]} shrink-0 drop-shadow-[0_6px_8px_rgb(0_0_0/0.35)] ${sideways ? 'rotate-90' : ''} ${className}`;
  if (faceDown || !card)
    return (
      <svg viewBox="0 0 100 140" className={cls} role="img" aria-label="Face-down card">
        <defs>
          <pattern
            id={`b${id}`}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="14" height="14" fill="rgb(var(--world-3, 30 20 70))" />
            <rect width="7" height="14" fill="rgb(var(--world-1, 90 60 200) / 0.75)" />
          </pattern>
        </defs>
        <rect x="1" y="1" width="98" height="138" rx="11" fill="#fffaf0" stroke="rgb(0 0 0 / 0.25)" />
        <rect x="7" y="7" width="86" height="126" rx="7" fill={`url(#b${id})`} />
        <rect
          x="7"
          y="7"
          width="86"
          height="126"
          rx="7"
          fill="none"
          stroke="rgb(var(--world-2, 255 200 61))"
          strokeWidth="2"
        />
        <circle cx="50" cy="70" r="17" fill="rgb(var(--world-2, 255 200 61))" />
        <circle cx="50" cy="70" r="12" fill="rgb(var(--world-3, 30 20 70))" />
        <path d="M36 66 Q50 52 64 66 Q50 61 36 66 Z" fill="rgb(var(--world-2, 255 200 61))" />
        <circle cx="45.5" cy="72" r="1.8" fill="rgb(var(--world-2, 255 200 61))" />
        <circle cx="54.5" cy="72" r="1.8" fill="rgb(var(--world-2, 255 200 61))" />
      </svg>
    );
  const ink = INK[card.suit];
  const sym = SUIT_SYMBOLS[card.suit];
  const label = rankLabel(card.rank);
  return (
    <svg viewBox="0 0 100 140" className={cls} role="img" aria-label={cardName(card)}>
      <rect x="1" y="1" width="98" height="138" rx="11" fill="#fffaf0" stroke="rgb(0 0 0 / 0.22)" />
      <rect x="6" y="6" width="88" height="128" rx="8" fill="none" stroke={ink} strokeOpacity="0.12" />
      <g
        fill={ink}
        fontFamily="var(--font-display), system-ui, sans-serif"
        fontWeight="700"
        aria-hidden="true"
      >
        <text x="10" y="31" fontSize={label.length > 1 ? 24 : 28} letterSpacing="-1.5">
          {label}
        </text>
        <text x="11" y="52" fontSize="19">
          {sym}
        </text>
        <g transform="rotate(180 50 70)">
          <text x="10" y="31" fontSize={label.length > 1 ? 24 : 28} letterSpacing="-1.5">
            {label}
          </text>
          <text x="11" y="52" fontSize="19">
            {sym}
          </text>
        </g>
        <text x="52" y="90" fontSize="50" textAnchor="middle">
          {sym}
        </text>
      </g>
    </svg>
  );
}

const CHIP_COLORS: Record<number, [string, string]> = {
  1: ['#f4efe4', '#6d6a80'],
  5: ['#d83a4a', '#fff2f0'],
  25: ['#1f9e6e', '#f2fff8'],
  100: ['#2a2540', '#ffd25a'],
  500: ['#8b5cf6', '#fff7ff'],
};

/** A stack of 3D-looking chips for a bet; the label carries the amount. */
export function ChipStack({ amount, label }: { amount: number; label?: string }) {
  const chips: number[] = [];
  let left = amount;
  for (const d of [500, 100, 25, 5, 1])
    while (left >= d && chips.length < 9) {
      chips.push(d);
      left -= d;
    }
  return (
    <span className="inline-flex flex-col items-center" role="img" aria-label={label ?? `${amount} in chips`}>
      <svg
        width="54"
        height={24 + chips.length * 6}
        viewBox={`0 0 54 ${24 + chips.length * 6}`}
        aria-hidden="true"
      >
        {chips
          .slice()
          .reverse()
          .map((d, i) => {
            const y = 6 + (chips.length - 1 - i) * 6;
            const [main, stripe] = CHIP_COLORS[d];
            return (
              <g key={i} transform={`translate(27 ${y + 10})`}>
                <ellipse rx="24" ry="9" cy="4" fill="rgb(0 0 0 / 0.35)" />
                <rect x="-24" y="-1" width="48" height="5" fill={main} />
                <ellipse rx="24" ry="9" cy="4" fill={main} opacity="0.65" />
                <ellipse rx="24" ry="9" fill={main} stroke="rgb(0 0 0 / 0.25)" />
                <ellipse rx="24" ry="9" fill="none" stroke={stripe} strokeWidth="3" strokeDasharray="6 7" />
                <ellipse rx="14" ry="5" fill="none" stroke={stripe} strokeOpacity="0.7" />
              </g>
            );
          })}
      </svg>
      <span className="num -mt-1 rounded-full bg-black/45 px-2 text-xs font-bold text-white">{amount}</span>
    </span>
  );
}

/** Felt text printed from the active rules, never typed per table. */
export function blackjackFeltText(r: RuleConfig): string[] {
  return [
    `BLACKJACK PAYS ${r.blackjackPays === 1.5 ? '3 TO 2' : '6 TO 5'}`,
    `DEALER ${r.dealerHitsSoft17 ? 'HITS' : 'STANDS ON'} SOFT 17`,
    'INSURANCE PAYS 2 TO 1',
  ];
}

/** Nested arcs for printed felt lines, widest first. */
const ARCS = ['M30 30 Q200 110 370 30', 'M62 56 Q200 128 338 56', 'M92 78 Q200 140 308 78'];

/** A table: walnut rail around textured felt, with arced printed text. */
export function FeltTable({
  print,
  printTop = '38%',
  children,
}: {
  print?: string[];
  /** Where the printed arc sits, from the top of the felt. */
  printTop?: string;
  children: ReactNode;
}) {
  const id = useId().replace(/:/g, '');
  return (
    <div className="table-rail">
      <div className="felt-surface overflow-hidden p-3 sm:p-5">
        {print && (
          <svg
            viewBox="0 0 400 120"
            className="pointer-events-none absolute inset-x-0 mx-auto w-full max-w-xl"
            style={{ top: printTop }}
            aria-hidden="true"
          >
            {print.map((line, i) => (
              <g key={i}>
                <path id={`arc${i}${id}`} d={ARCS[i] ?? ARCS[ARCS.length - 1]} fill="none" />
                <text className="felt-print" fontSize={i === 0 ? 17 : 11}>
                  <textPath href={`#arc${i}${id}`} startOffset="50%" textAnchor="middle">
                    {line}
                  </textPath>
                </text>
              </g>
            ))}
          </svg>
        )}
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}
