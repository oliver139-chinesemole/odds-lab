import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SimpleLine } from '../components/charts';
import { Callout, Section, Select, StatCard } from '../components/ui';
import { GAMES } from '../config';
import { formatInt } from '../core/format';
import { worldBadges, worldStars, WORLDS } from '../features/campaign/levels';
import { StarRow } from '../features/campaign/LevelRunner';
import { LESSON_SETS } from '../features/lessons/registry';
import { DRILL_POOLS } from '../features/trainer/pools';
import { weakSpots } from '../features/trainer/adaptive';
import { exportState, parseImport, useApp } from '../store/appStore';
import { STATIC_META, usePageMeta } from '../seo';
import { Ace } from '../components/mascot/Ace';
import { ProgressRing } from '../components/club/GamePieces';
import { TrophyShelves, VisorWardrobe } from '../components/pages/Trophies';
import { ACE_LINES } from '../content/ace';
import { rankOf } from '../design/worlds';

function poolForKey(drillKey: string) {
  return Object.values(DRILL_POOLS).find((p) => p.drillKey === drillKey);
}

export default function Progress() {
  usePageMeta(STATIC_META.progress);
  const state = useApp();
  const { progress } = state;
  const drillKeys = Object.keys(progress.drills).filter((k) => progress.drills[k].history.length > 0);
  const [drillKey, setDrillKey] = useState(drillKeys[0] ?? '');
  const activeKey = drillKeys.includes(drillKey) ? drillKey : drillKeys[0];
  const [confirmReset, setConfirmReset] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const chart = useMemo(() => {
    const d = activeKey ? progress.drills[activeKey] : undefined;
    return (d?.history ?? []).map((h) => ({
      day: new Date(h.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      accuracy: h.total ? h.correct / h.total : 0,
      total: h.total,
    }));
  }, [progress.drills, activeKey]);

  const doExport = () => {
    const blob = new Blob([exportState({ ageGate: state.ageGate, settings: state.settings, progress })], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `odds-lab-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = async (file: File) => {
    const text = await file.text();
    const parsed = parseImport(text);
    if (!parsed) {
      setImportMsg("That file isn't an Odds Lab progress export. Nothing was changed.");
      return;
    }
    state.replaceState(parsed);
    setImportMsg('Progress imported.');
  };

  const lessonsDone = LESSON_SETS.reduce(
    (s, set) => s + set.lessons.filter((l) => progress.lessons[l.id]).length,
    0,
  );
  const lessonsTotal = LESSON_SETS.reduce((s, set) => s + set.lessons.length, 0);
  const totalStars = WORLDS.reduce((s, w) => s + worldStars(progress, w), 0);
  const rank = rankOf(progress);
  const empty =
    Object.keys(progress.campaign.levels).length === 0 &&
    lessonsDone === 0 &&
    drillKeys.length === 0 &&
    Object.values(progress.practice).every((p) => !p.hands);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-bold">Your progress</h1>
          <p className="text-muted">
            Saved only in this browser. Export a copy to move it to another device.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={doExport}>
            Export JSON
          </button>
          <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Import progress file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void doImport(f);
              e.target.value = '';
            }}
          />
          {confirmReset ? (
            <span className="flex items-center gap-2 rounded-lg border border-warn p-1 pl-3 text-sm">
              Erase all progress? This can't be undone.
              <button
                type="button"
                className="btn bg-warn text-bg"
                onClick={() => (state.resetProgress(), setConfirmReset(false))}
              >
                Erase
              </button>
              <button type="button" className="btn-ghost" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </span>
          ) : (
            <button type="button" className="btn-ghost text-warn" onClick={() => setConfirmReset(true)}>
              Reset progress
            </button>
          )}
        </div>
      </header>
      {importMsg && <Callout tone={importMsg.startsWith('Progress') ? 'best' : 'warn'}>{importMsg}</Callout>}

      <section
        aria-label="Your rank"
        className="card gold-foil suit-texture relative flex flex-wrap items-center gap-4 overflow-hidden"
      >
        <Ace size={96} mood={empty ? 'encouraging' : 'proud'} pose={empty ? 'wave' : 'thumbsUp'} />
        <div className="min-w-0 flex-1">
          <p className="chip-label !text-accent">Rank</p>
          <p className="font-display text-3xl font-bold">{rank.title}</p>
          <p className="text-sm text-muted">
            {empty
              ? ACE_LINES.progressEmpty
              : rank.toNext !== null
                ? `${rank.toNext} more star${rank.toNext === 1 ? '' : 's'} to the next rank.`
                : 'The top rank. Every world is yours.'}
          </p>
          {empty && (
            <Link to="/campaign" className="btn-primary mt-3">
              Start the campaign
            </Link>
          )}
        </div>
        <ProgressRing value={rank.max ? rank.stars / rank.max : 0} size={88} stroke={9}>
          <span className="num text-center font-display text-sm font-bold leading-tight">
            {rank.stars}
            <span className="block text-[10px] font-semibold text-muted">of {rank.max} ★</span>
          </span>
        </ProgressRing>
      </section>

      <div className="grid gap-2 sm:grid-cols-3">
        <StatCard
          label="Campaign stars"
          value={totalStars}
          sub={`${progress.campaign.badges.length} badge${progress.campaign.badges.length === 1 ? '' : 's'}`}
        />
        <StatCard label="Lessons completed" value={`${lessonsDone} / ${lessonsTotal}`} />
        <StatCard
          label="Drill answers"
          value={formatInt(
            Object.values(progress.drills).reduce(
              (s, d) => s + d.history.reduce((a, h) => a + h.total, 0),
              0,
            ),
          )}
        />
      </div>

      <Section title="Trophy room">
        <TrophyShelves worlds={WORLDS} badges={progress.campaign.badges} />
      </Section>

      <Section title="Ace's visor">
        <VisorWardrobe
          worlds={WORLDS}
          badges={progress.campaign.badges}
          value={progress.aceStyle}
          onChange={(v) =>
            state.updateProgress((p) => {
              const next = { ...p };
              if (v) next.aceStyle = v;
              else delete next.aceStyle;
              return next;
            })
          }
        />
      </Section>

      <Section title="Campaign">
        <ul className="grid gap-3 sm:grid-cols-2">
          {WORLDS.map((w) => (
            <li
              key={w.id}
              data-world={w.id}
              className="rounded-[20px] border border-border/70 bg-surface2/40 p-3 shadow-[inset_4px_0_0_rgb(var(--world-1))]"
            >
              <div className="flex items-center justify-between">
                <Link to={`/campaign/${w.id}`} className="font-display text-lg font-semibold hover:underline">
                  {w.title}
                </Link>
                <span className="num text-sm">
                  ★ {worldStars(progress, w)} / {w.levels.length * 3}
                </span>
              </div>
              <ul className="mt-2 space-y-0.5 text-sm">
                {w.levels.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{l.title}</span>
                    <StarRow stars={progress.campaign.levels[l.id]?.stars ?? 0} size="text-sm" />
                  </li>
                ))}
              </ul>
              {worldBadges(w)
                .filter((b) => progress.campaign.badges.includes(b.id))
                .map((b) => (
                  <p key={b.id} className="mt-2 text-sm text-accent">
                    🏅 {b.name}
                  </p>
                ))}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Lessons and quizzes">
        <div className="grid gap-3 sm:grid-cols-2">
          {LESSON_SETS.map((set) => (
            <div key={set.id} className="rounded-[20px] border border-border/70 bg-surface2/40 p-3">
              <Link to={set.href} className="font-display text-lg font-semibold hover:underline">
                {set.title}
              </Link>
              <ul className="mt-2 space-y-0.5 text-sm">
                {set.lessons.map((l) => {
                  const q = progress.quizzes[l.id];
                  return (
                    <li key={l.id} className="flex justify-between gap-2">
                      <span>
                        <span aria-hidden="true">{progress.lessons[l.id] ? '✓ ' : '○ '}</span>
                        <span className="sr-only">
                          {progress.lessons[l.id] ? 'Completed: ' : 'Not started: '}
                        </span>
                        {l.title}
                      </span>
                      <span className="num text-muted">{q ? `${Math.round(q.best * 100)}%` : '—'}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Drill accuracy over time">
        {drillKeys.length === 0 ? (
          <div className="flex items-end gap-2">
            <Ace size={64} mood="encouraging" pose="point" />
            <p className="mb-3 rounded-2xl rounded-bl-sm border-[1.5px] border-border bg-surface2 px-3 py-2 text-sm">
              No drills yet. Try a{' '}
              <Link to="/practice" className="font-semibold underline">
                2-minute drill
              </Link>{' '}
              in any game.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <Select
              label="Drill"
              value={activeKey}
              onChange={setDrillKey}
              options={drillKeys.map((k) => ({ value: k, label: poolForKey(k)?.title ?? k }))}
            />
            <SimpleLine
              label="Daily drill accuracy"
              data={chart as unknown as Record<string, number>[]}
              x="day"
              lines={[{ key: 'accuracy', name: 'Accuracy' }]}
              yDomain={[0, 1]}
              yFormat={(v) => `${Math.round(v * 100)}%`}
              height={220}
            />
            <div>
              <h3 className="font-semibold">Weakest spots</h3>
              {weakSpots(progress.drills[activeKey], 8).length ? (
                <ul className="mt-1 space-y-0.5 text-sm">
                  {weakSpots(progress.drills[activeKey], 8).map((id) => (
                    <li key={id} className="flex justify-between gap-2">
                      <span>{poolForKey(activeKey)?.label?.(id) ?? id}</span>
                      <span className="num text-muted">
                        missed {progress.drills[activeKey].misses[id] ?? 0}×
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Nothing stands out. Nice.</p>
              )}
            </div>
          </div>
        )}
      </Section>

      <Section title="Practice tables">
        <div className="grid gap-3 sm:grid-cols-2">
          {GAMES.map((g) => {
            const p = progress.practice[g.id];
            return (
              <div
                key={g.id}
                data-world={g.id}
                className="rounded-[20px] border border-border/70 bg-surface2/40 p-3 text-sm shadow-[inset_4px_0_0_rgb(var(--world-1))]"
              >
                <Link to={`/${g.id}/play`} className="font-display text-lg font-semibold hover:underline">
                  {g.name}
                </Link>
                {p && p.hands > 0 ? (
                  <dl className="num mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5">
                    <dt className="text-muted">Hands</dt>
                    <dd>{formatInt(p.hands)}</dd>
                    <dt className="text-muted">Decision accuracy</dt>
                    <dd>{p.decisions ? `${Math.round((p.correct / p.decisions) * 100)}%` : '—'}</dd>
                    <dt className="text-muted">Mistake cost</dt>
                    <dd>{p.mistakeCost.toFixed(2)} units</dd>
                    <dt className="text-muted">{g.houseBanked ? 'Result vs expected' : 'Result'}</dt>
                    <dd>
                      {g.houseBanked ? `${p.net.toFixed(0)} vs ${p.expected.toFixed(1)}` : p.net.toFixed(0)}
                    </dd>
                  </dl>
                ) : (
                  <p className="mt-1 text-muted">No hands played yet.</p>
                )}
              </div>
            );
          })}
        </div>
      </Section>
    </div>
  );
}
