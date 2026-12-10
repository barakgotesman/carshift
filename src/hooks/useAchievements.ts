import { useContext } from "react";
import { AchievementContext, type AchievementValue } from "../app/providers/achievement-context";

/**
 * Reads the player's achievements and the action that reports something that happened.
 *
 * @returns The achievements value.
 * @throws Error when used outside the achievement provider.
 */
export function useAchievements(): AchievementValue {
  const ctx = useContext(AchievementContext);
  if (!ctx) throw new Error("useAchievements must be used inside <AchievementProvider>");
  return ctx;
}
