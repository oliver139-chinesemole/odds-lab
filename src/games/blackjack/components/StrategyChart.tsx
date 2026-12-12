import { useState } from 'react';
import { formatSigned } from '../../../core/format';
import { ACTION_LABEL, type Action } from '../engine';
import { dealerTable, DBUST } from '../probability';
import type { RuleConfig } from '../rules';
import type { ActionKey, StrategyCell, StrategyTable } from '../strategy';
import { strategyReason } from '../drills';

const UPS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1];
const upName = (v: number) => (v === 1 ? 'A' : String(v));
const LETTER: Record<ActionKey, string> = { hit: 'H', stand: 'S', double: 'D', split: 'P', surrender: 'R' };
const CLS: Record<ActionKey, string> = {
  hit: 'bg-[#f6d365] text-[#1f1300]',
  stand: 'bg-[#9fb8ad] text-[#0b1f17]',
  double: 'bg-[#7fb0ff] text-[#06142e]',
  split: 'bg-[#c4a7ff] text-[#1a0b3d]',
  surrender: 'bg-[#e5e7eb] text-[#111827]',
};

type Kind = 'h' | 's' | 'p';
interface Row {
  kind: Kind;
  total: number;
  label: string;
}

const HARD_ROWS: Row[] = [
  { kind: 'h', total: 8, label: '5–8' },
  ...[9, 10, 11, 12, 13, 14, 15, 16, 17].map((t) => ({ kind: 'h' as const, total: t, label: String(t) })),
  { kind: 'h', total: 18, label: '18+' },
];
const SOFT_ROWS: Row[] = [13, 14, 15, 16, 17, 18, 19, 20].map((t) => ({
  kind: 's',
  total: t,
  label: `A,${t - 11} (${t})`,
}));
const PAIR_ROWS: Row[] = [1, 10, 9, 8, 7, 6, 5, 4, 3, 2].map((v) => ({
  kind: 'p',
  total: v,
  label: `${upName(v)},${upName(v)}`,
}));

function cellOf(t: StrategyTable, r: Row, up: number): StrategyCell {
  return r.kind === 'p' ? t.pair[r.total][up] : r.kind === 's' ? t.soft[r.total][up] : t.hard[r.total][up];
}

/** Label like "D" with the fallback when the best play isn't allowed: "Dh" = double, otherwise hit. */
function cellText(c: StrategyCell): string {
  const [a, b] = c.ranked;
  if ((a === 'double' || a === 'surrender' || a === 'split') && b) {
    const fallback = c.ranked.find((x) => x === 'hit' || x === 'stand') ?? b;
    return LETTER[a] + LETTER[fallback].toLowerCase();
  }
  return LETTER[a];
}

function Grid({
  title,
  rows,
  table,
  onPick,
  picked,
}: {
  title: string;
  rows: Row[];
  table: StrategyTable;
  onPick: (r: Row, up: number) => void;
  picked?: { r: Row; up: number };
}) {
  return (
    <div className="overflow-x-auto">
      <table className="num border-separate border-spacing-0.5 text-center text-sm">
        <caption className="mb-1 text-left font-bold">{title}</caption>
        <thead>
          <tr>
            <th scope="col" className="px-2 text-left text-xs text-muted">
              You ↓ Dealer →
            </th>
            {UPS.map((u) => (
              <th key={u} scope="col" className="w-9 text-xs text-muted">
                {upName(u)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row" className="whitespace-nowrap px-2 text-left text-xs">
                {r.label}
              </th>
              {UPS.map((u) => {
                const c = cellOf(table, r, u);
                const best = c.ranked[0];
                const active =
                  picked && picked.r.label === r.label && picked.r.kind === r.kind && picked.up === u;
                return (
                  <td key={u}>
                    <button
                      type="button"
                      onClick={() => onPick(r, u)}
                      aria-label={`${cellText(c)}: ${r.kind === 'p' ? 'pair ' : r.kind === 's' ? 'soft ' : 'hard '}${r.label} versus ${upName(u)}, ${ACTION_LABEL[best as Action].toLowerCase()}`}
                      className={`h-8 w-9 rounded font-bold ${CLS[best]} ${active ? 'ring-2 ring-accent ring-offset-1 ring-offset-bg' : ''}`}
                    >
                      {cellText(c)}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StrategyChart({ table, rules }: { table: StrategyTable; rules: RuleConfig }) {
  const [picked, setPicked] = useState<{ r: Row; up: number }>({
    r: HARD_ROWS.find((r) => r.total === 16)!,
    up: 10,
  });
  const cell = cellOf(table, picked.r, picked.up);
  // You decide after the dealer has checked for blackjack (when the rules have a peek).
  const bust = dealerTable(rules.decks, rules.dealerHitsSoft17, rules.dealerPeeks)[picked.up][DBUST];
  const evs = Object.entries(cell.evs).sort((a, b) => (b[1] as number) - (a[1] as number)) as [
    ActionKey,
    number,
  ][];
  const best = cell.ranked[0];
  const name =
    picked.r.kind === 'p'
      ? `${picked.r.label}`
      : `${picked.r.kind === 's' ? 'Soft' : 'Hard'} ${picked.r.label}`;
  return (
    <div className="grid gap-6 xl:grid-cols-[auto_1fr]">
      <div className="min-w-0 space-y-4">
        <Grid
          title="Hard totals"
          rows={HARD_ROWS}
          table={table}
          onPick={(r, up) => setPicked({ r, up })}
          picked={picked}
        />
        <Grid
          title="Soft totals"
          rows={SOFT_ROWS}
          table={table}
          onPick={(r, up) => setPicked({ r, up })}
          picked={picked}
        />
        <Grid
          title="Pairs"
          rows={PAIR_ROWS}
          table={table}
          onPick={(r, up) => setPicked({ r, up })}
          picked={picked}
        />
        <p className="text-xs text-muted">
          H hit · S stand · D double · P split · R surrender. A lowercase second letter is the play when the
          first isn't allowed (Dh: double, else hit).
        </p>
      </div>
      <aside className="xl:sticky xl:top-32 xl:self-start" aria-live="polite">
        <div className="card space-y-3">
          <h3 className="text-lg font-bold">
            {name} vs {upName(picked.up)}: {ACTION_LABEL[best as Action]}
          </h3>
          <ul className="num space-y-1">
            {evs.map(([a, v]) => (
              <li
                key={a}
                className={`flex justify-between gap-4 rounded px-2 py-1 ${a === best ? 'bg-best/15 font-semibold' : ''}`}
              >
                <span>{ACTION_LABEL[a as Action]}</span>
                <span>{formatSigned(v)}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm">
            {strategyReason(picked.r.kind, picked.r.total, picked.up, best, bust, {
              peeked: rules.dealerPeeks,
            })}
          </p>
          <p className="text-xs text-muted">
            EV per unit bet, weighted over the two-card hands that make this total. Computed for:{' '}
            {table.rulesKey.split('|')[0]} decks.
          </p>
        </div>
      </aside>
    </div>
  );
}
