import { Link } from "react-router-dom";
import { BoardThumb } from "../../components/common/BoardThumb";
import { Icon } from "../../components/common/Icon";
import { LedMeter } from "../../components/common/LedMeter";
import { PlateKey, type KeyTone } from "../../components/common/PlateKey";
import { SegmentDisplay } from "../../components/common/SegmentDisplay";
import { BUILT_IN_LEVELS, DIFFICULTY_ORDER, getLevelNumber, getLevelsByDifficulty } from "../../data/level-packs";
import type { Difficulty } from "../../game/engine";
import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";

/** Band plate colours, easiest to hardest. */
const BAND_TONE: Record<Difficulty, KeyTone> = {
  starter: "green",
  easy: "blue",
  medium: "sun",
  hard: "orange",
  expert: "paper",
  challenge: "night",
};

/**
 * Renders a row of squares that fill up with difficulty, so a band's rank is
 * readable by count and not only by plate colour.
 *
 * @param props - Rank of the band (0-based) and how many ranks exist.
 * @returns A decorative row of pips.
 */
function RankPips({ rank, total }: { rank: number; total: number }) {
  return (
    <span aria-hidden="true" className="flex gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="h-3 w-3 rounded-[2px] bg-ink" style={{ opacity: i <= rank ? 1 : 0.22 }} />
      ))}
    </span>
  );
}

/**
 * Lists the bundled levels grouped by difficulty band. Every level is a small
 * live picture of its own board, with its number in segment digits. Finished
 * levels carry a green check and their best move count (a shape cue, not
 * colour alone). Every level is open.
 *
 * @returns The level selection screen.
 */
export function LevelSelectPage() {
  const { t } = useI18n();
  const { progress } = useProgress();
  const solved = BUILT_IN_LEVELS.filter((level) => progress[level.id]).length;
  return (
    <div className="flex flex-col gap-6 pt-1">
      <div className="flex flex-col gap-4">
        <PlateKey
          to="/"
          icon="back"
          label={t("levels.back")}
          size="icon"
          tone="night"
          className="w-fit rtl:[&_svg]:-scale-x-100"
        />
        <h1 className="font-display text-4xl font-black uppercase leading-none" style={{ fontStretch: "125%" }}>
          {t("levels.title")}
        </h1>
        <p className="text-muted">{t("levels.intro")}</p>
        <LedMeter
          value={solved}
          max={BUILT_IN_LEVELS.length}
          label={t("levels.overall", { done: solved, total: BUILT_IN_LEVELS.length })}
        />
      </div>

      {getLevelsByDifficulty().map(({ difficulty, levels }) => {
        const bandSolved = levels.filter((level) => progress[level.id]).length;
        return (
          <section key={difficulty} aria-labelledby={`band-${difficulty}`} className="flex flex-col gap-4">
            <div className={`plate plate-${BAND_TONE[difficulty]} flex items-center justify-between gap-3 px-4 py-2.5`}>
              <div className="flex items-center gap-3">
                <RankPips rank={DIFFICULTY_ORDER.indexOf(difficulty)} total={DIFFICULTY_ORDER.length} />
                <h2
                  id={`band-${difficulty}`}
                  className="font-display text-xl font-black uppercase"
                  style={{ fontStretch: "118%" }}
                >
                  {t(`difficulty.${difficulty}` as const)}
                </h2>
              </div>
              <p className="text-sm font-bold tabular-nums">
                {t("levels.solvedCount", { done: bandSolved, total: levels.length })}
              </p>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.2rem,1fr))] gap-3">
              {levels.map((level) => {
                const n = getLevelNumber(level.id);
                const done = progress[level.id];
                return (
                  <li key={level.id}>
                    <Link
                      to={`/play/${level.id}`}
                      aria-label={`${t("levels.open", { n, title: level.title })}${done ? `. ${t("levels.completed", { n: done.bestMoves })}` : ""}`}
                      className="plate plate-night flex flex-col gap-2 p-2.5 transition-transform duration-100 active:translate-y-0.5 active:scale-[0.98]"
                    >
                      <BoardThumb level={level} className="w-full" />
                      <span className="well flex items-center justify-between px-2 py-1">
                        <SegmentDisplay value={n} digits={2} tone={done ? "green" : "paper"} height={22} />
                        {done ? (
                          <span
                            aria-hidden="true"
                            className="flex items-center gap-1 font-display text-sm font-black tabular-nums text-transit"
                          >
                            <Icon name="check" size={14} />
                            {done.bestMoves}
                          </span>
                        ) : null}
                      </span>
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
