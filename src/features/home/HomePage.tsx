import { Link } from "react-router-dom";
import { BUILT_IN_LEVELS, getContinueLevel } from "../../data/level-packs";
import { useProgress } from "../../hooks/useProgress";
import { useI18n } from "../../hooks/useI18n";
import type { MessageKey } from "../../i18n";

/** Shared look of every home action (large, thumb-friendly rows). */
const ROW_CLASS =
  "flex min-h-14 w-full items-center justify-between gap-3 rounded-card border px-5 py-3 text-start font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

/** Actions that stay disabled until their phase is built. */
const UPCOMING: MessageKey[] = ["home.featured", "home.creator", "home.myMaps"];

/**
 * Home screen: start playing, pick a level, and (for now disabled) the
 * features that arrive in later phases. Progress-based "continue" comes with
 * persistence, so the primary action simply starts the first level.
 *
 * @returns The home screen.
 */
export function HomePage() {
  const { t } = useI18n();
  const { progress, lastPlayed } = useProgress();
  const hasProgress = lastPlayed !== undefined || Object.keys(progress).length > 0;
  // With saved progress the primary action resumes; otherwise it starts level 1.
  const target = hasProgress
    ? getContinueLevel(new Set(Object.keys(progress)), lastPlayed)
    : BUILT_IN_LEVELS[0];
  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-card bg-brand px-6 py-8 text-brand-ink">
        <p className="text-sm font-semibold uppercase tracking-wide opacity-90">{t("app.tagline")}</p>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{t("home.heading")}</h1>
        <p className="mt-3 max-w-prose opacity-95">{t("home.intro")}</p>
      </section>

      <ul className="grid gap-3 sm:grid-cols-2">
        {target ? (
          <li>
            <Link to={`/play/${target.id}`} className={`${ROW_CLASS} border-escape bg-escape/15`}>
              {t(hasProgress ? "home.continue" : "home.play")}
            </Link>
          </li>
        ) : null}
        <li>
          <Link to="/levels" className={`${ROW_CLASS} border-line bg-surface`}>
            {t("home.levels")}
          </Link>
        </li>
        <li>
          <Link to="/settings" className={`${ROW_CLASS} border-line bg-surface`}>
            {t("home.settings")}
          </Link>
        </li>
        {UPCOMING.map((key) => (
          <li key={key}>
            {/* Disabled until the matching phase lands; never a dead link. */}
            <button
              type="button"
              disabled
              className={`${ROW_CLASS} border-line bg-surface disabled:cursor-not-allowed`}
            >
              <span>{t(key)}</span>
              <span className="text-xs font-medium text-muted">{t("home.comingSoon")}</span>
            </button>
          </li>
        ))}
      </ul>

      <p className="text-sm text-muted">{t("home.localNote")}</p>
    </div>
  );
}
