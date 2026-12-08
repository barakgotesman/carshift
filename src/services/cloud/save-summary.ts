import { mergeSaves } from "./merge";
import type { SaveData } from "./snapshot";

/** The numbers shown for one side of the "which save do you want?" dialog. */
export interface SaveSummary {
  /** Levels completed. */
  solved: number;
  /** Highest pack level number completed, or 0 when none. */
  highestLevel: number;
  /** Saved maps. */
  maps: number;
  /** When the player last did something (ISO-8601), if known. */
  lastActivity?: string;
  /** Whether the save holds anything worth asking about (see {@link hasData}). */
  hasData: boolean;
}

/**
 * Whether a save holds anything worth protecting: at least one completed level, one saved
 * map, or settings the player changed. A device with only default settings counts as empty.
 *
 * @param save - A save.
 * @returns True when the save is not empty.
 */
export function hasData(save: SaveData): boolean {
  return Object.keys(save.progress).length > 0 || Object.keys(save.maps).length > 0 || save.settings !== undefined;
}

/**
 * Summarises a save for the comparison dialog.
 *
 * @param save - The save to describe.
 * @param levelNumberOf - Gives a level's position in the pack, or `undefined` for unknown ids.
 * @returns The numbers to show.
 */
export function summarizeSave(save: SaveData, levelNumberOf: (levelId: string) => number | undefined): SaveSummary {
  const ids = Object.keys(save.progress);
  let highestLevel = 0;
  let latest: string | undefined;
  for (const id of ids) {
    highestLevel = Math.max(highestLevel, levelNumberOf(id) ?? 0);
    const completedAt = save.progress[id]!.completedAt;
    if (latest === undefined || Date.parse(completedAt) > Date.parse(latest)) latest = completedAt;
  }
  // "Last played" is a better answer to "when did I use this save" than the newest first-clear.
  const lastActivity = save.lastPlayed?.at ?? latest;
  return {
    solved: ids.length,
    highestLevel,
    maps: Object.keys(save.maps).length,
    hasData: hasData(save),
    ...(lastActivity ? { lastActivity } : {}),
  };
}

/** What signing in should do. */
export type SignInFlow =
  | { kind: "merge" }
  | { kind: "load-cloud" }
  | { kind: "upload-local" }
  | { kind: "choose"; reason: "first-sync" | "other-account" };

/**
 * Decides what happens when the player signs in. A silent merge is only safe when it cannot
 * mix two people's data or surprise the player; every other case that holds data on both
 * sides stops and asks.
 *
 * | Device | Cloud | Same account as last time | Result |
 * | --- | --- | --- | --- |
 * | empty | any | any | load the cloud copy |
 * | has data | empty | unbound device | upload this device |
 * | has data | any | same account | merge |
 * | has data | has data | unbound device | ask ("first-sync") |
 * | has data | any | another account | ask ("other-account") |
 *
 * @param input.local - This device's save.
 * @param input.cloud - The cloud save of the account that just signed in.
 * @param input.boundUid - The account this device last synced with, if any.
 * @param input.uid - The account that just signed in.
 * @returns The flow to follow.
 */
export function decideSignInFlow(input: { local: SaveData; cloud: SaveData; boundUid?: string; uid: string }): SignInFlow {
  const { local, cloud, boundUid, uid } = input;
  const localHas = hasData(local);
  const cloudHas = hasData(cloud);
  if (!localHas) return cloudHas ? { kind: "load-cloud" } : { kind: "merge" };
  // The device holds another person's progress: never send it to this account unasked,
  // even when this account's cloud save is empty.
  if (boundUid !== undefined && boundUid !== uid) return { kind: "choose", reason: "other-account" };
  if (boundUid === uid) return { kind: "merge" };
  return cloudHas ? { kind: "choose", reason: "first-sync" } : { kind: "upload-local" };
}

/** The player's options in the comparison dialog. */
export type SyncChoice = "use-cloud" | "combine" | "keep-device";

/**
 * Recommends one option from the numbers; the player still picks.
 *
 * - The cloud save has nothing this device lacks: use the cloud save (as in "400 levels in
 *   the cloud, the same first 2 levels here").
 * - This device has nothing the cloud lacks: keep this device.
 * - Each side has progress the other lacks: combine, so nothing is lost.
 *
 * @param local - This device's save.
 * @param cloud - The cloud save.
 * @returns The recommended option.
 */
export function recommendChoice(local: SaveData, cloud: SaveData): SyncChoice {
  const localOnly =
    Object.keys(local.progress).some((id) => !(id in cloud.progress)) ||
    Object.keys(local.maps).some((id) => !(id in cloud.maps));
  const cloudOnly =
    Object.keys(cloud.progress).some((id) => !(id in local.progress)) ||
    Object.keys(cloud.maps).some((id) => !(id in local.maps));
  if (!localOnly) return "use-cloud";
  if (!cloudOnly) return "keep-device";
  return "combine";
}

/** What a choice writes on each side. */
export interface ChoiceResult {
  /** What this device should hold afterwards. */
  nextLocal: SaveData;
  /** What the cloud should hold afterwards. */
  nextCloud: SaveData;
  /** The side that was replaced, to back up before anything is written. Absent when nothing is replaced. */
  replaced?: { side: "device" | "cloud"; save: SaveData };
}

/**
 * Works out what each side should hold after the player's choice. Pure: the caller makes
 * the backup in `replaced` first, then writes the two results.
 *
 * - `use-cloud`: this device becomes the cloud copy; the device's old data is backed up.
 * - `combine`: both sides become the merge of the two; nothing is replaced.
 * - `keep-device`: the cloud becomes this device's data; the old cloud copy is backed up.
 *
 * @param choice - The player's choice.
 * @param local - This device's save.
 * @param cloud - The cloud save.
 * @param nowMs - Current time in epoch milliseconds (injectable for tests).
 * @returns The two results and what to back up.
 */
export function applyChoice(choice: SyncChoice, local: SaveData, cloud: SaveData, nowMs: number = Date.now()): ChoiceResult {
  if (choice === "use-cloud") return { nextLocal: cloud, nextCloud: cloud, replaced: { side: "device", save: local } };
  if (choice === "keep-device") return { nextLocal: local, nextCloud: local, replaced: { side: "cloud", save: cloud } };
  const merged = mergeSaves(local, cloud, nowMs);
  return { nextLocal: merged, nextCloud: merged };
}
