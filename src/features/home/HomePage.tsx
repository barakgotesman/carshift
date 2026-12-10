import { BoardThumb, type LaneSlide } from "../../components/common/BoardThumb";
import { Icon } from "../../components/common/Icon";
import { LedMeter } from "../../components/common/LedMeter";
import { PlateKey } from "../../components/common/PlateKey";
import { BUILT_IN_LEVELS, getContinueLevel, getLevelNumber } from "../../data/level-packs";
import { ACHIEVEMENTS } from "../../game/achievements";
import type { LevelDefinition } from "../../game/engine";
import { useAchievements } from "../../hooks/useAchievements";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";
import type { MessageKey } from "../../i18n";
import { CloudStatusIcon } from "../cloud/CloudStatusIcon";
import { InstallAppButton } from "./InstallAppButton";
import { SignInPrompt } from "../cloud/SignInPrompt";

/** Areas that stay locked until their phase is built. */
const UPCOMING: MessageKey[] = ["home.featured"];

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
 * Home screen: a title screen where the puzzle is already playing, one big
 * Play/Continue key with an overall progress meter, and plates for the other
 * areas. Not-yet-built areas are locked and hatched, never dead links.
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
          <p className="max-w-prose text-muted">{t("home.intro")}</p>
          <p className="well self-start px-3 py-1.5 font-display text-sm font-black uppercase tracking-wider text-sun">
            {t("app.tagline")}
          </p>
        </div>
      </section>

      {/* Right-hand column on wide screens; a plain continuation of the stack on phones. */}
      <div className="flex flex-col gap-5 lg:min-h-0 lg:justify-center lg:gap-6">
      <section className="rise-in flex flex-col gap-4" style={{ "--delay": "0.05s" } as React.CSSProperties}>
        {target ? (
          <PlateKey to={`/play/${target.id}`} tone="orange" size="lg" icon="play" className="w-full">
            {hasProgress ? t("home.continueLevel", { n: getLevelNumber(target.id) }) : t("home.play")}
          </PlateKey>
        ) : null}
        <LedMeter
          value={solved}
          max={BUILT_IN_LEVELS.length}
          label={t("home.progress", { done: solved, total: BUILT_IN_LEVELS.length })}
        />
      </section>

      <ul className="rise-in grid grid-cols-2 gap-4" style={{ "--delay": "0.12s" } as React.CSSProperties}>
        <li className="flex">
          <PlateKey to="/levels" tone="blue" size="md" icon="levels" className="w-full">
            {t("home.levels")}
          </PlateKey>
        </li>
        <li className="flex">
          <PlateKey to="/create" tone="orange" size="md" icon="levels" className="w-full">
            {t("home.creator")}
          </PlateKey>
        </li>
        <li className="flex">
          <PlateKey to="/my-maps" tone="green" size="md" icon="play" className="w-full">
            {t("home.myMaps")}
          </PlateKey>
        </li>
        <li className="flex">
          <PlateKey to="/settings" tone="night" size="md" icon="settings" className="w-full">
            {t("home.settings")}
          </PlateKey>
        </li>
        <li className="col-span-2 flex">
          <PlateKey to="/achievements" tone="paper" size="md" icon="star" className="w-full">
            {/* The count is a number: keep it left-to-right in Hebrew. */}
            {t("home.achievements")} <span dir="ltr">({earned}/{ACHIEVEMENTS.length})</span>
          </PlateKey>
        </li>
      </ul>

      {/* Phones only (it renders nothing elsewhere or once the game is installed). */}
      <InstallAppButton />

      {/* One quiet strip for everything still locked, so the fold belongs to the real actions. */}
      <section
        aria-label={t("home.comingSoon")}
        className="rise-in plate plate-night hatched flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
        style={{ "--delay": "0.19s" } as React.CSSProperties}
      >
        <p className="text-xs font-bold uppercase tracking-wider text-muted">{t("home.comingSoon")}</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {UPCOMING.map((key) => (
            <li key={key} className="flex items-center gap-1.5 text-sm font-semibold opacity-80">
              <Icon name="lock" size={14} />
              {t(key)}
            </li>
          ))}
        </ul>
      </section>

      <SignInPrompt solved={solved} />

      <div className="flex items-center gap-3">
        <CloudStatusIcon />
        <p className="text-sm text-muted">{t(cloudAvailable ? "home.localNoteCloud" : "home.localNote")}</p>
      </div>
      </div>
    </div>
  );
}
