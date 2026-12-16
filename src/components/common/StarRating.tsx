import { Icon } from "./Icon";
import type { Stars } from "../../game/rating/stars";

/** Props of {@link StarRating}. */
export interface StarRatingProps {
  /** Stars earned, 1 to 3, or 0 for a level that has not been cleared. */
  stars: Stars | 0;
  /** Size of each star in px. */
  size?: number;
  /** Grey outlines show first, then earned stars fill in one after another. Leave off for lists and reduced motion. */
  animate?: boolean;
  /** Gold medal earned: the stars glow, so the level reads as mastered at a glance. */
  gold?: boolean;
  /** Accessible name for the whole rating, e.g. "2 of 3 stars". */
  label: string;
}

/** Stars shown in a full rating. */
const TOTAL = 3;

/**
 * A row of three stars: earned ones are solid and warm, the rest are outlines, so the result
 * never depends on colour alone. The row is one image for assistive technology.
 *
 * @param props - See {@link StarRatingProps}.
 * @returns An inline row of stars.
 */
export function StarRating({ stars, size = 20, animate = false, gold = false, label }: StarRatingProps) {
  return (
    // Stars are a game result, not text: keep the order left to right in Hebrew too.
    <span
      role="img"
      aria-label={label}
      dir="ltr"
      // Gold is also named in the label and the dialog; the glow is only the visual cue.
      className={`inline-flex items-center gap-1 ${gold ? "drop-shadow-[0_0_5px_rgb(var(--c-sun)/0.9)]" : ""}`}
    >
      {Array.from({ length: TOTAL }, (_, i) => {
        const earned = i < stars;
        if (animate) {
          // All three grey outlines are on screen from the start; each earned star is then filled
          // in on top of its own outline, one after another, so the player sees the slots first.
          return (
            <span
              key={i}
              className="relative inline-flex text-muted/60"
              style={{ "--i": i } as React.CSSProperties}
            >
              <Icon name="star-outline" size={size} />
              {earned ? (
                <span aria-hidden="true" className="star-fill absolute inset-0 inline-flex text-sun">
                  <Icon name="star" size={size} />
                </span>
              ) : null}
            </span>
          );
        }
        return (
          <span
            key={i}
            className={earned ? "text-sun" : "text-muted/60"}
            style={{ "--i": i, display: "inline-flex" } as React.CSSProperties}
          >
            <Icon name={earned ? "star" : "star-outline"} size={size} />
          </span>
        );
      })}
    </span>
  );
}
