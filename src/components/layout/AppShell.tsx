import { Link, Outlet, useMatch } from "react-router-dom";
import { useI18n } from "../../hooks/useI18n";
import { LanguageSwitcher } from "../common/LanguageSwitcher";
import { Wordmark } from "../common/Wordmark";
import { StorageNotice } from "../feedback/StorageNotice";

/**
 * Page frame: skip link, wordmark + language switch, storage notice and the
 * routed content. The plate-grid ground comes from `body`. While a level is
 * open the header is dropped: the game HUD owns the top of the screen and the
 * board needs every pixel of height.
 *
 * @returns The app shell.
 */
export function AppShell() {
  const { t } = useI18n();
  const playing = useMatch("/play/:levelId") !== null;
  // Settings already carries a language plate, so the header switch would be a duplicate.
  const onSettings = useMatch("/settings") !== null;
  return (
    <div className="flex min-h-dvh flex-col pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-paper">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded focus:bg-paper focus:p-3 focus:text-ink"
      >
        {t("app.skipToContent")}
      </a>
      {playing ? null : (
        <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2 px-4 py-3 lg:max-w-6xl lg:px-8 lg:py-5">
          <Link to="/" aria-label={t("app.name")} className="rounded-xl">
            <Wordmark />
          </Link>
          {onSettings ? null : <LanguageSwitcher />}
        </header>
      )}
      <StorageNotice />
      <main id="main" className={`mx-auto w-full flex-1 ${playing ? "max-w-6xl px-3 lg:px-6" : "max-w-3xl px-4 pb-10 lg:max-w-6xl lg:px-8 lg:pb-14"}`}>
        <Outlet />
      </main>
    </div>
  );
}
