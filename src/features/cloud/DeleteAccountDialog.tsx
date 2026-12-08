import { useState } from "react";
import { ModalDialog } from "../../components/common/ModalDialog";
import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";
import { CloudError } from "../../services/cloud/cloud-store";

/** Props of {@link DeleteAccountDialog}. */
export interface DeleteAccountDialogProps {
  /**
   * Deletes the cloud data and the account. May ask the player to sign in with Google again
   * first, as Firebase requires for this action.
   */
  onConfirm(): Promise<void>;
  /** Closes the dialog without deleting anything. */
  onClose(): void;
}

/**
 * Confirms "Delete my account". It says plainly that this cannot be undone and that the
 * progress on this device is not touched. The dialog stays open with a message when the
 * deletion fails, and closes quietly when the player backs out of the fresh sign-in.
 *
 * @param props - See {@link DeleteAccountDialogProps}.
 * @returns An accessible modal dialog.
 */
export function DeleteAccountDialog({ onConfirm, onClose }: DeleteAccountDialogProps) {
  const { t } = useI18n();
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);

  /** Runs the deletion and reports what happened. */
  const confirm = async () => {
    setWorking(true);
    setFailed(false);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      setWorking(false);
      // Backing out of the sign-in window is the player's own choice, not a failure.
      if (error instanceof CloudError && error.code === "sign-in-cancelled") return;
      setFailed(true);
    }
  };

  return (
    <ModalDialog title={t("delete.title")} onEscape={working ? undefined : onClose}>
      <p>{t("delete.body")}</p>
      <p role="status" className={failed ? "well px-3 py-2 text-sm font-semibold" : "sr-only"}>
        {failed ? t("delete.failed") : ""}
      </p>
      <div className="flex flex-col gap-3 pt-1">
        <PlateKey tone="orange" disabled={working} onClick={() => void confirm()}>
          {working ? t("delete.working") : t("delete.confirm")}
        </PlateKey>
        <PlateKey tone="night" disabled={working} onClick={onClose}>
          {t("delete.cancel")}
        </PlateKey>
      </div>
    </ModalDialog>
  );
}
