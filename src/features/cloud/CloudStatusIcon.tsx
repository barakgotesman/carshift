import { Link } from "react-router-dom";
import { Icon } from "../../components/common/Icon";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import type { MessageKey } from "../../i18n";
import { indicatorFor, type CloudIndicator } from "./status-text";

/** Label and badge for each state. The badge is a character, so the state never depends on colour alone. */
const INDICATORS: Record<CloudIndicator, { label: MessageKey; badge: string }> = {
  "signed-out": { label: "cloud.icon.signedOut", badge: "" },
  synced: { label: "cloud.icon.synced", badge: "✓" },
  syncing: { label: "cloud.icon.syncing", badge: "↻" },
  offline: { label: "cloud.icon.offline", badge: "–" },
  error: { label: "cloud.icon.error", badge: "!" },
  choice: { label: "cloud.icon.choice", badge: "?" },
};

/**
 * A small cloud on the home screen showing whether the progress is backed up. It links to the
 * Cloud save panel in Settings. It is hidden when cloud save is not available in this build.
 *
 * @returns The indicator link, or nothing.
 */
export function CloudStatusIcon() {
  const { t } = useI18n();
  const { available, signedIn, status } = useCloudSync();
  if (!available) return null;
  const state = indicatorFor(signedIn, status);
  const { label, badge } = INDICATORS[state];
  return (
    <Link
      to="/settings"
      aria-label={t(label)}
      title={t(label)}
      className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-night-2 text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span className={state === "signed-out" ? "opacity-60" : ""}>
        <Icon name="cloud" size={22} />
      </span>
      {badge ? (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -end-0.5 grid h-5 w-5 place-items-center rounded-full bg-paper text-xs font-black leading-none text-ink"
        >
          {badge}
        </span>
      ) : null}
    </Link>
  );
}
