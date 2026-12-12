/**
 * Writes src/features/campaign/levels/meta.generated.json: every world's metadata without the level
 * content (`npm run gen:levels`). tests/unit/level-meta.test.ts fails when it is out of date.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { toMeta } from '../src/features/campaign/levels/toMeta';
import { WORLDS } from '../src/features/campaign/levels/worlds';

const out = fileURLToPath(new URL('../src/features/campaign/levels/meta.generated.json', import.meta.url));
writeFileSync(out, JSON.stringify(WORLDS.map(toMeta), null, 2) + '\n');
console.log(
  `Wrote ${out}: ${WORLDS.length} worlds, ${WORLDS.reduce((n, w) => n + w.levels.length, 0)} levels.`,
);
