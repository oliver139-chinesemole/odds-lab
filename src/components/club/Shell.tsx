/** The redesigned app shell (§3.1): blurred header with the player badge, phone tab bar, footer. */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { FOOTER_NOTICE, SITE_NAME } from '../../config';
import { rankOf } from '../../design/worlds';
import type { ProgressState } from '../../store/appStore';
import { AceHead } from '../mascot/Ace';
import { IconCompass, IconGear, IconHome, IconMap, IconPractice, IconTrophy, Star } from './Icons';

export type TabId = 'home' | 'campaign' | 'practice' | 'explorer' | 'progress';
const TABS: { id: TabId; label: string; to: string; Icon: typeof IconHome }[] = [
  { id: 'home', label: 'Home', to: '/', Icon: IconHome },
  { id: 'campaign', label: 'Campaign', to: '/campaign', Icon: IconMap },
  { id: 'practice', label: 'Practice', to: '/practice', Icon: IconPractice },
  { id: 'explorer', label: 'Explorer', to: '/explorer', Icon: IconCompass },
  { id: 'progress', label: 'Progress', to: '/progress', Icon: IconTrophy },
];

/** Total stars and the computed rank. `compact` shows just the stars (phone header). */
export function PlayerBadge({ progress, compact }: { progress: ProgressState; compact?: boolean }) {
  const r = rankOf(progress);
  return (
    <Link
      to="/progress"
      className={`flex items-center gap-2 rounded-full border border-border bg-surface2/80 py-1 text-sm font-bold ${compact ? 'px-1' : 'pl-1.5 pr-3'}`}
    >
      {/* No aria-label: the name is the visible text plus a few hidden words (label in name, WCAG 2.5.3). */}
      <span className="num flex items-center gap-1 rounded-full bg-goldFill px-2 py-0.5 text-onAccent">
        <Star filled size={14} />
        {r.stars}
      </span>
      <span className="sr-only"> stars, rank</span>
      <span className={compact ? 'sr-only' : 'font-display'}> {r.title}</span>
      <span className="sr-only">. Open your progress</span>
    </Link>
  );
}

export function ClubShell({
  progress,
  tab,
  children,
}: {
  progress: ProgressState;
  tab?: TabId;
  children: ReactNode;
}) {
  return (
    <div className="club-shell relative flex min-h-screen flex-col pb-20 md:pb-0">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-bg/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2" aria-label={`${SITE_NAME} home`}>
            <AceHead size={34} />
            <span className="font-display text-2xl font-bold text-accent">{SITE_NAME}</span>
          </Link>
          <nav aria-label="Main" className="ml-6 hidden gap-1 md:flex">
            {TABS.slice(1).map((t) => (
              <Link
                key={t.id}
                to={t.to}
                aria-current={tab === t.id ? 'page' : undefined}
                className={`rounded-full px-3 py-1.5 font-display font-semibold ${tab === t.id ? 'bg-surface2 text-accent' : 'text-ink/85 hover:bg-surface2'}`}
              >
                {t.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <PlayerBadge progress={progress} />
            <button
              type="button"
              className="rounded-full p-2 text-ink hover:bg-surface2"
              aria-label="Settings"
            >
              <IconGear />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>

      <footer className="border-t border-border/60 px-4 py-6 text-sm text-muted">
        <div className="mx-auto max-w-6xl space-y-2">
          <p>{FOOTER_NOTICE}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <Link to="/responsible-gambling" className="underline">
              Responsible gambling
            </Link>
            <Link to="/about" className="underline">
              About & methodology
            </Link>
            <Link to="/glossary" className="underline">
              Glossary
            </Link>
            <Link to="/privacy" className="underline">
              Privacy
            </Link>
          </p>
        </div>
      </footer>

      <nav
        aria-label="Tabs"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-bg/85 px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 backdrop-blur-md md:hidden"
      >
        <ul className="grid grid-cols-5">
          {TABS.map(({ id, label, to, Icon }) => (
            <li key={id}>
              <Link
                to={to}
                aria-current={tab === id ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-bold ${tab === id ? 'text-accent' : 'text-muted'}`}
              >
                <span className={`rounded-full px-3 py-0.5 ${tab === id ? 'bg-goldFill/20' : ''}`}>
                  <Icon size={22} />
                </span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
