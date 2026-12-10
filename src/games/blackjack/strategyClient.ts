/**
 * Strategy tables are computed in the worker (≈0.7 s) and cached by rule set.
 * `strategySync` is the fallback for tests and for already-cached tables.
 */
import { useEffect, useState } from 'react';
import type { RuleConfig } from './rules';
import { buildStrategy, rulesKey, type StrategyTable } from './strategy';

const tables = new Map<string, StrategyTable>();
const pending = new Map<string, Promise<StrategyTable>>();

export function cachedStrategy(rules: RuleConfig): StrategyTable | undefined {
  return tables.get(rulesKey(rules));
}

export function strategySync(rules: RuleConfig): StrategyTable {
  const key = rulesKey(rules);
  let t = tables.get(key);
  if (!t) {
    t = buildStrategy(rules);
    tables.set(key, t);
  }
  return t;
}

export function loadStrategy(rules: RuleConfig): Promise<StrategyTable> {
  const key = rulesKey(rules);
  const t = tables.get(key);
  if (t) return Promise.resolve(t);
  let p = pending.get(key);
  if (!p) {
    p = import('../../workers/runTask')
      .then(({ runTask }) => runTask('bjStrategy', rules).promise)
      .then((table) => {
        tables.set(key, table);
        pending.delete(key);
        return table;
      })
      .catch((e) => {
        pending.delete(key);
        throw e;
      });
    pending.set(key, p);
  }
  return p;
}

/** React hook: the strategy table for `rules`, or null while it is being computed. */
export function useStrategy(rules: RuleConfig): StrategyTable | null {
  const key = rulesKey(rules);
  const [table, setTable] = useState<StrategyTable | null>(() => tables.get(key) ?? null);
  useEffect(() => {
    let live = true;
    const hit = tables.get(key);
    if (hit) {
      setTable(hit);
      return;
    }
    setTable(null);
    loadStrategy(rules).then((t) => live && setTable(t));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return table;
}
