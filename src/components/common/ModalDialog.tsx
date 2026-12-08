import { useEffect, useId, useRef, type ReactNode } from "react";

/** Props of {@link ModalDialog}. */
export interface ModalDialogProps {
  /** Heading shown at the top and used as the dialog's accessible name. */
  title: string;
  /**
   * Called when the player presses Escape. Leave it out for a dialog that must be answered
   * with one of its own buttons.
   */
  onEscape?: () => void;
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
export function ModalDialog({ title, onEscape, children }: ModalDialogProps) {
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
        className="plate-drop relative flex w-full max-w-md flex-col gap-4 outline-none"
      >
        <div className="plate plate-night bolts flex flex-col gap-3 px-5 pb-5 pt-6">
          <h2
            id={titleId}
            className="font-display text-2xl font-black uppercase leading-tight"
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
