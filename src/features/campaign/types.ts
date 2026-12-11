/** Campaign data model (spec §7.6). Levels are pure data run by the shared LevelRunner. */
import type { QuizQuestion } from '../lessons/types';
import type { DecisionLog } from '../trainer/types';
import type { RuleConfig } from '../../games/blackjack/rules';
import type { Stars } from '../../store/appStore';

export type WorldId = 'basics' | 'baccarat' | 'blackjack' | 'poker' | 'roulette' | 'craps' | 'casino-night';
export type CampaignGame =
  'basics' | 'baccarat' | 'blackjack' | 'poker' | 'roulette' | 'craps' | 'casino-night';

/** Fixed cards for lesson levels: each hand is a label plus card codes, e.g. "Kh 7s". */
export interface ScriptedHand {
  hands: { label: string; cards: string; hideFirst?: boolean }[];
}

export interface SpotFilter {
  /** Drill pool id, e.g. "baccarat-banker". */
  pool: string;
  /** Pool-specific filter, e.g. "soft". */
  filter?: string;
  /** Restrict to these spot ids. */
  ids?: string[];
}

/** Things that happen at a table during scenario and boss levels. `at` is the round index (0-based). */
export type TableEvent =
  | { at: number; kind: 'advice'; speaker: string; text: string }
  | { at: number; kind: 'sideBetOffer'; text: string }
  | { at: number; kind: 'dealer'; text: string };

/** Steps for lesson, scenario and step-based boss levels. */
export type LevelStep =
  | { kind: 'say'; text: string; demo?: string; hand?: number }
  | { kind: 'question'; q: QuizQuestion; hand?: number; spot?: string; evLoss?: number }
  | {
      kind: 'choice';
      spot: string;
      prompt: string;
      hand?: number;
      /** Mark the right answer with `best`; otherwise the lowest evLoss wins. */
      options: { label: string; consequence: string; evLoss: number; best?: boolean }[];
    }
  /** Deal `rounds` rounds of the level's game from a shoe seeded by setup.seed, narrating each one. */
  | { kind: 'deal'; rounds: number; text?: string };

export type Condition =
  | { kind: 'accuracyAtLeast'; value: number }
  | { kind: 'mistakeCostAtMost'; value: number }
  | { kind: 'noHints' }
  | { kind: 'allWithinTimer' }
  | { kind: 'respectedLossLimit' }
  | { kind: 'choseCorrect' }
  | { kind: 'roundsCompleted'; value: number }
  /** Played all planned rounds, or walked away at the loss limit. */
  | { kind: 'sessionFinished' };

/** All conditions must hold. */
export type Objective = Condition[];

/**
 * Campaign tiers. Every level from before the expansion is Beginner (`tier` left out). In a world,
 * each tier is a contiguous run of levels that ends with its boss (the tier's checkpoint).
 */
export type Tier = 'beginner' | 'intermediate' | 'advanced';

export interface LevelDef {
  id: string;
  world: WorldId;
  title: string;
  type: 'lesson' | 'drill' | 'scenario' | 'boss';
  /** Missing means 'beginner'. */
  tier?: Tier;
  coach: { intro: string[]; onMistake?: string; outro: string[] };
  setup: {
    game: CampaignGame;
    rules?: Partial<RuleConfig>;
    seed?: number;
    scriptedHands?: ScriptedHand[];
    spotFilter?: SpotFilter;
    rounds?: number;
    timerSec?: number;
    bankroll?: { start: number; lossLimit?: number };
    overlay?: boolean;
    events?: TableEvent[];
    /** Extension: lesson/scenario script (questions, choices, demos, scripted deals). */
    steps?: LevelStep[];
    /** Extension: game-specific options for boss tables (table minimum, side bets…). */
    table?: { minBet?: number; maxBet?: number; sideBets?: boolean; decks?: number; [k: string]: unknown };
  };
  objectives: { complete: Objective; accuracy: Objective; bonus: Objective };
  unlock: {
    requires: string[];
    minWorldStars?: number;
    /** Stars needed in this level's own tier of its world (for tier checkpoint bosses). */
    minTierStars?: number;
  };
  /** Short description of the stars, shown before playing. */
  starText?: [string, string, string];
}

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
}

export interface WorldDef {
  id: WorldId;
  title: string;
  subtitle: string;
  /** Drill keys whose spaced-repetition weights feed the "Weak spot" button, with the pool to draw from. */
  weakSpot?: { pool: string; drillKey: string };
  /** The world badge. Its rule counts Beginner levels only, so new tiers never change what it means. */
  badge: BadgeDef & { rule: 'all3Star' | 'drills3Star' };
  /** One badge per added tier, earned by clearing (★ or better) every level of that tier. */
  tierBadges?: Partial<Record<Exclude<Tier, 'beginner'>, BadgeDef>>;
  levels: LevelDef[];
}

/**
 * What the app shell needs about a level (Home, the header's rank, unlocks, badges): everything but
 * the content. Generated into levels/meta.generated.json, so level text loads with the campaign pages.
 */
export type LevelMeta = Pick<LevelDef, 'id' | 'world' | 'title' | 'type' | 'tier' | 'unlock'>;
export type WorldMeta = Omit<WorldDef, 'levels'> & { levels: LevelMeta[] };

/** Everything grading needs, collected while a level is played. */
export interface SessionLog {
  levelId: string;
  decisions: DecisionLog[];
  hintsUsed: number;
  roundsCompleted: number;
  roundsPlanned?: number;
  timerSec?: number;
  chips?: { start: number; end: number; expected: number };
  lossLimitHit?: boolean;
  walkedAway?: boolean;
}

export interface GradeResult {
  stars: Stars;
  accuracy: number;
  mistakeCost: number;
  checks: { complete: boolean; accuracy: boolean; bonus: boolean };
  cappedByHints: boolean;
}
