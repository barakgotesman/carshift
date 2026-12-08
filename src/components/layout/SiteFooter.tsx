import { Link } from "react-router-dom";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";

/** Where the author's other work lives. */
const AUTHOR_URL = "https://github.com/barakgotesman";

/**
 * Footer for every screen except the game: the tagline, a short note on where
 * data lives, the copyright line with a link to the privacy page, and a credit to the author. The links to the
 * main areas live in the header only, so nothing is listed twice. It is one
 * row on wide screens and stacks on phones.
 *
 * @returns The page footer.
 */
export function SiteFooter() {
  const { t } = useI18n();
  const { available: cloudAvailable } = useCloudSync();
  // Split the sentence around the name so the link sits wherever the translation puts it.
  const marker = "";
  const [creditBefore = "", creditAfter = ""] = t("footer.credit", { name: marker }).split(marker);
  // The divider is a shadow, not a border: a border would add 1px that the home screen's exact-height maths does not count.
  return (
    <footer className="mt-auto bg-night-2/40 shadow-[0_-1px_0_0_rgb(243_240_230/0.1)]">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-5 lg:h-[var(--site-footer-h)] lg:max-w-6xl lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-8 lg:py-0">
        <div className="flex flex-col gap-1">
          <p className="font-display text-sm font-black uppercase tracking-wider text-sun rtl:tracking-normal">
            {t("app.tagline")}
          </p>
          <p className="text-xs text-muted">{t(cloudAvailable ? "footer.noteCloud" : "footer.note")}</p>
        </div>
        <div className="flex flex-col gap-1 text-xs text-muted lg:items-end">
          <p>
            {creditBefore}
            {/* External link: opens in a new tab and keeps the game's window out of the other page's reach. */}
            <a
              href={AUTHOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-bold text-paper underline underline-offset-4 hover:text-sun lg:min-h-0"
            >
              {t("footer.author")}
            </a>
            {creditAfter}
          </p>
          {/* The privacy link shares the copyright line: a third line would not fit the wide-screen footer height. */}
          <p>
            {t("footer.copy", { year: new Date().getFullYear(), name: t("app.name") })}
            {" · "}
            <Link
              to="/privacy"
              className="inline-flex min-h-11 items-center font-bold text-paper underline underline-offset-4 hover:text-sun lg:min-h-0"
            >
              {t("footer.privacy")}
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
