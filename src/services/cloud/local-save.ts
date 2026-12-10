import { EMPTY_ACHIEVEMENTS } from "../../game/achievements/types";
import { FULL_HINT_STOCK } from "../../game/hints/hint-stock";
import { achievementRepository } from "../../storage/achievement-repository";
import { hintRepository } from "../../storage/hint-repository";
import { levelRepository } from "../../storage/level-repository";
import { notifyRemoteApplied, withoutNotifications } from "../../storage/change-events";
import { progressRepository } from "../../storage/progress-repository";
import { DEFAULT_SETTINGS, settingsRepository } from "../../storage/settings-repository";
import { syncMetaRepository } from "../../storage/sync-meta-repository";
import { EPOCH_ISO, type MapRecord, type ProgressEntry, type SaveData } from "./snapshot";

/**
 * Reads everything this device has saved, as one {@link SaveData}.
 *
 * Settings and hints only appear when the player ever changed them (they have a change
 * time), so a brand-new device reports an empty save and takes the cloud copy without asking.
 *
 * @returns This device's save.
 */
export async function readLocalSave(): Promise<SaveData> {
  const meta = syncMetaRepository.load();
  const [entries, lastPlayedId, records] = await Promise.all([
    progressRepository.getAllProgress(),
    progressRepository.getLastPlayed(),
    levelRepository.listRecords(),
  ]);

  const progress: Record<string, ProgressEntry> = {};
  for (const { levelId, ...entry } of entries) progress[levelId] = entry;
  const maps: Record<string, MapRecord> = {};
  for (const record of records) maps[record.id] = { source: record.source, savedAt: record.savedAt, level: record.level };

  // Only report achievements once there are some, so a new device still looks empty to the sign-in check.
  const achievements = achievementRepository.isEmpty() ? undefined : achievementRepository.load();

  return {
    progress,
    maps,
    deletedMaps: meta.deletedMaps,
    ...(achievements ? { achievements } : {}),
    ...(lastPlayedId ? { lastPlayed: { levelId: lastPlayedId, at: meta.stamps.lastPlayed ?? EPOCH_ISO } } : {}),
    ...(meta.stamps.settings ? { settings: { value: settingsRepository.load(), updatedAt: meta.stamps.settings } } : {}),
    ...(meta.stamps.hints ? { hints: { stock: hintRepository.load(), updatedAt: meta.stamps.hints } } : {}),
  };
}

/**
 * Makes this device hold exactly the given save (after a merge or a "use my cloud save"
 * choice), and remembers which account it now belongs to. The writes are not announced as
 * local changes, so they do not trigger another upload; listeners that show data are told
 * afterwards so they can read storage again.
 *
 * Settings and hints are only replaced when the save has them: a cloud copy that never
 * stored any leaves this device's own values alone.
 *
 * @param save - What this device should hold.
 * @param binding - The account the data now belongs to and when it was synced, if known.
 */
export async function writeLocalSave(save: SaveData, binding?: { uid: string; at: string }): Promise<void> {
  await withoutNotifications(async () => {
    const levels: Record<string, ProgressEntry> = {};
    for (const [levelId, entry] of Object.entries(save.progress)) levels[levelId] = entry;
    await progressRepository.replaceAll(levels, save.lastPlayed?.levelId);

    // Maps: remove the ones the save no longer has, then write the ones it has, keeping
    // their original save time so the next merge compares real times.
    const existing = await levelRepository.listRecords();
    for (const record of existing) {
      if (!(record.id in save.maps)) await levelRepository.delete(record.id);
    }
    for (const map of Object.values(save.maps)) {
      await levelRepository.save(map.level, map.source, map.savedAt);
    }

    if (save.settings) settingsRepository.save(save.settings.value);
    if (save.hints) hintRepository.save(save.hints.stock);
    if (save.achievements) achievementRepository.replaceAll(save.achievements);

    const meta = syncMetaRepository.load();
    syncMetaRepository.save({
      ...meta,
      deletedMaps: save.deletedMaps,
      stamps: {
        settings: save.settings?.updatedAt ?? meta.stamps.settings,
        hints: save.hints?.updatedAt ?? meta.stamps.hints,
        lastPlayed: save.lastPlayed?.at ?? meta.stamps.lastPlayed,
      },
      ...(binding ? { boundUid: binding.uid, lastSyncAt: binding.at } : {}),
    });
  });
  notifyRemoteApplied();
}

/**
 * Removes everything from this device: progress, maps, hints, settings and the sync
 * bookkeeping. Used by "Remove it from this computer" at sign-out; the cloud copy is untouched.
 * Settings go back to their defaults too (including the language), because they belong to
 * the person who is leaving.
 */
export async function clearLocalSave(): Promise<void> {
  await withoutNotifications(async () => {
    await progressRepository.replaceAll({});
    for (const record of await levelRepository.listRecords()) await levelRepository.delete(record.id);
    settingsRepository.save(DEFAULT_SETTINGS);
    hintRepository.save(FULL_HINT_STOCK);
    achievementRepository.replaceAll(EMPTY_ACHIEVEMENTS);
    syncMetaRepository.clear();
  });
  notifyRemoteApplied();
}
