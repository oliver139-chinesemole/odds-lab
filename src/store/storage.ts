/**
 * localStorage behind try/catch. Private windows, blocked storage, quota errors and corrupt
 * JSON all degrade to "nothing saved" instead of crashing the app.
 */
import type { PersistStorage, StorageValue } from 'zustand/middleware';

export const STORAGE_KEY = 'oddslab:v1';

export function safeGet(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function safeSet(key: string, value: string): boolean {
  try {
    globalThis.localStorage?.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function safeRemove(key: string): void {
  try {
    globalThis.localStorage?.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function safeJsonStorage<S>(): PersistStorage<S> {
  return {
    getItem: (name) => {
      const raw = safeGet(name);
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw) as StorageValue<S>;
        return parsed && typeof parsed === 'object' && 'state' in parsed ? parsed : null;
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      safeSet(name, JSON.stringify(value));
    },
    removeItem: (name) => safeRemove(name),
  };
}
