import { Link } from 'react-router-dom';
import { GAMES, SITE_NAME } from '../config';
import { useApp } from '../store/appStore';
import { STATIC_META, usePageMeta } from '../seo';

const PATH = [
  {
    to: '/basics',
    title: 'Probability basics',
    lesson: 'basics',
    note: 'Chance, expected value, house edge',
  },
  { to: '/baccarat', title: 'Baccarat', lesson: 'baccarat', note: 'No decisions, only bet choice' },
  { to: '/roulette', title: 'Roulette', lesson: 'roulette', note: 'Independent spins, betting systems' },
  { to: '/blackjack', title: 'Blackjack', lesson: 'blackjack', note: 'Decisions that change the edge' },
  { to: '/poker', title: "Texas Hold'em", lesson: 'poker', note: 'Outs, pot odds and equity' },
];

export default function Home() {
  usePageMeta(STATIC_META['']);
  const progress = useApp((s) => s.progress);
  const started = Object.keys(progress.campaign.levels).length > 0;
  const lessonsDoneIn = (prefix: string) =>
    Object.keys(progress.lessons).filter((k) => k.startsWith(prefix)).length;

  return (
    <div className="space-y-10">
      <section className="felt relative overflow-hidden px-6 py-10 sm:px-10 sm:py-14">
        <p className="chip-label text-feltInk/80">{SITE_NAME} · free · no real money</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-extrabold leading-tight sm:text-5xl">
          Learn the math behind casino games, without risking a cent
        </h1>
        <p className="mt-4 max-w-xl text-feltInk/90">
          Understand the rules, see where every probability comes from, and practice making better decisions
          with fake chips and instant feedback.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/campaign" className="btn bg-best px-6 py-3 text-lg text-bg hover:bg-best/90">
            {started ? 'Continue campaign' : 'Start the campaign'} →
          </Link>
          <Link to="/bankroll" className="btn border border-feltInk/40 text-feltInk hover:bg-white/10">
            What to expect at a real table
          </Link>
        </div>
        {!started && (
          <p className="mt-4 text-sm text-feltInk/90">
            Already know some of this?{' '}
            <Link to="/placement" className="font-semibold underline">
              Take the 2-minute placement check
            </Link>{' '}
            to see where to start.
          </p>
        )}
      </section>

      <section aria-labelledby="path-h">
        <h2 id="path-h" className="text-2xl font-bold">
          Recommended learning path
        </h2>
        <p className="mt-1 text-sm text-muted">Every step is open. This is just the order we suggest.</p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PATH.map((s, i) => {
            const done = lessonsDoneIn(s.lesson) > 0;
            return (
              <li key={s.to}>
                <Link to={s.to} className="card flex h-full flex-col gap-1 hover:border-best">
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${done ? 'bg-best text-bg' : 'bg-surface2'}`}
                    >
                      {done ? '✓' : i + 1}
                    </span>
                    <span className="font-bold">{s.title}</span>
                  </span>
                  <span className="text-sm text-muted">{s.note}</span>
                  {done && <span className="sr-only">(started)</span>}
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="games-h">
        <h2 id="games-h" className="text-2xl font-bold">
          Games
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((g) => (
            <Link key={g.id} to={`/${g.id}`} className="card flex flex-col gap-2 hover:border-best">
              <span className="text-xl font-bold">{g.name}</span>
              <span className="text-sm text-muted">{g.blurb}</span>
              <span className="mt-auto text-xs font-semibold uppercase tracking-wide text-muted">
                {g.houseBanked
                  ? 'House-banked · the house has an edge'
                  : 'Player vs player · the house takes a rake'}
              </span>
            </Link>
          ))}
          <Link to="/bankroll" className="card flex flex-col gap-2 border-accent/60 hover:border-accent">
            <span className="text-xl font-bold">“What to expect” simulator</span>
            <span className="text-sm text-muted">
              Simulate 1,000 evenings at the table and see the real range of results, including the expected
              loss.
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
