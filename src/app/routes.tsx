import { createHashRouter } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { AccountPage } from "../features/account/AccountPage";
import { AchievementsPage } from "../features/achievements/AchievementsPage";
import { HelpFriendPage } from "../features/friend-hints/HelpFriendPage";
import { HomePage } from "../features/home/HomePage";
import { HowToPlayPage } from "../features/how-to-play/HowToPlayPage";
import { NotFoundPage } from "../features/home/NotFoundPage";
import { PrivacyPage } from "../features/privacy/PrivacyPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { LevelSelectPage } from "../features/level-select/LevelSelectPage";
import { MyMapsPage } from "../features/my-maps/MyMapsPage";

// Hash routing keeps the app fully static/offline-friendly (no server rewrites).
export const router = createHashRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/levels", element: <LevelSelectPage /> },
      { path: "/how-to-play", element: <HowToPlayPage /> },
      { path: "/settings", element: <SettingsPage /> },
      { path: "/privacy", element: <PrivacyPage /> },
      { path: "/my-maps", element: <MyMapsPage /> },
      { path: "/me", element: <AccountPage /> },
      { path: "/achievements", element: <AchievementsPage /> },
      { path: "/help/:token", element: <HelpFriendPage /> },
      {
        path: "/create/:levelId?",
        // The editor is only needed by map authors, so it loads on demand.
        lazy: async () => ({
          Component: (await import("../features/map-creator/MapCreatorPage")).MapCreatorPage,
        }),
      },
      {
        path: "/admin",
        // Owner-only panel; the server decides who may see data, and nobody else downloads this code.
        lazy: async () => ({
          Component: (await import("../features/admin/AdminPage")).AdminPage,
        }),
      },
      {
        path: "/generate",
        // Pulls in the generator and solver only for players who open this screen.
        lazy: async () => ({
          Component: (await import("../features/generator/GeneratorPage")).GeneratorPage,
        }),
      },
      {
        path: "/play/:levelId",
        // Three.js and GSAP load only when a level is opened, keeping the home screen light.
        lazy: async () => ({
          Component: (await import("../features/gameplay/GameplayPage")).GameplayPage,
        }),
      },
      {
        path: "/together/:code?",
        // Multiplayer loads only for players who open it.
        lazy: async () => ({
          Component: (await import("../features/multiplayer/TogetherPage")).TogetherPage,
        }),
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
