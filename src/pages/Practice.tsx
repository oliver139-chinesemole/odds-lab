import { Link } from 'react-router-dom';
import { GAMES } from '../config';
import { IconCompass, IconPractice, IconTarget } from '../components/club/Icons';
import { STATIC_META, usePageMeta } from '../seo';

/** Every way to practise outside the campaign: quick drills, tables with fake chips, odds tools. */
export default function Practice() {
  usePageMeta(STATIC_META.practice);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl font-bold">Practice</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Quick drills, tables with fake chips, and the odds tools for every game. Nothing here affects your
          campaign stars.
        </p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map((g) => (
          <li key={g.id} data-world={g.id} className="card flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow"
                style={{ background: 'linear-gradient(160deg, rgb(var(--world-1)), rgb(var(--world-3)))' }}
                aria-hidden="true"
              >
                <IconPractice size={26} />
              </span>
              <div>
                <h2 className="text-2xl font-bold">{g.name}</h2>
                <p className="text-sm text-muted">{g.blurb}</p>
              </div>
            </div>
            <div className="mt-auto flex flex-wrap gap-2">
              <Link to={`/${g.id}/train`} className="btn-primary !min-h-0 py-2 text-sm">
                <IconTarget size={18} /> 2-minute drill
              </Link>
              <Link to={`/${g.id}/play`} className="btn-secondary !min-h-0 py-2 text-sm">
                Play a table
              </Link>
              <Link to={`/${g.id}/odds`} className="btn-ghost !min-h-0 py-2 text-sm">
                <IconCompass size={18} /> Odds
              </Link>
            </div>
          </li>
        ))}
        <li data-world="basics" className="card flex flex-col gap-3">
          <h2 className="text-2xl font-bold">Probability Basics</h2>
          <p className="text-sm text-muted">Coin flips, dice, cards, expected value and the house edge.</p>
          <Link to="/basics" className="btn-secondary mt-auto self-start !min-h-0 py-2 text-sm">
            Open the lessons
          </Link>
        </li>
      </ul>
    </div>
  );
}
