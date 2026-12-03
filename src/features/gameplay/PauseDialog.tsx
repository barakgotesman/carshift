import { useEffect } from "react";
import { PlateKey } from "../../components/common/PlateKey";
import { SegmentClock } from "../../components/common/SegmentDisplay";
import { useI18n } from "../../hooks/useI18n";
import { formatTime } from "../../utils/format-time";

/** Props of {@link PauseDialog}. */
export interface PauseDialogProps {
  /** Time counted so far, in milliseconds. */
  elapsedMs: number;
  /** Where "leave" goes: the level list, or My Maps for a user-made map. */
  leaveTo: string;
  leaveLabel: string;
  onResume(): void;
  onRestart(): void;
}

/**
 * Modal shown while the game is paused. It covers the board almost fully, so
 * pausing cannot be used to study the puzzle while the clock is stopped.
 * Resume has focus; Escape also resumes.
 *
 * @param props - See {@link PauseDialogProps}.
 * @returns An accessible modal dialog.
 */
export function PauseDialog({ elapsedMs, leaveTo, leaveLabel, onResume, onRestart }: PauseDialogProps) {
  const { t } = useI18n();

  // Escape is the natural "get me out of here" key for a modal.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onResume();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onResume]);

  return (
    <div className="fixed inset-0 z-20 grid place-items-center overflow-y-auto bg-night p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="plate-drop relative flex w-full max-w-sm flex-col gap-4"
      >
        <div className="plate plate-night bolts flex flex-col items-center gap-3 px-6 pb-5 pt-7 text-center">
          <h2
            id="pause-title"
            className="font-display text-3xl font-black uppercase leading-none"
            style={{ fontStretch: "120%" }}
          >
            {t("pause.title")}
          </h2>
          <p className="well px-4 py-2">
            <SegmentClock ms={elapsedMs} tone="paper" height={40} />
            <span className="sr-only">{formatTime(elapsedMs)}</span>
          </p>
          <p className="text-sm text-muted">{t("pause.note")}</p>
        </div>
        <div className="flex flex-col gap-3">
          <PlateKey autoFocus tone="orange" size="lg" icon="play" onClick={onResume}>
            {t("pause.resume")}
          </PlateKey>
          <PlateKey icon="restart" onClick={onRestart}>
            {t("game.restart")}
          </PlateKey>
          {/* The key's own icon prop lays icon and label out in a row; a child icon would stack above the text. */}
          <PlateKey to={leaveTo} tone="night" icon="levels">
            {leaveLabel}
          </PlateKey>
        </div>
      </div>
    </div>
  );
}
