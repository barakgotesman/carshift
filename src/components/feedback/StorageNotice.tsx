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
 * Non-blocking banner shown when saving progress failed (blocked or full
 * storage), so players know their progress may not survive a reload.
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
      className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 rounded-2xl border border-escape bg-escape/15 px-4 py-2 text-sm"
    >
      <span>{t(MESSAGES[storageError])}</span>
      <button
        type="button"
        onClick={dismissError}
        className="min-h-11 rounded-xl px-3 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        {t("storage.dismiss")}
      </button>
    </div>
  );
}
