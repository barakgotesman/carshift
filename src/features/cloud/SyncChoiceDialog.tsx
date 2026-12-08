import { useState } from "react";
import { ModalDialog } from "../../components/common/ModalDialog";
import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";
import type { SyncChoice } from "../../services/cloud/save-summary";
import type { PendingChoice } from "../../services/cloud/sync-engine";
import { formatSyncTime } from "./status-text";

/** Props of {@link SyncChoiceDialog}. */
export interface SyncChoiceDialogProps {
  /** The two saves to compare and the suggested answer. */
  pending: PendingChoice;
  /** Answers the dialog. `cancel` signs out without changing anything. */
  onChoose(choice: SyncChoice | "cancel"): void;
}

/**
 * The "which save do you want?" dialog. It appears when this device and the player's cloud
 * save hold different progress, shows both side by side, suggests one answer (without
 * preselecting it) and never changes anything until the player picks. The only choice that
 * can remove cloud data asks a second time and says exactly what will be replaced.
 *
 * Escape means Cancel: nothing changes and the player is signed out again.
 *
 * @param props - See {@link SyncChoiceDialogProps}.
 * @returns An accessible modal dialog.
 */
export function SyncChoiceDialog({ pending, onChoose }: SyncChoiceDialogProps) {
  const { t, language } = useI18n();
  const [confirmingKeep, setConfirmingKeep] = useState(false);
  // Once an answer is sent the dialog is about to close; a second tap must not send another.
  const [busy, setBusy] = useState(false);
  const { localSummary: device, cloudSummary: cloud, recommended } = pending;

  /**
   * Sends the answer once.
   *
   * @param choice - The player's pick.
   */
  const choose = (choice: SyncChoice | "cancel") => {
    if (busy) return;
    setBusy(true);
    onChoose(choice);
  };

  /**
   * Formats a "last played" time or a dash when unknown.
   *
   * @param iso - ISO time or `undefined`.
   * @returns Text for the table cell.
   */
  const when = (iso: string | undefined) => (iso ? formatSyncTime(iso, language) : t("choice.unknownDate"));

  if (confirmingKeep) {
    return (
      <ModalDialog title={t("choice.confirmTitle")} onEscape={() => setConfirmingKeep(false)}>
        <p>{t("choice.confirmBody", { levels: cloud.solved, maps: cloud.maps })}</p>
        <div className="flex flex-col gap-3 pt-1">
          <PlateKey tone="orange" disabled={busy} onClick={() => choose("keep-device")}>
            {t("choice.confirmYes")}
          </PlateKey>
          <PlateKey tone="night" disabled={busy} onClick={() => setConfirmingKeep(false)}>
            {t("choice.confirmBack")}
          </PlateKey>
        </div>
      </ModalDialog>
    );
  }

  /** One answer: its key, then a line saying what it does. The suggested one says so in words, not only by colour. */
  const option = (choice: SyncChoice, label: string, note: string, onClick: () => void) => (
    <div className="flex flex-col gap-1">
      <PlateKey tone={recommended === choice ? "orange" : "paper"} disabled={busy} onClick={onClick}>
        {recommended === choice ? `${label} · ${t("choice.recommended")}` : label}
      </PlateKey>
      <p className="px-1 text-xs text-muted">{note}</p>
    </div>
  );

  return (
    <ModalDialog title={t("choice.title")} onEscape={() => choose("cancel")}>
      <p className="text-sm text-muted">{t(pending.reason === "other-account" ? "choice.otherAccount" : "choice.firstSync")}</p>

      <div className="well overflow-x-auto px-3 py-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wider text-muted">
              <th scope="col" className="py-1 pe-2 text-start font-bold">
                <span className="sr-only">{t("choice.title")}</span>
              </th>
              <th scope="col" className="px-2 py-1 text-start font-bold">
                {t("choice.thisDevice")}
              </th>
              <th scope="col" className="ps-2 py-1 text-start font-bold">
                {t("choice.cloud")}
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            <tr>
              <th scope="row" className="py-1 pe-2 text-start font-semibold text-muted">
                {t("choice.levels")}
              </th>
              <td className="px-2 py-1 font-bold">{device.solved}</td>
              <td className="ps-2 py-1 font-bold">{cloud.solved}</td>
            </tr>
            <tr>
              <th scope="row" className="py-1 pe-2 text-start font-semibold text-muted">
                {t("choice.highest")}
              </th>
              <td className="px-2 py-1 font-bold">{device.highestLevel || t("choice.unknownDate")}</td>
              <td className="ps-2 py-1 font-bold">{cloud.highestLevel || t("choice.unknownDate")}</td>
            </tr>
            <tr>
              <th scope="row" className="py-1 pe-2 text-start font-semibold text-muted">
                {t("choice.maps")}
              </th>
              <td className="px-2 py-1 font-bold">{device.maps}</td>
              <td className="ps-2 py-1 font-bold">{cloud.maps}</td>
            </tr>
            <tr>
              <th scope="row" className="py-1 pe-2 text-start font-semibold text-muted">
                {t("choice.lastPlayed")}
              </th>
              <td className="px-2 py-1">{when(device.lastActivity)}</td>
              <td className="ps-2 py-1">{when(cloud.lastActivity)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3">
        {option("use-cloud", t("choice.useCloud"), t("choice.useCloudNote"), () => choose("use-cloud"))}
        {option("combine", t("choice.combine"), t("choice.combineNote"), () => choose("combine"))}
        {option("keep-device", t("choice.keepDevice"), t("choice.keepDeviceNote"), () => setConfirmingKeep(true))}
        <PlateKey tone="night" disabled={busy} onClick={() => choose("cancel")}>
          {t("choice.cancel")}
        </PlateKey>
      </div>
    </ModalDialog>
  );
}
