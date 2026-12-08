import { useState } from "react";
import { ModalDialog } from "../../components/common/ModalDialog";
import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";
import { useInstallApp } from "../../hooks/useInstallApp";
import type { MessageKey } from "../../i18n";
import { promptInstall } from "../../services/install/install-prompt";

/** The three how-to steps for each kind of phone. */
const STEPS: Record<"ios" | "android", MessageKey[]> = {
  ios: ["install.ios.1", "install.ios.2", "install.ios.3"],
  android: ["install.android.1", "install.android.2", "install.android.3"],
};

/**
 * "Install the app" button for the home screen, shown on phones only and hidden once the game is
 * installed or already running as an installed app.
 *
 * Where the browser offers it (Chrome on Android) the button opens the browser's own install
 * dialog. Everywhere else, including every iPhone (Safari has no install dialog to call), it opens
 * a short dialog with the steps for that phone.
 *
 * @returns The button, or nothing.
 */
export function InstallAppButton() {
  const { t } = useI18n();
  const { visible, platform, canPrompt } = useInstallApp();
  const [showSteps, setShowSteps] = useState(false);
  if (!visible || platform === "other") return null;

  /** Opens the browser's install dialog when there is one, otherwise the how-to steps. */
  const install = async () => {
    if (canPrompt && (await promptInstall()) !== "unavailable") return;
    setShowSteps(true);
  };

  return (
    <>
      <PlateKey size="sm" tone="paper" icon="install" className="w-full" onClick={() => void install()}>
        {t("install.button")}
      </PlateKey>
      {showSteps ? (
        <ModalDialog title={t("install.title")} onEscape={() => setShowSteps(false)}>
          <p className="text-sm text-muted">{t("install.intro")}</p>
          <ol className="flex list-decimal flex-col gap-2 ps-5">
            {STEPS[platform].map((key) => (
              <li key={key}>{t(key)}</li>
            ))}
          </ol>
          <PlateKey tone="orange" onClick={() => setShowSteps(false)}>
            {t("install.close")}
          </PlateKey>
        </ModalDialog>
      ) : null}
    </>
  );
}
