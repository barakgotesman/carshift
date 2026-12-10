import { LANGUAGES } from "../../i18n";
import { useI18n } from "../../hooks/useI18n";

/**
 * Two-position language selector. Each option is a real button named in its
 * own language; the active one is a lit plate (shape and colour together).
 *
 * @returns The language switcher.
 */
export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  return (
    <div role="group" aria-label={t("lang.label")} className="well inline-flex gap-1 p-1">
      {LANGUAGES.map((code) => {
        const active = code === language;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={active}
            onClick={() => setLanguage(code)}
            className={`min-h-9 min-w-10 rounded-[0.6rem] px-2 text-xs font-bold md:min-h-11 md:min-w-12 md:px-3 md:text-sm transition-colors duration-100 ${
              active
                ? "bg-sun text-ink shadow-[inset_0_1.5px_0_rgb(255_255_255/0.5)]"
                : "text-paper hover:bg-paper/10"
            }`}
          >
            {t(code === "en" ? "lang.en" : "lang.he")}
          </button>
        );
      })}
    </div>
  );
}
