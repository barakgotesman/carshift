import { BoardThumb, type LaneSlide } from "../../components/common/BoardThumb";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { Icon, type IconName } from "../../components/common/Icon";
import { LedMeter } from "../../components/common/LedMeter";
import { PlateKey } from "../../components/common/PlateKey";
import { BUILT_IN_LEVELS, getContinueLevel, getLevelNumber } from "../../data/level-packs";
import { ACHIEVEMENTS } from "../../game/achievements";
import type { LevelDefinition } from "../../game/engine";
import { useAchievements } from "../../hooks/useAchievements";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";
import { CloudStatusIcon } from "../cloud/CloudStatusIcon";
import { DailyCard } from "./DailyCard";
import { InstallAppButton } from "./InstallAppButton";
import { WeeklyCard } from "./WeeklyCard";
import { SignInPrompt } from "../cloud/SignInPrompt";

/**
 * Title-screen board. It is decoration, not a playable level: every vehicle
 * has room to shuffle without touching another, so the loop never overlaps.
 */
const HERO_LEVEL: LevelDefinition = {
  schemaVersion: 1,
  id: "title-screen",
  title: "Title screen",
  difficulty: "starter",
  board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
  escapeVehicleId: "escape",
  vehicles: [
    { id: "escape", kind: "escape", row: 2, col: 0, length: 2, orientation: "horizontal" },
    { id: "truck", kind: "truck", row: 1, col: 3, length: 3, orientation: "vertical" },
    { id: "a", kind: "car", row: 0, col: 1, length: 2, orientation: "horizontal" },
    { id: "c", kind: "car", row: 0, col: 5, length: 2, orientation: "vertical" },
    { id: "d", kind: "truck", row: 4, col: 0, length: 3, orientation: "horizontal" },
    { id: "e", kind: "car", row: 5, col: 3, length: 2, orientation: "horizontal" },
    { id: "f", kind: "car", row: 4, col: 5, length: 2, orientation: "vertical" },
  ],
};

/** Idle shuffles: each vehicle drifts a few cells along its own lane, out of step with the others. */
const HERO_SLIDES: Record<string, LaneSlide> = {
  escape: { distance: 1, duration: 5.2 },
  truck: { distance: 1, duration: 6.6 },
  a: { distance: 2, duration: 7.4 },
  c: { distance: 2, duration: 6 },
  // Slides left (negative): car "f" is parked in the bottom-right corner, so a rightward
  // slide would drive "e" into it. The bottom row to the left is empty.
  e: { distance: -2, duration: 8 },
};

/**
 * A quiet text link with a small icon, for places that deserve a way in but not a button.
 *
 * @param props.to - Route to open.
 * @param props.icon - Pictogram shown before the text.
 * @param props.className - Extra classes (for example to hide it on wide screens).
 * @param props.children - The link text.
 * @returns The link.
 */
function QuietLink({
  to,
  icon,
  className = "",
  children,
}: {
  to: string;
  icon: IconName;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className={`inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-muted underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}
    >
      <Icon name={icon} size={16} />
      {children}
    </Link>
  );
}

/**
 * Home screen: a title screen where the puzzle is already playing, one big Play/Continue key, the
 * jam of the day as a single tappable card, and a progress meter that leads to the level list. The
 * header menu already reaches Levels, My Maps and How to play, so Home does not repeat them as keys.
 *
 * @returns The home screen.
 */
export function HomePage() {
  const { t } = useI18n();
  const { progress, lastPlayed } = useProgress();
  const { available: cloudAvailable } = useCloudSync();
  const { data: achievements } = useAchievements();
  const earned = ACHIEVEMENTS.filter((definition) => achievements.unlocked[definition.id] !== undefined).length;
  const hasProgress = lastPlayed !== undefined || Object.keys(progress).length > 0;
  // With saved progress the primary action resumes; otherwise it starts level 1.
  const target = hasProgress
    ? getContinueLevel(new Set(Object.keys(progress)), lastPlayed)
    : BUILT_IN_LEVELS[0];
  const solved = BUILT_IN_LEVELS.filter((level) => progress[level.id]).length;

  return (
    // Wide screens: header, hero and footer together are exactly one viewport tall, so there is no
    // scrolling. The 3rem is the page's top and bottom padding (1.5rem each). The hero plate fills the height and its board scales to fit.
    <div className="flex flex-col gap-5 pt-1 lg:grid lg:h-[calc(100dvh-var(--site-header-h)-var(--site-footer-h)-3rem)] lg:min-h-[32rem] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:items-stretch lg:gap-10 lg:pt-0">
      <section className="plate plate-night bolts flex flex-col gap-4 p-5 lg:min-h-0 lg:gap-5 lg:p-7">
        <div className="lg:flex lg:min-h-0 lg:flex-1 lg:items-center lg:justify-center">
          <BoardThumb level={HERO_LEVEL} slides={HERO_SLIDES} animateGate className="mx-auto w-full max-w-[22rem] lg:mx-0 lg:h-full lg:w-auto lg:max-w-full" />
        </div>
        <div className="flex flex-col gap-2">
          <h1
            className="font-display text-[1.9rem] font-black uppercase leading-[1.04] sm:text-5xl lg:text-4xl xl:text-5xl"
            style={{ fontStretch: "122%" }}
          >
            {t("home.heading")}
          </h1>
          {/* The tagline lives in the footer, so it is not repeated here. */}
          <p className="max-w-prose text-muted">{t("home.intro", { n: BUILT_IN_LEVELS.length })}</p>
        </div>
      </section>

      {/* Right-hand column on wide screens; a plain continuation of the stack on phones. */}
      <div className="flex flex-col gap-5 lg:min-h-0 lg:justify-center lg:gap-6">
      <section className="rise-in flex flex-col gap-4" style={{ "--delay": "0.05s" } as React.CSSProperties}>
        {target ? (
          <PlateKey to={`/play/${target.id}`} tone="orange" size="lg" icon="go" className="w-full">
            {hasProgress ? t("home.continueLevel", { n: getLevelNumber(target.id) }) : t("home.play")}
          </PlateKey>
        ) : null}
        {/* Progress doubles as the way to the level list, so Home needs no separate Levels key. The
            achievements count stays beside it as a small link instead of a full-size key. */}
        <div className="flex items-end gap-3">
          <Link
            to="/levels"
            className="min-w-0 flex-1 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <LedMeter
              value={solved}
              max={BUILT_IN_LEVELS.length}
              label={t("home.progress", { done: solved, total: BUILT_IN_LEVELS.length })}
              hint={t("home.allLevels")}
            />
          </Link>
          <Link
            to="/achievements"
            aria-label={`${t("home.achievements")}: ${earned}/${ACHIEVEMENTS.length}`}
            title={t("home.achievements")}
            className="well flex min-h-12 shrink-0 items-center gap-1.5 px-3 font-display text-sm font-black tabular-nums text-sun focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Icon name="medal" size={20} />
            {/* The count is a number: keep it left-to-right in Hebrew. */}
            <span dir="ltr">
              {earned}/{ACHIEVEMENTS.length}
            </span>
          </Link>
        </div>
      </section>

      <DailyCard />
      <WeeklyCard />

      {/* Multiplayer: a race or a shared board with friends (no account needed). */}
      <PlateKey to="/together" tone="blue" icon="play" className="w-full">
        {t("home.together")}
      </PlateKey>

      {/* No big keys for places the header menu already reaches. A new player gets one quiet nudge
          towards the lessons; phones, where the menu is folded away, also get quiet links to the rest. */}
      <div className="flex flex-wrap items-center gap-x-5">
        {hasProgress ? null : (
          <QuietLink to="/how-to-play" icon="help">
            {t("home.newHere")}
          </QuietLink>
        )}
        <QuietLink to="/my-maps" icon="maps" className="md:hidden">
          {t("home.myMaps")}
        </QuietLink>
        {hasProgress ? (
          <QuietLink to="/how-to-play" icon="help" className="md:hidden">
            {t("nav.howToPlay")}
          </QuietLink>
        ) : null}
      </div>

      {/* Phones only (it renders nothing elsewhere or once the game is installed). */}
      <InstallAppButton />

      <SignInPrompt solved={solved} />

      <div className="flex items-center gap-3">
        <CloudStatusIcon />
        <p className="text-sm text-muted">{t(cloudAvailable ? "home.localNoteCloud" : "home.localNote")}</p>
      </div>
      </div>
    </div>
  );
}
