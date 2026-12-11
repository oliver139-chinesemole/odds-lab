import { Link } from 'react-router-dom';
import { HomeHero, QuickPlay, WorldTiles } from '../components/club/Home';
import { GAMES } from '../config';
import { useApp } from '../store/appStore';
import { useReducedMotion } from '../store/hooks';
import { STATIC_META, usePageMeta } from '../seo';

const PATH = [
  {
    to: '/basics',
    title: 'Probability basics',
    lesson: 'basics',
    world: 'basics',
    note: 'Chance, expected value, house edge',
  },
  {
    to: '/baccarat',
    title: 'Baccarat',
    lesson: 'baccarat',
    world: 'baccarat',
    note: 'No decisions, only bet choice',
  },
  {
    to: '/roulette',
    title: 'Roulette',
    lesson: 'roulette',
    world: 'roulette',
    note: 'Independent spins, betting systems',
  },
  {
    to: '/blackjack',
    title: 'Blackjack',
    lesson: 'blackjack',
    world: 'blackjack',
    note: 'Decisions that change the edge',
  },
  {
    to: '/poker',
    title: "Texas Hold'em",
    lesson: 'poker',
    world: 'poker',
    note: 'Outs, pot odds and equity',
  },
];

export default function Home() {
  usePageMeta(STATIC_META['']);
  const progress = useApp((s) => s.progress);
  const reduced = useReducedMotion();
  const lessonsDoneIn = (prefix: string) =>
    Object.keys(progress.lessons).filter((k) => k.startsWith(prefix)).length;

  return (
    <div className="space-y-12">
      <HomeHero progress={progress} reducedMotion={reduced} />

      <section aria-labelledby="worlds-h" className="space-y-3">
        <h2 id="worlds-h" className="text-3xl font-bold">
          Campaign worlds
        </h2>
        <WorldTiles progress={progress} />
      </section>

      <section aria-labelledby="path-h" className="space-y-3">
        <h2 id="path-h" className="text-3xl font-bold">
          Recommended learning path
        </h2>
        <p className="text-sm text-muted">Every step is open. This is just the order we suggest.</p>
        <ol className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0">
          {PATH.map((s, i) => {
            const done = lessonsDoneIn(s.lesson) > 0;
            return (
              <li key={s.to} data-world={s.world} className="w-56 shrink-0 sm:w-auto">
                <Link to={s.to} className="card flex h-full flex-col gap-1 !p-4 hover:border-accent">
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-lg font-bold ${done ? 'bg-best text-bg' : 'text-white'}`}
                      style={done ? undefined : { background: 'rgb(var(--world-1))' }}
                    >
                      {done ? '✓' : i + 1}
                    </span>
                    <span className="font-display text-lg font-semibold leading-tight">{s.title}</span>
                  </span>
                  <span className="text-sm text-muted">{s.note}</span>
                  {done && <span className="sr-only">(started)</span>}
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="quick-h" className="space-y-3">
        <h2 id="quick-h" className="text-3xl font-bold">
          Quick play
        </h2>
        <QuickPlay />
      </section>

      <section aria-labelledby="games-h" className="space-y-3">
        <h2 id="games-h" className="text-3xl font-bold">
          Games
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((g) => (
            <Link
              key={g.id}
              to={`/${g.id}`}
              data-world={g.id}
              className="card flex flex-col gap-2 hover:border-accent"
            >
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-full"
                  style={{ background: 'rgb(var(--world-1))' }}
                />
                <span className="font-display text-2xl font-semibold">{g.name}</span>
              </span>
              <span className="text-sm text-muted">{g.blurb}</span>
              <span className="mt-auto text-xs font-semibold uppercase tracking-wide text-muted">
                {g.houseBanked
                  ? 'House-banked · the house has an edge'
                  : 'Player vs player · the house takes a rake'}
              </span>
            </Link>
          ))}
          <Link to="/bankroll" className="card gold-foil flex flex-col gap-2">
            <span className="font-display text-2xl font-semibold">“What to expect” simulator</span>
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
