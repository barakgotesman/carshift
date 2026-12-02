import { ToyButton } from "../../components/common/ToyButton";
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
  onReplay(): void;
}

/** Paper-confetti colours (toy palette, no flashing: slow fall, one pass). */
const CONFETTI = ["#e8452c", "#f2b632", "#3fb68b", "#4a9fe0", "#ee7bb0", "#8a6fd1"] as const;
const CONFETTI_COUNT = 18;

/**
 * Decorative falling confetti. Positions and timings are derived from the
 * index (not random) so renders are stable and testable.
 *
 * @returns An aria-hidden layer of drifting paper squares.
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
 * Modal shown after the escape vehicle has left the board: short, positive
 * feedback, the move count, and the three obvious next steps. A tomato
 * "PERFECT" sticker is stamped on when the shortest solution was used.
 *
 * @param props - See {@link CompletionDialogProps}.
 * @returns An accessible modal dialog.
 */
export function CompletionDialog({ moves, optimal, nextLevelId, onReplay }: CompletionDialogProps) {
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const perfect = optimal !== undefined && moves <= optimal;
  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-ink/55 p-4">
      {reducedMotion ? null : <Confetti />}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="complete-title"
        className="pop-in relative flex w-full max-w-sm flex-col gap-4 rounded-card border-2 border-ink bg-surface p-6 text-center shadow-[0_8px_0_rgb(var(--c-ink))]"
      >
        {perfect ? (
          <span className="stamp absolute -top-5 end-4 rounded-lg border-2 border-ink bg-escape px-3 py-1 font-display text-lg font-extrabold uppercase text-ink shadow-[0_3px_0_rgb(var(--c-ink))]">
            {t("complete.perfectBadge")}
          </span>
        ) : null}
        <h2 id="complete-title" className="font-display text-3xl font-extrabold">
          {t("complete.title")}
        </h2>
        <div className="flex flex-col gap-1 text-muted">
          <p className="font-semibold text-ink">{t("complete.moves", { n: moves })}</p>
          {perfect ? (
            <p>{t("complete.perfect")}</p>
          ) : optimal !== undefined ? (
            <p>{t("complete.best", { n: optimal })}</p>
          ) : null}
          {nextLevelId ? null : <p>{t("complete.allDone")}</p>}
        </div>
        <div className="flex flex-col gap-3">
          {nextLevelId ? (
            // Focus the main call to action so keyboard users can continue immediately.
            <ToyButton to={`/play/${nextLevelId}`} autoFocus variant="accent" size="lg">
              {t("complete.next")}
            </ToyButton>
          ) : null}
          <ToyButton
            autoFocus={!nextLevelId}
            variant={nextLevelId ? "secondary" : "accent"}
            size={nextLevelId ? "md" : "lg"}
            onClick={onReplay}
          >
            {t("complete.replay")}
          </ToyButton>
          <ToyButton to="/levels" variant="secondary">
            {t("complete.levels")}
          </ToyButton>
        </div>
      </div>
    </div>
  );
}
