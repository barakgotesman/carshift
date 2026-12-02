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
 * Non-blocking "tape label" banner shown when saving progress failed
 * (blocked or full storage), so players know progress may not survive a reload.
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
      className="mx-auto mb-2 flex w-[calc(100%-2rem)] max-w-3xl -rotate-1 items-center justify-between gap-3 rounded-lg border-2 border-ink bg-[#f2b632] px-4 py-2 text-sm font-semibold text-ink shadow-[0_3px_0_rgb(var(--c-ink))]"
    >
      <span>{t(MESSAGES[storageError])}</span>
      <button
        type="button"
        onClick={dismissError}
        className="min-h-11 rounded-lg border-2 border-ink bg-surface px-3 font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand"
      >
        {t("storage.dismiss")}
      </button>
    </div>
  );
}
