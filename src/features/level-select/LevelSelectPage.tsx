import { Link } from "react-router-dom";
import { ProgressTrack } from "../../components/common/ProgressTrack";
import { ToyButton } from "../../components/common/ToyButton";
import { BUILT_IN_LEVELS, getLevelNumber, getLevelsByDifficulty } from "../../data/level-packs";
import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";

/**
 * Lists the bundled levels grouped by difficulty band as "parking ticket"
 * tiles. Finished levels carry a sticker check and their best move count
 * (a shape cue, not colour alone). Every level is open.
 *
 * @returns The level selection screen.
 */
export function LevelSelectPage() {
  const { t } = useI18n();
  const { progress } = useProgress();
  const solved = BUILT_IN_LEVELS.filter((level) => progress[level.id]).length;
  return (
    <div className="flex flex-col gap-6 pt-2">
      <div className="flex flex-col gap-3">
        <ToyButton to="/" icon="back" className="w-fit rtl:[&_svg]:-scale-x-100">
          {t("levels.back")}
        </ToyButton>
        <h1 className="font-display text-4xl font-extrabold leading-none">{t("levels.title")}</h1>
        <p className="text-muted">{t("levels.intro")}</p>
        <ProgressTrack
          value={solved}
          max={BUILT_IN_LEVELS.length}
          label={t("levels.overall", { done: solved, total: BUILT_IN_LEVELS.length })}
        />
      </div>

      {getLevelsByDifficulty().map(({ difficulty, levels }) => {
        const bandSolved = levels.filter((level) => progress[level.id]).length;
        return (
          <section key={difficulty} aria-labelledby={`band-${difficulty}`} className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2
                id={`band-${difficulty}`}
                className="rounded-full border-2 border-ink bg-cardboard px-4 py-1 font-display text-xl font-extrabold"
              >
                {t(`difficulty.${difficulty}` as const)}
              </h2>
              <p className="text-sm font-semibold text-muted">
                {t("levels.solvedCount", { done: bandSolved, total: levels.length })}
              </p>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-3">
              {levels.map((level) => {
                const n = getLevelNumber(level.id);
                const done = progress[level.id];
                return (
                  <li key={level.id}>
                    <Link
                      to={`/play/${level.id}`}
                      aria-label={`${t("levels.open", { n, title: level.title })}${done ? `. ${t("levels.completed", { n: done.bestMoves })}` : ""}`}
                      className="toy-press relative flex min-h-24 flex-col items-center justify-center rounded-toy border-2 border-ink bg-surface p-2 text-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    >
                      {/* Dashed inner line gives the "ticket" look. */}
                      <span aria-hidden="true" className="pointer-events-none absolute inset-1.5 rounded-[0.7rem] border-2 border-dashed border-edge" />
                      <span className="font-display text-3xl font-extrabold tabular-nums leading-none">{n}</span>
                      <span className="mt-1 line-clamp-1 text-xs text-muted">{level.title}</span>
                      {done ? (
                        <span
                          aria-hidden="true"
                          className="absolute -end-2 -top-2 grid h-8 min-w-8 -rotate-6 place-items-center rounded-full border-2 border-ink bg-escape px-1 font-display text-sm font-extrabold text-ink"
                        >
                          ✓{done.bestMoves}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
