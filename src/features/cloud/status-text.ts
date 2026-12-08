import type { MessageKey } from "../../i18n";
import type { SyncStatus } from "../../services/cloud/sync-engine";

/**
 * Picks the sentence that describes the cloud save state, for the Settings panel.
 * `synced` is handled by the caller because its sentence needs a formatted time.
 *
 * @param status - Where syncing stands.
 * @returns The message key, or `undefined` when there is nothing to say (signed out, or synced).
 */
export function statusMessageKey(status: SyncStatus): MessageKey | undefined {
  switch (status.kind) {
    case "syncing":
      return "cloud.status.syncing";
    case "offline":
      return "cloud.status.offline";
    case "needs-choice":
      return "cloud.status.choice";
    case "error":
      if (status.code === "permission") return "cloud.error.permission";
      if (status.code === "quota") return "cloud.error.quota";
      if (status.code === "not-configured") return "cloud.error.notConfigured";
      if (status.code === "backup-failed") return "cloud.error.backupFailed";
      return "cloud.error.unknown";
    default:
      return undefined;
  }
}

/** What the small cloud indicator shows. */
export type CloudIndicator = "signed-out" | "synced" | "syncing" | "offline" | "error" | "choice";

/**
 * Reduces the sync status and sign-in state to one of the indicator states.
 *
 * @param signedIn - Whether a player is signed in.
 * @param status - Where syncing stands.
 * @returns The indicator state.
 */
export function indicatorFor(signedIn: boolean, status: SyncStatus): CloudIndicator {
  if (!signedIn) return "signed-out";
  switch (status.kind) {
    case "synced":
      return "synced";
    case "offline":
      return "offline";
    case "error":
      return "error";
    case "needs-choice":
      return "choice";
    default:
      // "syncing", and "idle" for the moment between signing in and the first sync starting.
      return "syncing";
  }
}

/**
 * Formats a time for people: the time of day for today, otherwise the date.
 *
 * @param iso - An ISO-8601 time.
 * @param language - The interface language, used for the format.
 * @param now - Current time (injectable for tests).
 * @returns The formatted text.
 */
export function formatSyncTime(iso: string, language: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const sameDay = date.toDateString() === now.toDateString();
  return new Intl.DateTimeFormat(language, sameDay ? { timeStyle: "short" } : { dateStyle: "medium" }).format(date);
}
