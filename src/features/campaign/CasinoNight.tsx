import { useEffect, useRef, useState } from 'react';
import { deriveSeed } from '../../core/rng';
import { formatChips, formatPercent } from '../../core/format';
import { StatCard } from '../../components/ui';
import { BaccaratTable } from '../../games/baccarat/components/BaccaratTable';
import { enumerateBaccarat } from '../../games/baccarat/probability';
import { BlackjackTable } from '../../games/blackjack/components/BlackjackTable';
import { DEFAULT_RULES, describeRules, type RuleConfig } from '../../games/blackjack/rules';
import { loadStrategy } from '../../games/blackjack/strategyClient';
import { CrapsTable } from '../../games/craps/components/CrapsTable';
import { passEV } from '../../games/craps/engine';
import { RouletteTable } from '../../games/roulette/components/RouletteTable';
import { fracToNumber } from '../../core/combinatorics';
import type { DecisionLog } from '../trainer/types';
import { CoachBubble } from './Coach';
import type { BossPlayerProps } from './players';
import { emitDecision } from '../../store/sessionLog';

type TableId = 'bj-good' | 'bj-bad' | 'baccarat' | 'roulette-eu' | 'roulette-us' | 'craps';

const BJ_GOOD: RuleConfig = { ...DEFAULT_RULES };
const BJ_BAD: RuleConfig = { ...DEFAULT_RULES, blackjackPays: 1.2, dealerHitsSoft17: true };

interface TableDef {
  id: TableId;
  name: string;
  placard: string;
  /** House edge with best play (fraction), computed. */
  edge: () => Promise<number> | number;
  rounds: number;
}

const TABLES: TableDef[] = [
  {
    id: 'bj-good',
    name: 'Blackjack, table 4',
    placard: describeRules(BJ_GOOD),
    edge: async () => -(await loadStrategy(BJ_GOOD)).overallEV,
    rounds: 10,
  },
  {
    id: 'bj-bad',
    name: 'Blackjack, table 7',
    placard: describeRules(BJ_BAD),
    edge: async () => -(await loadStrategy(BJ_BAD)).overallEV,
    rounds: 10,
  },
  {
    id: 'baccarat',
    name: 'Mini-baccarat',
    placard: '8 decks · Banker pays 0.95 · Tie pays 8:1',
    edge: () => enumerateBaccarat(8).houseEdge.banker,
    rounds: 12,
  },
  {
    id: 'roulette-eu',
    name: 'Roulette (single zero)',
    placard: '37 pockets · 0',
    edge: () => 1 / 37,
    rounds: 12,
  },
  {
    id: 'roulette-us',
    name: 'Roulette (double zero)',
    placard: '38 pockets · 0 and 00',
    edge: () => 2 / 38,
    rounds: 12,
  },
  {
    id: 'craps',
    name: 'Craps',
    placard: 'Pass line · 3× odds',
    edge: () => -fracToNumber(passEV()),
    rounds: 15,
  },
];

/** A table counts as a good choice if its best-play edge is within this of the best table on the floor. */
const GOOD_TABLE_MARGIN = 0.012;
const MAX_SESSIONS = 3;

export default function CasinoNight({ seed, bankroll, onDecision, onFinish }: BossPlayerProps) {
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
  }, []);

  const end = (final: number, done: number) =>
    onFinish({
      roundsCompleted: done,
      chips: { start, end: final, expected: expected.current },
      lossLimitHit: limitHit.current,
      walkedAway: walked.current,
    });

  const choose = (id: TableId) => {
    if (!edges) return;
    const best = Math.min(...Object.values(edges));
    const e = edges[id];
    const ok = e - best <= GOOD_TABLE_MARGIN;
    const d: DecisionLog = {
      spot: 'table-choice',
      choice: id,
      bestChoice: (Object.entries(edges).find(([, v]) => v === best)?.[0] ?? '') as string,
      evLoss: ok ? 0 : (e - best) * 10,
      timeMs: performance.now() - t0.current,
      correct: ok,
    };
    emitDecision(onDecision, d);
    setLog((l) => [
      ...l,
      `${TABLES.find((t) => t.id === id)!.name}: ${ok ? '✓ a low-edge table' : `✗ ${formatPercent(e)} house edge with best play; better tables were open`}.`,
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
    if (done >= MAX_SESSIONS || s.end < 10) end(s.end, done);
  };

  const remaining = Math.max(10, limit - (start - chips));
  const sessionSeed = deriveSeed(seed, sessions);
  const def = TABLES.find((t) => t.id === table);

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
        {table.startsWith('bj') && (
          <BlackjackTable
            {...common}
            rules={table === 'bj-good' ? BJ_GOOD : BJ_BAD}
            rounds={def.rounds}
            minBet={10}
            overlay={false}
            sideBet
            onFinish={(s) => sessionDone(s)}
          />
        )}
        {table === 'baccarat' && <BaccaratTable {...common} rounds={def.rounds} overlay={false} />}
        {table.startsWith('roulette') && (
          <RouletteTable
            {...common}
            wheel={table === 'roulette-eu' ? 'european' : 'american'}
            spins={def.rounds}
            minBet={5}
            overlay={false}
            onFinish={(s) => sessionDone(s)}
          />
        )}
        {table === 'craps' && (
          <CrapsTable {...common} rolls={def.rounds} overlay={false} onFinish={(s) => sessionDone(s)} />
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
            <li key={t.id} data-world={t.id.startsWith('bj') ? 'blackjack' : t.id.split('-')[0]}>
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
                  <span className="text-xs text-muted">{t.rounds} rounds per session</span>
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
