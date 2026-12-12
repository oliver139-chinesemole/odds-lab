import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { FOOTER_NOTICE, GAMES, SITE_NAME } from '../config';
import { useAnnouncer } from '../store/announce';
import { reportIssueUrl } from '../store/diagnostics';
import { useApp } from '../store/appStore';
import { useReducedMotion } from '../store/hooks';
import { AgeGate } from './AgeGate';
import { SettingsDialog } from './SettingsDialog';
import { UpdatePrompt } from './UpdatePrompt';
import { DebugPanel, useDebugFlag } from './DebugPanel';
import { PlayerBadge } from './club/Shell';
import { IconCompass, IconGear, IconHome, IconMap, IconPractice, IconTrophy } from './club/Icons';
import { AceHead } from './mascot/Ace';

/** Main destinations: header tabs on wide screens, the bottom tab bar on phones. */
const TABS = [
  { to: '/', label: 'Home', Icon: IconHome, end: true },
  { to: '/campaign', label: 'Campaign', Icon: IconMap },
  { to: '/practice', label: 'Practice', Icon: IconPractice },
  { to: '/explorer', label: 'Explorer', Icon: IconCompass },
  { to: '/progress', label: 'Progress', Icon: IconTrophy },
];
/** Everything else, in the Menu panel. */
const MORE = [
  { to: '/basics', label: 'Probability Basics' },
  ...GAMES.map((g) => ({ to: `/${g.id}`, label: g.name })),
  { to: '/bankroll', label: 'Bankroll simulator' },
  { to: '/placement', label: 'Placement check' },
  { to: '/glossary', label: 'Glossary' },
  { to: '/responsible-gambling', label: 'Responsible gambling' },
  { to: '/about', label: 'About & methodology' },
];

function LiveRegion() {
  const { message, nonce } = useAnnouncer();
  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only" data-nonce={nonce}>
      {message}
    </div>
  );
}

export function Layout() {
  const theme = useApp((s) => s.settings.theme);
  const gated = useApp((s) => s.ageGate !== 'adult');
  const progress = useApp((s) => s.progress);
  const debug = useDebugFlag();
  const reduced = useReducedMotion();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduce' : 'full';
  }, [reduced]);
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <>
      {/* While the age gate is open, everything behind it is inert (not focusable, hidden from screen readers). */}
      <div className="flex min-h-screen flex-col" {...(gated ? { inert: '' } : {})}>
        <a
          href="#main"
          className="sr-only-focusable fixed left-2 top-2 z-50 rounded-full bg-goldFill px-4 py-2 font-semibold text-onAccent"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-30 border-b border-border/60 bg-bg/75 backdrop-blur-md print:hidden">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2">
            <Link
              to="/"
              viewTransition
              className="mr-1 flex items-center gap-2"
              aria-label={`${SITE_NAME} home`}
            >
              <AceHead size={34} />
              <span className="whitespace-nowrap font-display text-xl font-bold text-accent min-[380px]:text-2xl">
                {SITE_NAME}
              </span>
            </Link>
            <nav aria-label="Main" className="ml-4 hidden items-center gap-1 md:flex">
              {TABS.slice(1).map((t) => (
                <NavLink
                  key={t.to}
                  to={t.to}
                  viewTransition
                  className={({ isActive }) =>
                    `rounded-full px-3 py-1.5 font-display font-semibold ${isActive ? 'bg-surface2 text-accent' : 'text-ink/90 hover:bg-surface2'}`
                  }
                >
                  {t.label}
                </NavLink>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-1.5">
              <span className="hidden sm:block">
                <PlayerBadge progress={progress} />
              </span>
              <span className="sm:hidden">
                <PlayerBadge progress={progress} compact />
              </span>
              <button
                type="button"
                className="rounded-full p-2 text-ink hover:bg-surface2"
                onClick={() => setSettingsOpen(true)}
                aria-label="Settings"
              >
                <IconGear />
              </button>
              <button
                type="button"
                className="rounded-full px-3 py-2 font-display font-semibold text-ink hover:bg-surface2"
                aria-expanded={menuOpen}
                aria-controls="site-menu"
                onClick={() => setMenuOpen((o) => !o)}
              >
                <span aria-hidden="true">☰</span>
                {/* Icon only on very narrow phones; the button's name stays "Menu". */}
                <span className="max-[359px]:sr-only"> Menu</span>
              </button>
            </div>
          </div>
          {menuOpen && (
            <nav id="site-menu" aria-label="More" className="border-t border-border/60 px-4 py-3">
              <div className="mx-auto grid max-w-6xl grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
                <span className="col-span-full sm:hidden">
                  <PlayerBadge progress={progress} />
                </span>
                {MORE.map((n) => (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    className={({ isActive }) =>
                      `rounded-2xl px-3 py-2 font-display font-semibold ${isActive ? 'bg-surface2 text-accent' : 'text-ink hover:bg-surface2'}`
                    }
                  >
                    {n.label}
                  </NavLink>
                ))}
              </div>
            </nav>
          )}
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="mx-auto min-h-screen w-full max-w-6xl flex-1 px-4 py-6 focus:outline-none"
        >
          {/* While the age gate is up the page behind it is inert and covered, so it isn't rendered:
              a first visit then doesn't fetch a page's heavy chunks (charts, KaTeX) before the gate
              itself paints. The page renders as soon as the visitor answers. */}
          {!gated && <Outlet />}
        </main>

        <footer
          className="border-t border-border/60 bg-surface/50 pb-24 md:pb-0 print:hidden"
          data-testid="site-footer"
        >
          <div className="mx-auto max-w-6xl px-4 py-5 text-sm">
            <p className="font-medium">{FOOTER_NOTICE}</p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-muted">
              <Link to="/responsible-gambling" className="underline hover:text-ink">
                Responsible gambling
              </Link>
              <Link to="/about" className="underline hover:text-ink">
                About &amp; methodology
              </Link>
              <Link to="/glossary" className="underline hover:text-ink">
                Glossary
              </Link>
              <Link to="/privacy" className="underline hover:text-ink">
                Privacy
              </Link>
              <a
                href={reportIssueUrl()}
                // Re-read the page and current seed at click time so the report matches what's on screen.
                onClick={(e) => (e.currentTarget.href = reportIssueUrl())}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-ink"
              >
                Report a problem
              </a>
            </p>
          </div>
        </footer>

        {/* Phone tab bar. After the footer in the DOM, so keyboard order is unchanged. */}
        <nav
          aria-label="Tabs"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-bg/85 px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 backdrop-blur-md md:hidden print:hidden"
        >
          <ul className="grid grid-cols-5">
            {TABS.map(({ to, label, Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  viewTransition
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-bold ${isActive ? 'text-accent' : 'text-muted'}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={`rounded-full px-3 py-0.5 ${isActive ? 'bg-goldFill/20' : ''}`}>
                        <Icon size={22} />
                      </span>
                      {label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <LiveRegion />
        <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <UpdatePrompt />
        {debug && <DebugPanel />}
      </div>
      <AgeGate />
    </>
  );
}
