import { z } from "zod";
import { onLocalChange, type LocalChange } from "./change-events";

/**
 * Bookkeeping that cloud sync needs but the game itself does not: which account this
 * device last synced with, when each kind of data last changed, and which maps were deleted.
 * It lives in its own localStorage key, so the level, progress, hint and settings formats
 * stay exactly as they were (no migration of those).
 *
 * Versions:
 * - 1: `{ boundUid?, lastSyncAt?, stamps, deletedMaps }`.
 */
const STORAGE_KEY = "carshift.sync-meta";
const CURRENT_VERSION = 1;

const isoString = z
  .string()
  .max(40)
  .refine((value) => !Number.isNaN(Date.parse(value)));

const metaSchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  boundUid: z.string().max(200).optional(),
  lastSyncAt: isoString.optional(),
  signedIn: z.boolean().optional(),
  promptDismissed: z.boolean().optional(),
  signInStartedAt: isoString.optional(),
  stamps: z.object({
    settings: isoString.optional(),
    hints: isoString.optional(),
    lastPlayed: isoString.optional(),
  }),
  deletedMaps: z.record(z.string().max(200), isoString),
});

/** The bookkeeping, without its schema version. */
export interface SyncMeta {
  /** The account whose data this device holds, set after the first completed sync. */
  boundUid?: string;
  /** When this device last finished a sync (ISO-8601). */
  lastSyncAt?: string;
  /**
   * True while the player is signed in. Lets the app restore the session at start-up without
   * loading the Firebase code for players who never signed in.
   */
  signedIn?: boolean;
  /** True once the player said "No thanks" to the one-time invitation to sign in. */
  promptDismissed?: boolean;
  /**
   * When the player last pressed "Sign in with Google" (ISO-8601). A full-page redirect (iPhone)
   * leaves the app and comes back with `signedIn` still unset, so this lets start-up know a
   * sign-in may be waiting to be finished. Cleared as soon as start-up has read it.
   */
  signInStartedAt?: string;
  /** When each kind of data last changed on this device. Absent means "never changed". */
  stamps: { settings?: string; hints?: string; lastPlayed?: string };
  /** Maps deleted on this device: id to deletion time. */
  deletedMaps: Record<string, string>;
}

/** Bookkeeping of a device that has never synced. */
export const EMPTY_META: SyncMeta = { stamps: {}, deletedMaps: {} };

/** Storage contract for the sync bookkeeping (replaceable later). */
export interface SyncMetaRepository {
  /** Reads the bookkeeping, or an empty one when nothing valid is saved. */
  load(): SyncMeta;
  /** Saves the bookkeeping. Failures (quota, blocked storage) are swallowed. */
  save(meta: SyncMeta): void;
  /** Forgets everything, as if this device had never synced. */
  clear(): void;
}

export const syncMetaRepository: SyncMetaRepository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return EMPTY_META;
      const parsed = metaSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return EMPTY_META;
      const { schemaVersion: _version, ...meta } = parsed.data;
      void _version;
      return meta;
    } catch {
      // Storage blocked/unavailable or corrupt JSON: behave like a device that never synced.
      return EMPTY_META;
    }
  },
  save(meta) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: CURRENT_VERSION, ...meta }));
    } catch {
      // Quota/blocked storage must never break the game.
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

/**
 * Updates the bookkeeping for one local change: stamps the kind of data that changed, or
 * records a deleted map. Pure apart from reading and writing the repository it is given.
 *
 * @param change - What changed.
 * @param now - Time of the change (injectable for tests).
 * @param repository - Where the bookkeeping is kept.
 */
export function recordLocalChange(
  change: LocalChange,
  now: Date = new Date(),
  repository: SyncMetaRepository = syncMetaRepository,
): void {
  const meta = repository.load();
  const at = now.toISOString();
  if (change.area === "settings") repository.save({ ...meta, stamps: { ...meta.stamps, settings: at } });
  else if (change.area === "hints") repository.save({ ...meta, stamps: { ...meta.stamps, hints: at } });
  // setLastPlayed and saveProgress both announce "progress"; a completion happens on the
  // level just played, so stamping "last played" on either is accurate enough.
  else if (change.area === "progress") repository.save({ ...meta, stamps: { ...meta.stamps, lastPlayed: at } });
  else if (change.mapDeleted !== undefined) {
    repository.save({ ...meta, deletedMaps: { ...meta.deletedMaps, [change.mapDeleted]: at } });
  }
}

/**
 * Starts keeping the bookkeeping up to date from the repositories' change events. It runs
 * whether or not cloud save is configured or signed in, so a device that signs in later
 * already knows what changed and when.
 *
 * @returns A function that stops listening.
 */
export function startRecordingChanges(): () => void {
  return onLocalChange((change) => recordLocalChange(change));
}
