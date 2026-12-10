import { Link } from "react-router-dom";
import { GoogleLogo } from "../../components/common/GoogleLogo";
import { UserAvatar } from "../../components/common/UserAvatar";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";

/**
 * A neutral head-and-shoulders silhouette standing in for a player who is not signed in.
 * Decorative: the button around it carries the accessible name.
 *
 * @param props.className - Extra classes (used to hide it from tablet width up).
 * @returns An `aria-hidden` SVG.
 */
function GuestIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" width={24} height={24} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6z" />
    </svg>
  );
}

/**
 * The account button at the end of the site header. Signed in it is the player's Google photo
 * (or their initial), a link to the personal area; signed out it is a compact "Sign in" button.
 * Hidden when cloud save is not available in this build, so the header stays as it was.
 *
 * The photo is decorative: the link carries its own accessible name.
 *
 * @returns The button or link, or nothing.
 */
export function AccountButton() {
  const { t } = useI18n();
  const { available, signedIn, profile, signIn } = useCloudSync();
  if (!available) return null;
  if (signedIn) {
    return (
      <Link
        to="/me"
        aria-label={t("account.open")}
        title={t("account.open")}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full ring-2 ring-paper/30 hover:ring-sun focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <UserAvatar name={profile?.name} photoUrl={profile?.photoUrl} size={40} />
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => void signIn()}
      aria-label={t("header.signIn")}
      title={t("header.signIn")}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-night-2 font-display text-sm font-black uppercase tracking-wide ring-2 ring-paper/30 hover:text-sun hover:ring-sun focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:w-auto sm:px-3.5 sm:ring-0 rtl:tracking-normal"
    >
      {/* Phones: a guest avatar only, so the label never overflows the header in either language. */}
      <GuestIcon className="sm:hidden" />
      {/* From sm up there is room for the Google logo and the text. */}
      <span className="hidden sm:inline-flex">
        <GoogleLogo />
      </span>
      <span className="hidden sm:inline">{t("header.signIn")}</span>
    </button>
  );
}
