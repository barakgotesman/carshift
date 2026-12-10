import { Link } from "react-router-dom";
import { GoogleLogo } from "../../components/common/GoogleLogo";
import { UserAvatar } from "../../components/common/UserAvatar";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";

/**
 * The account button at the end of the site header. Signed in it is the player's Google photo
 * (or their initial), a link to the personal area; signed out it is a compact "Sign in" button.
 * Hidden when cloud save is not available in this build, so the header stays as it was.
 * The header shows it from tablet width up; on phones the same choice lives in the hamburger menu.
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
      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-night-2 px-3.5 font-display text-sm font-black uppercase tracking-wide hover:text-sun focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rtl:tracking-normal"
    >
      <GoogleLogo />
      {t("header.signIn")}
    </button>
  );
}
