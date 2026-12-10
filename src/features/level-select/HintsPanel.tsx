import { BareSection } from "../../components/common/BareSection";
import { Plate } from "../../components/common/Plate";
import { formatCountdown } from "../../game/hints/hint-stock";
import { useHints } from "../../hooks/useHints";
import { useI18n } from "../../hooks/useI18n";
import { FriendHintCard } from "./FriendHintCard";

/** The light-bulb outline shared by every pip (same shape as the game's hint icon, in a 32px box). */
const BULB = "M16 3a9 9 0 0 0-5 16.5V24h10v-4.5A9 9 0 0 0 16 3Z";

/** Props of {@link HintPip}. */
interface HintPipProps {
  /** True when this hint is ready to use. */
  lit: boolean;
  /** True for the first empty pip: the one that recharges next, drawn with a pulsing ring. */
  next: boolean;
}

/**
 * One light bulb in the hint row: glowing and filled when the hint is ready, a dim outline when it
 * is not. State is shown by fill AND shape (solid versus outline), never by colour alone. The
 * picture is decorative; the row's text carries the count.
 *
 * @param props - See {@link HintPipProps}.
 * @returns An `aria-hidden` SVG.
 */
function HintPip({ lit, next }: HintPipProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 32 32"
      className={`w-full max-w-10 ${lit ? "text-sun drop-shadow-[0_0_6px_rgb(255_199_44/0.55)]" : "text-muted/60"} ${next ? "motion-safe:animate-pulse" : ""}`}
    >
      <path d={BULB} fill={lit ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeDasharray={lit || !next ? undefined : "3 3"} />
      {/* The screw base is always an outline, so an empty bulb still reads as a bulb. */}
      <path d="M12 29h8M12 26.5h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      {lit ? <path d="M12 11a5 5 0 0 1 4-3" stroke="rgb(255 255 255 / 0.7)" strokeWidth="1.8" strokeLinecap="round" fill="none" /> : null}
    </svg>
  );
}

/**
 * The player's hints as one panel, for the level list and the personal area: a row of light bulbs
 * (lit = ready), the count and the countdown to the next one, and, in the same panel, the way to ask
 * a friend for more. Asking friends belongs here because it is simply another way to fill the row.
 *
 * @param props.bare - Draw it as an open section (hairline and heading) instead of a plate; the personal area uses this.
 * @param props.alwaysOpen - Show the ask-a-friend options straight away (the personal area).
 * @returns The hints panel.
 */
export function HintsPanel({ alwaysOpen = false, bare = false }: { alwaysOpen?: boolean; bare?: boolean }) {
  const { t } = useI18n();
  const hints = useHints();
  const Frame = bare ? BareSection : Plate;
  return (
    <Frame title={t("account.hintsTitle")}>
      <div className="flex flex-col gap-2">
        {/* One cell per possible hint; the row is the main picture of the allowance. */}
        <div className="grid items-end gap-1.5" style={{ gridTemplateColumns: `repeat(${hints.max}, minmax(0, 1fr))` }}>
          {Array.from({ length: hints.max }, (_, index) => (
            <div key={index} className="flex justify-center">
              <HintPip lit={index < hints.count} next={index === hints.count} />
            </div>
          ))}
        </div>
        {/* The count and the "all ready" line are for screen readers only: the lit bulbs already show
            them. Only the countdown is worth reading, and only while a hint is recharging. */}
        <p className="sr-only">{t("levels.hintsReady", { n: hints.count, max: hints.max })}</p>
        {hints.msUntilNext === undefined ? (
          <p className="sr-only">{t("levels.hintsFull")}</p>
        ) : (
          // The numerals read left to right even in Hebrew, like the game's own clock.
          <p className="text-sm font-semibold text-muted">
            {t("levels.hintsNext")}{" "}
            <span dir="ltr" className="tabular-nums">
              {formatCountdown(hints.msUntilNext)}
            </span>
          </p>
        )}
      </div>
      <FriendHintCard alwaysOpen={alwaysOpen} />
    </Frame>
  );
}
