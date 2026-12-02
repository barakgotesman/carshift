import { createHashRouter } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { HomePage } from "../features/home/HomePage";
import { NotFoundPage } from "../features/home/NotFoundPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { LevelSelectPage } from "../features/level-select/LevelSelectPage";

// Hash routing keeps the app fully static/offline-friendly (no server rewrites).
export const router = createHashRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/levels", element: <LevelSelectPage /> },
      { path: "/settings", element: <SettingsPage /> },
      {
        path: "/play/:levelId",
        // Three.js and GSAP load only when a level is opened, keeping the home screen light.
        lazy: async () => ({
          Component: (await import("../features/gameplay/GameplayPage")).GameplayPage,
        }),
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
