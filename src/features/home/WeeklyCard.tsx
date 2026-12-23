import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../components/common/Icon";
import { useI18n } from "../../hooks/useI18n";
import { getWeeklyToday } from "../../services/daily/weekly-service";

/**
 * The weekly challenge: one hard level, the same for every player, as a single tappable card under the
 * daily puzzle. Before it is cleared it says how long the week has left; afterwards it says how it went.
 * It renders nothing when no level qualifies.
 *
 * @returns The card, or nothing.
 */
export function WeeklyCard() {
  const { t } = useI18n();
  // The pick is saved on first use and re-read after that, so computing it per mount is safe.
  const weekly = useMemo(() => getWeeklyToday(), []);
  if (!weekly) return null;

  return (
    <Link
      to={`/play/${weekly.levelId}`}
      className="well group flex min-h-16 items-center gap-3 p-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span
        aria-hidden="true"
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${weekly.done ? "text-sun" : "text-muted"}`}
      >
        <Icon name="medal" size={26} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-display text-sm font-black uppercase tracking-wide">{t("weekly.title")}</span>
        <span className="text-sm text-muted">
          {weekly.done && weekly.moves !== undefined
            ? t(weekly.perfect ? "weekly.donePerfect" : "weekly.done", { n: weekly.moves })
            : t("weekly.open")}
        </span>
        {/* The days left are a plain sentence, so the state never rests on colour or an icon alone. */}
        {weekly.done ? null : <span className="text-xs text-muted">{t("weekly.daysLeft", { n: weekly.daysLeft })}</span>}
      </span>
      <Icon name={weekly.done ? "check" : "go"} size={22} />
    </Link>
  );
}
