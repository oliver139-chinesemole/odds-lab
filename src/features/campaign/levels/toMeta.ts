/** The metadata of a world (no level content): what levels/meta.generated.json holds. */
import type { LevelDef, LevelMeta, WorldDef, WorldMeta } from '../types';

const levelMeta = ({ id, world, title, type, tier, unlock }: LevelDef): LevelMeta => ({
  id,
  world,
  title,
  type,
  ...(tier ? { tier } : {}),
  unlock,
});

export const toMeta = ({ levels, ...world }: WorldDef): WorldMeta => ({
  ...world,
  levels: levels.map(levelMeta),
});
