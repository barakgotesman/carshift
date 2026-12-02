import { Link } from "react-router-dom";
import { Icon } from "../../components/common/Icon";
import { getLevelNumber, getLevelsByDifficulty } from "../../data/level-packs";
import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";

/**
 * Lists the bundled levels grouped by difficulty band. Completion badges and
 * progress arrive with persistence in a later phase; every level is open.
 *
 * @returns The level selection screen.
 */
export function LevelSelectPage() {
  const { t } = useI18n();
  const { progress } = useProgress();
  return (
    <div className="flex flex-col gap-6 pt-2">
      <div className="flex flex-col gap-2">
        <Link
          to="/"
          className="inline-flex min-h-11 w-fit items-center gap-1 rounded-xl pe-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <span className="rtl:-scale-x-100">
            <Icon name="back" />
          </span>
          {t("levels.back")}
        </Link>
        <h1 className="text-3xl font-extrabold">{t("levels.title")}</h1>
        <p className="text-muted">{t("levels.intro")}</p>
      </div>

      {getLevelsByDifficulty().map(({ difficulty, levels }) => (
        <section key={difficulty} aria-labelledby={`band-${difficulty}`} className="flex flex-col gap-3">
          <h2 id={`band-${difficulty}`} className="text-lg font-bold">
            {t(`difficulty.${difficulty}` as const)}
          </h2>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {levels.map((level) => {
              const n = getLevelNumber(level.id);
              const done = progress[level.id];
              return (
                <li key={level.id}>
                  <Link
                    to={`/play/${level.id}`}
                    aria-label={`${t("levels.open", { n, title: level.title })}${done ? `. ${t("levels.completed", { n: done.bestMoves })}` : ""}`}
                    className="flex min-h-16 flex-col items-center justify-center rounded-2xl border border-line bg-surface p-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 active:scale-95"
                  >
                    <span className="text-2xl font-extrabold tabular-nums">
                      {n}
                      {/* A check mark (not colour alone) marks finished levels. */}
                      {done ? <span aria-hidden="true"> ✓</span> : null}
                    </span>
                    <span className="line-clamp-1 text-xs text-muted">{level.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
