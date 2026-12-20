import { useEffect, useId, useRef, type ReactNode } from "react";
import { useI18n } from "../../hooks/useI18n";
import { Icon } from "./Icon";

/** Props of {@link ModalDialog}. */
export interface ModalDialogProps {
  /** Heading shown at the top and used as the dialog's accessible name. */
  title: string;
  /**
   * Called when the player presses Escape. Leave it out for a dialog that must be answered
   * with one of its own buttons.
   */
  onEscape?: () => void;
  /**
   * When given, an X button sits in the top corner and calls this. Leave it out for a dialog that
   * must be answered with one of its own buttons.
   */
  onClose?: () => void;
  /** `wide` lets the dialog grow to a two-column layout on desktop (phones are unchanged). */
  size?: "md" | "wide";
  children: ReactNode;
}

/**
 * A modal dialog in the game's plate style: a dimmed full-screen layer, a bolted plate with
 * the title, and the content below it. Focus moves to the dialog itself when it opens, so no
 * answer is preselected and a keyboard or screen reader player starts at the question.
 *
 * @param props - See {@link ModalDialogProps}.
 * @returns An accessible modal dialog.
 */
export function ModalDialog({ title, onEscape, onClose, size = "md", children }: ModalDialogProps) {
  const { t } = useI18n();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  // Start at the question, not on one of the answers.
  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  // Escape is the natural "get me out of here" key for a modal.
  useEffect(() => {
    if (!onEscape) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onEscape();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onEscape]);

  return (
    <div className="fixed inset-0 z-30 grid place-items-center overflow-y-auto bg-night/85 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`plate-drop relative flex w-full flex-col gap-4 outline-none ${
          size === "wide" ? "max-w-md lg:max-w-3xl" : "max-w-md"
        }`}
      >
        <div className="plate plate-night bolts relative flex flex-col gap-3 px-5 pb-5 pt-6">
          {onClose ? (
            // Logical offsets, so the X sits in the corner on the reading side in Hebrew too. 44px target.
            <button
              type="button"
              onClick={onClose}
              aria-label={t("dialog.close")}
              title={t("dialog.close")}
              className="absolute end-2 top-2 grid h-11 w-11 place-items-center rounded-lg text-paper hover:bg-paper/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Icon name="close" size={20} />
            </button>
          ) : null}
          <h2
            id={titleId}
            // Room for the X so a long title never runs under it.
            className={`font-display text-2xl font-black uppercase leading-tight ${onClose ? "pe-10" : ""}`}
            style={{ fontStretch: "118%" }}
          >
            {title}
          </h2>
          {children}
        </div>
      </div>
    </div>
  );
}
