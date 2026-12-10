import { z } from "zod";
import { EMPTY_ACHIEVEMENTS, type AchievementData } from "../game/achievements/types";
import { notifyLocalChange } from "./change-events";
import { StorageError, toStorageError } from "./errors";

/**
 * Achievements are tiny and read on every screen, so they live in localStorage (see CLAUDE.md
 * storage strategy). Only unlock times and a few running totals are saved; what each achievement
 * means lives in the code.
 *
 * Versions:
 * - 1: `{ unlocked: { id: isoTime }, counters: { name: number } }`.
 */
const STORAGE_KEY = "carshift.achievements";
const CURRENT_VERSION = 1;

/** An ISO-8601 date string that really parses to a date. */
const isoString = z
  .string()
  .max(40)
  .refine((value) => !Number.isNaN(Date.parse(value)), "not a date");

/** Shape of the data itself, shared with the cloud save so both sides accept the same thing. */
export const achievementDataSchema = z.object({
  // Ids from a newer app version are kept (never dropped), so an older tab cannot erase them.
  unlocked: z.record(z.string().max(60), isoString).refine((record) => Object.keys(record).length <= 500),
  counters: z
    .record(z.string().max(40), z.number().int().min(0).max(1_000_000))
    .refine((record) => Object.keys(record).length <= 100),
});

const fileSchema = achievementDataSchema.extend({ schemaVersion: z.literal(CURRENT_VERSION) });

/** Storage contract for achievements (replaceable later). */
export interface AchievementRepository {
  /** Reads the saved record, or an empty one when nothing valid is saved. */
  load(): AchievementData;
  /**
   * Saves the record and announces the change so cloud sync uploads it.
   *
   * @throws StorageError when storage is unavailable or full.
   */
  save(data: AchievementData): void;
  /** Replaces the record without announcing it (used when cloud data is applied). */
  replaceAll(data: AchievementData): void;
  /** Whether anything is saved at all. */
  isEmpty(): boolean;
}

/**
 * Writes the record.
 *
 * @param data - What to persist.
 * @throws StorageError when storage is unavailable or full.
 */
function write(data: AchievementData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: CURRENT_VERSION, ...data }));
  } catch (error) {
    const converted = toStorageError(error);
    throw converted instanceof StorageError ? converted : new StorageError("unknown", "Write failed.");
  }
}

/** localStorage-backed achievement repository. */
export const achievementRepository: AchievementRepository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return EMPTY_ACHIEVEMENTS;
      const parsed = fileSchema.safeParse(JSON.parse(raw));
      // Corrupt or blocked storage means "nothing earned yet"; derived badges come back on the next check.
      return parsed.success ? { unlocked: parsed.data.unlocked, counters: parsed.data.counters } : EMPTY_ACHIEVEMENTS;
    } catch {
      return EMPTY_ACHIEVEMENTS;
    }
  },

  save(data) {
    write(data);
    notifyLocalChange({ area: "achievements" });
  },

  replaceAll(data) {
    write(data);
  },

  isEmpty() {
    const data = this.load();
    return Object.keys(data.unlocked).length === 0 && Object.keys(data.counters).length === 0;
  },
};
