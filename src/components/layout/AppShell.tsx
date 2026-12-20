import { Outlet, ScrollRestoration, useMatch } from "react-router-dom";
import { CloudDialogs } from "../../features/cloud/CloudDialogs";
import { AchievementToast } from "../../features/achievements/AchievementToast";
import { FriendHintToast } from "../../features/friend-hints/FriendHintToast";
import { useI18n } from "../../hooks/useI18n";
import { StorageNotice } from "../feedback/StorageNotice";
import { GameFooter } from "./GameFooter";
import { GameHeader } from "./GameHeader";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/**
 * Page frame: skip link, header, storage notice, the routed content and footer.
 * The plate-grid ground comes from `body`. While a level is open the full
 * header and footer give way to slim game bars (hidden on short screens): the
 * game HUD owns the rest of the top and the board needs the height.
 *
 * @returns The app shell.
 */
export function AppShell() {
  const { t } = useI18n();
  const playing = useMatch("/play/:levelId") !== null;
  // The language switch lives on the landing page (here in the header) and in Settings (its own plate).
  // Other screens do not repeat it, so they stay focused on their own task.
  const onHome = useMatch("/") !== null;
  return (
    <div className="flex min-h-dvh flex-col pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-paper">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded focus:bg-paper focus:p-3 focus:text-ink"
      >
        {t("app.skipToContent")}
      </a>
      {/* A single-page app keeps the old scroll offset across routes, so a page opened from the middle
          of another would start in the middle too. This scrolls to the top on a new link and brings
          back the earlier position on Back/Forward. */}
      <ScrollRestoration />
      {playing ? <GameHeader /> : <SiteHeader showLanguage={onHome} />}
      <StorageNotice />
      <main id="main" className={`mx-auto w-full flex-1 ${playing ? "max-w-6xl px-3 lg:px-6" : "max-w-3xl px-4 pb-10 pt-4 lg:max-w-6xl lg:px-8 lg:pb-6 lg:pt-6"}`}>
        <Outlet />
      </main>
      {playing ? <GameFooter /> : <SiteFooter />}
      {/* The "which save do you want?" question can appear on any screen right after signing in. */}
      <CloudDialogs />
      {/* "A friend gave you a hint" can arrive while any screen is open, the game included. */}
      <FriendHintToast />
      {/* New achievements can unlock on any screen, the game included. */}
      <AchievementToast />
    </div>
  );
}
