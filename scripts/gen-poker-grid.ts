/**
 * Precompute the 169-hand equity grid: each starting-hand class against 1..9 random opponents.
 * Monte Carlo with a fixed seed so the output is reproducible. Run: npm run gen:poker-grid
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mulberry32 } from '../src/core/rng';
import { evaluate } from '../src/games/poker/evaluator';
import { ALL_CLASSES, combosOf } from '../src/games/poker/ranges';

const SAMPLES = Number(process.env.SAMPLES ?? 30_000);
const SEED = 20261210;
const MAX_OPP = 9;

const rng = mulberry32(SEED);
const used = new Uint8Array(52);
const board = new Int32Array(5);
const buf = new Int32Array(7);
const opp = new Int32Array(MAX_OPP * 2);

const draw = () => {
  let c: number;
  do c = Math.floor(rng() * 52);
  while (used[c]);
  used[c] = 1;
  return c;
};

const t0 = Date.now();
const equity: number[][] = [];
for (let ci = 0; ci < ALL_CLASSES.length; ci++) {
  const combos = combosOf(ALL_CLASSES[ci]);
  const row: number[] = [];
  for (let k = 1; k <= MAX_OPP; k++) {
    let share = 0;
    for (let s = 0; s < SAMPLES; s++) {
      used.fill(0);
      const [h1, h2] = combos[Math.floor(rng() * combos.length)];
      used[h1] = used[h2] = 1;
      for (let i = 0; i < k * 2; i++) opp[i] = draw();
      for (let i = 0; i < 5; i++) board[i] = draw();
      buf.set(board, 2);
      buf[0] = h1;
      buf[1] = h2;
      const hero = evaluate(buf, 7);
      const best = hero;
      let ties = 1;
      let lost = false;
      for (let o = 0; o < k && !lost; o++) {
        buf[0] = opp[o * 2];
        buf[1] = opp[o * 2 + 1];
        const v = evaluate(buf, 7);
        if (v > best) lost = true;
        else if (v === best) ties++;
      }
      if (!lost) share += 1 / ties;
    }
    row.push(Math.round((share / SAMPLES) * 1e5) / 1e5);
  }
  equity.push(row);
  if (ci % 13 === 12) console.log(`${ci + 1}/169 classes (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}

const out = {
  meta: {
    description:
      'Equity (share of the pot, ties split) of each starting-hand class against 1..9 random opponents, all-in preflop.',
    method:
      'Monte Carlo: random combo of the class, random opponent hands and board, per class and opponent count.',
    samplesPerCell: SAMPLES,
    seed: SEED,
    maxHalfWidth95: Math.round(1.96 * Math.sqrt(0.25 / SAMPLES) * 1e5) / 1e5,
    generator: 'scripts/gen-poker-grid.ts',
  },
  classes: ALL_CLASSES.map((c) => c.label),
  equity,
};

const here = dirname(fileURLToPath(import.meta.url));
const path = resolve(here, '../src/games/poker/data/grid.json');
mkdirSync(dirname(path), { recursive: true });
writeFileSync(path, JSON.stringify(out));
console.log(`Wrote ${path} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
