import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";
import type { StorageErrorKind } from "../../storage/errors";
import type { MessageKey } from "../../i18n";

const MESSAGES: Record<StorageErrorKind, MessageKey> = {
  unavailable: "storage.unavailable",
  quota: "storage.quota",
  unknown: "storage.unknown",
};

/**
 * Non-blocking caution plate shown when saving progress failed (blocked or
 * full storage), so players know progress may not survive a reload. The
 * triangle pictogram means it is never identified by colour alone.
 *
 * @returns The banner, or nothing when storage is working.
 */
export function StorageNotice() {
  const { t } = useI18n();
  const { storageError, dismissError } = useProgress();
  if (!storageError) return null;
  return (
    <div
      role="status"
      className="plate plate-sun mx-auto mb-2 flex w-[calc(100%-2rem)] max-w-3xl items-center gap-3 px-4 py-2.5 text-sm font-semibold"
    >
      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26" className="shrink-0">
        <path d="M13 2 25 23H1Z" fill="rgb(var(--c-ink))" />
        <path d="M11.6 9h2.8v7h-2.8ZM11.6 18h2.8v2.8h-2.8Z" fill="rgb(var(--c-sun))" />
      </svg>
      <span className="flex-1">{t(MESSAGES[storageError])}</span>
      <button
        type="button"
        onClick={dismissError}
        className="min-h-11 rounded-lg bg-ink px-3 font-bold text-sun"
      >
        {t("storage.dismiss")}
      </button>
    </div>
  );
}
