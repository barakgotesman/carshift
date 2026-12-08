import type { MapRecord } from "./snapshot";

/** One change to a cloud map document. */
export type MapOp = { kind: "set"; id: string; map: MapRecord } | { kind: "delete"; id: string };

/**
 * Works out the smallest set of document writes that turns the cloud's maps into the wanted
 * ones, so a sync does not rewrite every map each time (writes cost quota, and a library
 * can hold many maps).
 *
 * A map is rewritten when it is new or its save time or source differs; it is deleted when
 * the cloud has it and the wanted set does not.
 *
 * @param before - Maps in the cloud now, keyed by level id.
 * @param after - Maps the cloud should hold, keyed by level id.
 * @returns The writes to make, deletions last.
 */
export function planMapWrites(before: Record<string, MapRecord>, after: Record<string, MapRecord>): MapOp[] {
  const ops: MapOp[] = [];
  for (const [id, map] of Object.entries(after)) {
    const existing = before[id];
    if (!existing || existing.savedAt !== map.savedAt || existing.source !== map.source) ops.push({ kind: "set", id, map });
  }
  for (const id of Object.keys(before)) {
    if (!(id in after)) ops.push({ kind: "delete", id });
  }
  return ops;
}

/**
 * Splits a list into chunks, because Firestore limits how many writes one batch or
 * transaction may hold (500).
 *
 * @param items - The items to split.
 * @param size - Largest chunk size.
 * @returns The chunks, in order.
 */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}

/** How long a safety copy of a replaced cloud save is kept (30 days). */
export const BACKUP_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Whether a safety copy is old enough to delete. Each backup records when it expires; if that
 * is missing or unreadable, its creation time plus the 30 day lifetime is used instead, and a
 * copy with neither is kept (never delete what cannot be dated).
 *
 * @param backup - What the backup document says: its expiry in epoch milliseconds, and its
 *   creation time as text.
 * @param nowMs - Current time in epoch milliseconds.
 * @returns True when the copy should be deleted.
 */
export function isBackupExpired(backup: { expiresAtMs?: number; createdAt?: unknown }, nowMs: number): boolean {
  if (typeof backup.expiresAtMs === "number" && Number.isFinite(backup.expiresAtMs)) return backup.expiresAtMs <= nowMs;
  const created = typeof backup.createdAt === "string" ? Date.parse(backup.createdAt) : Number.NaN;
  return Number.isFinite(created) && created + BACKUP_TTL_MS <= nowMs;
}
