import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { isDecisionCorrect } from '../features/trainer/types';
import { clearLog, debugEnabled, getEntries, setDebug, subscribe } from '../store/sessionLog';

/** Turns debug mode on or off from ?debug=1 / ?debug=0 on any page. */
export function useDebugFlag(): boolean {
  const { search } = useLocation();
  useEffect(() => {
    const v = new URLSearchParams(search).get('debug');
    if (v === '1' || v === '0') setDebug(v === '1');
  }, [search]);
  return useSyncExternalStore(subscribe, debugEnabled, () => false);
}

const time = (ms: number) =>
  new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** The playtest decision log (see docs/PLAYTEST.md). Rendered only in debug mode. */
export function DebugPanel() {
  const entries = useSyncExternalStore(subscribe, getEntries, getEntries);
  const [copied, setCopied] = useState(false);
  const correct = entries.filter(isDecisionCorrect).length;
  const evLost = entries.reduce((s, d) => s + d.evLoss, 0);
  const json = () => JSON.stringify(entries, null, 2);

  return (
    <details
      className="fixed bottom-[5.5rem] left-2 z-30 max-h-[70vh] md:bottom-2 w-[min(96vw,44rem)] overflow-auto rounded-xl border border-accent bg-surface p-2 text-xs shadow-xl print:hidden"
      data-testid="debug-panel"
    >
      <summary className="cursor-pointer font-bold">
        Debug: decision log ({entries.length}
        {entries.length ? `, ${Math.round((correct / entries.length) * 100)}% correct` : ''})
      </summary>
      <p className="mt-1 text-muted">
        Every graded decision in this tab since debug mode was turned on. Stored in this tab only; nothing is
        sent anywhere. EV lost in total: <span className="num">{evLost.toFixed(2)}</span> units.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-ghost"
          onClick={() =>
            void navigator.clipboard?.writeText(json()).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          {copied ? 'Copied' : 'Copy as JSON'}
        </button>
        <a
          className="btn-ghost"
          download={`odds-lab-decisions-${new Date().toISOString().slice(0, 16).replace(':', '')}.json`}
          href={`data:application/json;charset=utf-8,${encodeURIComponent(json())}`}
        >
          Download JSON
        </a>
        <button type="button" className="btn-ghost" onClick={clearLog}>
          Clear
        </button>
        <button type="button" className="btn-ghost" onClick={() => setDebug(false)}>
          Turn off debug mode
        </button>
      </div>
      {entries.length > 0 && (
        <table className="num mt-2 w-full border-collapse text-left">
          <caption className="sr-only">Decision log</caption>
          <thead>
            <tr className="border-b border-border">
              <th className="p-1">Time</th>
              <th className="p-1">Page</th>
              <th className="p-1">Spot</th>
              <th className="p-1">Choice</th>
              <th className="p-1">Best</th>
              <th className="p-1">OK</th>
              <th className="p-1">EV lost</th>
              <th className="p-1">Took</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((d, i) => (
              <tr key={i} className="border-b border-border/50 align-top" title={d.seed ?? undefined}>
                <td className="p-1">{time(d.at)}</td>
                <td className="max-w-[9rem] break-all p-1">{d.page}</td>
                <td className="max-w-[9rem] break-all p-1">{d.spot}</td>
                <td className="p-1">{d.choice}</td>
                <td className="p-1">{d.bestChoice}</td>
                <td className="p-1">{isDecisionCorrect(d) ? '✓' : '✗'}</td>
                <td className="p-1">{d.evLoss.toFixed(3)}</td>
                <td className="p-1">{(d.timeMs / 1000).toFixed(1)}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </details>
  );
}
