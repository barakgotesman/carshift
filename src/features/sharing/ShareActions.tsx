import { useState } from "react";
import { PlateKey } from "../../components/common/PlateKey";
import type { LevelDefinition } from "../../game/engine";
import { useAchievements } from "../../hooks/useAchievements";
import { useI18n } from "../../hooks/useI18n";
import { copyLevelJson, shareLevel } from "../../services/sharing/share-level";

/**
 * "Share map" and "Copy JSON" buttons for one saved map, with a live status
 * line. Sharing uses the system share sheet when it can send files and falls
 * back to a download, so it works with no server or account.
 *
 * @param props - The saved map to share.
 * @returns The share controls.
 */
export function ShareActions({ level }: { level: LevelDefinition }) {
  const { t } = useI18n();
  const { report } = useAchievements();
  const [status, setStatus] = useState("");

  /** Shares the map file and reports how it went. */
  const share = async () => {
    const outcome = await shareLevel(level);
    if (outcome === "shared" || outcome === "downloaded") report({ type: "map-shared" });
    setStatus(
      outcome === "shared"
        ? t("share.shared")
        : outcome === "downloaded"
          ? t("share.downloaded")
          : outcome === "invalid"
            ? t("share.invalid")
            : "",
    );
  };

  /** Copies the map JSON and reports how it went. */
  const copy = async () => {
    const copied = await copyLevelJson(level);
    if (copied) report({ type: "map-shared" });
    setStatus(copied ? t("share.copied") : t("share.copyFailed"));
  };

  return (
    <>
      <PlateKey tone="orange" onClick={() => void share()}>
        {t("share.share")}
      </PlateKey>
      <PlateKey onClick={() => void copy()}>{t("share.copy")}</PlateKey>
      {/* Always mounted so screen readers announce changes; only drawn when there is a message. */}
      <p role="status" className={status ? "well basis-full px-3.5 py-2 text-sm" : "sr-only"}>
        {status}
      </p>
    </>
  );
}
