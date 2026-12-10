import { useEffect, useId, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { GoogleLogo } from "../common/GoogleLogo";
import { UserAvatar } from "../common/UserAvatar";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import { NAV_ITEMS } from "./nav-items";

/**
 * Hamburger button and drop-down list of the main areas, shown below tablet width where the
 * header has no room for the text links. The panel closes after a link is chosen, on Escape
 * (focus returns to the button) and on a press outside it, so it never traps the player.
 *
 * It must sit inside a `relative` header: the panel is positioned against that header.
 *
 * @returns The menu button and, while open, its panel.
 */
export function MobileMenu() {
  const { t } = useI18n();
  const { available, signedIn, profile, signIn } = useCloudSync();
  const { pathname } = useLocation();
  // The menu remembers the page it was opened on and counts as open only there, so any
  // navigation (link tap, back key) closes it without an effect and it never covers the next screen.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = openedOn === pathname;
  const setOpen = (value: boolean) => setOpenedOn(value ? pathname : null);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    /** Escape closes the menu and hands focus back to the button that opened it. */
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenedOn(null);
      buttonRef.current?.focus();
    };
    /** A press anywhere outside the button and panel closes the menu. */
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpenedOn(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t(open ? "nav.closeMenu" : "nav.openMenu")}
        onClick={() => setOpen(!open)}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-night-2 ring-2 ring-paper/30 hover:text-sun hover:ring-sun focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {/* Three bars, or a cross while open; drawn with currentColor so it follows the hover colour. */}
        <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open ? (
        <nav
          id={panelId}
          aria-label={t("nav.main")}
          className="absolute inset-x-4 top-full z-20 rounded-2xl bg-night-2 p-2 shadow-xl ring-2 ring-paper/20"
        >
          <ul className="flex flex-col">
            {NAV_ITEMS.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-12 items-center rounded-xl px-4 font-display text-base font-black uppercase tracking-wide hover:text-sun rtl:tracking-normal ${
                      isActive ? "text-sun underline decoration-4 underline-offset-8" : "text-paper"
                    }`
                  }
                >
                  {t(label)}
                </NavLink>
              </li>
            ))}
          </ul>
          {available ? (
            <div className="mt-1 border-t border-paper/15 pt-1">
              {signedIn ? (
                <NavLink
                  to="/me"
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center gap-3 rounded-xl px-4 font-display text-base font-black uppercase tracking-wide hover:text-sun rtl:tracking-normal"
                >
                  <UserAvatar name={profile?.name} photoUrl={profile?.photoUrl} size={28} />
                  {t("account.open")}
                </NavLink>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    void signIn();
                  }}
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-start font-display text-base font-black uppercase tracking-wide hover:text-sun rtl:tracking-normal"
                >
                  <GoogleLogo />
                  {t("cloud.signIn")}
                </button>
              )}
            </div>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
