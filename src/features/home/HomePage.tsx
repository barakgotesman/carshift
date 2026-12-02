import { useI18n } from "../../hooks/useI18n";
import type { MessageKey } from "../../i18n";

const ACTIONS: { key: MessageKey; primary?: boolean }[] = [
  { key: "home.continue", primary: true },
  { key: "home.difficulty" },
  { key: "home.featured" },
  { key: "home.creator" },
  { key: "home.myMaps" },
  { key: "home.settings" },
];

export function HomePage() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-card bg-brand px-6 py-8 text-brand-ink">
        <p className="text-sm font-semibold uppercase tracking-wide opacity-90">{t("app.tagline")}</p>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{t("home.heading")}</h1>
        <p className="mt-3 max-w-prose opacity-95">{t("home.intro")}</p>
      </section>

      <ul className="grid gap-3 sm:grid-cols-2">
        {ACTIONS.map(({ key, primary }) => (
          <li key={key}>
            {/* Disabled until the matching phase lands; never a dead link. */}
            <button
              type="button"
              disabled
              className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-card border px-5 py-3 text-start font-semibold disabled:cursor-not-allowed ${
                primary ? "border-escape bg-escape/15" : "border-line bg-surface"
              }`}
            >
              <span>{t(key)}</span>
              <span className="text-xs font-medium text-muted">{t("home.comingSoon")}</span>
            </button>
          </li>
        ))}
      </ul>

      <p className="text-sm text-muted">{t("home.localNote")}</p>
    </div>
  );
}
