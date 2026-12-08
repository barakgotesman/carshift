import { GoogleLogo } from "../../components/common/GoogleLogo";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { UserAvatar } from "../../components/common/UserAvatar";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import { FriendHintCard } from "../level-select/FriendHintCard";
import { HintsStatus } from "../level-select/HintsStatus";
import { CloudSavePanel } from "../settings/CloudSavePanel";

/**
 * Formats the registration date for the page's language.
 *
 * @param iso - The date as ISO 8601.
 * @param language - The page language (`en` or `he`).
 * @returns For example "8 December 2026", or an empty string when the date is unreadable.
 */
function formatMemberSince(iso: string, language: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  // Explicit regional locales: bare `en` would give the US order (March 15, 2026).
  return new Intl.DateTimeFormat(language === "he" ? "he-IL" : "en-GB", { dateStyle: "long" }).format(date);
}

/**
 * The personal area (`#/me`): who is signed in and since when, the hint allowance with the
 * private "ask a friend" link, and the cloud save controls (sync, sign out, delete). Signed out it
 * invites the player to sign in instead, so the header's account button always leads somewhere
 * useful.
 *
 * Name, photo and registration date come from the Google sign-in at runtime and are held in
 * memory only (never stored by CarShift); the email is never read.
 *
 * @returns The account page.
 */
export function AccountPage() {
  const { t, language } = useI18n();
  const { signedIn, profile, signIn } = useCloudSync();
  const since = signedIn && profile?.memberSince ? formatMemberSince(profile.memberSince, language) : "";
  return (
    <div className="flex flex-col gap-5 pt-1">
      <div className="flex flex-col gap-4">
        <PlateKey to="/" icon="back" label={t("levels.back")} size="icon" tone="night" className="w-fit rtl:[&_svg]:-scale-x-100" />
        <h1 className="font-display text-3xl font-black uppercase leading-tight sm:text-4xl" style={{ fontStretch: "125%" }}>
          {t("account.title")}
        </h1>
      </div>
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        {signedIn ? (
          <Plate>
            <div className="flex items-center gap-4">
              <UserAvatar name={profile?.name} photoUrl={profile?.photoUrl} size={72} />
              <div className="min-w-0">
                {/* dir="auto": a Hebrew name on an English page (or the reverse) still lines up correctly. */}
                {profile?.name ? (
                  <p dir="auto" className="truncate font-display text-xl font-black leading-tight">
                    {profile.name}
                  </p>
                ) : null}
                <p className="text-sm text-muted">{t("cloud.signedIn")}</p>
                {since ? <p className="text-sm text-muted">{t("account.memberSince", { date: since })}</p> : null}
              </div>
            </div>
          </Plate>
        ) : null}
        <Plate title={t("account.hintsTitle")}>
          <HintsStatus />
        </Plate>
        <FriendHintCard alwaysOpen />
        {signedIn ? (
          <CloudSavePanel hideIdentity />
        ) : (
          // Signed out: a light invitation. The full "Cloud save" panel (with its explanation) lives in Settings.
          <Plate title={t("account.signedOutTitle")}>
            <p className="text-sm text-muted">{t("cloud.intro")}</p>
            <PlateKey size="sm" className="w-fit" onClick={() => void signIn()}>
              <span className="inline-flex items-center gap-2.5">
                <GoogleLogo />
                {t("cloud.signIn")}
              </span>
            </PlateKey>
          </Plate>
        )}
      </div>
    </div>
  );
}
