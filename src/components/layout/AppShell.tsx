import { Link, Outlet } from "react-router-dom";
import { useI18n } from "../../hooks/useI18n";
import { LanguageSwitcher } from "../common/LanguageSwitcher";
import { Wordmark } from "../common/Wordmark";
import { StorageNotice } from "../feedback/StorageNotice";

/**
 * Page frame: skip link, wordmark + language switch, storage notice and the
 * routed content. The page background (dotted "city mat") comes from `body`.
 *
 * @returns The app shell.
 */
export function AppShell() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded focus:bg-surface focus:p-3"
      >
        {t("app.skipToContent")}
      </a>
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2 px-3 py-3 sm:px-4">
        <Link
          to="/"
          aria-label={t("app.name")}
          className="rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand"
        >
          <Wordmark />
        </Link>
        <LanguageSwitcher />
      </header>
      <StorageNotice />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-8">
        <Outlet />
      </main>
    </div>
  );
}
