/** Hold'em starting-hand classes (169), range notation and combos. Ranks: 0 = 2 … 12 = A. */

export const RANK_CHARS = '23456789TJQKA';

export interface HandClass {
  label: string; // "AKs", "QJo", "77"
  hi: number;
  lo: number;
  suited: boolean;
  pair: boolean;
  /** Number of card combinations: 6 pairs, 4 suited, 12 offsuit. */
  combos: number;
}

/** Class at grid row r, column c (rows/cols ordered A..2). Above the diagonal = suited. */
export function classAt(row: number, col: number): HandClass {
  const a = 12 - row;
  const b = 12 - col;
  if (a === b)
    return { label: `${RANK_CHARS[a]}${RANK_CHARS[a]}`, hi: a, lo: a, suited: false, pair: true, combos: 6 };
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  const suited = col > row;
  return {
    label: `${RANK_CHARS[hi]}${RANK_CHARS[lo]}${suited ? 's' : 'o'}`,
    hi,
    lo,
    suited,
    pair: false,
    combos: suited ? 4 : 12,
  };
}

export const ALL_CLASSES: HandClass[] = Array.from({ length: 169 }, (_, i) =>
  classAt(Math.floor(i / 13), i % 13),
);
export const CLASS_INDEX: Record<string, number> = Object.fromEntries(
  ALL_CLASSES.map((c, i) => [c.label, i]),
);

/** The class of two hole cards (as 0..51 ints). */
export function classOf(c1: number, c2: number): HandClass {
  const r1 = c1 >> 2;
  const r2 = c2 >> 2;
  if (r1 === r2) return ALL_CLASSES[CLASS_INDEX[`${RANK_CHARS[r1]}${RANK_CHARS[r1]}`]];
  const hi = Math.max(r1, r2);
  const lo = Math.min(r1, r2);
  const suited = (c1 & 3) === (c2 & 3);
  return ALL_CLASSES[CLASS_INDEX[`${RANK_CHARS[hi]}${RANK_CHARS[lo]}${suited ? 's' : 'o'}`]];
}

/** All concrete combos of a class, as [card, card] int pairs. */
export function combosOf(cls: HandClass): [number, number][] {
  const out: [number, number][] = [];
  for (let s1 = 0; s1 < 4; s1++)
    for (let s2 = 0; s2 < 4; s2++) {
      if (cls.pair) {
        if (s2 <= s1) continue;
      } else if (cls.suited ? s1 !== s2 : s1 === s2) continue;
      out.push([cls.hi * 4 + s1, cls.lo * 4 + s2]);
    }
  return out;
}

const rankOf = (ch: string) => {
  const r = RANK_CHARS.indexOf(ch.toUpperCase());
  if (r < 0) throw new Error(`Bad rank: ${ch}`);
  return r;
};

/**
 * Parse range notation into class labels. Supports: "AA", "77+", "22-55", "AKs", "AKo", "AK",
 * "ATs+", "KTo+", "A2s-A5s", "random"/"any". Comma separated.
 */
export function parseRange(text: string): string[] {
  const out = new Set<string>();
  const t = text.trim();
  if (!t) return [];
  if (/^(random|any|all)$/i.test(t)) return ALL_CLASSES.map((c) => c.label);
  for (const raw of t.split(/[,\s]+/).filter(Boolean)) {
    const tok = raw.trim();
    let m: RegExpExecArray | null;
    if ((m = /^([2-9TJQKA])\1\+$/i.exec(tok))) {
      for (let r = rankOf(m[1]); r <= 12; r++) out.add(RANK_CHARS[r] + RANK_CHARS[r]);
    } else if ((m = /^([2-9TJQKA])\1-([2-9TJQKA])\2$/i.exec(tok))) {
      const [a, b] = [rankOf(m[1]), rankOf(m[2])].sort((x, y) => x - y);
      for (let r = a; r <= b; r++) out.add(RANK_CHARS[r] + RANK_CHARS[r]);
    } else if ((m = /^([2-9TJQKA])\1$/i.exec(tok))) {
      out.add(RANK_CHARS[rankOf(m[1])].repeat(2));
    } else if ((m = /^([2-9TJQKA])([2-9TJQKA])([so]?)\+$/i.exec(tok))) {
      const hi = rankOf(m[1]);
      const lo = rankOf(m[2]);
      if (hi <= lo) throw new Error(`Write the higher rank first: ${tok}`);
      for (let r = lo; r < hi; r++) addNonPair(out, hi, r, m[3].toLowerCase());
    } else if ((m = /^([2-9TJQKA])([2-9TJQKA])([so]?)-([2-9TJQKA])([2-9TJQKA])\3$/i.exec(tok))) {
      const hi = rankOf(m[1]);
      if (rankOf(m[4]) !== hi) throw new Error(`Range ends must share the high card: ${tok}`);
      const [a, b] = [rankOf(m[2]), rankOf(m[5])].sort((x, y) => x - y);
      for (let r = a; r <= b; r++) addNonPair(out, hi, r, m[3].toLowerCase());
    } else if ((m = /^([2-9TJQKA])([2-9TJQKA])([so]?)$/i.exec(tok))) {
      const a = rankOf(m[1]);
      const b = rankOf(m[2]);
      if (a === b) throw new Error(`Bad hand: ${tok}`);
      addNonPair(out, Math.max(a, b), Math.min(a, b), m[3].toLowerCase());
    } else throw new Error(`Can't read "${tok}"`);
  }
  return [...out];
}

function addNonPair(out: Set<string>, hi: number, lo: number, s: string) {
  const base = RANK_CHARS[hi] + RANK_CHARS[lo];
  if (s !== 'o') out.add(base + 's');
  if (s !== 's') out.add(base + 'o');
}

/** Concrete combos for a list of class labels, excluding dead cards. */
export function rangeCombos(labels: string[], dead: readonly number[] = []): [number, number][] {
  const d = new Set(dead);
  const out: [number, number][] = [];
  for (const l of labels) {
    const i = CLASS_INDEX[l];
    if (i === undefined) continue;
    for (const c of combosOf(ALL_CLASSES[i])) if (!d.has(c[0]) && !d.has(c[1])) out.push(c);
  }
  return out;
}

/** Share of all 1,326 starting hands covered by a range. */
export function rangePercent(labels: string[]): number {
  return labels.reduce((s, l) => s + (ALL_CLASSES[CLASS_INDEX[l]]?.combos ?? 0), 0) / 1326;
}

/**
 * Simplified beginner opening ranges by position (6-max, unopened pot). These are a teaching
 * simplification, not solver output: tighter early, wider late.
 */
export const OPENING_RANGES: Record<string, { label: string; range: string }> = {
  UTG: { label: 'Under the gun (first to act)', range: '77+, AJs+, KQs, AQo+' },
  MP: { label: 'Middle position', range: '66+, ATs+, KJs+, QJs, JTs, AJo+, KQo' },
  CO: { label: 'Cutoff', range: '44+, A8s+, A5s, KTs+, QTs+, J9s+, T9s, 98s, ATo+, KJo+' },
  BTN: {
    label: 'Button',
    range: '22+, A2s+, K8s+, Q9s+, J9s+, T8s+, 97s+, 86s+, 76s, 65s, A8o+, KTo+, QTo+, JTo',
  },
  SB: { label: 'Small blind', range: '55+, A7s+, A5s, KTs+, QTs+, JTs, T9s, ATo+, KJo+' },
  BB: { label: 'Big blind (when folded to you, you win the blinds)', range: '' },
};

/** Card int → code like "As". */
export function intToCode(c: number): string {
  return `${RANK_CHARS[c >> 2]}${'shdc'[c & 3]}`;
}
