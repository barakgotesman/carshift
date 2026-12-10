import { useEffect, useState } from "react";
import { GoogleLogo } from "../../components/common/GoogleLogo";
import { LedMeter } from "../../components/common/LedMeter";
import { PlateKey } from "../../components/common/PlateKey";
import { UserAvatar } from "../../components/common/UserAvatar";
import { BUILT_IN_LEVELS } from "../../data/level-packs";
import { ACHIEVEMENTS } from "../../game/achievements";
import { useAchievements } from "../../hooks/useAchievements";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";
import { checkIsAdmin } from "../../services/cloud/admin-client";
import { HintsPanel } from "../level-select/HintsPanel";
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
 * The personal area (`#/me`), laid out as one open page rather than a stack of cards: a hero band
 * with the player's photo, name, member-since date and level progress, then two plain sections
 * separated by hairlines (hints with the "ask a friend" link, and the cloud save controls). Signed
 * out, the hero invites the player to sign in instead, so the header's account button always leads
 * somewhere useful.
 *
 * Account id, name, photo and registration date come from the Google sign-in at runtime and are
 * held in memory only (never stored by CarShift beyond the cloud save); the email is never read.
 *
 * @returns The account page.
 */
export function AccountPage() {
  const { t, language } = useI18n();
  const { signedIn, profile, signIn, getIdToken } = useCloudSync();
  const [isAdmin, setIsAdmin] = useState(false);
  // Ask the server (never decided in the browser) whether to show the owner-only link.
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    void (async () => {
      const idToken = await getIdToken();
      const admin = idToken ? await checkIsAdmin(idToken) : false;
      if (!cancelled) setIsAdmin(admin);
    })();
    return () => {
      cancelled = true;
    };
  }, [signedIn, getIdToken]);
  const { progress } = useProgress();
  const { data: achievements } = useAchievements();
  const earned = ACHIEVEMENTS.filter((definition) => achievements.unlocked[definition.id] !== undefined).length;
  const solved = BUILT_IN_LEVELS.filter((level) => progress[level.id]).length;
  const since = signedIn && profile?.memberSince ? formatMemberSince(profile.memberSince, language) : "";
  /** Small rounded label used for the facts under the name. */
  const chip = "inline-flex items-center gap-1.5 rounded-full bg-paper/10 px-3 py-1 text-xs font-bold";
  /** Link into the achievements page, with how many are earned (numbers stay left-to-right). */
  const achievementsLink = (
    <PlateKey to="/achievements" tone="paper" size="sm" icon="star" className="w-fit">
      {t("ach.view")} <span dir="ltr" className="tabular-nums">{earned}/{ACHIEVEMENTS.length}</span>
    </PlateKey>
  );
  return (
    <div className="flex flex-col gap-6 pt-1">
      <div className="flex flex-col gap-4">
        <PlateKey to="/" icon="back" label={t("levels.back")} size="icon" tone="night" className="w-fit rtl:[&_svg]:-scale-x-100" />
        <h1 className="font-display text-3xl font-black uppercase leading-tight sm:text-4xl" style={{ fontStretch: "125%" }}>
          {t("account.title")}
        </h1>
      </div>

      {/* Hero band: who this is, at a glance. No border or bolts, just a soft wash of colour. */}
      <section className="flex flex-col gap-5 rounded-3xl bg-gradient-to-br from-signal/30 via-night-2 to-night-2 p-5 sm:flex-row sm:items-center sm:gap-7 sm:p-7">
        {signedIn ? (
          <>
            <div className="shrink-0 self-start rounded-full ring-4 ring-sun/80 ring-offset-4 ring-offset-night-2 sm:self-center">
              <UserAvatar name={profile?.name} photoUrl={profile?.photoUrl} size={96} />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              {/* dir="auto": a Hebrew name on an English page (or the reverse) still lines up correctly. */}
              {profile?.name ? (
                <p dir="auto" className="truncate font-display text-2xl font-black leading-tight sm:text-3xl">
                  {profile.name}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <span className={chip}>
                  <GoogleLogo size={14} />
                  {t("cloud.signedIn")}
                </span>
                {since ? <span className={chip}>{t("account.memberSince", { date: since })}</span> : null}
              </div>
              <div className="max-w-sm">
                <LedMeter value={solved} max={BUILT_IN_LEVELS.length} label={t("levels.overall", { done: solved, total: BUILT_IN_LEVELS.length })} />
              </div>
              {achievementsLink}
              {signedIn && isAdmin ? (
                <PlateKey to="/admin" tone="paper" size="sm" icon="star" className="w-fit">
                  Admin panel
                </PlateKey>
              ) : null}
              {/* The player's own account id, quiet on purpose: it is what support asks for to find a save. */}
              {profile?.uid ? (
                <p
                  dir="ltr"
                  title={t("account.idHint")}
                  className="w-fit max-w-full cursor-help break-all font-mono text-xs text-muted"
                >
                  {t("account.idLabel")}: {profile.uid}
                </p>
              ) : null}
            </div>
          </>
        ) : (
          <>
            {/* Signed out: the same band, with a neutral head-and-shoulders and the way in. */}
            <span aria-hidden="true" className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-paper/10 text-muted">
              <svg width="52" height="52" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6z" />
              </svg>
            </span>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
              <p className="font-display text-2xl font-black leading-tight">{t("account.signedOutTitle")}</p>
              <p className="text-sm text-muted">{t("cloud.intro")}</p>
              <PlateKey size="sm" onClick={() => void signIn()}>
                <span className="inline-flex items-center gap-2.5">
                  <GoogleLogo />
                  {t("cloud.signIn")}
                </span>
              </PlateKey>
              {achievementsLink}
            </div>
          </>
        )}
      </section>

      {/* Two open sections side by side from large screens, stacked below. */}
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-12">
        <HintsPanel alwaysOpen bare />
        {signedIn ? <CloudSavePanel hideIdentity bare /> : null}
      </div>
    </div>
  );
}
