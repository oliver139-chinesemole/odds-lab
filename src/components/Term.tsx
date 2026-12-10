import { useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GLOSSARY_BY_ID } from '../content/glossary';

/**
 * A glossary term: underlined, focusable, and shows its definition on hover or focus.
 * Escape closes the tooltip; Enter follows the link to the glossary entry.
 */
export function Term({ id, children }: { id: string; children?: ReactNode }) {
  const entry = GLOSSARY_BY_ID[id];
  const tipId = useId();
  const [open, setOpen] = useState(false);
  if (!entry) return <>{children}</>;
  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Link
        to={`/glossary#${id}`}
        aria-describedby={tipId}
        className="cursor-help underline decoration-dotted decoration-2 underline-offset-4 hover:text-best"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      >
        {children ?? entry.term}
      </Link>
      <span
        id={tipId}
        role="tooltip"
        className={`absolute bottom-full left-1/2 z-40 mb-2 w-64 max-w-[80vw] -translate-x-1/2 rounded-lg border border-border bg-surface p-3 text-left text-sm font-normal text-ink shadow-xl ${
          open ? 'block' : 'hidden'
        }`}
      >
        <strong className="block">{entry.term}</strong>
        {entry.definition}
      </span>
    </span>
  );
}
