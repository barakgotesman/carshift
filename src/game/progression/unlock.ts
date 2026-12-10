/**
 * Ordered progression (owner decision 2026-12-10): a bundled level opens only after the one before
 * it has been cleared. The rule is derived from saved progress, so nothing extra is stored and the
 * cloud merge (which keeps every cleared level) keeps the unlocked set correct on every device.
 *
 * A level that is already cleared always stays open, even when it sits past the first gap (for
 * example progress saved before this rule existed), so nobody loses access to what they finished.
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
 * @returns True for every level up to and including the first uncleared one, and for any cleared
 *   level; false for the rest, and for an id that is not in the list.
 */
export function isLevelUnlocked(
  levels: readonly { id: string }[],
  completed: ReadonlySet<string>,
  levelId: string,
): boolean {
  const index = levels.findIndex((level) => level.id === levelId);
  if (index === -1) return false;
  return completed.has(levelId) || index <= frontierIndex(levels, completed);
}
