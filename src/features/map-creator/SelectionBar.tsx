import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";

/** Props of {@link SelectionBar}. */
export interface SelectionBarProps {
  /** Display name of the selected vehicle (for the toolbar's accessible name). */
  name: string;
  /** The escape vehicle is already the escape vehicle and can never be deleted. */
  isEscape: boolean;
  /** A rock or a broken car: it can never be the escape vehicle. */
  isBlock?: boolean;
  /** Whether turning it makes sense (a rock has no direction). */
  canRotate?: boolean;
  onRotate(): void;
  onMakeEscape(): void;
  onDelete(): void;
  /** Deselects the vehicle and closes the toolbar. */
  onDone(): void;
}

/**
 * The actions for the vehicle selected on the editor board: rotate, make it the escape car,
 * delete it, or finish.
 *
 * It is one element that sits where it suits the screen: on a wide screen the board places it as a
 * compact floating bar beside the selected vehicle (small buttons, since a mouse is precise); on a
 * phone it sits directly under the board, so a fingertip never covers the vehicle or the board, and
 * its buttons stay large (at least 44 px) for touch. Icons carry a text label (never icon-only).
 *
 * @param props - See {@link SelectionBarProps}.
 * @returns A labelled toolbar.
 */
export function SelectionBar({ name, isEscape, isBlock = false, canRotate = true, onRotate, onMakeEscape, onDelete, onDone }: SelectionBarProps) {
  const { t } = useI18n();
  return (
    <div
      role="toolbar"
      aria-label={t("edit.selectionTools", { name })}
      className="plate plate-night flex items-stretch gap-1.5 p-1.5 lg:gap-1 lg:rounded-xl lg:p-1 lg:[&_.deck-label]:text-[0.6rem] lg:[&_.key-face]:min-h-[2.6rem] lg:[&_.key-face]:py-1 lg:[&_svg]:h-[18px] lg:[&_svg]:w-[18px]"
    >
      {canRotate ? (
        <PlateKey size="tile" icon="restart" onClick={onRotate} className="lg:w-[3.5rem] lg:flex-none">
          <span className="deck-label">{t("edit.rotate")}</span>
        </PlateKey>
      ) : null}
      {isEscape ? null : (
        <>
          {isBlock ? null : (
            <PlateKey size="tile" tone="orange" icon="star" onClick={onMakeEscape} className="lg:w-[4.3rem] lg:flex-none">
              <span className="deck-label">{t("edit.makeEscapeShort")}</span>
            </PlateKey>
          )}
          <PlateKey size="tile" tone="night" icon="trash" onClick={onDelete} className="lg:w-[3.5rem] lg:flex-none">
            <span className="deck-label">{t("edit.delete")}</span>
          </PlateKey>
        </>
      )}
      <PlateKey size="tile" tone="green" icon="check" onClick={onDone} className="lg:w-[3.5rem] lg:flex-none">
        <span className="deck-label">{t("edit.done")}</span>
      </PlateKey>
    </div>
  );
}
