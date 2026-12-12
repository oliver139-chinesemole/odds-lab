/**
 * Strategy tables are computed in the worker (≈0.7 s) and cached by rule set, and so are the
 * count-based index tables (≈0.5 s). The `…Sync` functions are the fallback for tests and for
 * already-cached tables.
 */
import { useEffect, useState } from 'react';
import { indexTable, type IndexTable } from './indices';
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

const indexTables = new Map<string, IndexTable>();
const indexPending = new Map<string, Promise<IndexTable>>();

export function cachedIndexTable(rules: RuleConfig): IndexTable | undefined {
  return indexTables.get(rulesKey(rules));
}

export function indexTableSync(rules: RuleConfig): IndexTable {
  const key = rulesKey(rules);
  let t = indexTables.get(key);
  if (!t) {
    t = indexTable({ rules });
    indexTables.set(key, t);
  }
  return t;
}

/** The index plays for `rules`, computed in the worker (task "bjIndexPlays"). */
export function loadIndexTable(rules: RuleConfig): Promise<IndexTable> {
  const key = rulesKey(rules);
  const t = indexTables.get(key);
  if (t) return Promise.resolve(t);
  let p = indexPending.get(key);
  if (!p) {
    p = import('../../workers/runTask')
      .then(({ runTask }) => runTask('bjIndexPlays', { rules }).promise)
      .then((table) => {
        indexTables.set(key, table);
        indexPending.delete(key);
        return table;
      })
      .catch((e) => {
        indexPending.delete(key);
        throw e;
      });
    indexPending.set(key, p);
  }
  return p;
}

/** React hook: the index table for `rules` when `enabled`, or null while it is being computed. */
export function useIndexTable(rules: RuleConfig, enabled: boolean): IndexTable | null {
  const key = rulesKey(rules);
  const [table, setTable] = useState<IndexTable | null>(() =>
    enabled ? (indexTables.get(key) ?? null) : null,
  );
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const hit = indexTables.get(key);
    if (hit) {
      setTable(hit);
      return;
    }
    setTable(null);
    loadIndexTable(rules).then((t) => live && setTable(t));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);
  return enabled ? table : null;
}
