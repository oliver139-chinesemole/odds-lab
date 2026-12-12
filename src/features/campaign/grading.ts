/**
 * Stars come from the decision log only, never from chips won or lost: in the short run luck
 * decides chip results, so rewarding them would reward luck.
 *
 * ★ also needs at least half the graded decisions right (PASS_ACCURACY, approved by Oliver on
 * 2026-12-11), so a run of wrong answers can't clear a level. A level with no graded decisions
 * counts as 100% accurate, so "watch and read" levels are never blocked by it.
 */
import type { Stars } from '../../store/appStore';
import { isDecisionCorrect } from '../trainer/types';
import type { Condition, GradeResult, LevelDef, Objective, SessionLog } from './types';

export function accuracyOf(log: SessionLog): number {
  if (log.decisions.length === 0) return 1;
  return log.decisions.filter(isDecisionCorrect).length / log.decisions.length;
}

/** The accuracy floor for ★ (and so for unlocking the next level). */
export const PASS_ACCURACY = 0.5;

/** True when the run clears the ★ accuracy floor. */
export const passesFloor = (log: SessionLog): boolean => accuracyOf(log) >= PASS_ACCURACY - 1e-9;

export function mistakeCostOf(log: SessionLog): number {
  return log.decisions.reduce((s, d) => s + d.evLoss, 0);
}

export function checkCondition(c: Condition, log: SessionLog): boolean {
  switch (c.kind) {
    case 'accuracyAtLeast':
      return accuracyOf(log) >= c.value - 1e-9;
    case 'mistakeCostAtMost':
      return mistakeCostOf(log) <= c.value + 1e-9;
    case 'noHints':
      return log.hintsUsed === 0;
    case 'allWithinTimer':
      return !log.timerSec || log.decisions.every((d) => d.timeMs <= log.timerSec! * 1000);
    case 'respectedLossLimit':
      return !log.lossLimitHit || !!log.walkedAway;
    case 'choseCorrect':
      return log.decisions.length > 0 && log.decisions.every(isDecisionCorrect);
    case 'roundsCompleted':
      return log.roundsCompleted >= c.value;
    case 'sessionFinished':
      return (
        (log.roundsPlanned !== undefined && log.roundsCompleted >= log.roundsPlanned) ||
        (!!log.lossLimitHit && !!log.walkedAway)
      );
  }
}

export const checkObjective = (o: Objective, log: SessionLog): boolean =>
  o.every((c) => checkCondition(c, log));

export function gradeSession(level: LevelDef, log: SessionLog): GradeResult {
  const complete = checkObjective(level.objectives.complete, log) && passesFloor(log);
  const accuracy = complete && checkObjective(level.objectives.accuracy, log);
  const bonus = accuracy && checkObjective(level.objectives.bonus, log);
  let stars: Stars = bonus ? 3 : accuracy ? 2 : complete ? 1 : 0;
  const cappedByHints = log.hintsUsed > 0 && stars === 3;
  if (log.hintsUsed > 0 && stars > 2) stars = 2;
  return {
    stars,
    accuracy: accuracyOf(log),
    mistakeCost: mistakeCostOf(log),
    checks: { complete, accuracy, bonus },
    cappedByHints,
  };
}

/** Plain-language description of a condition (for the level intro and results). */
export function describeCondition(c: Condition): string {
  switch (c.kind) {
    case 'accuracyAtLeast':
      return `Decision accuracy ≥ ${Math.round(c.value * 100)}%`;
    case 'mistakeCostAtMost':
      return `Mistake cost ≤ ${c.value} units`;
    case 'noHints':
      return 'No hints used';
    case 'allWithinTimer':
      return 'Every decision within the dealer timer';
    case 'respectedLossLimit':
      return 'Stop when you hit your loss limit';
    case 'choseCorrect':
      return 'Make the right call every time';
    case 'roundsCompleted':
      return `Complete ${c.value} rounds`;
    case 'sessionFinished':
      return 'Finish the session (or walk away at your loss limit)';
  }
}

export const describeObjective = (o: Objective): string =>
  o.length ? o.map(describeCondition).join(' · ') : 'Finish the level';

/** The ★ requirement in words: the level's own completion objective plus the accuracy floor. */
export function oneStarText(level: LevelDef): string {
  const base = level.starText?.[0] ?? describeObjective(level.objectives.complete);
  return `${base} with at least ${Math.round(PASS_ACCURACY * 100)}% of decisions right`;
}
