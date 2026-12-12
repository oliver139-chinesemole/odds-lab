/**
 * Unlock, star, tier and badge rules over the levels' metadata (ids, titles, types, tiers, unlocks).
 * This is all the app shell needs (Home, the header's rank), so the level content itself loads only
 * with the campaign pages (./index). The metadata is generated from the world files:
 * `npm run gen:levels` (a unit test fails when it is stale).
 */
import type { ProgressState } from '../../../store/appStore';
import type { BadgeDef, LevelMeta, Tier, WorldId, WorldMeta } from '../types';
import meta from './meta.generated.json';

export const WORLD_META = meta as WorldMeta[];

export const getWorldMeta = (id: string): WorldMeta | undefined => WORLD_META.find((w) => w.id === id);

export function getLevelMeta(id: string): LevelMeta | undefined {
  for (const w of WORLD_META) {
    const l = w.levels.find((x) => x.id === id);
    if (l) return l;
  }
  return undefined;
}

export function starsFor(progress: ProgressState, levelId: string): number {
  return progress.campaign.levels[levelId]?.stars ?? 0;
}

export function worldStars(progress: ProgressState, world: WorldId | WorldMeta): number {
  const w = typeof world === 'string' ? getWorldMeta(world) : world;
  return w ? w.levels.reduce((s, l) => s + starsFor(progress, l.id), 0) : 0;
}

export const TIERS: readonly Tier[] = ['beginner', 'intermediate', 'advanced'];
export const TIER_NAMES: Record<Tier, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};
export const tierOf = (level: LevelMeta): Tier => level.tier ?? 'beginner';
export const tierLevels = <L extends LevelMeta>(world: { levels: L[] }, tier: Tier): L[] =>
  world.levels.filter((l) => tierOf(l) === tier);

/** Stars earned in one tier of a world (what a tier checkpoint's `minTierStars` counts). */
export function tierStars(progress: ProgressState, world: WorldId | WorldMeta, tier: Tier): number {
  const w = typeof world === 'string' ? getWorldMeta(world) : world;
  return w ? tierLevels(w, tier).reduce((s, l) => s + starsFor(progress, l.id), 0) : 0;
}

/** Position of a level in its world, or -1 (by id, so full levels and metadata agree). */
const indexInWorld = (level: LevelMeta) =>
  getWorldMeta(level.world)?.levels.findIndex((l) => l.id === level.id) ?? -1;

/** Opened by the placement check: at or before the world's suggested start, and not a boss. */
export function openedByPlacement(level: LevelMeta, progress: ProgressState): boolean {
  const to = progress.campaign.openedTo?.[level.world];
  const target = to ? getLevelMeta(to) : undefined;
  return (
    !!target &&
    target.world === level.world &&
    level.type !== 'boss' &&
    indexInWorld(level) <= indexInWorld(target)
  );
}

/** Before the suggested start in a world the placement check opened (so "Continue" skips it). */
function skippedByPlacement(level: LevelMeta, progress: ProgressState): boolean {
  const to = progress.campaign.openedTo?.[level.world];
  const target = to ? getLevelMeta(to) : undefined;
  return !!target && target.world === level.world && indexInWorld(level) < indexInWorld(target);
}

export function isUnlocked(level: LevelMeta, progress: ProgressState): boolean {
  if (
    !openedByPlacement(level, progress) &&
    !level.unlock.requires.every((id) => starsFor(progress, id) >= 1)
  )
    return false;
  if (
    level.unlock.minWorldStars !== undefined &&
    worldStars(progress, level.world) < level.unlock.minWorldStars
  )
    return false;
  if (
    level.unlock.minTierStars !== undefined &&
    tierStars(progress, level.world, tierOf(level)) < level.unlock.minTierStars
  )
    return false;
  return true;
}

/** Why a level is locked, in plain language (or null if it isn't). */
export function lockReason(level: LevelMeta, progress: ProgressState): string | null {
  const missing = openedByPlacement(level, progress)
    ? []
    : level.unlock.requires.filter((id) => starsFor(progress, id) < 1);
  if (missing.length)
    return `Finish ${missing.map((id) => `“${getLevelMeta(id)?.title ?? id}”`).join(' and ')} first.`;
  if (level.unlock.minWorldStars !== undefined) {
    const have = worldStars(progress, level.world);
    if (have < level.unlock.minWorldStars)
      return `Needs ${level.unlock.minWorldStars} stars in this world (you have ${have}).`;
  }
  if (level.unlock.minTierStars !== undefined) {
    const tier = tierOf(level);
    const have = tierStars(progress, level.world, tier);
    if (have < level.unlock.minTierStars)
      return `Needs ${level.unlock.minTierStars} stars in this world’s ${TIER_NAMES[tier]} levels (you have ${have}).`;
  }
  return null;
}

/**
 * Where "Continue campaign" goes: the first unlocked, unplayed level, tier by tier. Every world's
 * Beginner levels (and Casino Night) come before any Intermediate level, so a beginner meets every
 * game before the deeper material. With Beginner levels only, this is plain world order.
 */
export function nextLevel(progress: ProgressState): LevelMeta | undefined {
  const open = WORLD_META.flatMap((w) => w.levels).filter(
    (l) => isUnlocked(l, progress) && starsFor(progress, l.id) === 0 && !skippedByPlacement(l, progress),
  );
  for (const tier of TIERS) {
    const l = open.find((x) => tierOf(x) === tier);
    if (l) return l;
  }
  return undefined;
}

export function earnedBadges(progress: ProgressState): string[] {
  const out: string[] = [];
  for (const w of WORLD_META) {
    // The world badge keeps its pre-expansion meaning: it counts Beginner levels only.
    const beginner = tierLevels(w, 'beginner');
    const levels = w.badge.rule === 'drills3Star' ? beginner.filter((l) => l.type === 'drill') : beginner;
    if (levels.length && levels.every((l) => starsFor(progress, l.id) === 3)) out.push(w.badge.id);
    for (const [tier, badge] of Object.entries(w.tierBadges ?? {}) as [Tier, BadgeDef][]) {
      const ls = tierLevels(w, tier);
      if (ls.length && ls.every((l) => starsFor(progress, l.id) >= 1)) out.push(badge.id);
    }
  }
  return out;
}

/** Every badge a world offers: the world badge, then its tier badges in tier order. */
export const worldBadges = (w: WorldMeta): BadgeDef[] => [
  w.badge,
  ...TIERS.flatMap((t) => (t === 'beginner' ? [] : (w.tierBadges?.[t] ?? []))),
];

export function badgeById(id: string): BadgeDef | undefined {
  for (const w of WORLD_META) {
    const b = worldBadges(w).find((x) => x.id === id);
    if (b) return b;
  }
  return undefined;
}
