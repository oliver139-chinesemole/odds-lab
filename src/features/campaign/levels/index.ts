/**
 * The full world registry (every level's content) for the campaign pages, the level runner and tests.
 * The unlock, star and badge rules live in ./rules (over generated metadata) and are re-exported here.
 * Adding a level = adding an entry to a world file, then `npm run gen:levels`.
 */
import type { LevelDef, WorldDef } from '../types';
import { WORLDS } from './worlds';

export { WORLDS };

export const getWorld = (id: string): WorldDef | undefined => WORLDS.find((w) => w.id === id);

export function getLevel(id: string): LevelDef | undefined {
  for (const w of WORLDS) {
    const l = w.levels.find((x) => x.id === id);
    if (l) return l;
  }
  return undefined;
}

export const allLevels = (): LevelDef[] => WORLDS.flatMap((w) => w.levels);

export * from './rules';
