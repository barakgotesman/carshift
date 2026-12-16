import type { AchievementData } from "../../game/achievements/types";
import { EPOCH_ISO, type MapRecord, type ProgressEntry, type SaveData } from "./snapshot";

/** How long a deletion record is kept before it is dropped (180 days). */
export const TOMBSTONE_TTL_MS = 180 * 24 * 60 * 60 * 1000;

/**
 * Picks the later of two ISO-8601 times. ISO strings in the same format sort like dates,
 * but real values can differ in format (`Z` or an offset), so they are compared as dates.
 *
 * @param a - First time.
 * @param b - Second time.
 * @returns True when `a` is strictly later than `b`.
 */
function isLater(a: string, b: string): boolean {
  return Date.parse(a) > Date.parse(b);
}

/**
 * Combines two records of the same level: the fewest moves, the fastest time, the
 * earliest first completion and the most completions. A record set on either side is kept,
 * and so is a gold medal.
 *
 * `completions` can undercount when both sides played between syncs. Players never see
 * that number, so this is accepted.
 *
 * @param a - Record from one side.
 * @param b - Record from the other side.
 * @returns The combined record (the inputs are not changed).
 */
export function mergeProgressEntry(a: ProgressEntry, b: ProgressEntry): ProgressEntry {
  const times = [a.bestTimeMs, b.bestTimeMs].filter((time): time is number => time !== undefined);
  return {
    bestMoves: Math.min(a.bestMoves, b.bestMoves),
    completedAt: isLater(a.completedAt, b.completedAt) ? b.completedAt : a.completedAt,
    completions: Math.max(a.completions, b.completions),
    ...(times.length > 0 ? { bestTimeMs: Math.min(...times) } : {}),
    // A medal earned on either side is kept: it is never taken back.
    ...(a.gold || b.gold ? { gold: true as const } : {}),
  };
}

/**
 * Combines the achievements of both sides: every unlock from either side is kept (with its
 * earliest time) and every running total takes the larger value, so nothing earned is ever lost
 * and the order of the arguments does not matter.
 *
 * @param a - Achievements from one side, if any.
 * @param b - Achievements from the other side, if any.
 * @returns The combined achievements, or `undefined` when neither side has any.
 */
export function mergeAchievements(a: AchievementData | undefined, b: AchievementData | undefined): AchievementData | undefined {
  if (!a) return b;
  if (!b) return a;
  const unlocked: Record<string, string> = { ...a.unlocked };
  for (const [id, at] of Object.entries(b.unlocked)) {
    const existing = unlocked[id];
    // The earlier unlock is the true one: the same badge reached on two devices is one badge.
    if (existing === undefined || isLater(existing, at)) unlocked[id] = at;
  }
  const counters: Record<string, number> = { ...a.counters };
  for (const [name, value] of Object.entries(b.counters)) counters[name] = Math.max(counters[name] ?? 0, value);
  return { unlocked, counters };
}

/**
 * Picks whichever of two stamped values changed most recently. A value that has no
 * timestamp (never changed) always loses to one that has, so a new device that never
 * touched its settings takes the player's saved ones.
 *
 * @param a - Value from one side, or `undefined`.
 * @param b - Value from the other side, or `undefined`.
 * @param stampOf - Reads the change time from a value.
 * @returns The newer value; on a tie the first one.
 */
function newest<T>(a: T | undefined, b: T | undefined, stampOf: (value: T) => string): T | undefined {
  if (a === undefined) return b;
  if (b === undefined) return a;
  return isLater(stampOf(b), stampOf(a)) ? b : a;
}

/**
 * Combines the deletion records of both sides. The later deletion time wins, and records
 * older than the time-to-live are dropped so the list does not grow forever.
 *
 * @param a - Records from one side.
 * @param b - Records from the other side.
 * @param nowMs - Current time in epoch milliseconds.
 * @returns The combined records.
 */
function mergeTombstones(
  a: Record<string, string>,
  b: Record<string, string>,
  nowMs: number,
): Record<string, string> {
  const merged: Record<string, string> = { ...a };
  for (const [id, at] of Object.entries(b)) {
    const existing = merged[id];
    if (existing === undefined || isLater(at, existing)) merged[id] = at;
  }
  for (const [id, at] of Object.entries(merged)) {
    if (nowMs - Date.parse(at) > TOMBSTONE_TTL_MS) delete merged[id];
  }
  return merged;
}

/**
 * Combines the maps of both sides: the union by id, the newer copy wins when both sides
 * have the same map, and a map is dropped when it was deleted after its last save.
 * A map saved again after its deletion record keeps living, and its record is removed.
 *
 * @param a - Maps from one side.
 * @param b - Maps from the other side.
 * @param tombstones - The combined deletion records.
 * @returns The surviving maps and the deletion records that still matter.
 */
function mergeMaps(
  a: Record<string, MapRecord>,
  b: Record<string, MapRecord>,
  tombstones: Record<string, string>,
): { maps: Record<string, MapRecord>; deletedMaps: Record<string, string> } {
  const maps: Record<string, MapRecord> = {};
  const deletedMaps = { ...tombstones };
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const left = a[id];
    const right = b[id];
    const winner = left && right ? (isLater(right.savedAt, left.savedAt) ? right : left) : (left ?? right);
    if (!winner) continue;
    const deletedAt = tombstones[id];
    if (deletedAt !== undefined && !isLater(winner.savedAt, deletedAt)) continue;
    maps[id] = winner;
    // The map outlived its deletion record (it was saved again), so the record is obsolete.
    delete deletedMaps[id];
  }
  return { maps, deletedMaps };
}

/**
 * Combines two saves into one that keeps everything worth keeping from both. It is
 * symmetrical (the order of the arguments does not matter, except on exact ties) and never
 * loses a completed level, a better score or a map that was not deleted.
 *
 * Timestamps come from device clocks. A clock that is badly wrong can win a settings or
 * hints conflict it should lose; progress does not depend on clocks.
 *
 * @param a - One side (for example this device).
 * @param b - The other side (for example the cloud copy).
 * @param nowMs - Current time in epoch milliseconds (injectable for tests).
 * @returns The merged save (the inputs are not changed).
 */
export function mergeSaves(a: SaveData, b: SaveData, nowMs: number = Date.now()): SaveData {
  const progress: Record<string, ProgressEntry> = {};
  for (const id of new Set([...Object.keys(a.progress), ...Object.keys(b.progress)])) {
    const left = a.progress[id];
    const right = b.progress[id];
    const entry = left && right ? mergeProgressEntry(left, right) : (left ?? right);
    if (entry) progress[id] = entry;
  }

  const lastPlayed = newest(a.lastPlayed, b.lastPlayed, (value) => value.at);
  const settings = newest(a.settings, b.settings, (value) => value.updatedAt);
  const hints = newest(a.hints, b.hints, (value) => value.updatedAt);
  const achievements = mergeAchievements(a.achievements, b.achievements);
  const { maps, deletedMaps } = mergeMaps(a.maps, b.maps, mergeTombstones(a.deletedMaps, b.deletedMaps, nowMs));

  return {
    progress,
    maps,
    deletedMaps,
    ...(lastPlayed ? { lastPlayed } : {}),
    ...(settings ? { settings } : {}),
    ...(hints ? { hints } : {}),
    ...(achievements ? { achievements } : {}),
  };
}

/**
 * Fills in a missing timestamp with one older than anything real, so old data without a
 * timestamp loses every conflict instead of throwing.
 *
 * @param stamp - A timestamp that may be missing.
 * @returns The timestamp, or the epoch.
 */
export function stampOrEpoch(stamp: string | undefined): string {
  return stamp ?? EPOCH_ISO;
}
