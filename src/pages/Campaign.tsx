import { Link } from 'react-router-dom';
import { ProgressRing } from '../components/club/GamePieces';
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
            <li key={w.id} data-world={w.id}>
              <Link
                to={`/campaign/${w.id}`}
                className="relative flex h-full min-h-[170px] flex-col gap-1 overflow-hidden rounded-[24px] p-5 text-white shadow-lg ring-1 ring-white/10 transition-transform hover:-translate-y-0.5"
                style={{
                  background:
                    'linear-gradient(180deg, transparent 20%, rgb(var(--world-3) / 0.85) 95%), radial-gradient(130% 110% at 100% 0%, rgb(255 255 255 / 0.28), transparent 40%), linear-gradient(160deg, rgb(var(--world-1)) 0%, rgb(var(--world-1)) 45%, rgb(var(--world-3)) 100%)',
                }}
              >
                <span className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-white/90">
                  World {i}
                </span>
                <span className="font-display text-2xl font-bold [text-shadow:0_2px_8px_rgb(0_0_0/0.4)]">
                  {w.title}
                </span>
                <span className="text-sm text-white/90 [text-shadow:0_1px_4px_rgb(0_0_0/0.5)]">
                  {w.subtitle}
                </span>
                <span className="mt-auto flex items-end justify-between gap-2 pt-2 text-sm font-semibold">
                  <span className="num">
                    {done} / {w.levels.length} levels
                  </span>
                  <ProgressRing value={stars / max} size={56} stroke={6} track="rgb(255 255 255 / 0.25)">
                    <span className="num text-xs font-extrabold">
                      {stars}/{max}
                    </span>
                  </ProgressRing>
                  <span className="sr-only">
                    {stars} of {max} stars
                  </span>
                </span>
                {badges.includes(w.badge.id) && (
                  <span className="sticker mt-1 self-start rounded-full px-2.5 py-0.5 text-xs font-bold">
                    🏅 {w.badge.name}
                  </span>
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
              <li key={b} className="sticker rounded-full px-3 py-1 text-sm font-bold">
                🏅 {badgeById(b)?.name ?? b}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
