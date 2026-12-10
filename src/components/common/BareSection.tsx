import type { ReactNode } from "react";

/** Props of {@link BareSection}. */
export interface BareSectionProps {
  /** Heading of the section (an `h2`). */
  title: string;
  className?: string;
  children: ReactNode;
}

/**
 * A titled block of a page with no card around it: a hairline above, a heading and the content.
 * The personal area uses it so its sections read as one open page rather than a stack of plates.
 *
 * @param props - See {@link BareSectionProps}.
 * @returns A section element.
 */
export function BareSection({ title, className = "", children }: BareSectionProps) {
  return (
    <section className={`flex flex-col gap-4 border-t border-paper/15 pt-5 ${className}`}>
      <h2 className="font-display text-lg font-black uppercase tracking-wide rtl:tracking-normal" style={{ fontStretch: "118%" }}>
        {title}
      </h2>
      {children}
    </section>
  );
}
