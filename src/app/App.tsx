import { RouterProvider } from "react-router-dom";
import { I18nProvider } from "./providers/I18nProvider";
import { ProgressProvider } from "./providers/ProgressProvider";
import { SettingsProvider } from "./providers/SettingsProvider";
import { SoundSync } from "./providers/SoundSync";
import { router } from "./routes";

/**
 * Application root: settings first (language and display preferences),
 * then translations, then progress, then the router.
 *
 * @returns The app element tree.
 */
export function App() {
  return (
    <SettingsProvider>
      <I18nProvider>
        <SoundSync />
        <ProgressProvider>
          <RouterProvider router={router} />
        </ProgressProvider>
      </I18nProvider>
    </SettingsProvider>
  );
}
