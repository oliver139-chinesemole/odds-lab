/**
 * Content audit: every derived number in lesson text (lessons, quizzes, derivations, campaign
 * coach lines, steps and choices) is either recomputed from its engine and compared at the
 * precision shown, or explicitly marked as a given input/illustration.
 *
 * "Derived" numbers are decimals, percentages, "1 in N" and comma-grouped counts. Plain small
 * integers are rule constants (17, 37 pockets, 6 decks) and out of scope.
 *
 * The test fails when a lesson gains a number with no audit entry, when an audited number
 * disappears from the text, or when the engine no longer agrees with the text.
 */
import { describe, expect, it } from 'vitest';
import { WORLDS } from '../../src/features/campaign/levels';
import { LESSON_SETS } from '../../src/features/lessons/registry';
import type { AuditTable } from './audit/check';
import { BASICS_AUDIT } from './audit/basics';
import { BACCARAT_AUDIT } from './audit/baccarat';
import { BLACKJACK_AUDIT } from './audit/blackjack';
import { POKER_AUDIT } from './audit/poker';
import { ROULETTE_AUDIT } from './audit/roulette';
import { CRAPS_AUDIT } from './audit/craps';
import { CASINO_NIGHT_AUDIT } from './audit/casino-night';

// ---- The audit tables: one file per world (tests/unit/audit/<world>.ts), merged here --------

const TABLES: AuditTable[] = [
  BASICS_AUDIT,
  BACCARAT_AUDIT,
  BLACKJACK_AUDIT,
  POKER_AUDIT,
  ROULETTE_AUDIT,
  CRAPS_AUDIT,
  CASINO_NIGHT_AUDIT,
];
const AUDIT: AuditTable = Object.assign({}, ...TABLES);

// ---- Collect the text ----------------------------------------------------------------------

const TOKEN = /\d[\d,]*\.\d+\s*%?|\d+(?:\.\d+)?\s*%|\b1 in [\d,]+|\b\d{1,3}(?:,\d{3})+\b/g;

/** Every string inside an object (lesson bodies, quizzes, derivations, coach lines, steps…). */
function strings(x: unknown): string[] {
  if (typeof x === 'string') return [x];
  if (Array.isArray(x)) return x.flatMap(strings);
  if (x && typeof x === 'object') return Object.values(x).flatMap(strings);
  return [];
}

/** Numbers as written, without "%" or a trailing comma: "1.06", "2,598,960", "1 in 4,165". */
const tokensIn = (texts: string[]) =>
  new Set(
    texts.flatMap((t) =>
      [...t.matchAll(TOKEN)].map((m) =>
        m[0]
          .replace(/[\s%]+/g, ' ')
          .trim()
          .replace(/,$/, ''),
      ),
    ),
  );

const UNITS = [
  ...LESSON_SETS.flatMap((s) => s.lessons.map((l) => ({ id: l.id, texts: strings(l) }))),
  ...WORLDS.flatMap((w) =>
    w.levels.map((l) => ({ id: l.id, texts: strings({ title: l.title, coach: l.coach, setup: l.setup }) })),
  ),
];

/** The token's value and how many decimals it shows. */
function shown(token: string) {
  const digits = token.replace(/^1 in /, '').replace(/,/g, '');
  return { value: Number(digits), decimals: digits.split('.')[1]?.length ?? 0 };
}

// ---- Tests ----------------------------------------------------------------------------------

describe('content audit: numbers in lesson text match their engines', () => {
  it('no id is audited in two world tables', () => {
    const keys = TABLES.flatMap((t) => Object.keys(t));
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });

  it('lesson and level ids are unique, and every audited id exists', () => {
    const ids = UNITS.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(AUDIT).filter((id) => !ids.includes(id))).toEqual([]);
  });

  it.each(UNITS.map((u) => [u.id, u] as const))('%s', (_id, unit) => {
    const found = tokensIn(unit.texts);
    const audit = AUDIT[unit.id] ?? {};
    expect(
      [...found].filter((t) => !(t in audit)),
      'numbers in the text with no audit entry',
    ).toEqual([]);
    expect(
      Object.keys(audit).filter((t) => !found.has(t)),
      'audited numbers no longer in the text',
    ).toEqual([]);
    for (const [token, entry] of Object.entries(audit)) {
      const { value, decimals } = shown(token);
      for (const check of [entry].flat()) {
        if (check.kind === 'given') continue;
        const computed = Math.abs(check.value());
        expect(Number(computed.toFixed(decimals)), `"${token}" in ${unit.id} (computed ${computed})`).toBe(
          value,
        );
      }
    }
  });
});
