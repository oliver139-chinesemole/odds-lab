import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Service worker registration with a polite update notice. When a new version has been
 * downloaded, the user chooses when to reload, so a drill or table session isn't cut off.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // Look for a new deploy every hour while the app stays open.
      if (registration) setInterval(() => void registration.update(), 60 * 60 * 1000);
    },
  });
  if (!needRefresh && !offlineReady) return null;
  return (
    <div
      role="status"
      className="fixed bottom-24 left-1/2 z-40 flex w-[min(92vw,28rem)] -translate-x-1/2 flex-wrap items-center gap-3 rounded-[22px] border-2 border-goldFill bg-surface p-3 text-sm shadow-xl md:bottom-4 print:hidden"
      data-testid="update-prompt"
    >
      <span className="flex-1">
        {needRefresh ? 'A new version of Odds Lab is available.' : 'Odds Lab is ready to work offline.'}
      </span>
      {needRefresh && (
        <button type="button" className="btn-primary" onClick={() => void updateServiceWorker(true)}>
          Reload
        </button>
      )}
      <button
        type="button"
        className="btn-ghost"
        onClick={() => {
          setNeedRefresh(false);
          setOfflineReady(false);
        }}
      >
        {needRefresh ? 'Later' : 'OK'}
      </button>
    </div>
  );
}
