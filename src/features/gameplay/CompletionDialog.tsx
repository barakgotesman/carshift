import { Link } from "react-router-dom";
import { useI18n } from "../../hooks/useI18n";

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

const PRIMARY =
  "inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-brand px-4 font-semibold text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const SECONDARY =
  "inline-flex min-h-12 w-full items-center justify-center rounded-2xl border border-line bg-surface px-4 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

/**
 * Modal shown after the escape vehicle has left the board: short, positive
 * feedback, the move count, and the three obvious next steps.
 *
 * @param props - See {@link CompletionDialogProps}.
 * @returns An accessible modal dialog.
 */
export function CompletionDialog({ moves, optimal, nextLevelId, onReplay }: CompletionDialogProps) {
  const { t } = useI18n();
  const perfect = optimal !== undefined && moves <= optimal;
  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="complete-title"
        className="pop-in flex w-full max-w-sm flex-col gap-4 rounded-card bg-surface p-6 text-center shadow-xl"
      >
        <h2 id="complete-title" className="text-2xl font-extrabold">
          {t("complete.title")}
        </h2>
        <div className="flex flex-col gap-1 text-muted">
          <p>{t("complete.moves", { n: moves })}</p>
          {perfect ? (
            <p className="font-semibold text-ink">{t("complete.perfect")}</p>
          ) : optimal !== undefined ? (
            <p>{t("complete.best", { n: optimal })}</p>
          ) : null}
          {nextLevelId ? null : <p>{t("complete.allDone")}</p>}
        </div>
        <div className="flex flex-col gap-2">
          {nextLevelId ? (
            // Focus the main call to action so keyboard users can continue immediately.
            <Link to={`/play/${nextLevelId}`} autoFocus className={PRIMARY}>
              {t("complete.next")}
            </Link>
          ) : null}
          <button type="button" autoFocus={!nextLevelId} onClick={onReplay} className={nextLevelId ? SECONDARY : PRIMARY}>
            {t("complete.replay")}
          </button>
          <Link to="/levels" className={SECONDARY}>
            {t("complete.levels")}
          </Link>
        </div>
      </div>
    </div>
  );
}
