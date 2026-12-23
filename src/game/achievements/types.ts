import type { Difficulty } from "../engine";

/**
 * What the game remembers about achievements. Unlocks are stored (not only recomputed), so a badge
 * is never taken back when progress later shrinks; counters hold the few things that cannot be
 * derived from level progress.
 */
export interface AchievementData {
  /** Unlocked achievements: id to the ISO-8601 time of the unlock. */
  unlocked: Record<string, string>;
  /** Named running totals (for example first clears without a hint). Only ever grow. */
  counters: Record<string, number>;
}

/** An empty record: what a brand-new player has. */
export const EMPTY_ACHIEVEMENTS: AchievementData = { unlocked: {}, counters: {} };

/** Things that happen while playing and can unlock an achievement on the spot. */
export type AchievementEvent =
  | {
      /** A level was just cleared. */
      type: "run";
      levelId: string;
      /** True for a user-made or imported map (not a bundled level). */
      custom: boolean;
      moves: number;
      timeMs: number;
      /** Shortest solution, when known (the bundled optimum is used first). */
      optimal?: number;
      /** Undo presses and shown hints since the attempt began (a restart starts a new attempt). */
      undos: number;
      hints: number;
      /** Times this level was restarted during this visit. */
      restarts: number;
      /** The attempt was resumed from a saved half-played level, so its assists are not fully known. */
      resumed: boolean;
      /** The level had never been cleared before this run. */
      firstClear: boolean;
      /** The run earned the gold medal (shortest solution, no hint, undo or restart). */
      gold?: boolean;
      /** When the run finished (local time decides the time-of-day badges). */
      at: Date;
    }
  | { type: "map-shared" }
  | { type: "friend-hints"; count: number }
  /** The gentle daily goal was reached (reported once per day at most). */
  | { type: "daily-goal" }
  /** This week's challenge was cleared (reported once per week at most). */
  | { type: "weekly-challenge"; perfect: boolean }
  | { type: "language-changed" };

/** What the evaluator may look at. All of it is plain data, so the rules are easy to test. */
export interface AchievementContext {
  /** Every bundled level with its band. */
  levels: readonly { id: string; difficulty: Difficulty }[];
  /** Shortest solution length of each bundled level. */
  optimals: Readonly<Record<string, number>>;
  /** The player's records per level id. */
  progress: Readonly<Record<string, { bestMoves: number; completions: number; gold?: boolean }>>;
  /** Saved maps by where they came from. */
  maps: { created: number; imported: number };
  signedIn: boolean;
  /** The thing that just happened, if this evaluation was caused by one. */
  event?: AchievementEvent;
}

/** Groups on the achievements page, in display order. */
export const ACHIEVEMENT_CATEGORIES = [
  "journey",
  "bands",
  "stars",
  "style",
  "speed",
  "feats",
  "clock",
  "creator",
  "social",
] as const;

/** One group of achievements. */
export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];
