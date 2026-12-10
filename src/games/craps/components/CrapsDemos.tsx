import { useMemo, useState } from 'react';
import { fracToNumber, fracToString } from '../../../core/combinatorics';
import { formatPercent } from '../../../core/format';
import { formatSeed, mulberry32, randomSeed } from '../../../core/rng';
import { announce } from '../../../store/announce';
import { allCrapsBets, rollDice, type Roll } from '../engine';

export function BetsDemo() {
  const bets = allCrapsBets().map((b) => ({ ...b, edge: -fracToNumber(b.ev) }));
  return (
    <div className="overflow-x-auto">
      <table className="num w-full min-w-[32rem] text-left text-sm">
        <caption className="mb-2 text-left text-muted">
          Exact house edges (EV per unit bet), computed from the 36 dice outcomes.
        </caption>
        <thead className="text-muted">
          <tr>
            <th scope="col" className="py-1">
              Bet
            </th>
            <th scope="col">Pays</th>
            <th scope="col">House edge</th>
          </tr>
        </thead>
        <tbody>
          {bets.map((b) => (
            <tr key={b.id} className="border-t border-border">
              <th scope="row" className="py-1.5 font-medium">
                {b.label}
                {b.note && <span className="block text-xs font-normal text-muted">{b.note}</span>}
              </th>
              <td>{b.pays}</td>
              <td
                className={
                  b.edge === 0 ? 'font-bold text-best' : b.edge > 0.05 ? 'font-bold text-mistake' : ''
                }
              >
                {formatPercent(b.edge)}{' '}
                <span className="text-xs text-muted">
                  ({fracToString({ numerator: -b.ev.numerator, denominator: b.ev.denominator })})
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const DIE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export function Dice({ roll }: { roll: Roll }) {
  return (
    <span
      className="inline-flex items-center gap-1 text-4xl leading-none"
      role="img"
      aria-label={`${roll.d1} and ${roll.d2}, total ${roll.sum}`}
    >
      <span aria-hidden="true">{DIE[roll.d1 - 1]}</span>
      <span aria-hidden="true">{DIE[roll.d2 - 1]}</span>
    </span>
  );
}

/** One pass-line round from come-out to resolution, narrated roll by roll. */
export function RoundDemo() {
  const [seed, setSeed] = useState(randomSeed);
  const rolls = useMemo(() => {
    const rng = mulberry32(seed);
    const out: { roll: Roll; text: string }[] = [];
    const first = rollDice(rng);
    if ([7, 11].includes(first.sum))
      return [{ roll: first, text: `Come-out ${first.sum}: a natural. Pass line wins.` }];
    if ([2, 3, 12].includes(first.sum))
      return [
        {
          roll: first,
          text: `Come-out ${first.sum}: craps. Pass line loses${first.sum === 12 ? ' (don’t pass pushes)' : ''}.`,
        },
      ];
    out.push({
      roll: first,
      text: `Come-out ${first.sum}: the point is ${first.sum}. Now the shooter needs another ${first.sum} before a 7.`,
    });
    for (let i = 0; i < 60; i++) {
      const r = rollDice(rng);
      if (r.sum === first.sum) return [...out, { roll: r, text: `${r.sum}: point made! Pass line wins.` }];
      if (r.sum === 7) return [...out, { roll: r, text: '7: seven out. Pass line loses.' }];
      out.push({ roll: r, text: `${r.sum}: no decision for the pass line. Roll again.` });
    }
    return out;
  }, [seed]);
  const [k, setK] = useState(1);
  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {rolls.slice(0, k).map((r, i) => (
          <li key={i} className="flex items-center gap-3">
            <Dice roll={r.roll} />
            <span className="text-sm">{r.text}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-primary"
          disabled={k >= rolls.length}
          onClick={() => {
            setK(k + 1);
            announce(rolls[k].text);
          }}
        >
          Roll
        </button>
        <button type="button" className="btn-ghost" onClick={() => (setSeed(randomSeed()), setK(1))}>
          New round
        </button>
        <span className="num text-xs text-muted">Round #{formatSeed(seed)}</span>
      </div>
    </div>
  );
}
