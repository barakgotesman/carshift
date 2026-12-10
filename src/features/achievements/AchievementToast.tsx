import { useEffect } from "react";
import { Link } from "react-router-dom";
import { getAchievement } from "../../game/achievements";
import { useAchievements } from "../../hooks/useAchievements";
import { useI18n } from "../../hooks/useI18n";
import type { MessageKey } from "../../i18n";
import { AchievementBadge } from "./AchievementBadge";

/** How long the toast stays up before it fades on its own. */
const TOAST_MS = 6_000;

/**
 * Tells the player, on any screen, that they unlocked something: a small message near the top with
 * the medal, the name (or a summary when many unlocked at once, as when past play is counted the
 * first time), a link to the page and a close button. It is announced politely to screen readers,
 * goes away by itself, and sits over the page without taking focus or blocking the board.
 *
 * @returns The toast while there is a notice, otherwise nothing.
 */
export function AchievementToast() {
  const { t } = useI18n();
  const { notice, dismissNotice } = useAchievements();
  const noticeId = notice?.id;

  useEffect(() => {
    if (noticeId === undefined) return;
    const timer = window.setTimeout(dismissNotice, TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [noticeId, dismissNotice]);

  if (!notice) return null;
  const first = getAchievement(notice.ids[0]!);
  if (!first) return null;
  const name = t(`ach.${first.id}.name` as MessageKey);
  const text = notice.retroactive
    ? t("ach.toast.retro", { n: notice.ids.length })
    : notice.ids.length > 1
      ? t("ach.toast.many", { name, n: notice.ids.length - 1 })
      : t("ach.toast", { name });
  return (
    // Lower than the friend-hint toast, so the two never sit on top of each other.
    <div className="pointer-events-none fixed inset-x-0 top-[calc(max(0.75rem,env(safe-area-inset-top))+4.5rem)] z-50 flex justify-center px-4">
      <div
        role="status"
        className="pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border-2 border-sun bg-night-2 py-2 ps-3 pe-2 text-paper shadow-xl motion-safe:animate-[toast-in_300ms_ease-out]"
      >
        <AchievementBadge icon={first.icon} unlocked size={40} />
        <Link
          to="/achievements"
          className="font-display text-base font-black leading-tight underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {text}
        </Link>
        <button
          type="button"
          aria-label={t("toast.close")}
          onClick={dismissNotice}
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
