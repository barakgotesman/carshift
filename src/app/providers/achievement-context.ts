import { createContext } from "react";
import type { AchievementData, AchievementEvent } from "../../game/achievements";

/** A message waiting to be shown as a toast. */
export interface AchievementNotice {
  /** Changes with every notice so the toast shows again. */
  id: number;
  /** Achievements unlocked, in catalog order. */
  ids: string[];
  /** Earned from past play when the player first opened this version (shown as one summary). */
  retroactive: boolean;
}

/** Achievements state and actions shared by the achievements page, the game screen and the toast. */
export interface AchievementValue {
  /** What is saved: unlock times and running totals. */
  data: AchievementData;
  /** The newest notice, or `undefined` before anything unlocked. */
  notice?: AchievementNotice;
  /**
   * Tells the achievements something happened and checks for new unlocks.
   *
   * @param event - What happened.
   * @param options - `toast: false` when the caller shows the result itself (the completion dialog).
   * @returns Ids unlocked by this event.
   */
  report: (event: AchievementEvent, options?: { toast?: boolean }) => string[];
  /** Hides the current notice. */
  dismissNotice: () => void;
  /** Saved maps by origin, as last counted (used for progress bars). */
  maps: { created: number; imported: number };
}

export const AchievementContext = createContext<AchievementValue | null>(null);
