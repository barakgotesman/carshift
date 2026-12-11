import { Link, NavLink } from "react-router-dom";
import { AccountButton } from "../../features/cloud/AccountButton";
import { useI18n } from "../../hooks/useI18n";
import { LanguageSwitcher } from "../common/LanguageSwitcher";
import { Wordmark } from "../common/Wordmark";
import { MobileMenu } from "./MobileMenu";
import { NAV_ITEMS } from "./nav-items";

/** Props of {@link SiteHeader}. */
export interface SiteHeaderProps {
  /** Show the language switch. Only the landing page does; Settings has its own plate. */
  showLanguage: boolean;
}

/**
 * Header for every screen except the game: the wordmark (a link home), the
 * main areas as text links from tablet width up (phones use the home screen and
 * each page's back key instead), and, on the landing page only, the language
 * switch. The current area is marked with an underline and `aria-current`, so
 * it is not shown by colour alone. Phones get a smaller wordmark (and a one-button
 * language switch) so wordmark, switch and menu button fit one row at 320px.
 *
 * @param props - See {@link SiteHeaderProps}.
 * @returns The page header.
 */
export function SiteHeader({ showLanguage }: SiteHeaderProps) {
  const { t } = useI18n();
  return (
    <header className="relative mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 lg:h-[var(--site-header-h)] lg:max-w-6xl lg:px-8 lg:py-0">
      <Link to="/" aria-label={t("app.name")} className="shrink-0 rounded-xl">
        <Wordmark className="text-base sm:text-xl" />
      </Link>
      {/* Centred between the wordmark and the switch; without the switch it sits at the end instead. */}
      <nav aria-label={t("nav.main")} className={`hidden flex-1 md:flex ${showLanguage ? "justify-center" : "justify-end"}`}>
        <ul className="flex gap-1 lg:gap-3">
          {NAV_ITEMS.map(({ to, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `inline-flex min-h-11 items-center px-3 font-display text-sm font-black uppercase tracking-wide underline-offset-[10px] decoration-4 hover:text-sun rtl:tracking-normal ${
                    isActive ? "text-sun underline" : "text-paper"
                  }`
                }
              >
                {t(label)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {/* Account button and (on the landing page) the language switch share the end of the header. */}
      <div className="flex shrink-0 items-center gap-2">
        {showLanguage ? <LanguageSwitcher /> : null}
        {/* Phones have no room for it; the hamburger menu carries sign-in / account instead. */}
        <div className="hidden md:block">
          <AccountButton />
        </div>
        <MobileMenu />
      </div>
    </header>
  );
}
