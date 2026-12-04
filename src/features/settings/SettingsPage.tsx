import { useRef, useState, type ChangeEvent } from "react";
import { LeverSwitch } from "../../components/common/LeverSwitch";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { VolumeMeter } from "../../components/common/VolumeMeter";
import { useI18n } from "../../hooks/useI18n";
import { useSettings } from "../../hooks/useSettings";
import { LANGUAGES, type MessageKey } from "../../i18n";
import { BackupError, createBackupBlob, restoreBackup } from "../../services/import-export/backup";
import { levelRepository } from "../../storage/level-repository";
import type { MotionPreference } from "../../storage/settings-repository";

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
  const fileInput = useRef<HTMLInputElement>(null);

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
    <div className="flex flex-col gap-5 pt-1">
      <div className="flex flex-col gap-4">
        <PlateKey
          to="/"
          icon="back"
          label={t("levels.back")}
          size="icon"
          tone="night"
          className="w-fit rtl:[&_svg]:-scale-x-100"
        />
        <h1 className="font-display text-4xl font-black uppercase leading-none" style={{ fontStretch: "125%" }}>
          {t("settings.title")}
        </h1>
      </div>

      {/* One column on phones, two on wide screens so the page is not a long narrow strip. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <Plate title={t("lang.label")}>
        <div className="flex gap-3">
          {LANGUAGES.map((code) => (
            <PlateKey
              key={code}
              lang={code}
              pressed={code === language}
              onClick={() => setLanguage(code)}
              className="flex-1"
            >
              {t(code === "en" ? "lang.en" : "lang.he")}
            </PlateKey>
          ))}
        </div>
      </Plate>

      <Plate>
        <LeverSwitch
          label={t("settings.sound")}
          checked={settings.soundEnabled}
          onChange={(soundEnabled) => update({ soundEnabled })}
        />
        <VolumeMeter
          label={t("settings.volume")}
          value={Math.round(settings.volume * 100)}
          disabled={!settings.soundEnabled}
          onChange={(value) => update({ volume: value / 100 })}
        />
        <LeverSwitch
          label={t("settings.music")}
          checked={settings.musicEnabled}
          onChange={(musicEnabled) => update({ musicEnabled })}
        />
        <VolumeMeter
          label={t("settings.musicVolume")}
          value={Math.round(settings.musicVolume * 100)}
          disabled={!settings.soundEnabled || !settings.musicEnabled}
          onChange={(value) => update({ musicVolume: value / 100 })}
        />
        <p className="text-sm text-muted">{t("settings.soundNote")}</p>
      </Plate>

      <Plate title={t("settings.motion")}>
        <div role="group" aria-label={t("settings.motion")} className="flex flex-wrap gap-3">
          {MOTION_OPTIONS.map(({ value, label }) => (
            <PlateKey
              key={value}
              pressed={settings.motion === value}
              onClick={() => update({ motion: value })}
              className="min-w-[8rem] flex-1"
            >
              {t(label)}
            </PlateKey>
          ))}
        </div>
        <LeverSwitch
          label={t("settings.contrast")}
          checked={settings.highContrast}
          onChange={(highContrast) => update({ highContrast })}
        />
        <LeverSwitch
          label={t("settings.timer")}
          checked={settings.showTimer}
          onChange={(showTimer) => update({ showTimer })}
        />
        <p className="text-sm text-muted">{t("settings.timerNote")}</p>
      </Plate>

      <Plate title={t("settings.data")}>
        <p className="text-sm text-muted">{t("settings.dataNote")}</p>
        <PlateKey onClick={() => void handleBackup()}>{t("settings.backup")}</PlateKey>
        <PlateKey onClick={() => fileInput.current?.click()}>{t("settings.restore")}</PlateKey>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => void handleRestore(event)}
        />
        {/* The live region stays mounted for screen readers; the recessed well only shows with a message. */}
        <p role="status" className={status ? "well px-3.5 py-2.5 text-sm" : "sr-only"}>
          {status}
        </p>
      </Plate>
      </div>
    </div>
  );
}
