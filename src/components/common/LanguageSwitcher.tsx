import { LANGUAGES } from "../../i18n";
import { useI18n } from "../../hooks/useI18n";

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t("lang.label")}
      className="inline-flex rounded-full border border-line bg-surface p-1"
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
            className={`min-h-11 min-w-11 rounded-full px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
              active ? "bg-brand text-brand-ink" : "text-ink hover:bg-bg"
            }`}
          >
            {t(code === "en" ? "lang.en" : "lang.he")}
          </button>
        );
      })}
    </div>
  );
}
