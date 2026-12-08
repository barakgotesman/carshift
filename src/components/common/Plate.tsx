import type { ReactNode } from "react";
import type { KeyTone } from "./PlateKey";

const TONES: Record<KeyTone, string> = {
  orange: "plate-orange",
  blue: "plate-blue",
  paper: "plate-paper",
  night: "plate-night",
  sun: "plate-sun",
  green: "plate-green",
};

/** Props of {@link Plate}. */
export interface PlateProps {
  /** Enamel colour of the plate. */
  tone?: KeyTone;
  /** Optional heading rendered as an `h2` on a title strip. */
  title?: string;
  /** Extra classes for the title (for example to show it to screen readers only on small screens). */
  titleClassName?: string;
  /** Slim padding and no gap on phones (from the `sm` breakpoint up it looks like any other plate). */
  compact?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Bolted enamel plate that groups content, the way a sign groups a message.
 *
 * @param props - See {@link PlateProps}.
 * @returns A section element.
 */
export function Plate({ tone = "night", title, titleClassName = "", compact = false, className = "", children }: PlateProps) {
  return (
    <section className={`plate bolts ${TONES[tone]} flex flex-col ${compact ? "gap-0 p-2.5 sm:gap-4 sm:p-5 sm:pt-6" : "gap-4 p-5 pt-6"} ${className}`}>
      {title ? (
        <h2 className={`font-display text-lg font-black uppercase tracking-wide ${titleClassName}`} style={{ fontStretch: "118%" }}>
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}
