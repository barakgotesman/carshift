import { Icon } from "../../components/common/Icon";
import { StarRating } from "../../components/common/StarRating";
import { getAchievement } from "../../game/achievements";
import type { MessageKey } from "../../i18n";
import { AchievementBadge } from "../achievements/AchievementBadge";
import { PlateKey } from "../../components/common/PlateKey";
import { SegmentClock, SegmentDisplay } from "../../components/common/SegmentDisplay";
import { useI18n } from "../../hooks/useI18n";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { starsFor } from "../../game/rating/stars";
import { formatTime } from "../../utils/format-time";

/** Props of {@link CompletionDialog}. */
export interface CompletionDialogProps {
  /** Number of the level just cleared; omitted for user-made maps, which have no pack number. */
  levelNumber?: number;
  /** Moves the player used. */
  moves: number;
  /** How long the run took, in milliseconds. */
  timeMs?: number;
  /** Solver's shortest solution length. It rates the run with stars and is shown next to the player's moves. */
  optimal?: number;
  /** The player's best move count for this level, including this run. */
  bestMoves: number;
  /** The player's fastest time for this level, including this run. */
  bestTimeMs?: number;
  /** This run set a new move-count record (or was the first clear). */
  newMovesRecord: boolean;
  /** This run set a new time record (or was the first timed clear). */
  newTimeRecord: boolean;
  /** This run earned the gold medal (shortest solution, no hint, undo or restart). */
  gold?: boolean;
  /** Ids of the achievements this run unlocked, listed under the stars. */
  achievements?: string[];
  /** Set when this clear counted as today's daily puzzle: the streak it reached. */
  daily?: { streak: number; newBest: boolean };
  /** Set when this clear counted toward today's gentle daily goal. */
  goal?: { count: number; target: number; completed: boolean; hintGranted: boolean };
  /** Set when this clear counted as this week's challenge. */
  weekly?: { moves: number; perfect: boolean };
  /** Id of the next level, or `undefined` after the last one. */
  nextLevelId?: string;
  /** True for a user-made map: the footer links to My Maps instead of the level list. */
  custom?: boolean;
  /**
   * Called instead of following the "next level" link, so the screen can slide to the next board.
   * Without it the link navigates normally.
   */
  onNext?(nextLevelId: string): void;
  onReplay(): void;
}

/** Plate-chip confetti colours (no flashing: slow fall, one pass). */
const CONFETTI = ["#ff5a1f", "#ffc72c", "#12b886", "#2663eb", "#ff5c93", "#7a4dff"] as const;
const CONFETTI_COUNT = 18;

/**
 * Decorative falling confetti. Positions and timings are derived from the
 * index (not random) so renders are stable and testable.
 *
 * @returns An aria-hidden layer of drifting enamel chips.
 */
function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: CONFETTI_COUNT }, (_, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={
            {
              left: `${(i * 37) % 100}%`,
              background: CONFETTI[i % CONFETTI.length],
              "--dur": `${4 + (i % 5) * 0.7}s`,
              "--delay": `${(i % 6) * 0.25}s`,
              "--drift": `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 8)}px`,
              "--spin": `${200 + (i % 5) * 60}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/**
 * Small badge for a new personal record. It carries a check mark and text, so
 * it is never conveyed by colour alone.
 *
 * @param props - The (localised) label.
 * @returns A badge element.
 */
function RecordTag({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-transit px-2 py-0.5 text-[0.7rem] font-black uppercase tracking-wide text-ink">
      <Icon name="check" size={12} />
      {label}
    </span>
  );
}

/**
 * Modal shown after the escape vehicle has left the board: a green CLEARED
 * plate drops in, the move count sits on a segment display, and the three
 * obvious next steps follow. A sun medal is struck onto the plate when the
 * shortest solution was used. On wide screens the result sits on the left and
 * the actions on the right, so the dialog stays short enough for a laptop.
 *
 * @param props - See {@link CompletionDialogProps}.
 * @returns An accessible modal dialog.
 */
export function CompletionDialog({
  levelNumber,
  moves,
  timeMs,
  optimal,
  bestMoves,
  bestTimeMs,
  newMovesRecord,
  newTimeRecord,
  nextLevelId,
  achievements = [],
  gold = false,
  daily,
  goal,
  weekly,
  custom = false,
  onNext,
  onReplay,
}: CompletionDialogProps) {
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const perfect = optimal !== undefined && moves <= optimal;
  // No optimum yet (a custom map whose search has not finished) means no rating, not a guess.
  const stars = optimal !== undefined ? starsFor(moves, optimal) : undefined;
  return (
    <div className="fixed inset-0 z-20 grid place-items-center overflow-y-auto bg-night/80 p-4">
      {reducedMotion ? null : <Confetti />}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="complete-title"
        className="plate-drop relative flex w-full max-w-sm flex-col gap-4 lg:grid lg:max-w-3xl lg:grid-cols-2 lg:items-center lg:gap-6 sm:landscape:grid sm:landscape:max-w-3xl sm:landscape:grid-cols-2 sm:landscape:items-center sm:landscape:gap-6"
      >
        {/* Banner and result stay together as one column on wide screens. */}
        <div className="flex flex-col gap-4">
        {/* `relative` anchors the medal to the banner, not to the whole dialog. */}
        <div className="plate plate-green bolts relative flex flex-col items-center gap-2 px-6 pb-4 pt-6 text-center sm:gap-3 sm:pb-5 sm:pt-7">
          {perfect ? (
            <span className="strike plate plate-sun absolute -top-5 end-3 grid h-16 w-16 place-items-center rounded-full text-center font-display text-[0.7rem] font-black uppercase leading-tight">
              {t(gold ? "complete.goldBadge" : "complete.perfectBadge")}
            </span>
          ) : null}
          <svg aria-hidden="true" width="84" height="32" viewBox="0 0 84 32" className="h-6 w-16 sm:h-8 sm:w-[84px]">
            <rect x="2" y="6" width="44" height="20" rx="6" fill="rgb(var(--c-orange))" />
            <rect x="10" y="10" width="11" height="12" rx="2" fill="#e9f2ff" />
            <polygon points="52,4 82,16 52,28 52,21 34,21 34,11 52,11" fill="rgb(var(--c-ink))" />
          </svg>
          <h2
            id="complete-title"
            className="font-display text-2xl font-black uppercase leading-none sm:text-3xl"
            style={{ fontStretch: "120%" }}
          >
            {t("complete.title")}
          </h2>
          {/* Which level was cleared; the HUD behind the dialog is dimmed, so say it here too. */}
          {levelNumber !== undefined ? (
            <p className="font-display text-lg font-black uppercase leading-none tracking-wide">
              {t("game.levelHeading", { n: levelNumber })}
            </p>
          ) : null}
          {stars !== undefined ? (
            <StarRating stars={stars} size={32} animate={!reducedMotion} gold={gold} label={t("complete.stars", { n: stars })} />
          ) : null}
          {gold ? (
            <p className="text-sm font-bold">{t("complete.goldNote")}</p>
          ) : null}
          {daily ? (
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Icon name="flame" size={16} />
              <span>
                {t("complete.dailyDone", { n: daily.streak })}
                {daily.newBest && daily.streak > 1 ? ` ${t("complete.dailyBest")}` : ""}
              </span>
            </p>
          ) : null}
          {weekly ? (
            <p role="status" className="flex items-center gap-1.5 text-sm font-bold">
              <Icon name="medal" size={16} />
              <span>{t(weekly.perfect ? "complete.weeklyPerfect" : "complete.weeklyDone")}</span>
            </p>
          ) : null}
          {/* Goal line: plain progress while it is under way, a warm note when it is reached. The
              dialog is only mounted after the clear, so role="status" is announced once. */}
          {goal ? (
            <p role="status" className="flex items-center gap-1.5 text-sm font-bold">
              <Icon name="check" size={16} />
              <span>
                {goal.completed
                  ? t(goal.hintGranted ? "complete.goalDone" : "complete.goalDoneFull")
                  : t("complete.goalProgress", { n: goal.count, total: goal.target })}
              </span>
            </p>
          ) : null}
        </div>

        <div className="plate plate-night flex flex-col gap-2.5 p-3 sm:gap-3 sm:p-4">
          {/* This run. */}
          <div className="flex items-start justify-around gap-3">
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">{t("hud.moves")}</span>
              <span className="well px-3 py-2">
                <SegmentDisplay value={moves} digits={3} tone="sun" height={34} />
              </span>
            </div>
            {timeMs !== undefined ? (
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">{t("hud.time")}</span>
                <span className="well px-3 py-2">
                  <SegmentClock ms={timeMs} tone="paper" height={34} />
                  <span className="sr-only">{formatTime(timeMs, true)}</span>
                </span>
              </div>
            ) : null}
          </div>

          {/* Personal records (these include this run, so a new record shows as the best). One compact
              row: the label, then each best with its record tag, wrapping on the narrowest phones. */}
          <div className="well flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-3 py-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">{t("complete.yourBest")}</span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-lg font-black tabular-nums">{bestMoves}</span>
                <span className="text-xs text-muted">{t("complete.bestMoves")}</span>
                {newMovesRecord ? <RecordTag label={t("complete.newRecord")} /> : null}
              </div>
              {bestTimeMs !== undefined ? (
                <div className="flex items-center gap-1.5">
                  <span dir="ltr" className="font-display text-lg font-black tabular-nums">
                    {formatTime(bestTimeMs, true)}
                  </span>
                  <span className="text-xs text-muted">{t("complete.bestTime")}</span>
                  {newTimeRecord ? <RecordTag label={t("complete.newRecord")} /> : null}
                </div>
              ) : null}
            </div>
          </div>

          {/* New achievements: a medal and a name each, with a way to the full list. */}
          {achievements.length > 0 ? (
            <div role="status" className="well flex flex-col gap-2 px-3 py-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">{t("ach.complete")}</span>
              <ul className="flex flex-col gap-2">
                {achievements.map((id) => {
                  const definition = getAchievement(id);
                  return definition ? (
                    <li key={id} className="flex items-center gap-3">
                      <AchievementBadge icon={definition.icon} unlocked size={36} />
                      <span className="flex min-w-0 flex-col leading-tight">
                        <span className="font-display text-base font-black">{t(`ach.${id}.name` as MessageKey)}</span>
                        <span className="text-xs text-muted">{t(`ach.${id}.desc` as MessageKey)}</span>
                      </span>
                    </li>
                  ) : null;
                })}
              </ul>
            </div>
          ) : null}

          <div className="flex flex-col gap-1 text-center">
            {/* The player's result and the shortest possible one share a line, so they are easy to compare.
                The shortest is a small pill: if the line is too narrow it drops below as a whole. */}
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
              <p className="font-semibold">{t("complete.moves", { n: moves })}</p>
              {optimal !== undefined ? (
                <span className="well px-2.5 py-0.5 text-xs font-bold text-sun">
                  {t("complete.optimal", { n: optimal })}
                </span>
              ) : null}
            </div>
            {perfect ? <p className="text-muted">{t("complete.perfect")}</p> : null}
            {/* Name the target so the player knows what earns the third star. */}
            {stars !== undefined && stars < 3 && optimal !== undefined ? (
              <p className="text-xs text-muted">{t("complete.starsHint", { n: optimal })}</p>
            ) : null}
            {nextLevelId ? null : <p className="text-muted">{t(custom ? "complete.mapDone" : "complete.allDone")}</p>}
          </div>
        </div>
        </div>

        <div className="flex flex-col gap-3">
          {nextLevelId ? (
            // Focus the main call to action so keyboard users can continue immediately.
            <PlateKey
              to={`/play/${nextLevelId}`}
              autoFocus
              tone="orange"
              size="lg"
              icon="play"
              onClick={
                onNext
                  ? (event) => {
                      // Keep the link for keyboard and new-tab use; a plain click slides to the next board instead.
                      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                      event.preventDefault();
                      onNext(nextLevelId);
                    }
                  : undefined
              }
            >
              {t("complete.next")}
            </PlateKey>
          ) : null}
          {/* Side by side on phones (saves a row); stacked in the wide layouts, where there is room. */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 sm:landscape:grid-cols-1">
          <PlateKey
            autoFocus={!nextLevelId}
            tone={nextLevelId ? "paper" : "orange"}
            size={nextLevelId ? "md" : "lg"}
            icon="restart"
            onClick={onReplay}
          >
            {t("complete.replay")}
          </PlateKey>
          {/* The key's own icon prop lays icon and label out in a row; a child icon would stack above the text. */}
          <PlateKey to={custom ? "/my-maps" : "/levels"} tone="night" icon="levels">
            {t(custom ? "complete.myMaps" : "complete.levels")}
          </PlateKey>
          </div>
        </div>
      </div>
    </div>
  );
}
