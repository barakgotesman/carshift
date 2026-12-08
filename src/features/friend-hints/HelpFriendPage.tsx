import { useState } from "react";
import { useParams } from "react-router-dom";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import type { MessageKey } from "../../i18n";
import { giveHint, type GiveHintResult } from "../../services/cloud/hint-link-client";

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

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5 pt-1">
      <h1 className="font-display text-3xl font-black uppercase leading-tight sm:text-4xl" style={{ fontStretch: "125%" }}>
        {t("help.title")}
      </h1>
      <Plate>
        <p>{t("help.body")}</p>
        {shown ? (
          <p role="status" className="font-semibold">
            {t(RESULT_TEXT[shown])}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {!finished ? (
            <PlateKey disabled={busy} onClick={() => void give()}>
              {busy ? t("help.giving") : t("help.give")}
            </PlateKey>
          ) : null}
          <PlateKey to="/" tone={finished ? "orange" : "night"}>
            {t("help.play")}
          </PlateKey>
        </div>
      </Plate>
    </div>
  );
}
