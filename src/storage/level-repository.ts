import { z } from "zod";
import { validateLevel, type LevelDefinition } from "../game/engine";
import { notifyLocalChange } from "./change-events";
import { withStore } from "./indexed-db";
import { runMigrations } from "./migrations";

/** Where a stored level came from. */
export type LevelSource = "created" | "imported";

/** One stored level plus bookkeeping. The level itself is kept under `level`. */
export interface StoredLevel {
  /** Mirrors `level.id`; it is the IndexedDB key. */
  id: string;
  schemaVersion: 1;
  source: LevelSource;
  /** ISO-8601 time of the last save. */
  savedAt: string;
  level: LevelDefinition;
}

/** Storage contract for user-created and imported levels (replaceable later). */
export interface LevelRepository {
  /** Lists every valid stored level, newest first. Corrupt records are skipped. */
  list(): Promise<LevelDefinition[]>;
  /** Gets one level, or `undefined` if missing or corrupt. */
  getById(id: string): Promise<LevelDefinition | undefined>;
  /**
   * Inserts or replaces a level. Callers decide whether replacing is allowed.
   * `savedAt` is only for applying cloud data, which must keep the original save time.
   */
  save(level: LevelDefinition, source?: LevelSource, savedAt?: string): Promise<void>;
  /** Lists every valid stored record with its source and save time (used by cloud sync). */
  listRecords(): Promise<StoredLevel[]>;
  /** Deletes a level (no error if it does not exist). */
  delete(id: string): Promise<void>;
}

const recordSchema = z.object({
  id: z.string(),
  schemaVersion: z.literal(1),
  source: z.enum(["created", "imported"]),
  savedAt: z.string(),
  level: z.unknown(),
});

/**
 * Validates and migrates one raw IndexedDB record. Persisted data is
 * untrusted: the level inside goes through the full engine validation.
 *
 * @param raw - Value read from the store.
 * @returns The record, or `undefined` if it is malformed or from a newer version.
 */
function readRecord(raw: unknown): StoredLevel | undefined {
  const migrated = runMigrations(raw, 1, {});
  const parsed = recordSchema.safeParse(migrated);
  if (!parsed.success) return undefined;
  const result = validateLevel(parsed.data.level);
  if (!result.valid) return undefined;
  return { ...parsed.data, level: result.level };
}

/** IndexedDB-backed level repository. */
export const levelRepository: LevelRepository = {
  async list() {
    const rows = await withStore("readonly", (store) => store.getAll());
    return rows
      .map(readRecord)
      .filter((record): record is StoredLevel => record !== undefined)
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
      .map((record) => record.level);
  },

  async getById(id) {
    const raw = await withStore("readonly", (store) => store.get(id));
    return readRecord(raw)?.level;
  },

  async listRecords() {
    const rows = await withStore("readonly", (store) => store.getAll());
    return rows.map(readRecord).filter((record): record is StoredLevel => record !== undefined);
  },

  async save(level, source = "created", savedAt = new Date().toISOString()) {
    const record: StoredLevel = {
      id: level.id,
      schemaVersion: 1,
      source,
      savedAt,
      level,
    };
    await withStore("readwrite", (store) => store.put(record));
    notifyLocalChange({ area: "maps" });
  },

  async delete(id) {
    await withStore("readwrite", (store) => store.delete(id));
    notifyLocalChange({ area: "maps", mapDeleted: id });
  },
};
