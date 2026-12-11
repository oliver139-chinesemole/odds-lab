/**
 * The one persisted store. Everything the site remembers lives under a single versioned
 * localStorage key (`oddslab:v1`): age answer, settings, and progress (lessons, quizzes,
 * drills, practice and campaign).
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { OddsFormat } from '../core/format';
import { DEFAULT_RULES, type RuleConfig } from '../games/blackjack/rules';
import { safeJsonStorage, STORAGE_KEY } from './storage';
import { isVisorStyle, VISOR_BADGES, type VisorStyle } from '../design/visors';

export type AgeAnswer = 'unknown' | 'adult' | 'minor';

export interface Settings {
  oddsFormat: OddsFormat;
  bjRules: RuleConfig;
  animationSpeed: 'slow' | 'normal' | 'fast';
  /** 'system' follows prefers-reduced-motion. */
  reducedMotion: 'system' | 'on' | 'off';
  sound: boolean;
  theme: 'dark' | 'light';
  fourColorDeck: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  oddsFormat: 'percent',
  bjRules: DEFAULT_RULES,
  animationSpeed: 'normal',
  reducedMotion: 'system',
  sound: false,
  theme: 'dark',
  fourColorDeck: false,
};

export interface DrillStats {
  /** One entry per finished drill run (or per batch of answers). */
  history: { t: number; correct: number; total: number }[];
  /** Spaced-repetition weight per spot id; higher = shown more often. */
  weights: Record<string, number>;
  /** Lifetime misses per spot id, for "weakest spots". */
  misses: Record<string, number>;
  seen: Record<string, number>;
}

export interface PracticeStats {
  hands: number;
  decisions: number;
  correct: number;
  /** Total EV given up by mistakes, in betting units. */
  mistakeCost: number;
  /** Net chips won/lost. */
  net: number;
  /** Expected chips won/lost given the bets made. */
  expected: number;
}

export type Stars = 0 | 1 | 2 | 3;

export interface LevelProgress {
  stars: Stars;
  bestAccuracy: number;
  completions: number;
  lastPlayed: number;
}

export interface ProgressState {
  lessons: Record<string, { completedAt: number }>;
  /** Quiz scores are fractions 0..1. */
  quizzes: Record<string, { best: number; last: number; attempts: number }>;
  drills: Record<string, DrillStats>;
  practice: Record<string, PracticeStats>;
  campaign: {
    levels: Record<string, LevelProgress>;
    badges: string[];
    /** Levels opened by the placement check: world id → the furthest opened level (bosses excluded). */
    openedTo?: Record<string, string>;
  };
  /** Ace's chosen visor (a world id), unlocked by that world's mastery badge. Cosmetic only. */
  aceStyle?: VisorStyle;
}

export const EMPTY_PROGRESS: ProgressState = {
  lessons: {},
  quizzes: {},
  drills: {},
  practice: {},
  campaign: { levels: {}, badges: [] },
};

export const EMPTY_DRILL: DrillStats = { history: [], weights: {}, misses: {}, seen: {} };
export const EMPTY_PRACTICE: PracticeStats = {
  hands: 0,
  decisions: 0,
  correct: 0,
  mistakeCost: 0,
  net: 0,
  expected: 0,
};

export interface PersistedState {
  ageGate: AgeAnswer;
  settings: Settings;
  progress: ProgressState;
}

interface Actions {
  setAge: (a: AgeAnswer) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  updateBjRules: (patch: Partial<RuleConfig>) => void;
  /** Immer-free functional update of progress. */
  updateProgress: (fn: (p: ProgressState) => ProgressState) => void;
  resetProgress: () => void;
  replaceState: (s: PersistedState) => void;
}

export type AppState = PersistedState & Actions;

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      ageGate: 'unknown',
      settings: DEFAULT_SETTINGS,
      progress: EMPTY_PROGRESS,
      setAge: (ageGate) => set({ ageGate }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      updateBjRules: (patch) =>
        set((s) => ({ settings: { ...s.settings, bjRules: { ...s.settings.bjRules, ...patch } } })),
      updateProgress: (fn) => set((s) => ({ progress: fn(s.progress) })),
      resetProgress: () => set({ progress: EMPTY_PROGRESS }),
      replaceState: (st) => set(st),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: safeJsonStorage<PersistedState>(),
      partialize: (s) => ({ ageGate: s.ageGate, settings: s.settings, progress: s.progress }),
      // Deep-merge saved state over defaults so fields added later get sensible values.
      merge: (persisted, current) => ({ ...current, ...sanitizePersisted(persisted) }),
    },
  ),
);

function isObj(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/**
 * Validate anything that came from storage or an imported file (a trust boundary).
 * Unknown or malformed fields are dropped and replaced with defaults.
 */
export function sanitizePersisted(raw: unknown): PersistedState {
  const r = isObj(raw) ? raw : {};
  const ageGate: AgeAnswer = r.ageGate === 'adult' || r.ageGate === 'minor' ? r.ageGate : 'unknown';
  const s = isObj(r.settings) ? r.settings : {};
  const pick = <K extends keyof Settings>(k: K, ok: (v: unknown) => boolean): Settings[K] =>
    (ok(s[k]) ? s[k] : DEFAULT_SETTINGS[k]) as Settings[K];
  const rules = isObj(s.bjRules) ? s.bjRules : {};
  const bjRules = { ...DEFAULT_RULES };
  for (const k of Object.keys(DEFAULT_RULES) as (keyof RuleConfig)[]) {
    if (typeof rules[k] === typeof DEFAULT_RULES[k]) (bjRules as Record<string, unknown>)[k] = rules[k];
  }
  if (![1, 2, 6, 8].includes(bjRules.decks)) bjRules.decks = DEFAULT_RULES.decks;
  if (![1.5, 1.2].includes(bjRules.blackjackPays)) bjRules.blackjackPays = DEFAULT_RULES.blackjackPays;
  if (![2, 3, 4].includes(bjRules.maxSplitHands)) bjRules.maxSplitHands = DEFAULT_RULES.maxSplitHands;
  if (!['any', '9-11', '10-11'].includes(bjRules.doubleOn)) bjRules.doubleOn = DEFAULT_RULES.doubleOn;
  if (!(bjRules.penetration >= 0.2 && bjRules.penetration <= 0.95))
    bjRules.penetration = DEFAULT_RULES.penetration;

  const settings: Settings = {
    oddsFormat: pick('oddsFormat', (v) => v === 'percent' || v === 'oneIn' || v === 'against'),
    bjRules,
    animationSpeed: pick('animationSpeed', (v) => v === 'slow' || v === 'normal' || v === 'fast'),
    reducedMotion: pick('reducedMotion', (v) => v === 'system' || v === 'on' || v === 'off'),
    sound: pick('sound', (v) => typeof v === 'boolean'),
    theme: pick('theme', (v) => v === 'dark' || v === 'light'),
    fourColorDeck: pick('fourColorDeck', (v) => typeof v === 'boolean'),
  };
  return { ageGate, settings, progress: sanitizeProgress(r.progress) };
}

// Function declarations (hoisted): zustand hydrates synchronously during create() above,
// so a `const` helper here would still be in its temporal dead zone and hydration would fail.
function num(v: unknown, d = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : d;
}

function numRecord(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (isObj(v))
    for (const [k, x] of Object.entries(v)) if (typeof x === 'number' && Number.isFinite(x)) out[k] = x;
  return out;
}

export function sanitizeProgress(raw: unknown): ProgressState {
  const p = isObj(raw) ? raw : {};
  const lessons: ProgressState['lessons'] = {};
  if (isObj(p.lessons))
    for (const [k, v] of Object.entries(p.lessons))
      if (isObj(v)) lessons[k] = { completedAt: num(v.completedAt) };
  const quizzes: ProgressState['quizzes'] = {};
  if (isObj(p.quizzes))
    for (const [k, v] of Object.entries(p.quizzes))
      if (isObj(v)) quizzes[k] = { best: num(v.best), last: num(v.last), attempts: num(v.attempts) };
  const drills: ProgressState['drills'] = {};
  if (isObj(p.drills))
    for (const [k, v] of Object.entries(p.drills)) {
      if (!isObj(v)) continue;
      const history = Array.isArray(v.history)
        ? v.history.filter(isObj).map((h) => ({ t: num(h.t), correct: num(h.correct), total: num(h.total) }))
        : [];
      drills[k] = {
        history: history.slice(-500),
        weights: numRecord(v.weights),
        misses: numRecord(v.misses),
        seen: numRecord(v.seen),
      };
    }
  const practice: ProgressState['practice'] = {};
  if (isObj(p.practice))
    for (const [k, v] of Object.entries(p.practice))
      if (isObj(v))
        practice[k] = {
          hands: num(v.hands),
          decisions: num(v.decisions),
          correct: num(v.correct),
          mistakeCost: num(v.mistakeCost),
          net: num(v.net),
          expected: num(v.expected),
        };
  const c = isObj(p.campaign) ? p.campaign : {};
  const levels: Record<string, LevelProgress> = {};
  if (isObj(c.levels))
    for (const [k, v] of Object.entries(c.levels)) {
      if (!isObj(v)) continue;
      const stars = Math.max(0, Math.min(3, Math.round(num(v.stars)))) as Stars;
      levels[k] = {
        stars,
        bestAccuracy: num(v.bestAccuracy),
        completions: num(v.completions),
        lastPlayed: num(v.lastPlayed),
      };
    }
  const badges = Array.isArray(c.badges) ? c.badges.filter((b): b is string => typeof b === 'string') : [];
  const openedTo = isObj(c.openedTo)
    ? Object.fromEntries(
        Object.entries(c.openedTo).filter((e): e is [string, string] => typeof e[1] === 'string'),
      )
    : {};
  return {
    lessons,
    quizzes,
    drills,
    practice,
    campaign: { levels, badges, ...(Object.keys(openedTo).length ? { openedTo } : {}) },
    // Kept only when it names a world whose mastery badge is actually earned.
    ...(isVisorStyle(p.aceStyle) && badges.includes(VISOR_BADGES[p.aceStyle])
      ? { aceStyle: p.aceStyle }
      : {}),
  };
}

/** JSON export of everything saved (for the progress page's "Export"). */
export function exportState(s: PersistedState): string {
  return JSON.stringify(
    { app: 'oddslab', version: 1, exportedAt: new Date().toISOString(), state: s },
    null,
    2,
  );
}

/** Parse an exported file. Returns null if it isn't an Odds Lab export. */
export function parseImport(text: string): PersistedState | null {
  try {
    const raw = JSON.parse(text) as unknown;
    if (!isObj(raw) || raw.app !== 'oddslab' || !isObj(raw.state)) return null;
    return sanitizePersisted(raw.state);
  } catch {
    return null;
  }
}
