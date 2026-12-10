import { RouterProvider } from "react-router-dom";
import { CLOUD_AVAILABLE, loadCloudBackend } from "../services/cloud/load-backend";
import { AchievementProvider } from "./providers/AchievementProvider";
import { CloudSyncProvider } from "./providers/CloudSyncProvider";
import { I18nProvider } from "./providers/I18nProvider";
import { ProgressProvider } from "./providers/ProgressProvider";
import { SettingsProvider } from "./providers/SettingsProvider";
import { SoundSync } from "./providers/SoundSync";
import { router } from "./routes";

/**
 * Application root: settings first (language and display preferences),
 * then translations, then cloud save, then progress, then the router.
 *
 * @returns The app element tree.
 */
export function App() {
  return (
    <SettingsProvider>
      <I18nProvider>
        <SoundSync />
        <CloudSyncProvider available={CLOUD_AVAILABLE} loadBackend={loadCloudBackend}>
          <ProgressProvider>
            <AchievementProvider>
              <RouterProvider router={router} />
            </AchievementProvider>
          </ProgressProvider>
        </CloudSyncProvider>
      </I18nProvider>
    </SettingsProvider>
  );
}
