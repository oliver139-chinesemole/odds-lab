/**
 * Hidden playtest aid: open any page with ?debug=1 and every graded decision in this tab is kept in
 * a log (sessionStorage, so a reload doesn't lose it) and shown in the debug panel. ?debug=0 turns
 * it off and erases the log. Nothing is recorded while it is off, and nothing is ever sent anywhere.
 */
import type { DecisionLog } from '../features/trainer/types';

export interface LoggedDecision extends DecisionLog {
  /** Epoch ms when the decision was made. */
  at: number;
  page: string;
  /** The hand/shoe/session seed on screen at the time, if any. */
  seed: string | null;
}

const FLAG = 'oddslab:debug';
const LOG = 'oddslab:debug-log';
const listeners = new Set<() => void>();

function storage(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null; // blocked storage
  }
}

function read(): LoggedDecision[] {
  try {
    const v = JSON.parse(storage()?.getItem(LOG) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

let entries: LoggedDecision[] = read();
let enabled = storage()?.getItem(FLAG) === '1';
let seed: string | null = null;

function changed() {
  try {
    if (enabled) storage()?.setItem(LOG, JSON.stringify(entries));
  } catch {
    // Storage full or blocked: the in-memory log still works for this page.
  }
  listeners.forEach((l) => l());
}

export const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const debugEnabled = () => enabled;
export const getEntries = () => entries;

export function setDebug(on: boolean): void {
  if (on === enabled) return;
  enabled = on;
  try {
    if (on) storage()?.setItem(FLAG, '1');
    else {
      storage()?.removeItem(FLAG);
      storage()?.removeItem(LOG);
    }
  } catch {
    // ignore: debug mode then lasts for this page only
  }
  if (!on) entries = [];
  changed();
}

export function clearLog(): void {
  entries = [];
  changed();
}

/** Called by diagnostics.setSeed so each logged decision can be replayed. */
export function noteSeed(label: string | null): void {
  seed = label;
}

/** Report a graded decision: logged when debug mode is on, then passed to the caller's handler. */
export function emitDecision(cb: ((d: DecisionLog) => void) | undefined, d: DecisionLog): void {
  if (enabled) {
    const page = typeof location === 'undefined' ? '' : location.pathname;
    entries = [...entries, { ...d, at: Date.now(), page, seed }];
    changed();
  }
  cb?.(d);
}
