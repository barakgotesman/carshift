import { ModalDialog } from "../../components/common/ModalDialog";
import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";

/** Props of {@link SignOutDialog}. */
export interface SignOutDialogProps {
  /**
   * The player's answer.
   *
   * @param keepLocal - True to keep the progress on this device; false to remove it from this device.
   */
  onChoose(keepLocal: boolean): void;
  /** Closes the dialog and stays signed in. */
  onCancel(): void;
}

/**
 * Asked at sign-out so a shared device does not keep the previous player's progress by
 * accident. Removing it only affects this device: the cloud save keeps everything.
 *
 * @param props - See {@link SignOutDialogProps}.
 * @returns An accessible modal dialog.
 */
export function SignOutDialog({ onChoose, onCancel }: SignOutDialogProps) {
  const { t } = useI18n();
  return (
    <ModalDialog title={t("signout.title")} onEscape={onCancel}>
      <p>{t("signout.body")}</p>
      <div className="flex flex-col gap-3 pt-1">
        <PlateKey tone="paper" onClick={() => onChoose(true)}>
          {t("signout.keep")}
        </PlateKey>
        <div className="flex flex-col gap-1">
          <PlateKey tone="paper" onClick={() => onChoose(false)}>
            {t("signout.remove")}
          </PlateKey>
          <p className="px-1 text-xs text-muted">{t("signout.removeNote")}</p>
        </div>
        <PlateKey tone="night" onClick={onCancel}>
          {t("signout.cancel")}
        </PlateKey>
      </div>
    </ModalDialog>
  );
}
