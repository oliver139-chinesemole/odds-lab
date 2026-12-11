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

const PRIMARY = [
  { to: '/campaign', label: 'Campaign' },
  { to: '/basics', label: 'Basics' },
  { to: '/explorer', label: 'Explorer' },
  { to: '/bankroll', label: 'Bankroll' },
  { to: '/progress', label: 'Progress' },
  { to: '/glossary', label: 'Glossary' },
];

const navCls = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-2.5 py-2 text-sm font-semibold ${isActive ? 'bg-surface2 text-best' : 'text-ink hover:bg-surface2'}`;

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
          className="sr-only-focusable fixed left-2 top-2 z-50 rounded bg-accent px-3 py-2 font-semibold text-bg"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur print:hidden">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2">
            <Link to="/" className="mr-2 flex items-center gap-2 text-lg font-extrabold tracking-tight">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-felt font-serif text-best"
              >
                %
              </span>
              {SITE_NAME}
            </Link>
            <nav aria-label="Main" className="hidden flex-1 items-center gap-0.5 lg:flex">
              {PRIMARY.map((n) => (
                <NavLink key={n.to} to={n.to} className={navCls}>
                  {n.label}
                </NavLink>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                className="btn-ghost px-3"
                onClick={() => setSettingsOpen(true)}
                aria-label="Settings"
              >
                <span aria-hidden="true">⚙</span>
                <span className="hidden sm:inline">Settings</span>
              </button>
              <button
                type="button"
                className="btn-ghost px-3 lg:hidden"
                aria-expanded={menuOpen}
                aria-controls="mobile-nav"
                onClick={() => setMenuOpen((o) => !o)}
              >
                <span aria-hidden="true">☰</span> Menu
              </button>
            </div>
          </div>
          <nav aria-label="Games" className="hidden border-t border-border/60 lg:block">
            <div className="mx-auto flex max-w-6xl gap-0.5 px-4 py-1">
              {GAMES.map((g) => (
                <NavLink key={g.id} to={`/${g.id}`} className={navCls}>
                  {g.name}
                </NavLink>
              ))}
            </div>
          </nav>
          {menuOpen && (
            <nav id="mobile-nav" aria-label="Mobile" className="border-t border-border px-4 py-2 lg:hidden">
              <div className="grid grid-cols-2 gap-1">
                {[...PRIMARY, ...GAMES.map((g) => ({ to: `/${g.id}`, label: g.name }))].map((n) => (
                  <NavLink key={n.to} to={n.to} className={navCls}>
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
          <Outlet />
        </main>

        <footer className="border-t border-border bg-surface/60" data-testid="site-footer">
          <div className="mx-auto max-w-6xl px-4 py-5 text-sm">
            <p className="font-medium">{FOOTER_NOTICE}</p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-muted">
              <Link to="/responsible-gambling" className="underline hover:text-best">
                Responsible gambling
              </Link>
              <Link to="/about" className="underline hover:text-best">
                About &amp; methodology
              </Link>
              <Link to="/glossary" className="underline hover:text-best">
                Glossary
              </Link>
              <Link to="/privacy" className="underline hover:text-best">
                Privacy
              </Link>
              <a
                href={reportIssueUrl()}
                // Re-read the page and current seed at click time so the report matches what's on screen.
                onClick={(e) => (e.currentTarget.href = reportIssueUrl())}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-best"
              >
                Report a problem
              </a>
            </p>
          </div>
        </footer>

        <LiveRegion />
        <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <UpdatePrompt />
        {debug && <DebugPanel />}
      </div>
      <AgeGate />
    </>
  );
}
