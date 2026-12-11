import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { GLOSSARY } from '../content/glossary';
import { STATIC_META, usePageMeta } from '../seo';

export default function Glossary() {
  usePageMeta(STATIC_META.glossary);
  const [q, setQ] = useState('');
  const { hash } = useLocation();
  const items = useMemo(() => {
    const s = q.trim().toLowerCase();
    const sorted = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term));
    return s ? sorted.filter((g) => `${g.term} ${g.definition}`.toLowerCase().includes(s)) : sorted;
  }, [q]);

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    el?.scrollIntoView({ block: 'center' });
    el?.focus();
  }, [hash]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-extrabold">Glossary</h1>
      <label className="mt-4 block">
        <span className="chip-label">Search terms</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. pot odds, soft total, house edge"
          className="mt-1 w-full rounded-lg border border-border bg-surface2 px-3 py-2 text-ink"
        />
      </label>
      <p className="mt-2 text-sm text-muted" aria-live="polite">
        {items.length} term{items.length === 1 ? '' : 's'}
      </p>
      <dl className="mt-4 space-y-3">
        {items.map((g) => (
          <div
            key={g.id}
            id={g.id}
            tabIndex={-1}
            className={`card scroll-mt-28 ${hash === `#${g.id}` ? 'ring-2 ring-accent' : ''}`}
          >
            <dt className="text-lg font-bold">{g.term}</dt>
            <dd className="mt-1 text-ink/90">{g.definition}</dd>
            {g.games && (
              <dd className="mt-2 text-xs uppercase tracking-wide text-muted">{g.games.join(' · ')}</dd>
            )}
          </div>
        ))}
      </dl>
    </div>
  );
}
