import { useEffect, useState } from "react";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { MAX_FRIEND_HINTS_PER_WINDOW } from "../../game/hints/hint-stock";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import type { MessageKey } from "../../i18n";
import { fetchHintLinkToken, hintLinkUrl, shareHintLink } from "../../services/cloud/hint-link-client";

/** How long the "a friend gave you a hint" notice stays up. */
const NOTICE_MS = 8_000;

/**
 * "Ask a friend for a hint" on the level list. Signed-in players get their private link to
 * share; everyone else is invited to sign in (the link belongs to an account, so it works from
 * any device and can be replaced if it leaks). Hidden when cloud save is not available, because
 * the hints reach the player through cloud sync.
 *
 * The link is fetched on demand and held only in memory: it is not saved on the device.
 *
 * @returns The card, or nothing when cloud save is unavailable.
 */
export function FriendHintCard() {
  const { t } = useI18n();
  const { available, signedIn, signIn, getIdToken, friendHints } = useCloudSync();
  const [url, setUrl] = useState<string | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<MessageKey | undefined>(undefined);
  const [hiddenNoticeId, setHiddenNoticeId] = useState(0);

  // The notice about arrived hints fades after a few seconds; a new batch shows it again.
  const noticeId = friendHints?.id ?? 0;
  useEffect(() => {
    if (noticeId === 0) return;
    const id = window.setTimeout(() => setHiddenNoticeId(noticeId), NOTICE_MS);
    return () => window.clearTimeout(id);
  }, [noticeId]);

  if (!available) return null;

  /**
   * Gets the player's link (making a new one when asked) and shows it.
   *
   * @param rotate - True to replace the old link.
   * @returns The link address, or `undefined` when it could not be fetched.
   */
  const loadLink = async (rotate: boolean): Promise<string | undefined> => {
    setBusy(true);
    setMessage("friend.loading");
    const idToken = await getIdToken();
    const token = idToken ? await fetchHintLinkToken(idToken, rotate) : undefined;
    setBusy(false);
    if (!token) {
      setMessage("friend.error");
      return undefined;
    }
    const next = hintLinkUrl(window.location, token);
    setUrl(next);
    setMessage(undefined);
    return next;
  };

  /**
   * Shares the link (fetching it first when needed), falling back to copying it.
   *
   * @param rotate - True to replace the old link before sharing.
   */
  const share = async (rotate: boolean) => {
    const address = rotate || !url ? await loadLink(rotate) : url;
    if (!address) return;
    const outcome = await shareHintLink(address, t("friend.message"));
    if (outcome === "copied") setMessage("friend.copied");
    else if (outcome === "shared") setMessage("friend.shared");
    else if (outcome === "failed") setMessage(undefined);
  };

  // Collapsed it is one small key, so the level list stays close to the top on phones.
  // An unread notice keeps the card open so a gift is never missed.
  const notice = friendHints && friendHints.id !== hiddenNoticeId ? friendHints : undefined;
  if (!open && !notice) {
    return (
      <div>
        <PlateKey size="sm" tone="night" icon="hint" onClick={() => setOpen(true)}>
          {t("friend.title")}
        </PlateKey>
      </div>
    );
  }

  return (
    <Plate title={t("friend.title")}>
      <p className="text-sm text-muted">{t("friend.body", { max: MAX_FRIEND_HINTS_PER_WINDOW })}</p>
      {notice ? (
        <p role="status" className="text-sm font-semibold">
          {t("friend.received", { n: notice.count })}
        </p>
      ) : null}
      {signedIn ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <PlateKey size="sm" icon="hint" disabled={busy} onClick={() => void share(false)}>
              {url ? t("friend.share") : t("friend.ask")}
            </PlateKey>
            {url ? (
              <PlateKey size="sm" tone="night" disabled={busy} onClick={() => void share(true)}>
                {t("friend.newLink")}
              </PlateKey>
            ) : null}
          </div>
          {url ? (
            <label className="flex flex-col gap-1 text-xs text-muted">
              {t("friend.linkLabel")}
              {/* Read-only text, selected on focus so it can also be copied by hand. */}
              <input
                readOnly
                dir="ltr"
                value={url}
                className="min-h-12 w-full rounded-md border border-current/20 bg-transparent px-3 text-sm text-current"
                onFocus={(event) => event.currentTarget.select()}
              />
              <span>{t("friend.newLinkNote")}</span>
            </label>
          ) : null}
          {message ? (
            <p role="status" className="text-sm">
              {t(message)}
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
    </Plate>
  );
}
