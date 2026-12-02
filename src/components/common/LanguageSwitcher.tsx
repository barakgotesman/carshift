import { LANGUAGES } from "../../i18n";
import { useI18n } from "../../hooks/useI18n";

/**
 * Two-option language pill. Each option is a real button named in its own
 * language; the active one is sunk and filled (shape + colour).
 *
 * @returns The language switcher.
 */
export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t("lang.label")}
      className="inline-flex rounded-full border-2 border-ink bg-surface p-1 shadow-[0_3px_0_rgb(var(--c-ink))]"
    >
      {LANGUAGES.map((code) => {
        const active = code === language;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={active}
            onClick={() => setLanguage(code)}
            className={`min-h-11 min-w-11 rounded-full px-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand focus-visible:ring-offset-1 ${
              active ? "bg-brand text-brand-ink" : "text-ink hover:bg-cardboard/60"
            }`}
          >
            {t(code === "en" ? "lang.en" : "lang.he")}
          </button>
        );
      })}
    </div>
  );
}
