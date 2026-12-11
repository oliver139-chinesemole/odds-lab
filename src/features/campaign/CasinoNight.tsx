import { useEffect, useMemo, useRef, useState } from 'react';
import { deriveSeed } from '../../core/rng';
import { formatChips, formatPercent } from '../../core/format';
import { StatCard } from '../../components/ui';
import { BaccaratTable } from '../../games/baccarat/components/BaccaratTable';
import { BlackjackTable } from '../../games/blackjack/components/BlackjackTable';
import { CrapsTable } from '../../games/craps/components/CrapsTable';
import { RouletteTable } from '../../games/roulette/components/RouletteTable';
import type { DecisionLog } from '../trainer/types';
import { CoachBubble } from './Coach';
import { casinoNightOptions, FLOOR, gradeTableChoice, type TableId } from './casinoFloor';
import type { BossPlayerProps } from './players';
import { emitDecision } from '../../store/sessionLog';

export default function CasinoNight({ level, seed, bankroll, onDecision, onFinish }: BossPlayerProps) {
  // The evening's floor, sessions, stakes and grading margin come from the level (cn-01 uses the defaults).
  const opts = useMemo(() => casinoNightOptions(level.setup.table), [level]);
  const TABLES = useMemo(() => opts.tables.map((id) => FLOOR[id]), [opts]);
  const MAX_SESSIONS = opts.sessions;
  const cheapest = Math.min(...TABLES.map((t) => t.minBet)) * opts.stakes;
  const start = bankroll?.start ?? 1000;
  const limit = bankroll?.lossLimit ?? 300;
  const [chips, setChips] = useState(start);
  const [edges, setEdges] = useState<Record<TableId, number> | null>(null);
  const [table, setTable] = useState<TableId | null>(null);
  const [sessions, setSessions] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const expected = useRef(0);
  const limitHit = useRef(false);
  const walked = useRef(false);
  const t0 = useRef(performance.now());

  useEffect(() => {
    let live = true;
    Promise.all(TABLES.map(async (t) => [t.id, await t.edge()] as const)).then(
      (pairs) => live && setEdges(Object.fromEntries(pairs) as Record<TableId, number>),
    );
    return () => {
      live = false;
    };
  }, [TABLES]);

  const end = (final: number, done: number) =>
    onFinish({
      roundsCompleted: done,
      chips: { start, end: final, expected: expected.current },
      lossLimitHit: limitHit.current,
      walkedAway: walked.current,
    });

  const choose = (id: TableId) => {
    if (!edges) return;
    const e = edges[id];
    const { ok, best, evLoss } = gradeTableChoice(edges, id, opts.goodMargin);
    const d: DecisionLog = {
      spot: 'table-choice',
      choice: id,
      bestChoice: best,
      evLoss,
      timeMs: performance.now() - t0.current,
      correct: ok,
    };
    emitDecision(onDecision, d);
    setLog((l) => [
      ...l,
      `${FLOOR[id].name}: ${ok ? '✓ a low-edge table' : `✗ ${formatPercent(e)} house edge with best play; better tables were open`}.`,
    ]);
    setTable(id);
  };

  const sessionDone = (s: {
    start: number;
    end: number;
    expected: number;
    lossLimitHit: boolean;
    walkedAway: boolean;
  }) => {
    const done = sessions + 1;
    setSessions(done);
    setChips(s.end);
    setTable(null);
    expected.current += s.expected;
    t0.current = performance.now();
    if (s.lossLimitHit) limitHit.current = true;
    if (s.walkedAway) {
      walked.current = true;
      end(s.end, done);
      return;
    }
    // The evening ends after the last session, or when no table's minimum is affordable any more.
    if (done >= MAX_SESSIONS || s.end < cheapest) end(s.end, done);
  };

  const remaining = Math.max(cheapest, limit - (start - chips));
  const sessionSeed = deriveSeed(seed, sessions);
  const def = table ? FLOOR[table] : undefined;
  const minBet = def ? def.minBet * opts.stakes : 0;

  if (table && def) {
    const common = {
      seed: sessionSeed,
      start: chips,
      lossLimit: remaining,
      onDecision,
      onFinish: sessionDone,
    };
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">
          Session {sessions + 1} of up to {MAX_SESSIONS} · {def.name} · {def.rounds} rounds · your loss limit
          has {formatChips(remaining)} chips left
        </p>
        {def.game === 'blackjack' && (
          <BlackjackTable
            {...common}
            rules={def.rules!}
            rounds={def.rounds}
            minBet={minBet}
            maxBet={Math.max(500, minBet * 50)}
            overlay={false}
            sideBet
            onFinish={(s) => sessionDone(s)}
          />
        )}
        {def.game === 'baccarat' && (
          <BaccaratTable
            {...common}
            rounds={def.rounds}
            minBet={minBet}
            maxBet={Math.max(500, minBet * 50)}
            overlay={false}
          />
        )}
        {def.game === 'roulette' && (
          <RouletteTable
            {...common}
            wheel={def.wheel!}
            spins={def.rounds}
            minBet={minBet}
            overlay={false}
            onFinish={(s) => sessionDone(s)}
          />
        )}
        {def.game === 'craps' && (
          <CrapsTable
            {...common}
            rolls={def.rounds}
            minBet={minBet}
            overlay={false}
            onFinish={(s) => sessionDone(s)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="casino-night">
      <div className="grid gap-2 sm:grid-cols-3">
        <StatCard label="Chips" value={formatChips(chips)} sub={`Budget ${formatChips(start)}`} />
        <StatCard label="Sessions played" value={`${sessions} / ${MAX_SESSIONS}`} />
        <StatCard label="Loss limit left" value={formatChips(remaining)} />
      </div>
      <CoachBubble
        lines={
          sessions === 0
            ? ['Walk the floor and read the signs. Which table gives you the best deal?']
            : ['Another table, or call it a night? Both are fine choices.']
        }
      />
      {log.length > 0 && (
        <ul className="space-y-1 text-sm">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
      {!edges ? (
        <p role="status" className="text-muted">
          Opening the casino floor…
        </p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label="Tables">
          {TABLES.map((t) => (
            <li key={t.id} data-world={t.game}>
              <button
                type="button"
                onClick={() => choose(t.id)}
                className="card flex h-full w-full flex-col items-start gap-2 overflow-hidden !p-0 text-left transition-transform hover:-translate-y-0.5 hover:border-accent"
              >
                <span
                  aria-hidden="true"
                  className="h-3 w-full"
                  style={{ background: 'linear-gradient(90deg, rgb(var(--world-1)), rgb(var(--world-3)))' }}
                />
                <span className="flex flex-col items-start gap-2 px-4 pb-4">
                  <span className="font-display text-xl font-semibold">{t.name}</span>
                  <span className="sticker rounded-lg px-2 py-0.5 text-xs font-semibold">{t.placard}</span>
                  <span className="text-xs text-muted">
                    {t.rounds} rounds per session · minimum bet {formatChips(t.minBet * opts.stakes)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {sessions > 0 && (
        <button type="button" className="btn-secondary" onClick={() => end(chips, sessions)}>
          Call it a night
        </button>
      )}
    </div>
  );
}
