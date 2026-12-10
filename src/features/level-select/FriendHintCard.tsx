import { useEffect, useState } from "react";
import { PlateKey } from "../../components/common/PlateKey";
import { MAX_FRIEND_HINTS_PER_WINDOW } from "../../game/hints/hint-stock";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import type { MessageKey } from "../../i18n";
import { copyHintLink, fetchHintLinkToken, hintLinkUrl, shareHintLink, whatsappHintUrl } from "../../services/cloud/hint-link-client";

/**
 * What this tab has already fetched, kept for the life of the page (not saved anywhere): the link, so
 * coming back to the personal area does not fetch and flash it again.
 * (The "a friend gave you a hint" message is a global toast, `FriendHintToast`.)
 */
const session: { url?: string } = {};

/** Props of {@link FriendHintCard}. */
export interface FriendHintCardProps {
  /**
   * Show the share options straight away (the personal area). Without it the section starts as one
   * small key and opens when pressed (the level list).
   */
  alwaysOpen?: boolean;
}

/**
 * The WhatsApp mark, drawn inline so it needs no file. Decorative: the link around it is named.
 *
 * @returns An `aria-hidden` SVG in WhatsApp green.
 */
function WhatsAppLogo() {
  return (
    <svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" className="shrink-0" fill="#25D366">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.8-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.14-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.21.05-.38-.03-.53-.07-.15-.67-1.62-.92-2.2-.24-.59-.49-.51-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.87 1.22 3.07c.15.2 2.1 3.2 5.08 4.48.71.3 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
      <path d="M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.89-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 7c0 5.45-4.44 9.88-9.88 9.88ZM20.46 3.49A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.33.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.9 11.9 0 0 0 5.69 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.17-3.49-8.41Z" fillRule="evenodd" />
    </svg>
  );
}

/**
 * "Ask a friend for a hint", shown inside the hints panel on the level list (one small key until
 * pressed) and in the personal area (open). Signed-in players get their private link and three quick
 * ways to send it: WhatsApp, copy (the message and the link together) and the system share sheet where
 * the device has one. Everyone else is invited to sign in (the link belongs to an account, so it works
 * from any device and can be replaced if it leaks). Hidden when cloud save is not available, because
 * the hints reach the player through cloud sync.
 *
 * The link is fetched as soon as the section opens and held only in memory: it is not saved on the device.
 *
 * @param props - See {@link FriendHintCardProps}.
 * @returns The section, or nothing when cloud save is unavailable.
 */
export function FriendHintCard({ alwaysOpen = false }: FriendHintCardProps) {
  const { t } = useI18n();
  const { available, signedIn, signIn, getIdToken } = useCloudSync();
  // The link lives in `session` (so it survives leaving and returning); this counter only re-renders when it changes.
  const [, setVersion] = useState(0);
  const [open, setOpen] = useState(alwaysOpen);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<MessageKey | undefined>(undefined);

  /** Shows a link and remembers it for the rest of this page's life. */
  const setUrl = (next: string | undefined) => {
    session.url = next;
    setVersion((value) => value + 1);
  };

  // Signing out forgets the link, so the next player on this page never sees the previous one.
  useEffect(() => {
    if (!signedIn) session.url = undefined;
  }, [signedIn]);
  const url = signedIn ? session.url : undefined;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  // Once the section is open for a signed-in player the link is fetched without another click, so
  // the WhatsApp button (a real link) already has its address. `getIdToken` changes identity only
  // when the provider rebuilds, so this runs once per opening.
  const autoLoad = open && signedIn && available && session.url === undefined;
  useEffect(() => {
    if (!autoLoad) return;
    let cancelled = false;
    void (async () => {
      // No "getting your link" text here: the placeholder tiles below say the same without words.
      setBusy(true);
      const idToken = await getIdToken();
      const token = idToken ? await fetchHintLinkToken(idToken, false) : undefined;
      if (cancelled) return;
      setBusy(false);
      if (token) {
        setUrl(hintLinkUrl(window.location, token));
        setMessage(undefined);
      } else setMessage("friend.error");
    })();
    return () => {
      cancelled = true;
    };
  }, [autoLoad, getIdToken]);

  if (!available) return null;

  /** Replaces the link with a new one (the old one stops working). */
  const renew = async () => {
    setBusy(true);
    setMessage("friend.loading");
    const idToken = await getIdToken();
    const token = idToken ? await fetchHintLinkToken(idToken, true) : undefined;
    setBusy(false);
    if (!token) {
      setMessage("friend.error");
      return;
    }
    setUrl(hintLinkUrl(window.location, token));
    setMessage(undefined);
  };

  /** Copies the request message and the link together, so one paste into any chat is enough. */
  const copy = async () => {
    if (!url) return;
    setMessage((await copyHintLink(url, t("friend.message"))) ? "friend.copied" : undefined);
  };

  /** Opens the device's share sheet with the message and link. */
  const share = async () => {
    if (!url) return;
    const outcome = await shareHintLink(url, t("friend.message"));
    if (outcome === "copied") setMessage("friend.copied");
    else if (outcome === "shared") setMessage("friend.shared");
  };

  // Collapsed it is one small key, so the level list stays close to the top on phones.
  if (!open) {
    return (
      <div className="border-t border-paper/15 pt-4">
        <PlateKey size="sm" tone="night" icon="hint" aria-expanded={false} onClick={() => setOpen(true)}>
          {t("friend.title")}
        </PlateKey>
      </div>
    );
  }

  /** Shared look of the three send tiles: an icon over a short label, easy to hit with a thumb. */
  const tile =
    "flex min-h-16 flex-1 basis-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-paper/20 bg-night-2 px-2 py-2 text-center text-sm font-bold transition-colors hover:border-sun hover:text-sun focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <div className="flex flex-col gap-3 border-t border-paper/15 pt-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-base font-black" style={{ fontStretch: "112%" }}>
          {t("friend.title")}
        </h3>
        {/* Minimizing only hides the section; the fetched link stays in memory, so opening it again is instant. */}
        <button
          type="button"
          aria-expanded={true}
          aria-label={t("friend.minimize")}
          title={t("friend.minimize")}
          onClick={() => setOpen(false)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:text-sun focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 15 6-6 6 6" />
          </svg>
        </button>
      </div>
      <p className="text-sm text-muted">{t("friend.body", { max: MAX_FRIEND_HINTS_PER_WINDOW })}</p>
      {signedIn ? (
        <div className="flex flex-col gap-3">
          {/* While the link is on its way, grey tiles hold the space so nothing jumps when it arrives. */}
          {!url && busy ? (
            <div aria-hidden="true" className="flex gap-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="min-h-16 flex-1 basis-24 animate-pulse rounded-xl border-2 border-paper/15 motion-reduce:animate-none" />
              ))}
            </div>
          ) : null}
          {/* The three ways to send: only shown once there is a link to send. */}
          {url ? (
            <div className="flex flex-wrap gap-2">
              <a href={whatsappHintUrl(url, t("friend.message"))} target="_blank" rel="noopener noreferrer" className={tile}>
                <WhatsAppLogo />
                {t("friend.whatsapp")}
              </a>
              <button type="button" onClick={() => void copy()} className={tile}>
                <svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
                  <rect x="9" y="9" width="11" height="11" rx="2" />
                  <path d="M5 15V6a2 2 0 0 1 2-2h8" />
                </svg>
                {t("friend.copy")}
              </button>
              {canShare ? (
                <button type="button" onClick={() => void share()} className={tile}>
                  <svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
                    <circle cx="6" cy="12" r="2.5" />
                    <circle cx="18" cy="6" r="2.5" />
                    <circle cx="18" cy="18" r="2.5" />
                    <path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" />
                  </svg>
                  {t("friend.share")}
                </button>
              ) : null}
            </div>
          ) : null}
          {url ? (
            <label className="flex flex-col gap-1 text-xs text-muted">
              {t("friend.linkLabel")}
              {/* Read-only text, selected on focus so it can also be copied by hand. */}
              <input
                readOnly
                dir="ltr"
                value={url}
                className="min-h-11 w-full rounded-md border border-current/20 bg-transparent px-3 text-sm text-current"
                onFocus={(event) => event.currentTarget.select()}
              />
            </label>
          ) : null}
          {message ? (
            <p role="status" className="text-sm">
              {t(message)}
            </p>
          ) : null}
          {url ? (
            <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
              <button type="button" disabled={busy} onClick={() => void renew()} className="min-h-11 font-semibold underline underline-offset-2 hover:text-sun disabled:opacity-60">
                {t("friend.newLink")}
              </button>
              <span>{t("friend.newLinkNote")}</span>
            </p>
          ) : null}
        </div>
      ) : (
        <div>
          <PlateKey size="sm" onClick={() => void signIn()}>
            {t("friend.signIn")}
          </PlateKey>
        </div>
      )}
    </div>
  );
}
