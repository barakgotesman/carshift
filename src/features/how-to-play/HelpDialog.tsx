import { useEffect } from "react";
import { ModalDialog } from "../../components/common/ModalDialog";
import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";
import { HowToPlayContent } from "./HowToPlayContent";
import { announceHelp } from "./help-events";

/**
 * How to play, opened over the game so the player does not leave the level. It tells the game screen
 * it is open (and when it closes), so the clock and the board rest while it is read.
 *
 * @param props.onClose - Called when the player closes it (the close key or Escape).
 * @returns The dialog.
 */
export function HelpDialog({ onClose }: { onClose(): void }) {
  const { t } = useI18n();
  useEffect(() => {
    announceHelp(true);
    return () => announceHelp(false);
  }, []);
  return (
    <ModalDialog title={t("howto.title")} onEscape={onClose} onClose={onClose} size="wide">
      <HowToPlayContent
        framed={false}
        finish={
          <PlateKey tone="orange" onClick={onClose} className="w-full">
            {t("howto.close")}
          </PlateKey>
        }
      />
    </ModalDialog>
  );
}
