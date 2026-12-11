import { Link } from 'react-router-dom';
import { Ace } from '../components/mascot/Ace';
import { ACE_LINES } from '../content/ace';
import { NOT_FOUND_META, usePageMeta } from '../seo';

/** Ace holding a map, upside down (decorative; original art). */
function LostAce() {
  return (
    <span className="relative inline-block" aria-hidden="true">
      <Ace size={150} mood="thinking" pose="idle" />
      <svg
        viewBox="0 0 140 70"
        width="110"
        className="absolute left-1/2 top-[60%] -translate-x-1/2 rotate-180"
      >
        <path
          d="M4 8 L48 2 L92 8 L136 2 L136 62 L92 68 L48 62 L4 68 Z"
          fill="#fff6dc"
          stroke="rgb(var(--ace-ink))"
          strokeWidth="2.5"
        />
        <path d="M48 2 L48 62 M92 8 L92 68" stroke="rgb(var(--ace-ink) / 0.3)" strokeWidth="2" />
        <path
          d="M14 46 Q30 22 52 34 T92 28 T126 20"
          fill="none"
          stroke="#e0304a"
          strokeWidth="2.5"
          strokeDasharray="5 5"
        />
        <path d="M120 14 l6 6 m0 -6 l-6 6" stroke="#e0304a" strokeWidth="2.5" strokeLinecap="round" />
        <text
          x="24"
          y="24"
          fontSize="14"
          fontWeight="800"
          fill="rgb(var(--ace-ink))"
          fontFamily="var(--font-display)"
        >
          N↑
        </text>
      </svg>
    </span>
  );
}

export default function NotFound() {
  usePageMeta(NOT_FOUND_META);
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-10 text-center">
      <p className="mb-2 rounded-2xl border-[1.5px] border-border bg-surface px-4 py-2 font-display text-lg font-semibold">
        {ACE_LINES.notFound}
      </p>
      <LostAce />
      <h1 className="mt-4 text-4xl font-bold">Page not found</h1>
      <p className="mt-3 text-muted">The chance of landing here was low, but not zero.</p>
      <Link to="/" className="btn-primary mt-6">
        Back to the lobby
      </Link>
    </div>
  );
}
