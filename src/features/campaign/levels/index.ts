/** World registry plus unlock, star and badge rules. Adding a level = adding an entry to a world file. */
import type { ProgressState } from '../../../store/appStore';
import type { LevelDef, WorldDef, WorldId } from '../types';
import { BACCARAT_WORLD } from './baccarat';
import { BASICS_WORLD } from './basics';
import { BLACKJACK_WORLD } from './blackjack';
import { POKER_WORLD } from './poker';
import { ROULETTE_WORLD } from './roulette';
import { CRAPS_WORLD } from './craps';
import { CASINO_NIGHT_WORLD } from './casinoNight';

export const WORLDS: WorldDef[] = [
  BASICS_WORLD,
  BACCARAT_WORLD,
  BLACKJACK_WORLD,
  POKER_WORLD,
  ROULETTE_WORLD,
  CRAPS_WORLD,
  CASINO_NIGHT_WORLD,
];

export function registerWorld(w: WorldDef): void {
  if (!WORLDS.some((x) => x.id === w.id)) WORLDS.push(w);
}

export const getWorld = (id: string): WorldDef | undefined => WORLDS.find((w) => w.id === id);

export function getLevel(id: string): LevelDef | undefined {
  for (const w of WORLDS) {
    const l = w.levels.find((x) => x.id === id);
    if (l) return l;
  }
  return undefined;
}

export const allLevels = (): LevelDef[] => WORLDS.flatMap((w) => w.levels);

export function starsFor(progress: ProgressState, levelId: string): number {
  return progress.campaign.levels[levelId]?.stars ?? 0;
}

export function worldStars(progress: ProgressState, world: WorldId | WorldDef): number {
  const w = typeof world === 'string' ? getWorld(world) : world;
  return w ? w.levels.reduce((s, l) => s + starsFor(progress, l.id), 0) : 0;
}

export function isUnlocked(level: LevelDef, progress: ProgressState): boolean {
  if (!level.unlock.requires.every((id) => starsFor(progress, id) >= 1)) return false;
  if (
    level.unlock.minWorldStars !== undefined &&
    worldStars(progress, level.world) < level.unlock.minWorldStars
  )
    return false;
  return true;
}

/** Why a level is locked, in plain language (or null if it isn't). */
export function lockReason(level: LevelDef, progress: ProgressState): string | null {
  const missing = level.unlock.requires.filter((id) => starsFor(progress, id) < 1);
  if (missing.length)
    return `Finish ${missing.map((id) => `“${getLevel(id)?.title ?? id}”`).join(' and ')} first.`;
  if (level.unlock.minWorldStars !== undefined) {
    const have = worldStars(progress, level.world);
    if (have < level.unlock.minWorldStars)
      return `Needs ${level.unlock.minWorldStars} stars in this world (you have ${have}).`;
  }
  return null;
}

/** First level that is unlocked and not yet completed: where "Continue campaign" goes. */
export function nextLevel(progress: ProgressState): LevelDef | undefined {
  return allLevels().find((l) => isUnlocked(l, progress) && starsFor(progress, l.id) === 0);
}

export function earnedBadges(progress: ProgressState): string[] {
  const out: string[] = [];
  for (const w of WORLDS) {
    const levels = w.badge.rule === 'drills3Star' ? w.levels.filter((l) => l.type === 'drill') : w.levels;
    if (levels.length && levels.every((l) => starsFor(progress, l.id) === 3)) out.push(w.badge.id);
  }
  return out;
}

export function badgeById(id: string) {
  return WORLDS.find((w) => w.badge.id === id)?.badge;
}
