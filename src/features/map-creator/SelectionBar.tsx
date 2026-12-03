import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";

/** Props of {@link SelectionBar}. */
export interface SelectionBarProps {
  /** Display name of the selected vehicle (for the toolbar's accessible name). */
  name: string;
  /** The escape vehicle is already the escape vehicle and can never be deleted. */
  isEscape: boolean;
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
 * small floating bar beside the selected vehicle; on a phone it sits directly under the board, so a
 * fingertip never covers the vehicle or the board. Every button is at least 44 px so it is easy to
 * hit by touch. Icons carry a text label (never icon-only).
 *
 * @param props - See {@link SelectionBarProps}.
 * @returns A labelled toolbar.
 */
export function SelectionBar({ name, isEscape, onRotate, onMakeEscape, onDelete, onDone }: SelectionBarProps) {
  const { t } = useI18n();
  return (
    <div
      role="toolbar"
      aria-label={t("edit.selectionTools", { name })}
      className="plate plate-night flex items-stretch gap-1.5 p-1.5 lg:rounded-2xl"
    >
      <PlateKey size="tile" icon="restart" onClick={onRotate} className="lg:w-[4.4rem] lg:flex-none">
        <span className="deck-label">{t("edit.rotate")}</span>
      </PlateKey>
      {isEscape ? null : (
        <>
          <PlateKey size="tile" tone="orange" icon="star" onClick={onMakeEscape} className="lg:w-[4.4rem] lg:flex-none">
            <span className="deck-label">{t("edit.makeEscapeShort")}</span>
          </PlateKey>
          <PlateKey size="tile" tone="night" icon="trash" onClick={onDelete} className="lg:w-[4.4rem] lg:flex-none">
            <span className="deck-label">{t("edit.delete")}</span>
          </PlateKey>
        </>
      )}
      <PlateKey size="tile" tone="green" icon="check" onClick={onDone} className="lg:w-[4.4rem] lg:flex-none">
        <span className="deck-label">{t("edit.done")}</span>
      </PlateKey>
    </div>
  );
}
