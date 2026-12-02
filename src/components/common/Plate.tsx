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
  className?: string;
  children: ReactNode;
}

/**
 * Bolted enamel plate that groups content, the way a sign groups a message.
 *
 * @param props - See {@link PlateProps}.
 * @returns A section element.
 */
export function Plate({ tone = "night", title, className = "", children }: PlateProps) {
  return (
    <section className={`plate bolts ${TONES[tone]} flex flex-col gap-4 p-5 pt-6 ${className}`}>
      {title ? (
        <h2 className="font-display text-lg font-black uppercase tracking-wide" style={{ fontStretch: "118%" }}>
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}
