import type { Difficulty, LevelDefinition } from "../game/engine";
import { CHALLENGE_LEVELS } from "./built-in-levels/challenge";
import { EASY_LEVELS } from "./built-in-levels/easy";
import { EXPERT_LEVELS } from "./built-in-levels/expert";
import { HARD_LEVELS } from "./built-in-levels/hard";
import { MEDIUM_LEVELS } from "./built-in-levels/medium";
import { STARTER_LEVELS } from "./built-in-levels/starter";

/** Difficulty bands in the order the player meets them. */
export const DIFFICULTY_ORDER: readonly Difficulty[] = [
  "starter",
  "easy",
  "medium",
  "hard",
  "expert",
  "challenge",
];

/**
 * Every bundled level in play order (easiest first). Read-only app content:
 * each one is checked by the test-suite for validity and a replayable solution.
 */
export const BUILT_IN_LEVELS: readonly LevelDefinition[] = [
  ...STARTER_LEVELS,
  ...EASY_LEVELS,
  ...MEDIUM_LEVELS,
  ...HARD_LEVELS,
  ...EXPERT_LEVELS,
  ...CHALLENGE_LEVELS,
];

/**
 * Finds a bundled level by id.
 *
 * @param id - Level id.
 * @returns The level, or `undefined` if no bundled level has that id.
 */
export function getLevelById(id: string): LevelDefinition | undefined {
  return BUILT_IN_LEVELS.find((level) => level.id === id);
}

/**
 * Gets a level's 1-based position in the overall play order.
 *
 * @param id - Level id.
 * @returns The level number (0 if the id is unknown).
 */
export function getLevelNumber(id: string): number {
  return BUILT_IN_LEVELS.findIndex((level) => level.id === id) + 1;
}

/**
 * Finds the level that follows a given one.
 *
 * @param id - Id of the current level.
 * @returns The next level, or `undefined` after the last one.
 */
export function getNextLevel(id: string): LevelDefinition | undefined {
  const index = BUILT_IN_LEVELS.findIndex((level) => level.id === id);
  return index >= 0 ? BUILT_IN_LEVELS[index + 1] : undefined;
}

/**
 * Groups bundled levels by difficulty band, skipping empty bands.
 *
 * @returns Bands in play order, each with its levels.
 */
export function getLevelsByDifficulty(): { difficulty: Difficulty; levels: LevelDefinition[] }[] {
  return DIFFICULTY_ORDER.map((difficulty) => ({
    difficulty,
    levels: BUILT_IN_LEVELS.filter((level) => level.difficulty === difficulty),
  })).filter((group) => group.levels.length > 0);
}

/**
 * Chooses the level the "Continue" button opens: the last opened level if it
 * is not finished yet, otherwise the first unfinished level, otherwise the
 * last opened (or first) level so the button always has a target.
 *
 * @param completedIds - Ids of levels the player has finished.
 * @param lastPlayedId - Id of the most recently opened level, if any.
 * @returns The level to open, or `undefined` if there are no levels.
 */
export function getContinueLevel(
  completedIds: ReadonlySet<string>,
  lastPlayedId: string | undefined,
): LevelDefinition | undefined {
  const last = lastPlayedId ? getLevelById(lastPlayedId) : undefined;
  if (last && !completedIds.has(last.id)) return last;
  return BUILT_IN_LEVELS.find((level) => !completedIds.has(level.id)) ?? last ?? BUILT_IN_LEVELS[0];
}
