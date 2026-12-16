import { z } from "zod";
import { MAX_HINTS, type HintStock } from "../../game/hints/hint-stock";
import { validateLevel, type LevelDefinition } from "../../game/engine";
import type { AchievementData } from "../../game/achievements/types";
import { achievementDataSchema } from "../../storage/achievement-repository";
import { validateSettings, type Settings } from "../../storage/settings-repository";

/** Largest level text accepted from the cloud (a 6x6 map is well under 4 KB). */
export const MAX_LEVEL_JSON_CHARS = 64 * 1024;

/** What we remember about one completed level (the progress record without its id). */
export interface ProgressEntry {
  /** Fewest moves ever used to finish it. */
  bestMoves: number;
  /** ISO-8601 time of the first completion. */
  completedAt: string;
  /** How many times it has been completed. */
  completions: number;
  /** Fastest finishing time in milliseconds, when it was ever timed. */
  bestTimeMs?: number;
  /** The gold medal: exact shortest solution with no hint, undo or restart. Once set, kept. */
  gold?: true;
}

/** One saved map plus where it came from. */
export interface MapRecord {
  source: "created" | "imported";
  /** ISO-8601 time of the last save. Decides which copy wins when both sides have the map. */
  savedAt: string;
  level: LevelDefinition;
}

/**
 * Everything cloud save keeps for one player. The same shape describes this device's data
 * and the cloud copy, so merging is a symmetrical operation on two values of this type.
 */
export interface SaveData {
  /** Completed levels keyed by level id. */
  progress: Record<string, ProgressEntry>;
  /** The level opened most recently, with when. */
  lastPlayed?: { levelId: string; at: string };
  /** Settings and when they last changed. Absent when the player never changed them. */
  settings?: { value: Settings; updatedAt: string };
  /** Hint allowance and when it last changed. Absent when the player never used a hint. */
  hints?: { stock: HintStock; updatedAt: string };
  /** Unlocked achievements and running totals. Absent when the player never earned one. */
  achievements?: AchievementData;
  /** Saved maps keyed by level id. */
  maps: Record<string, MapRecord>;
  /** Deletion records: map id to the time it was deleted, so a deleted map does not come back. */
  deletedMaps: Record<string, string>;
}

/** An empty save: what a brand-new device holds. */
export const EMPTY_SAVE: SaveData = { progress: {}, maps: {}, deletedMaps: {} };

/** Time used when an old value has no timestamp: older than anything real. */
export const EPOCH_ISO = "1970-01-01T00:00:00.000Z";

/** An ISO-8601 date string that really parses to a date. */
const isoString = z
  .string()
  .max(40)
  .refine((value) => !Number.isNaN(Date.parse(value)), "not a date");

const progressEntrySchema = z.object({
  bestMoves: z.number().int().min(0).max(100_000),
  completedAt: isoString,
  completions: z.number().int().min(1).max(1_000_000),
  // Capped at 24 hours: anything larger is corrupt data, not a real run.
  bestTimeMs: z.number().int().min(0).max(86_400_000).optional(),
  gold: z.literal(true).optional(),
});

/** Shape of the small `users/{uid}/sync/state` document. */
const cloudStateSchema = z.object({
  schemaVersion: z.literal(1),
  progress: z.record(z.string().max(80), progressEntrySchema).refine((r) => Object.keys(r).length <= 20_000),
  lastPlayed: z.object({ levelId: z.string().max(80), at: isoString }).optional(),
  settings: z.object({ value: z.unknown(), updatedAt: isoString }).optional(),
  hints: z
    .object({
      count: z.number().int().min(0).max(MAX_HINTS),
      // z.number() already rejects NaN and Infinity.
      anchorMs: z.number().min(0),
      updatedAt: isoString,
    })
    .optional(),
  deletedMaps: z.record(z.string().max(200), isoString).refine((r) => Object.keys(r).length <= 5_000),
  // Optional and added later: older documents have none, and a damaged one is dropped (badges come
  // back from the next check) rather than failing the whole save.
  achievements: achievementDataSchema.optional().catch(undefined),
});

/** Shape of one `users/{uid}/maps/{id}` document. */
const cloudMapSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.enum(["created", "imported"]),
  savedAt: isoString,
  levelJson: z.string().max(MAX_LEVEL_JSON_CHARS),
});

/**
 * Reads the cloud `state` document. Everything in it is untrusted, so it is checked field
 * by field; an invalid optional part is dropped rather than failing the whole document.
 *
 * @param raw - The document data as returned by the cloud.
 * @returns The save data without maps, or `undefined` when the document is unusable.
 */
export function parseCloudState(raw: unknown): Omit<SaveData, "maps"> | undefined {
  const parsed = cloudStateSchema.safeParse(raw);
  if (!parsed.success) return undefined;
  const { progress, lastPlayed, settings, hints, deletedMaps, achievements } = parsed.data;
  const checkedSettings = settings ? validateSettings(settings.value) : undefined;
  return {
    progress,
    deletedMaps,
    ...(lastPlayed ? { lastPlayed } : {}),
    ...(settings && checkedSettings ? { settings: { value: checkedSettings, updatedAt: settings.updatedAt } } : {}),
    ...(hints ? { hints: { stock: { count: hints.count, anchorMs: hints.anchorMs }, updatedAt: hints.updatedAt } } : {}),
    ...(achievements ? { achievements } : {}),
  };
}

/**
 * Turns a save into the plain object stored in the cloud `state` document.
 *
 * @param save - The save to store (maps are stored separately).
 * @returns A plain, JSON-safe object.
 */
export function toCloudState(save: SaveData): Record<string, unknown> {
  return {
    schemaVersion: 1,
    progress: save.progress,
    deletedMaps: save.deletedMaps,
    ...(save.lastPlayed ? { lastPlayed: save.lastPlayed } : {}),
    ...(save.settings ? { settings: save.settings } : {}),
    ...(save.hints
      ? { hints: { count: save.hints.stock.count, anchorMs: save.hints.stock.anchorMs, updatedAt: save.hints.updatedAt } }
      : {}),
    ...(save.achievements ? { achievements: save.achievements } : {}),
  };
}

/**
 * Reads one cloud map document, including the full level validation used for imported files.
 *
 * @param raw - The document data as returned by the cloud.
 * @returns The map, or `undefined` when it is malformed or not a valid level.
 */
export function parseCloudMap(raw: unknown): MapRecord | undefined {
  const parsed = cloudMapSchema.safeParse(raw);
  if (!parsed.success) return undefined;
  let json: unknown;
  try {
    json = JSON.parse(parsed.data.levelJson);
  } catch {
    return undefined;
  }
  const checked = validateLevel(json);
  if (!checked.valid) return undefined;
  return { source: parsed.data.source, savedAt: parsed.data.savedAt, level: checked.level };
}

/**
 * Turns a map into the plain object stored in a cloud map document. The level is stored as
 * JSON text so nothing inside it can be misread as a Firestore field type.
 *
 * @param map - The map to store.
 * @returns A plain, JSON-safe object.
 */
export function toCloudMap(map: MapRecord): Record<string, unknown> {
  return { schemaVersion: 1, source: map.source, savedAt: map.savedAt, levelJson: JSON.stringify(map.level) };
}

/**
 * Makes a level id safe to use as a Firestore document id. Imported ids are untrusted and
 * could contain `/`, which Firestore does not allow in an id.
 *
 * @param levelId - A level id.
 * @returns The id encoded for use as a document id.
 */
export function mapDocId(levelId: string): string {
  return encodeURIComponent(levelId).replaceAll(".", "%2E");
}
