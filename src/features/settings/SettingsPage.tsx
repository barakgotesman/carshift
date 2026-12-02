import { useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../components/common/Icon";
import { useI18n } from "../../hooks/useI18n";
import { useSettings } from "../../hooks/useSettings";
import { LANGUAGES, type MessageKey } from "../../i18n";
import { BackupError, createBackupBlob, restoreBackup } from "../../services/import-export/backup";
import { levelRepository } from "../../storage/level-repository";
import type { MotionPreference } from "../../storage/settings-repository";

const CARD = "flex flex-col gap-3 rounded-card border border-line bg-surface p-5";
const BUTTON_BASE =
  "inline-flex min-h-12 items-center justify-center rounded-2xl border px-4 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const BUTTON = `${BUTTON_BASE} border-line bg-surface`;
const BUTTON_ACTIVE = `${BUTTON_BASE} border-brand bg-brand text-brand-ink`;

const MOTION_OPTIONS: { value: MotionPreference; label: MessageKey }[] = [
  { value: "system", label: "settings.motionSystem" },
  { value: "reduced", label: "settings.motionReduced" },
  { value: "full", label: "settings.motionFull" },
];

/**
 * Settings screen: language, sound, animation and contrast preferences, plus
 * backup and restore of the local map library.
 *
 * @returns The settings page.
 */
export function SettingsPage() {
  const { t, language, setLanguage } = useI18n();
  const { settings, update } = useSettings();
  const [status, setStatus] = useState("");

  /** Downloads every saved map as a backup file. */
  const handleBackup = async () => {
    try {
      const levels = await levelRepository.list();
      if (levels.length === 0) {
        setStatus(t("settings.backupEmpty"));
        return;
      }
      // Object URLs keep the data on this device; nothing is uploaded.
      const url = URL.createObjectURL(createBackupBlob(levels));
      const link = document.createElement("a");
      link.href = url;
      link.download = "carshift-maps-backup.json";
      link.click();
      URL.revokeObjectURL(url);
      setStatus("");
    } catch {
      setStatus(t("settings.storageFailed"));
    }
  };

  /**
   * Restores maps from a chosen backup file.
   *
   * @param event - File input change event.
   */
  const handleRestore = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    // Reset so choosing the same file again still fires a change event.
    input.value = "";
    if (!file) return;
    try {
      const summary = await restoreBackup(levelRepository, await file.text());
      setStatus(
        t("settings.restored", {
          added: summary.added,
          skipped: summary.skippedExisting,
          rejected: summary.rejected,
        }),
      );
    } catch (error) {
      setStatus(error instanceof BackupError ? t("settings.restoreFailed") : t("settings.storageFailed"));
    }
  };

  return (
    <div className="flex flex-col gap-5 pt-2">
      <div className="flex flex-col gap-2">
        <Link
          to="/"
          className="inline-flex min-h-11 w-fit items-center gap-1 rounded-xl pe-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <span className="rtl:-scale-x-100">
            <Icon name="back" />
          </span>
          {t("levels.back")}
        </Link>
        <h1 className="text-3xl font-extrabold">{t("settings.title")}</h1>
      </div>

      <section className={CARD}>
        <h2 className="font-bold">{t("lang.label")}</h2>
        <div className="flex gap-2">
          {LANGUAGES.map((code) => (
            <button
              key={code}
              type="button"
              lang={code}
              aria-pressed={code === language}
              onClick={() => setLanguage(code)}
              className={`${code === language ? BUTTON_ACTIVE : BUTTON} flex-1`}
            >
              {t(code === "en" ? "lang.en" : "lang.he")}
            </button>
          ))}
        </div>
      </section>

      <section className={CARD}>
        <label className="flex min-h-11 items-center justify-between gap-3 font-semibold">
          {t("settings.sound")}
          <input
            type="checkbox"
            className="h-6 w-6 accent-brand"
            checked={settings.soundEnabled}
            onChange={(event) => update({ soundEnabled: event.target.checked })}
          />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          {t("settings.volume")}
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            className="h-11 accent-brand"
            value={Math.round(settings.volume * 100)}
            disabled={!settings.soundEnabled}
            onChange={(event) => update({ volume: Number(event.target.value) / 100 })}
          />
        </label>
        <p className="text-sm text-muted">{t("settings.soundNote")}</p>
      </section>

      <section className={CARD}>
        <h2 className="font-bold">{t("settings.motion")}</h2>
        <div role="group" aria-label={t("settings.motion")} className="flex flex-wrap gap-2">
          {MOTION_OPTIONS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={settings.motion === value}
              onClick={() => update({ motion: value })}
              className={`${settings.motion === value ? BUTTON_ACTIVE : BUTTON} flex-1`}
            >
              {t(label)}
            </button>
          ))}
        </div>
        <label className="flex min-h-11 items-center justify-between gap-3 font-semibold">
          {t("settings.contrast")}
          <input
            type="checkbox"
            className="h-6 w-6 accent-brand"
            checked={settings.highContrast}
            onChange={(event) => update({ highContrast: event.target.checked })}
          />
        </label>
      </section>

      <section className={CARD}>
        <h2 className="font-bold">{t("settings.data")}</h2>
        <p className="text-sm text-muted">{t("settings.dataNote")}</p>
        <button type="button" className={BUTTON} onClick={() => void handleBackup()}>
          {t("settings.backup")}
        </button>
        <label className={`${BUTTON} cursor-pointer focus-within:ring-2 focus-within:ring-brand`}>
          {t("settings.restore")}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void handleRestore(event)}
          />
        </label>
        <p role="status" className="min-h-6 text-sm">
          {status}
        </p>
      </section>
    </div>
  );
}
