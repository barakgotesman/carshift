import { PlateKey } from "../../components/common/PlateKey";
import { SegmentDisplay } from "../../components/common/SegmentDisplay";
import { useI18n } from "../../hooks/useI18n";
import { useReducedMotion } from "../../hooks/useReducedMotion";

/** Props of {@link CompletionDialog}. */
export interface CompletionDialogProps {
  /** Moves the player used. */
  moves: number;
  /** Shortest solution length, when the solver has verified it. */
  optimal?: number;
  /** Id of the next level, or `undefined` after the last one. */
  nextLevelId?: string;
  /** True for a user-made map: the footer links to My Maps instead of the level list. */
  custom?: boolean;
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
 * Modal shown after the escape vehicle has left the board: a green CLEARED
 * plate drops in, the move count sits on a segment display, and the three
 * obvious next steps follow. A sun medal is struck onto the plate when the
 * shortest solution was used. On wide screens the result sits on the left and
 * the actions on the right, so the dialog stays short enough for a laptop.
 *
 * @param props - See {@link CompletionDialogProps}.
 * @returns An accessible modal dialog.
 */
export function CompletionDialog({ moves, optimal, nextLevelId, custom = false, onReplay }: CompletionDialogProps) {
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const perfect = optimal !== undefined && moves <= optimal;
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
        <div className="plate plate-green bolts relative flex flex-col items-center gap-3 px-6 pb-5 pt-7 text-center">
          {perfect ? (
            <span className="strike plate plate-sun absolute -top-5 end-3 grid h-16 w-16 place-items-center rounded-full text-center font-display text-[0.7rem] font-black uppercase leading-tight">
              {t("complete.perfectBadge")}
            </span>
          ) : null}
          <svg aria-hidden="true" width="84" height="32" viewBox="0 0 84 32">
            <rect x="2" y="6" width="44" height="20" rx="6" fill="rgb(var(--c-orange))" />
            <rect x="10" y="10" width="11" height="12" rx="2" fill="#e9f2ff" />
            <polygon points="52,4 82,16 52,28 52,21 34,21 34,11 52,11" fill="rgb(var(--c-ink))" />
          </svg>
          <h2
            id="complete-title"
            className="font-display text-3xl font-black uppercase leading-none"
            style={{ fontStretch: "120%" }}
          >
            {t("complete.title")}
          </h2>
        </div>

        <div className="plate plate-night flex flex-col gap-3 p-4">
          <div className="flex items-center justify-around gap-3">
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">{t("hud.moves")}</span>
              <span className="well px-3 py-2">
                <SegmentDisplay value={moves} digits={3} tone="sun" height={34} />
              </span>
            </div>
            {optimal !== undefined ? (
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">{t("hud.best")}</span>
                <span className="well px-3 py-2">
                  <SegmentDisplay value={optimal} digits={3} tone="green" height={34} />
                </span>
              </div>
            ) : null}
          </div>
          <div className="flex flex-col gap-1 text-center">
            <p className="font-semibold">{t("complete.moves", { n: moves })}</p>
            {perfect ? (
              <p className="text-muted">{t("complete.perfect")}</p>
            ) : optimal !== undefined ? (
              <p className="text-muted">{t("complete.best", { n: optimal })}</p>
            ) : null}
            {nextLevelId ? null : <p className="text-muted">{t(custom ? "complete.mapDone" : "complete.allDone")}</p>}
          </div>
        </div>

        </div>

        <div className="flex flex-col gap-3">
          {nextLevelId ? (
            // Focus the main call to action so keyboard users can continue immediately.
            <PlateKey to={`/play/${nextLevelId}`} autoFocus tone="orange" size="lg" icon="play">
              {t("complete.next")}
            </PlateKey>
          ) : null}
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
  );
}
