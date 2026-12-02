import { Link } from "react-router-dom";
import { ProgressTrack } from "../../components/common/ProgressTrack";
import { ToyButton } from "../../components/common/ToyButton";
import { BUILT_IN_LEVELS, getContinueLevel } from "../../data/level-packs";
import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";
import type { MessageKey } from "../../i18n";
import { HeroDiorama } from "./HeroDiorama";

/** Tiles that stay disabled until their phase is built. */
const UPCOMING: MessageKey[] = ["home.featured", "home.creator", "home.myMaps"];

const TILE =
  "toy-press relative flex min-h-24 flex-col justify-end rounded-card border-2 border-ink p-4 text-start font-display text-xl font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

/**
 * Home screen: a toy-diorama hero, one big Play/Continue action with overall
 * progress, and tiles for the other areas. Not-yet-built areas are disabled
 * and labelled with a "coming soon" tape, never dead links.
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
  const solved = BUILT_IN_LEVELS.filter((level) => progress[level.id]).length;

  return (
    <div className="flex flex-col gap-6 pt-2">
      <section className="relative flex flex-col gap-4">
        <p className="-rotate-2 self-start rounded-lg border-2 border-ink bg-[#f2b632] px-3 py-1 font-display text-base font-extrabold shadow-[0_3px_0_rgb(var(--c-ink))]">
          {t("app.tagline")}
        </p>
        <HeroDiorama />
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] sm:text-5xl">{t("home.heading")}</h1>
          <p className="max-w-prose text-muted">{t("home.intro")}</p>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-card border-2 border-ink bg-cardboard p-4 shadow-[0_5px_0_rgb(var(--c-ink))]">
        {target ? (
          <ToyButton to={`/play/${target.id}`} variant="accent" size="lg" className="w-full">
            {t(hasProgress ? "home.continue" : "home.play")}
          </ToyButton>
        ) : null}
        <ProgressTrack
          value={solved}
          max={BUILT_IN_LEVELS.length}
          label={t("home.progress", { done: solved, total: BUILT_IN_LEVELS.length })}
        />
      </section>

      <ul className="grid grid-cols-2 gap-3">
        <li>
          <Link to="/levels" className={`${TILE} h-full bg-brand text-brand-ink`}>
            {t("home.levels")}
          </Link>
        </li>
        <li>
          <Link to="/settings" className={`${TILE} h-full bg-surface`}>
            {t("home.settings")}
          </Link>
        </li>
        {UPCOMING.map((key) => (
          <li key={key}>
            {/* Disabled until the matching phase lands; never a dead link. */}
            <button type="button" disabled className={`${TILE} h-full w-full cursor-not-allowed bg-surface/70`}>
              <span className="absolute end-3 top-3 -rotate-3 rounded-md border-2 border-ink bg-[#f2b632] px-2 py-0.5 font-sans text-[11px] font-bold">
                {t("home.comingSoon")}
              </span>
              {t(key)}
            </button>
          </li>
        ))}
      </ul>

      <p className="text-sm text-muted">{t("home.localNote")}</p>
    </div>
  );
}
