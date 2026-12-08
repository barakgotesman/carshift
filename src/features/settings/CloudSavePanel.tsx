import { useState } from "react";
import { Link } from "react-router-dom";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import { readLocalSave, writeLocalSave } from "../../services/cloud/local-save";
import { mergeSaves } from "../../services/cloud/merge";
import { deviceBackupRepository } from "../../storage/device-backup-repository";
import { DeleteAccountDialog } from "../cloud/DeleteAccountDialog";
import { SignOutDialog } from "../cloud/SignOutDialog";
import { formatSyncTime, statusMessageKey } from "../cloud/status-text";

/**
 * The "Cloud save" panel in Settings. It explains the optional account in one short
 * paragraph, offers Google sign-in, and once signed in shows the sync state with Sync now,
 * Sign out and Delete my account. It also offers to bring back the progress this device
 * had before a "use my cloud save" choice replaced it, while that safety copy lasts.
 *
 * @returns The panel.
 */
export function CloudSavePanel() {
  const { t, language } = useI18n();
  const cloud = useCloudSync();
  const [dialog, setDialog] = useState<"sign-out" | "delete" | null>(null);
  const [note, setNote] = useState("");
  // Read when the panel renders: the copy is small and only changes after a sync choice.
  const [safetyCopy, setSafetyCopy] = useState(() => deviceBackupRepository.load(new Date()));

  if (!cloud.available) {
    return (
      <Plate title={t("cloud.title")}>
        <p className="text-sm text-muted">{t("cloud.unavailable")}</p>
      </Plate>
    );
  }

  const { status } = cloud;
  const message = statusMessageKey(status);
  const syncedText = status.kind === "synced" ? t("cloud.status.synced", { time: formatSyncTime(status.at, language) }) : undefined;
  const isError = status.kind === "error";

  /** Adds the saved safety copy back to this device (a merge, so nothing is overwritten). */
  const restore = async () => {
    if (!safetyCopy) return;
    const merged = mergeSaves(await readLocalSave(), safetyCopy.save);
    await writeLocalSave(merged);
    setNote(t("cloud.restoreDone"));
    setSafetyCopy(undefined);
    // The restored progress belongs in the cloud too.
    if (cloud.signedIn) await cloud.syncNow();
  };

  return (
    <Plate title={t("cloud.title")}>
      {cloud.signedIn ? (
        <>
          <p className="font-semibold">{t("cloud.signedIn")}</p>
          {/* The live region stays mounted so screen readers hear every change; the well only shows with text. */}
          <p role="status" className={message || syncedText ? `well px-3.5 py-2.5 text-sm ${isError ? "font-semibold" : ""}` : "sr-only"}>
            {message ? t(message) : syncedText}
          </p>
          <PlateKey tone="blue" disabled={status.kind === "syncing" || status.kind === "needs-choice"} onClick={() => void cloud.syncNow()}>
            {t("cloud.syncNow")}
          </PlateKey>
          <PlateKey onClick={() => setDialog("sign-out")}>{t("cloud.signOut")}</PlateKey>
          <PlateKey tone="night" onClick={() => setDialog("delete")}>
            {t("cloud.delete")}
          </PlateKey>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">{t("cloud.intro")}</p>
          {isError ? (
            <p role="status" className="well px-3.5 py-2.5 text-sm font-semibold">
              {t(statusMessageKey(status) ?? "cloud.error.unknown")}
            </p>
          ) : null}
          <PlateKey tone="blue" onClick={() => void cloud.signIn()}>
            {t("cloud.signIn")}
          </PlateKey>
        </>
      )}

      {safetyCopy ? (
        <PlateKey onClick={() => void restore()}>
          {t("cloud.restoreSafety", { date: formatSyncTime(safetyCopy.createdAt, language) })}
        </PlateKey>
      ) : null}
      <p role="status" className={note ? "well px-3.5 py-2.5 text-sm" : "sr-only"}>
        {note}
      </p>

      <Link to="/privacy" className="text-sm font-semibold underline underline-offset-4">
        {t("cloud.privacyLink")}
      </Link>

      {dialog === "sign-out" ? (
        <SignOutDialog
          onCancel={() => setDialog(null)}
          onChoose={(keepLocal) => {
            setDialog(null);
            void cloud.signOut(keepLocal);
          }}
        />
      ) : null}
      {dialog === "delete" ? <DeleteAccountDialog onConfirm={cloud.deleteAccount} onClose={() => setDialog(null)} /> : null}
    </Plate>
  );
}
