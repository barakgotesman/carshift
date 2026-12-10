import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import type { MessageKey } from "../../i18n";
import { checkHint, giveHint, type GiveHintResult } from "../../services/cloud/hint-link-client";
import { StuckScene } from "./StuckScene";

/** Link tokens are 22 URL-safe characters; anything else cannot be a real link. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/;

/** What to tell the friend for each way a press can end. */
const RESULT_TEXT: Record<GiveHintResult, MessageKey> = {
  sent: "help.sent",
  "already-helped": "help.already",
  "limit-reached": "help.limit",
  "own-link": "help.own",
  "invalid-link": "help.invalid",
  "rate-limited": "help.rate",
  failed: "help.failed",
};

/**
 * The page a friend lands on from a hint link (`#/help/:token`). No account is needed: one press
 * on "Give a hint" asks the server to record a hint for the link's owner. The press is explicit
 * (never done on page load) so a link preview or a bot opening the address gives nothing away.
 *
 * @returns The friend page.
 */
export function HelpFriendPage() {
  const { t } = useI18n();
  const { token = "" } = useParams();
  const { getIdToken } = useCloudSync();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<GiveHintResult | undefined>(undefined);
  const wellFormed = TOKEN_PATTERN.test(token);
  // Asked once on arrival, without recording anything, so "you already helped" is shown instead of the card.
  const [checking, setChecking] = useState(wellFormed);
  useEffect(() => {
    if (!wellFormed) return;
    let cancelled = false;
    void (async () => {
      const verdict = await checkHint(token, await getIdToken());
      if (cancelled) return;
      // "can-give" and any failure to ask leave the card on offer; the press itself is checked again by the server.
      if (verdict !== "can-give" && verdict !== "failed" && verdict !== "rate-limited") setResult(verdict);
      setChecking(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, wellFormed, getIdToken]);

  /** Sends the hint, with the visitor's sign-in token when they have one so the server can spot the owner. */
  const give = async () => {
    setBusy(true);
    const outcome = await giveHint(token, await getIdToken());
    setResult(outcome);
    setBusy(false);
  };

  const shown = !wellFormed ? "invalid-link" : result;
  // After a hint is sent (or refused for good) the button is not offered again on this page.
  const finished = shown !== undefined && shown !== "failed" && shown !== "rate-limited";

  const sent = shown === "sent";
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5 pt-1">
      <h1 className="font-display text-3xl font-black leading-tight sm:text-4xl" style={{ fontStretch: "118%" }}>
        {t("help.title")}
      </h1>
      <p className="-mt-3 text-muted">{t("help.body")}</p>

      {/* The friend's problem as a picture; it resolves when the hint is given. */}
      <div className="well p-3 sm:p-4">
        <StuckScene freed={sent} />
      </div>

      {/* The one choice, as a large illustrated card rather than a plain button. It names itself with aria-label so the visible sub-line does not change its name. */}
      {!finished && !checking ? (
        <button
          type="button"
          disabled={busy}
          aria-label={busy ? t("help.giving") : t("help.give")}
          onClick={() => void give()}
          className="group flex min-h-24 items-center gap-4 rounded-2xl border-2 border-sun bg-sun/10 p-4 text-start transition-colors hover:bg-sun/20 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 disabled:opacity-60"
        >
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-sun text-ink shadow-[0_0_18px_rgb(255_199_44/0.5)] transition-transform group-hover:scale-105 motion-reduce:transition-none">
            <svg aria-hidden="true" focusable="false" width="38" height="38" viewBox="0 0 32 32" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
              <path d="M16 3a9 9 0 0 0-5 16.5V24h10v-4.5A9 9 0 0 0 16 3Z" />
              <path d="M12 29h8M12 26.5h8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            </svg>
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-display text-xl font-black leading-tight">{busy ? t("help.giving") : t("help.give")}</span>
            <span className="text-sm text-muted">{t("help.giveSub")}</span>
          </span>
        </button>
      ) : null}

      {checking ? <div aria-hidden="true" className="min-h-24 animate-pulse rounded-2xl border-2 border-paper/15 motion-reduce:animate-none" /> : null}

      {shown ? (
        <p role="status" className={`rounded-xl border-2 p-4 font-semibold ${sent ? "border-transit bg-transit/10" : "border-paper/25"}`}>
          {t(RESULT_TEXT[shown])}
        </p>
      ) : null}

      {/* Everyone who lands here is a possible new player, so the way into the game is always on the page. */}
      <Plate tone={sent ? "orange" : "night"} title={t("help.ctaTitle")}>
        <p className="text-sm">{t("help.ctaBody")}</p>
        <PlateKey to="/" size="lg" icon="play" tone={sent ? "paper" : "orange"}>
          {t("help.play")}
        </PlateKey>
      </Plate>
    </div>
  );
}
