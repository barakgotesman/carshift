import { useRef, useState, type ChangeEvent } from "react";
import { Panel } from "../../components/common/Panel";
import { ToyButton } from "../../components/common/ToyButton";
import { ToySwitch } from "../../components/common/ToySwitch";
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
    <div className="flex flex-col gap-5 pt-2">
      <div className="flex flex-col gap-3">
        <ToyButton to="/" icon="back" className="w-fit rtl:[&_svg]:-scale-x-100">
          {t("levels.back")}
        </ToyButton>
        <h1 className="font-display text-4xl font-extrabold leading-none">{t("settings.title")}</h1>
      </div>

      <Panel title={t("lang.label")}>
        <div className="flex gap-2">
          {LANGUAGES.map((code) => (
            <ToyButton
              key={code}
              lang={code}
              pressed={code === language}
              onClick={() => setLanguage(code)}
              className="flex-1"
            >
              {t(code === "en" ? "lang.en" : "lang.he")}
            </ToyButton>
          ))}
        </div>
      </Panel>

      <Panel>
        <ToySwitch
          label={t("settings.sound")}
          checked={settings.soundEnabled}
          onChange={(soundEnabled) => update({ soundEnabled })}
        />
        <label className="flex flex-col gap-1 font-semibold">
          {t("settings.volume")}
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            className="toy-range"
            value={Math.round(settings.volume * 100)}
            disabled={!settings.soundEnabled}
            onChange={(event) => update({ volume: Number(event.target.value) / 100 })}
          />
        </label>
        <p className="text-sm text-muted">{t("settings.soundNote")}</p>
      </Panel>

      <Panel title={t("settings.motion")}>
        <div role="group" aria-label={t("settings.motion")} className="flex flex-wrap gap-2">
          {MOTION_OPTIONS.map(({ value, label }) => (
            <ToyButton
              key={value}
              pressed={settings.motion === value}
              onClick={() => update({ motion: value })}
              className="flex-1"
            >
              {t(label)}
            </ToyButton>
          ))}
        </div>
        <ToySwitch
          label={t("settings.contrast")}
          checked={settings.highContrast}
          onChange={(highContrast) => update({ highContrast })}
        />
      </Panel>

      <Panel title={t("settings.data")}>
        <p className="text-sm text-muted">{t("settings.dataNote")}</p>
        <ToyButton onClick={() => void handleBackup()}>{t("settings.backup")}</ToyButton>
        <ToyButton onClick={() => fileInput.current?.click()}>{t("settings.restore")}</ToyButton>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => void handleRestore(event)}
        />
        <p role="status" className="min-h-6 text-sm">
          {status}
        </p>
      </Panel>
    </div>
  );
}
