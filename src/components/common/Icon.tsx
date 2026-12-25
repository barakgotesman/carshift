/** Names of the built-in pictograms. */
export type IconName =
  | "undo"
  | "redo"
  | "restart"
  | "hint"
  | "left"
  | "right"
  | "up"
  | "down"
  | "back"
  | "play"
  | "levels"
  | "maps"
  | "help"
  | "plus"
  | "move-h"
  | "move-v"
  | "minus"
  | "go"
  | "medal"
  | "settings"
  | "check"
  | "lock"
  | "pause"
  | "trash"
  | "star"
  | "star-outline"
  | "sound"
  | "mute"
  | "fullscreen"
  | "exit-fullscreen"
  | "cloud"
  | "install"
  | "close"
  | "flame"
  | "copy";

/** How a pictogram is drawn: as square-capped strokes or as solid shapes. */
type Paint = "stroke" | "fill";

/**
 * Pictogram path data on a 32x32 grid. Strokes are 4 units wide with butt
 * caps and mitred joins, so every glyph shares the same blunt, cut-from-metal
 * look as the vehicles; solid glyphs use the same corner treatment.
 */
const GLYPHS: Record<IconName, { paint: Paint; d: string }> = {
  undo: { paint: "stroke", d: "M12 5 4 13l8 8M5 13h14a7 7 0 0 1 0 14h-6" },
  redo: { paint: "stroke", d: "m20 5 8 8-8 8M27 13H13a7 7 0 0 0 0 14h6" },
  restart: { paint: "stroke", d: "M26 16a10 10 0 1 1-3.4-7.5M26 4v9h-9" },
  hint: { paint: "stroke", d: "M16 3a9 9 0 0 0-5 16.5V24h10v-4.5A9 9 0 0 0 16 3ZM12 29h8" },
  left: { paint: "fill", d: "M24 4v24L6 16Z" },
  right: { paint: "fill", d: "M8 4v24l18-12Z" },
  up: { paint: "fill", d: "M4 24h24L16 6Z" },
  down: { paint: "fill", d: "M4 8h24L16 26Z" },
  back: { paint: "stroke", d: "m14 5-9 11 9 11M5 16h22" },
  play: { paint: "fill", d: "M8 3v26l21-13Z" },
  // A puzzle board seen from above: a square plate with three vehicles cut out of it (evenodd holes).
  levels: {
    paint: "fill",
    d: "M3 3h26v26H3Zm3 11h9v4H6Zm13-8h4v11h-4ZM9 23h6v3H9Zm11-2h6v5h-6Z",
  },
  // Double arrows: "lies left-right" and "lies up-down".
  "move-h": { paint: "stroke", d: "M4 16h24M11 9l-7 7 7 7M21 9l7 7-7 7" },
  "move-v": { paint: "stroke", d: "M16 4v24M9 11l7-7 7 7M9 21l7 7 7-7" },
  // Plus and minus for counters.
  plus: { paint: "stroke", d: "M16 6v20M6 16h20" },
  minus: { paint: "stroke", d: "M6 16h20" },
  // A question mark: help and "how to play".
  help: { paint: "stroke", d: "M10 11a6 6 0 1 1 9 5c-2 1.2-3 2-3 4.5M16 27v1.5" },
  // A folded map: three panels with the two fold lines cut through, for "your saved maps".
  maps: {
    paint: "fill",
    d: "M3 8l8-3 10 3 8-3v19l-8 3-10-3-8 3ZM10 8h2v15h-2Zm10 2h2v15h-2Z",
  },
  // A car from above (wheels, a window ring round the roof) driving toward a chevron: "go" / "continue".
  go: { paint: "fill", d: "M3 10h16v12H3ZM6 13h10v6H6ZM9 14.5h4v3H9ZM5 7h4v3H5ZM13 7h4v3h-4ZM5 22h4v3H5ZM13 22h4v3h-4ZM21 9h4l5 7-5 7h-4l5-7Z" },
  // A medal on its ribbon: achievements.
  medal: {
    paint: "fill",
    d: "M8 3h7l2 8H10ZM24 3h-7l-2 8h7ZM16 12a8 8 0 0 1 0 16 8 8 0 0 1 0-16Zm0 5a3 3 0 0 0 0 6 3 3 0 0 0 0-6Z",
  },
  settings: {
    paint: "fill",
    d: "M3 6h26v4H3Zm0 8h26v4H3Zm0 8h26v4H3ZM8 3h5v10H8Zm11 8h5v10h-5ZM6 19h5v10H6Z",
  },
  check: { paint: "stroke", d: "m4 17 8 8L28 7" },
  pause: { paint: "fill", d: "M6 4h7v24H6Zm13 0h7v24h-7Z" },
  trash: { paint: "fill", d: "M4 7h24v4H4Zm7-4h10v4H11ZM7 13h18l-1.6 16H8.6Z" },
  star: { paint: "fill", d: "M16 2.5l4 8.4 9.2 1.2-6.7 6.4 1.7 9.1L16 23l-8.2 4.6 1.7-9.1-6.7-6.4 9.2-1.2Z" },
  // The same star as a thin outline, for stars not earned yet.
  "star-outline": { paint: "stroke", d: "M16 2.5l4 8.4 9.2 1.2-6.7 6.4 1.7 9.1L16 23l-8.2 4.6 1.7-9.1-6.7-6.4 9.2-1.2Z" },
  sound: { paint: "stroke", d: "M4 12h5l8-6v20l-8-6H4ZM22 11a7 7 0 0 1 0 10M26 7a12 12 0 0 1 0 18" },
  mute: { paint: "stroke", d: "M4 12h5l8-6v20l-8-6H4ZM22 12l8 8M30 12l-8 8" },
  // Four corner brackets pointing out (enter) or in (leave), like the other square-capped strokes.
  fullscreen: { paint: "stroke", d: "M4 12V4h8M20 4h8v8M28 20v8h-8M12 28H4v-8" },
  "exit-fullscreen": { paint: "stroke", d: "M12 4v8H4M28 12h-8V4M20 28v-8h8M4 20h8v8" },
  // A flat-bottomed cloud: two bumps and a base, in the same blunt solid style as the other fills.
  cloud: { paint: "fill", d: "M9 26a7 7 0 0 1-1.4-13.9A9 9 0 0 1 25 12.6 6.7 6.7 0 0 1 24 26Z" },
  // An arrow dropping into a tray: "bring it onto this device".
  install: { paint: "stroke", d: "M16 4v17M8 14l8 8 8-8M5 27h22" },
  lock: { paint: "fill", d: "M9 14V10a7 7 0 0 1 14 0v4h3v15H6V14Zm4 0h6v-4a3 3 0 0 0-6 0Z" },
  close: { paint: "stroke", d: "M7 7l18 18M25 7 7 25" },
  // Two overlapping plates: copy to the clipboard.
  copy: { paint: "stroke", d: "M12 12h15v15H12ZM6 21V6h15" },
  // A blunt flame: one outer teardrop with a notch cut out of the base (evenodd hole is not needed).
  flame: { paint: "fill", d: "M17 2c1 5 8 9 8 17a9 9 0 0 1-18 0c0-4 2-6 4-9 0 3 1 4 3 5-1-5-1-9 3-13Z" },
};

/** Props of {@link Icon}. */
export interface IconProps {
  name: IconName;
  /** Rendered size in px. */
  size?: number;
}

/**
 * Decorative pictogram. It is hidden from assistive technology, so the
 * parent control must carry its own accessible name.
 *
 * @param props - See {@link IconProps}.
 * @returns An inline SVG.
 */
export function Icon({ name, size = 24 }: IconProps) {
  const glyph = GLYPHS[name];
  const stroke = glyph.paint === "stroke";
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill={stroke ? "none" : "currentColor"}
      stroke={stroke ? "currentColor" : "none"}
      strokeWidth={4}
      strokeLinecap="butt"
      strokeLinejoin="miter"
      strokeMiterlimit={4}
      fillRule="evenodd"
      // Never let a flex parent squash the pictogram.
      style={{ flexShrink: 0 }}
    >
      <path d={glyph.d} />
    </svg>
  );
}
