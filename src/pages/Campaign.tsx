import { Link } from 'react-router-dom';
import { CoachBubble } from '../features/campaign/Coach';
import { badgeById, nextLevel, worldStars, WORLDS } from '../features/campaign/levels';
import { useApp } from '../store/appStore';
import { STATIC_META, usePageMeta } from '../seo';

export default function Campaign() {
  usePageMeta(STATIC_META.campaign);
  const progress = useApp((s) => s.progress);
  const next = nextLevel(progress);
  const badges = progress.campaign.badges;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Campaign</h1>
          <p className="mt-1 text-muted">
            From your first hand to a real casino table, one short level at a time. Retries are unlimited and
            instant.
          </p>
          <p className="mt-1 text-sm text-muted">
            Already know some of this?{' '}
            <Link to="/placement" className="underline">
              The 2-minute placement check
            </Link>{' '}
            suggests where to start.
          </p>
        </div>
        {next && (
          <Link to={`/campaign/${next.world}/${next.id}`} className="btn-primary px-6 py-3">
            Continue: {next.title} →
          </Link>
        )}
      </header>

      {Object.keys(progress.campaign.levels).length === 0 && (
        <CoachBubble
          lines={[
            "I'm Ace. I'll coach you through every world.",
            'Stars come from good decisions, never from lucky chips. Start with World 0.',
          ]}
        />
      )}

      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {WORLDS.map((w, i) => {
          const stars = worldStars(progress, w);
          const max = w.levels.length * 3;
          const done = w.levels.filter((l) => (progress.campaign.levels[l.id]?.stars ?? 0) > 0).length;
          return (
            <li key={w.id}>
              <Link to={`/campaign/${w.id}`} className="card flex h-full flex-col gap-2 hover:border-best">
                <span className="chip-label">World {i}</span>
                <span className="text-xl font-bold">{w.title}</span>
                <span className="text-sm text-muted">{w.subtitle}</span>
                <span className="mt-auto flex items-center justify-between pt-2 text-sm">
                  <span className="num">
                    {done} / {w.levels.length} levels
                  </span>
                  <span className="num flex items-center gap-1">
                    <span className="text-accent" aria-hidden="true">
                      ★
                    </span>
                    {stars} / {max}
                    <span className="sr-only">stars</span>
                  </span>
                </span>
                {badges.includes(w.badge.id) && (
                  <span className="text-sm font-semibold text-accent">🏅 {w.badge.name}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>

      {badges.length > 0 && (
        <section aria-labelledby="badges-h">
          <h2 id="badges-h" className="text-xl font-bold">
            Badges
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {badges.map((b) => (
              <li key={b} className="rounded-full border border-accent px-3 py-1 text-sm">
                🏅 {badgeById(b)?.name ?? b}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
