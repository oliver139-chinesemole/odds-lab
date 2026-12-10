import { useId } from 'react';
import { cardName, rankLabel, SUIT_SYMBOLS, type Card } from '../core/cards';
import { useSettings } from '../store/hooks';

const SIZES = { xs: 'w-9', sm: 'w-12', md: 'w-16 sm:w-20', lg: 'w-20 sm:w-24' } as const;

const TWO_COLOR = { S: '#111827', C: '#111827', H: '#c81e1e', D: '#c81e1e' };
const FOUR_COLOR = { S: '#111827', H: '#c81e1e', D: '#1d4ed8', C: '#15803d' };

export interface PlayingCardProps {
  card?: Card | null;
  faceDown?: boolean;
  size?: keyof typeof SIZES;
  highlight?: 'best' | 'mistake' | 'accent';
  dealt?: boolean;
  className?: string;
}

/**
 * SVG playing card (original artwork). Rank and suit symbol are always visible, and the
 * accessible name is spoken ("Ace of spades"), so suit never depends on color alone.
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
  const cls = `${SIZES[size]} shrink-0 rounded-[10%] shadow-md ${ring} ${dealt ? 'deal-in' : ''} ${className}`;

  if (faceDown || !card) {
    return (
      <svg viewBox="0 0 100 140" className={cls} role="img" aria-label="Face-down card">
        <defs>
          <pattern
            id={backId}
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="10" height="10" fill="#0f3d2c" />
            <rect width="5" height="10" fill="#14513a" />
          </pattern>
        </defs>
        <rect x="1" y="1" width="98" height="138" rx="9" fill="#f8faf9" stroke="#9ca3af" />
        <rect
          x="7"
          y="7"
          width="86"
          height="126"
          rx="6"
          fill={`url(#${backId})`}
          stroke="#2dd4bf"
          strokeWidth="1.5"
        />
        <text
          x="50"
          y="78"
          textAnchor="middle"
          fontSize="22"
          fill="#2dd4bf"
          fontFamily="Georgia, serif"
          aria-hidden="true"
        >
          %
        </text>
      </svg>
    );
  }

  const color = (fourColorDeck ? FOUR_COLOR : TWO_COLOR)[card.suit];
  const sym = SUIT_SYMBOLS[card.suit];
  const label = rankLabel(card.rank);
  const rankSize = label.length > 1 ? 22 : 26;
  return (
    <svg viewBox="0 0 100 140" className={cls} role="img" aria-label={cardName(card)}>
      <rect x="1" y="1" width="98" height="138" rx="9" fill="#ffffff" stroke="#9ca3af" />
      <g fill={color} fontFamily="ui-sans-serif, system-ui, sans-serif" fontWeight="700" aria-hidden="true">
        <text x="9" y="30" fontSize={rankSize} letterSpacing="-1">
          {label}
        </text>
        <text x="10" y="52" fontSize="20">
          {sym}
        </text>
        <g transform="rotate(180 50 70)">
          <text x="9" y="30" fontSize={rankSize} letterSpacing="-1">
            {label}
          </text>
          <text x="10" y="52" fontSize="20">
            {sym}
          </text>
        </g>
        <text x="52" y="88" fontSize="46" textAnchor="middle">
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
