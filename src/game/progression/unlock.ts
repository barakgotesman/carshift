/**
 * Level access. Owner decision 2026-12-10 made bundled levels open one after another; owner decision
 * 2026-12-19 reversed it: every level is open from the start and can be played in any order (new waves
 * of levels sit inside each difficulty, so forcing order sent players back to Easy). `frontierIndex`
 * stays as "the first level not cleared yet" for the admin page and the level list's "up to" number.
 */

/**
 * Finds the first level that has not been cleared yet: the one the player is "up to".
 *
 * @param levels - Levels in play order.
 * @param completed - Ids of cleared levels.
 * @returns Its index, or `levels.length` when every level is cleared.
 */
export function frontierIndex(levels: readonly { id: string }[], completed: ReadonlySet<string>): number {
  const index = levels.findIndex((level) => !completed.has(level.id));
  return index === -1 ? levels.length : index;
}

/**
 * Whether a level can be played.
 *
 * @param levels - Levels in play order.
 * @param completed - Ids of cleared levels.
 * @param levelId - The level to check.
 * @returns True for every level in the list (owner decision 2026-12-19: all levels are open, in any
 *   order); false only for an id that is not in the list.
 */
export function isLevelUnlocked(
  levels: readonly { id: string }[],
  _completed: ReadonlySet<string>,
  levelId: string,
): boolean {
  return levels.some((level) => level.id === levelId);
}
