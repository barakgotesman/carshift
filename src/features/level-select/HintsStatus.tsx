import { Icon } from "../../components/common/Icon";
import { HINT_RECHARGE_MS, formatCountdown } from "../../game/hints/hint-stock";
import { useHints } from "../../hooks/useHints";
import { useI18n } from "../../hooks/useI18n";

/**
 * Small notice for the level list about the hint allowance: how many hints are ready, when
 * the next one arrives, and the rule in one short line. It is only a reminder, so it is a
 * single compact recessed strip rather than a full panel. The countdown lives here rather
 * than on the game screen's hint key, which only shows the count.
 *
 * @returns A compact notice.
 */
export function HintsStatus() {
  const { t } = useI18n();
  const hints = useHints();
  const hours = HINT_RECHARGE_MS / (60 * 60 * 1000);
  return (
    <div className="well flex w-fit max-w-full flex-col gap-0.5 px-3 py-2">
      <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
        <Icon name="hint" size={16} />
        <span>{t("levels.hintsReady", { n: hints.count, max: hints.max })}</span>
        <span className="text-muted">
          {hints.msUntilNext === undefined ? (
            t("levels.hintsFull")
          ) : (
            // The numerals read left to right even in Hebrew, like the game's own clock.
            <>
              {t("levels.hintsNext")}{" "}
              <span dir="ltr" className="tabular-nums">
                {formatCountdown(hints.msUntilNext)}
              </span>
            </>
          )}
        </span>
      </p>
      {/* The rule is a reminder, not news; phones keep just the count and countdown to save height. */}
      <p className="hidden text-xs text-muted sm:block">{t("levels.hintsRule", { max: hints.max, hours })}</p>
    </div>
  );
}
