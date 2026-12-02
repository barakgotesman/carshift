import type { ReactNode } from "react";

/**
 * Cardboard card with stitched (dashed) edges, used to group content.
 *
 * @param props - Optional heading, extra classes and children.
 * @returns A section element.
 */
export function Panel(props: { title?: string; className?: string; children: ReactNode }) {
  return (
    <section
      className={`flex flex-col gap-3 rounded-card border-2 border-dashed border-edge bg-surface p-5 ${props.className ?? ""}`}
    >
      {props.title ? <h2 className="font-display text-xl font-extrabold">{props.title}</h2> : null}
      {props.children}
    </section>
  );
}
