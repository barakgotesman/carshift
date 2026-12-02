import { Link, Outlet } from "react-router-dom";
import { useI18n } from "../../hooks/useI18n";
import { StorageNotice } from "../feedback/StorageNotice";
import { LanguageSwitcher } from "../common/LanguageSwitcher";

export function AppShell() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col bg-bg pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded focus:bg-surface focus:p-3"
      >
        {t("app.skipToContent")}
      </a>
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <Link
          to="/"
          className="rounded-lg text-xl font-extrabold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <span dir="ltr">{t("app.name")}</span>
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
