import { useEffect, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";

/** How long the toast stays up before it fades on its own. */
const TOAST_MS = 7_000;

/**
 * Id of the last friend-hint batch already shown as a toast. Kept for the life of the page only (not
 * saved anywhere), so leaving and re-entering a screen never repeats it, while a new batch shows again.
 */
let lastShownId = 0;

/**
 * Tells the player, on any screen, that friends gave them hints: a small message at the top of the
 * page with the hint bulb, a count, and a close button. It appears when a sync claims new friend
 * gifts (`friendHints` from the cloud-sync provider), is announced politely to screen readers, and
 * goes away by itself after a few seconds. It sits over the page without taking focus or blocking
 * the board, and it is not repeated for a batch the player has already seen.
 *
 * @returns The toast while there is something to show, otherwise nothing.
 */
export function FriendHintToast() {
  const { t } = useI18n();
  const { friendHints } = useCloudSync();
  // Id of the batch the player dismissed (or that timed out) on this mount.
  const [closedId, setClosedId] = useState(0);
  const id = friendHints?.id ?? 0;
  const visible = id !== 0 && id !== lastShownId && id !== closedId;

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      lastShownId = id;
      setClosedId(id);
    }, TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [visible, id]);

  if (!visible || !friendHints) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-50 flex justify-center px-4">
      <div
        role="status"
        className="pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border-2 border-sun bg-night-2 py-2 ps-4 pe-2 text-paper shadow-xl motion-safe:animate-[toast-in_300ms_ease-out]"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sun text-ink">
          <Icon name="hint" size={22} />
        </span>
        <p className="font-display text-base font-black leading-tight">{t("friend.received", { n: friendHints.count })}</p>
        <button
          type="button"
          aria-label={t("toast.close")}
          onClick={() => {
            lastShownId = id;
            setClosedId(id);
          }}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:text-sun focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
