import { useState } from "react";
import { Link } from "react-router-dom";
import { BareSection } from "../../components/common/BareSection";
import { GoogleLogo } from "../../components/common/GoogleLogo";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { UserAvatar } from "../../components/common/UserAvatar";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import { readLocalSave, writeLocalSave } from "../../services/cloud/local-save";
import { mergeSaves } from "../../services/cloud/merge";
import { deviceBackupRepository } from "../../storage/device-backup-repository";
import { DeleteAccountDialog } from "../cloud/DeleteAccountDialog";
import { SignOutDialog } from "../cloud/SignOutDialog";
import { formatSyncTime, statusMessageKey } from "../cloud/status-text";

/** Props of {@link CloudSavePanel}. */
export interface CloudSavePanelProps {
  /** Leave out the photo and name block (the personal area already shows them above). */
  hideIdentity?: boolean;
  /**
   * When signed in, show only a short summary with a link to the personal area instead of the
   * full controls, so the same controls do not appear on two screens (Settings uses this).
   */
  compactWhenSignedIn?: boolean;
  /** Draw it as an open section (hairline and heading) instead of a plate; the personal area uses this. */
  bare?: boolean;
}

/**
 * The "Cloud save" panel in Settings and in the personal area. Signed out it is one short paragraph and a single
 * "Sign in with Google" key. Signed in it shows who is signed in (the Google photo and name, so
 * the player can see which account is active), the sync state, and small Sync now / Sign out
 * keys with "Delete my account" kept as a quiet link, since it is rare and permanent.
 * It also offers to bring back the progress this device had before a "use my cloud save"
 * choice replaced it, while that safety copy lasts.
 *
 * @param props - See {@link CloudSavePanelProps}.
 * @returns The panel.
 */
export function CloudSavePanel({ hideIdentity = false, compactWhenSignedIn = false, bare = false }: CloudSavePanelProps) {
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

  const { status, profile } = cloud;
  const message = statusMessageKey(status);
  const syncedText = status.kind === "synced" ? t("cloud.status.synced", { time: formatSyncTime(status.at, language) }) : undefined;
  const isError = status.kind === "error";

  // Signed in, Settings only summarises: sync, sign out, delete and the safety copy live in the personal area.
  if (cloud.signedIn && compactWhenSignedIn) {
    return (
      <Plate title={t("cloud.title")} className="gap-3">
        <div className="flex items-center gap-3">
          <UserAvatar name={profile?.name} photoUrl={profile?.photoUrl} />
          <div className="min-w-0">
            {profile?.name ? (
              <p dir="auto" className="truncate font-bold leading-tight">
                {profile.name}
              </p>
            ) : null}
            <p className={profile?.name ? "text-xs text-muted" : "font-semibold"}>{t("cloud.signedIn")}</p>
          </div>
        </div>
        <p role="status" className={message || syncedText ? `well px-3 py-2 text-sm ${isError ? "font-semibold" : ""}` : "sr-only"}>
          {message ? t(message) : syncedText}
        </p>
        <PlateKey size="sm" to="/me" className="w-fit">
          {t("cloud.manage")}
        </PlateKey>
      </Plate>
    );
  }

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

  const Frame = bare ? BareSection : Plate;
  return (
    <Frame title={t("cloud.title")} className="gap-3">
      {cloud.signedIn ? (
        <>
          {hideIdentity ? null : (
            <div className="flex items-center gap-3">
              <UserAvatar name={profile?.name} photoUrl={profile?.photoUrl} />
              <div className="min-w-0">
                {/* dir="auto": a Hebrew name in an English page (or the reverse) still lines up correctly. */}
                {profile?.name ? (
                  <p dir="auto" className="truncate font-bold leading-tight">
                    {profile.name}
                  </p>
                ) : null}
                <p className={profile?.name ? "text-xs text-muted" : "font-semibold"}>{t("cloud.signedIn")}</p>
              </div>
            </div>
          )}
          {/* The live region stays mounted so screen readers hear every change; the well only shows with text. */}
          <p role="status" className={message || syncedText ? `well px-3 py-2 text-sm ${isError ? "font-semibold" : ""}` : "sr-only"}>
            {message ? t(message) : syncedText}
          </p>
          <div className="flex flex-wrap gap-2">
            <PlateKey size="sm" tone="blue" disabled={status.kind === "syncing" || status.kind === "needs-choice"} onClick={() => void cloud.syncNow()}>
              {t("cloud.syncNow")}
            </PlateKey>
            <PlateKey size="sm" onClick={() => setDialog("sign-out")}>
              {t("cloud.signOut")}
            </PlateKey>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">{t("cloud.intro")}</p>
          {isError ? (
            <p role="status" className="well px-3 py-2 text-sm font-semibold">
              {t(statusMessageKey(status) ?? "cloud.error.unknown")}
            </p>
          ) : null}
          <PlateKey size="sm" className="w-fit" onClick={() => void cloud.signIn()}>
            <span className="inline-flex items-center gap-2.5">
              <GoogleLogo />
              {t("cloud.signIn")}
            </span>
          </PlateKey>
        </>
      )}

      {safetyCopy ? (
        <PlateKey size="sm" className="w-fit" onClick={() => void restore()}>
          {t("cloud.restoreSafety", { date: formatSyncTime(safetyCopy.createdAt, language) })}
        </PlateKey>
      ) : null}
      <p role="status" className={note ? "well px-3 py-2 text-sm" : "sr-only"}>
        {note}
      </p>

      {/* Quiet links: the privacy page and, once signed in, the rare and permanent delete. */}
      <div className="flex flex-wrap items-center gap-x-4">
        <Link to="/privacy" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
          {t("cloud.privacyLink")}
        </Link>
        {cloud.signedIn ? (
          <button
            type="button"
            onClick={() => setDialog("delete")}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-muted underline underline-offset-4 hover:text-paper"
          >
            {t("cloud.delete")}
          </button>
        ) : null}
      </div>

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
    </Frame>
  );
}
