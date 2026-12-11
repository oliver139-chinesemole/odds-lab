import { useId } from 'react';
import { cardName, rankLabel, SUIT_SYMBOLS, type Card } from '../core/cards';
import { useSettings } from '../store/hooks';

const SIZES = { xs: 'w-9', sm: 'w-12', md: 'w-16 sm:w-20', lg: 'w-20 sm:w-24' } as const;

// Card artwork colors (not theme tokens: a card is printed paper in both themes).
const PAPER = '#fffaf0';
const TWO_COLOR = { S: '#1d1530', C: '#1d1530', H: '#c8233a', D: '#c8233a' };
const FOUR_COLOR = { S: '#1d1530', H: '#c8233a', D: '#1d4ed8', C: '#137a3c' };

export interface PlayingCardProps {
  card?: Card | null;
  faceDown?: boolean;
  size?: keyof typeof SIZES;
  highlight?: 'best' | 'mistake' | 'accent';
  dealt?: boolean;
  className?: string;
}

/**
 * SVG playing card (original artwork): cream paper, rounded type, and a back in the current world's
 * colors with Ace's emblem. Rank and suit symbol are always visible, and the accessible name is
 * spoken ("Ace of spades"), so suit never depends on color alone. Dealt cards slide in with a
 * short 3D flip (CSS, off under reduced motion).
 */
export function PlayingCard({
  card,
  faceDown,
  size = 'md',
  highlight,
  dealt,
  className = '',
}: PlayingCardProps) {
  const { fourColorDeck } = useSettings();
  const backId = `card-back-${useId().replace(/:/g, '')}`;
  const ring =
    highlight === 'best'
      ? 'ring-4 ring-best'
      : highlight === 'mistake'
        ? 'ring-4 ring-mistake'
        : highlight === 'accent'
          ? 'ring-4 ring-accent'
          : '';
  const cls = `playing-card ${SIZES[size]} shrink-0 rounded-[11%] ${ring} ${dealt ? 'deal-in' : ''} ${className}`;

  if (faceDown || !card) {
    return (
      <svg viewBox="0 0 100 140" className={cls} role="img" aria-label="Face-down card">
        <defs>
          <pattern
            id={backId}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="14" height="14" fill="rgb(var(--world-3, 42 15 107))" />
            <rect width="7" height="14" fill="rgb(var(--world-1, 160 100 255) / 0.8)" />
          </pattern>
        </defs>
        <rect x="1" y="1" width="98" height="138" rx="11" fill={PAPER} stroke="rgb(0 0 0 / 0.25)" />
        <rect x="7" y="7" width="86" height="126" rx="7" fill={`url(#${backId})`} />
        <rect
          x="7"
          y="7"
          width="86"
          height="126"
          rx="7"
          fill="none"
          stroke="rgb(var(--world-2, 255 210 70))"
          strokeWidth="2"
        />
        <circle cx="50" cy="70" r="17" fill="rgb(var(--world-2, 255 210 70))" />
        <circle cx="50" cy="70" r="12" fill="rgb(var(--world-3, 42 15 107))" />
        <path d="M36 66 Q50 52 64 66 Q50 61 36 66 Z" fill="rgb(var(--world-2, 255 210 70))" />
        <circle cx="45.5" cy="72" r="1.8" fill="rgb(var(--world-2, 255 210 70))" />
        <circle cx="54.5" cy="72" r="1.8" fill="rgb(var(--world-2, 255 210 70))" />
      </svg>
    );
  }

  const color = (fourColorDeck ? FOUR_COLOR : TWO_COLOR)[card.suit];
  const sym = SUIT_SYMBOLS[card.suit];
  const label = rankLabel(card.rank);
  const rankSize = label.length > 1 ? 24 : 28;
  return (
    <svg viewBox="0 0 100 140" className={cls} role="img" aria-label={cardName(card)}>
      <rect x="1" y="1" width="98" height="138" rx="11" fill={PAPER} stroke="rgb(0 0 0 / 0.22)" />
      <rect x="6" y="6" width="88" height="128" rx="8" fill="none" stroke={color} strokeOpacity="0.14" />
      <g
        fill={color}
        fontFamily="var(--font-display), ui-rounded, system-ui, sans-serif"
        fontWeight="700"
        aria-hidden="true"
      >
        <text x="10" y="31" fontSize={rankSize} letterSpacing="-1.5">
          {label}
        </text>
        <text x="11" y="52" fontSize="19">
          {sym}
        </text>
        <g transform="rotate(180 50 70)">
          <text x="10" y="31" fontSize={rankSize} letterSpacing="-1.5">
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

/** A row of cards with a visible label and a single spoken summary. */
export function Hand({
  cards,
  label,
  hideFirst,
  hideSecond,
  size,
  highlight,
}: {
  cards: readonly Card[];
  label?: string;
  hideFirst?: boolean;
  hideSecond?: boolean;
  size?: PlayingCardProps['size'];
  highlight?: PlayingCardProps['highlight'];
}) {
  return (
    <div className="flex flex-col items-start gap-1">
      {label && <span className="chip-label text-feltInk/80">{label}</span>}
      <div className="flex flex-wrap gap-1.5">
        {cards.map((c, i) => (
          <PlayingCard
            key={i}
            card={c}
            faceDown={(hideFirst && i === 0) || (hideSecond && i === 1)}
            size={size}
            highlight={highlight}
            dealt
          />
        ))}
      </div>
    </div>
  );
}
