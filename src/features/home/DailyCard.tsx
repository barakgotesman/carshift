import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../components/common/Icon";
import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";
import { getDailyToday } from "../../services/daily/daily-service";

/**
 * The jam of the day: today's level (chosen for this player from their own history) and the streak,
 * as one tappable card. The whole card is the link, so it adds no extra button to the home screen.
 * It renders nothing until progress has loaded, because the pick depends on what the player has
 * already cleared.
 *
 * @returns The card, or nothing while loading or when there are no levels.
 */
export function DailyCard() {
  const { t } = useI18n();
  const { loaded, progress } = useProgress();
  // Safe to rerun when progress changes: the day's pick is saved on first use and only re-read after that.
  const daily = useMemo(() => (loaded ? getDailyToday(progress) : undefined), [loaded, progress]);
  if (!daily) return null;

  const streakLabel = t("daily.streak", { n: daily.streak });
  return (
    <Link
      to={`/play/${daily.levelId}`}
      // The saved skip day is explained on hover/long-press instead of taking a line of its own.
      title={daily.freeze ? t("daily.freeze") : undefined}
      className="well group flex min-h-16 items-center gap-3 p-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span
        aria-hidden="true"
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${daily.streak > 0 ? "text-sun" : "text-muted"}`}
      >
        <Icon name="flame" size={26} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-display text-sm font-black uppercase tracking-wide">{t("daily.title")}</span>
        <span className="text-sm text-muted">
          {daily.done ? t("daily.done") : t(`daily.reason.${daily.reason}`)}
        </span>
        {/* The gentle goal: dots fill as levels are cleared. Never colour alone: the label gives the
            count in words and a finished goal swaps it for a sentence, so the dots are decoration. */}
        {/* Wraps: on the narrowest phones the sentence drops below the dots instead of squeezing beside them. */}
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span aria-hidden="true" dir="ltr" className="flex shrink-0 items-center gap-1">
            {Array.from({ length: daily.goal.target }, (_, i) => (
              <span
                key={i}
                className={`grid h-3.5 w-3.5 place-items-center rounded-full border-2 ${
                  i < daily.goal.count ? "border-sun bg-sun text-ink" : "border-muted"
                }`}
              >
                {i < daily.goal.count ? <Icon name="check" size={9} /> : null}
              </span>
            ))}
          </span>
          <span className="text-xs text-muted">
            {daily.goal.done
              ? t("goal.done")
              : daily.goal.count === 0
                ? t("goal.reward")
                : t("goal.progress", { n: daily.goal.count, total: daily.goal.target })}
          </span>
        </span>
      </span>
      {/* The streak number is a bare number, so it stays left-to-right in Hebrew; the sentence is its label. */}
      <span
        aria-label={streakLabel}
        title={streakLabel}
        dir="ltr"
        className={`shrink-0 font-display text-xl font-black tabular-nums ${daily.streak > 0 ? "text-sun" : "text-muted"}`}
      >
        {daily.streak}
      </span>
      <Icon name={daily.done ? "check" : "go"} size={22} />
    </Link>
  );
}
