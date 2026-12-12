import { describe, expect, it } from 'vitest';
import { toMeta } from '../../src/features/campaign/levels/toMeta';
import { WORLD_META } from '../../src/features/campaign/levels/rules';
import { WORLDS } from '../../src/features/campaign/levels/worlds';

describe('level metadata (what the app shell loads instead of every level’s content)', () => {
  it('matches the world files; if not, run `npm run gen:levels`', () => {
    expect(WORLD_META).toEqual(WORLDS.map(toMeta));
  });

  it('holds no level content', () => {
    for (const l of WORLD_META.flatMap((w) => w.levels))
      expect(Object.keys(l).sort()).toEqual(
        ['id', 'world', 'title', 'type', 'unlock', ...('tier' in l ? ['tier'] : [])].sort(),
      );
  });
});
