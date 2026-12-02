/** Names of the built-in icons. */
export type IconName =
  | "undo"
  | "redo"
  | "restart"
  | "hint"
  | "left"
  | "right"
  | "up"
  | "down"
  | "back";

/** SVG path data (24x24 grid, stroke-based) for each icon. */
const PATHS: Record<IconName, string> = {
  undo: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  redo: "m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3",
  restart: "M4 12a8 8 0 1 0 3-6.2M4 4v5h5",
  hint: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z",
  left: "m14 6-6 6 6 6",
  right: "m10 6 6 6-6 6",
  up: "m6 14 6-6 6 6",
  down: "m6 10 6 6 6-6",
  back: "M15 6l-6 6 6 6",
};

/**
 * Decorative stroke icon. It is hidden from assistive technology, so the
 * parent control must carry its own accessible name.
 *
 * @param props - Icon name and optional size in px.
 * @returns An inline SVG.
 */
export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
