import { useState, useSyncExternalStore } from "react";
import { getInstallSnapshot, subscribeInstall } from "../services/install/install-prompt";
import { detectPhonePlatform, isRunningInstalled, type InstallPlatform } from "../utils/platform";

/** What {@link useInstallApp} returns. */
export interface InstallApp {
  /** Whether to show the install button: on a phone, not already installed, not running as an installed app. */
  visible: boolean;
  /** Which phone this is, so the how-to steps match (`other` whenever the button is hidden). */
  platform: InstallPlatform;
  /** Whether the browser offered a native install dialog (Chrome on Android). */
  canPrompt: boolean;
}

/**
 * Decides whether the "Install the app" button should appear, and how installing works on this
 * phone. The platform and "already installed" checks are made once when the screen opens: they
 * do not change while the page is open, except through the install event, which is read live.
 *
 * @returns The install state.
 */
export function useInstallApp(): InstallApp {
  const { canPrompt, installed } = useSyncExternalStore(subscribeInstall, getInstallSnapshot, getInstallSnapshot);
  const [platform] = useState<InstallPlatform>(() => (typeof navigator === "undefined" ? "other" : detectPhonePlatform(navigator)));
  const [running] = useState(() => typeof window !== "undefined" && isRunningInstalled(window));
  return { visible: platform !== "other" && !installed && !running, platform, canPrompt };
}
