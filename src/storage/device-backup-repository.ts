import { z } from "zod";
import {
  parseCloudMap,
  parseCloudState,
  toCloudMap,
  toCloudState,
  type MapRecord,
  type SaveData,
} from "../services/cloud/snapshot";

/**
 * A safety copy of this device's data, kept before "use my cloud save" replaces it, so
 * the choice can be undone. Only the most recent copy is kept, for a limited time.
 *
 * It reuses the cloud document formats, so the same validation applies when it is read
 * back. It lives in localStorage: a player's save is small (about 100 bytes per completed
 * level plus the maps), and a full or blocked store only means no safety copy, which the
 * caller is told about so it can refuse to replace anything.
 *
 * Versions:
 * - 1: `{ createdAt, state, maps }`.
 */
const STORAGE_KEY = "carshift.device-backup";
const CURRENT_VERSION = 1;

/** How long the safety copy is kept (7 days). */
export const DEVICE_BACKUP_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const backupSchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  createdAt: z.string().max(40),
  state: z.unknown(),
  maps: z.record(z.string().max(200), z.unknown()),
});

/** A safety copy that was found and is still valid. */
export interface DeviceBackup {
  /** When it was made (ISO-8601). */
  createdAt: string;
  save: SaveData;
}

/** Storage contract for the safety copy (replaceable later). */
export interface DeviceBackupRepository {
  /**
   * Stores the copy, replacing any earlier one.
   *
   * @param save - The data to keep.
   * @param now - Time of the backup.
   * @returns False when it could not be stored (storage full or blocked).
   */
  save(save: SaveData, now: Date): boolean;
  /**
   * Reads the copy if there is one and it has not expired.
   *
   * @param now - Current time.
   * @returns The copy, or `undefined`.
   */
  load(now: Date): DeviceBackup | undefined;
  /** Deletes the copy. */
  clear(): void;
}

export const deviceBackupRepository: DeviceBackupRepository = {
  save(save, now) {
    try {
      const maps: Record<string, unknown> = {};
      for (const [id, map] of Object.entries(save.maps)) maps[id] = toCloudMap(map);
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ schemaVersion: CURRENT_VERSION, createdAt: now.toISOString(), state: toCloudState(save), maps }),
      );
      return true;
    } catch {
      return false;
    }
  },

  load(now) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return undefined;
      const parsed = backupSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return undefined;
      if (now.getTime() - Date.parse(parsed.data.createdAt) > DEVICE_BACKUP_TTL_MS) return undefined;
      const state = parseCloudState(parsed.data.state);
      if (!state) return undefined;
      const maps: Record<string, MapRecord> = {};
      for (const [id, raw] of Object.entries(parsed.data.maps)) {
        const map = parseCloudMap(raw);
        if (map) maps[id] = map;
      }
      return { createdAt: parsed.data.createdAt, save: { ...state, maps } };
    } catch {
      return undefined;
    }
  },

  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing to do when storage is blocked.
    }
  },
};
