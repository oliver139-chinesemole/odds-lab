import { useId } from 'react';
import { cardFromIndex, cardName, cardShort, SUITS } from '../core/cards';
import { PlayingCard } from './PlayingCard';

const SUIT_CLS = {
  S: 'text-ink',
  // Dark variants are light enough for 4.5:1 on the brighter violet surfaces.
  H: 'text-[#b91c1c] dark:text-[#ffb3b3]',
  D: 'text-[#1d4ed8] dark:text-[#bccfff]',
  C: 'text-[#166534] dark:text-[#7ee8a8]',
} as const;

/**
 * Choose up to `max` cards (as 0..51 ints). Cards used elsewhere are passed as `disabled`.
 * Click a card to add it; click a chosen card (or its slot) to remove it.
 */
export function CardPicker({
  label,
  value,
  onChange,
  max,
  disabled = [],
}: {
  label: string;
  value: number[];
  onChange: (v: number[]) => void;
  max: number;
  disabled?: number[];
}) {
  const id = useId();
  const off = new Set(disabled);
  return (
    <fieldset className="space-y-2" aria-describedby={`${id}-d`}>
      <legend className="chip-label">{label}</legend>
      <div className="flex min-h-[4.5rem] flex-wrap items-center gap-1.5">
        {Array.from({ length: max }, (_, i) => {
          const c = value[i];
          return c === undefined ? (
            <span
              key={i}
              className="flex h-[4.2rem] w-12 items-center justify-center rounded-md border-2 border-dashed border-border text-xs text-muted"
              aria-hidden="true"
            >
              {i + 1}
            </span>
          ) : (
            <button key={i} type="button" onClick={() => onChange(value.filter((x) => x !== c))}>
              <span className="sr-only">Remove </span>
              <PlayingCard card={cardFromIndex(c)} size="sm" />
            </button>
          );
        })}
        {value.length > 0 && (
          <button type="button" className="btn-ghost text-sm" onClick={() => onChange([])}>
            Clear
          </button>
        )}
      </div>
      <p id={`${id}-d`} className="sr-only">
        Pick up to {max} cards. Selected: {value.map((c) => cardName(cardFromIndex(c))).join(', ') || 'none'}.
      </p>
      <div className="space-y-1">
        {SUITS.map((s, si) => (
          <div key={s} className="flex flex-wrap gap-0.5">
            {Array.from({ length: 13 }, (_, r) => {
              const c = (12 - r) * 4 + si;
              const card = cardFromIndex(c);
              const chosen = value.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={chosen}
                  disabled={(off.has(c) && !chosen) || (!chosen && value.length >= max)}
                  onClick={() => onChange(chosen ? value.filter((x) => x !== c) : [...value, c])}
                  className={`num h-8 w-8 rounded text-xs font-bold disabled:opacity-25 ${chosen ? 'bg-accent text-bg' : `bg-surface2 ${SUIT_CLS[s]} hover:ring-1 hover:ring-best`}`}
                >
                  <span aria-hidden="true">{cardShort(card)}</span>
                  <span className="sr-only">{cardName(card)}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
