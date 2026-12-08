import { useState } from "react";
import { GoogleLogo } from "../../components/common/GoogleLogo";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import { syncMetaRepository } from "../../storage/sync-meta-repository";

/** Completed levels after which the invitation appears. */
export const PROMPT_AFTER_LEVELS = 3;

/**
 * The one-time "Keep your progress safe?" invitation. It appears on the home screen after a few
 * completed levels, only when cloud save is available and nobody is signed in, and never again
 * once the player says "No thanks".
 *
 * @param props.solved - How many levels the player has completed.
 * @returns The invitation, or nothing.
 */
export function SignInPrompt({ solved }: { solved: number }) {
  const { t } = useI18n();
  const { available, signedIn, signIn } = useCloudSync();
  const [dismissed, setDismissed] = useState(() => syncMetaRepository.load().promptDismissed === true);
  if (!available || signedIn || dismissed || solved < PROMPT_AFTER_LEVELS) return null;

  /** Remembers the answer so the invitation is not shown again. */
  const dismiss = () => {
    syncMetaRepository.save({ ...syncMetaRepository.load(), promptDismissed: true });
    setDismissed(true);
  };

  return (
    <Plate title={t("prompt.title")}>
      <p className="text-sm text-muted">{t("prompt.body")}</p>
      <div className="flex flex-wrap gap-2">
        <PlateKey size="sm" onClick={() => void signIn()}>
          <span className="inline-flex items-center gap-2.5">
            <GoogleLogo />
            {t("cloud.signIn")}
          </span>
        </PlateKey>
        <PlateKey size="sm" tone="night" onClick={dismiss}>
          {t("prompt.no")}
        </PlateKey>
      </div>
    </Plate>
  );
}
