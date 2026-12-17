import { ObstacleGlyph } from "../../components/common/ObstacleGlyph";
import { Icon } from "../../components/common/Icon";
import { VehicleGlyph } from "../../components/common/VehicleGlyph";
import type { Orientation } from "../../game/engine";

/** Things the editor can put on the board. */
export type PaletteKind = "car" | "truck" | "rock" | "wreck";

/** Props of {@link ItemPicture}. */
export interface ItemPictureProps {
  kind: PaletteKind;
  /** Which way a car, truck or broken car lies (a rock has no direction). */
  orientation: Orientation;
  /** Position in the level's vehicle list, which picks the car's colour like on the board. */
  index?: number;
  /** Draw the car as the escape car (orange, with its arrow). */
  escape?: boolean;
  className?: string;
}

/**
 * A small 2D picture of one board item, drawn with the same art as the board itself (the vehicle and
 * obstacle glyphs), so the palette shows exactly what will appear. The SVG scales to fit its box and keeps
 * its proportions, so a long truck and a one-cell rock both fit the same tile. Decorative: the control
 * around it carries the accessible name.
 *
 * @param props - See {@link ItemPictureProps}.
 * @returns An SVG whose user units are board cells.
 */
export function ItemPicture({ kind, orientation, index = 0, escape = false, className }: ItemPictureProps) {
  const length = kind === "truck" ? 3 : kind === "rock" ? 1 : 2;
  // A rock is one cell, so it has no direction; the others lie along their orientation.
  const horizontal = kind === "rock" || orientation === "horizontal";
  const width = horizontal ? length : 1;
  const height = horizontal ? 1 : length;
  // A little margin so the soft shadow and the wheels that poke out are not cut off.
  const pad = 0.1;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`${-pad} ${-pad} ${width + 2 * pad} ${height + 2 * pad}`}
      className={className}
    >
      {kind === "rock" ? (
        <ObstacleGlyph block={{ kind: "rock", row: 0, col: 0 }} />
      ) : kind === "wreck" ? (
        <ObstacleGlyph block={{ kind: "wreck", row: 0, col: 0, length: 2, orientation }} />
      ) : (
        <VehicleGlyph
          kind={escape ? "escape" : kind}
          length={length as 2 | 3}
          orientation={orientation}
          col={0}
          row={0}
          index={index}
          facing={1}
        />
      )}
    </svg>
  );
}

/** Props of {@link PaletteTile}. */
export interface PaletteTileProps {
  kind: PaletteKind;
  orientation: Orientation;
  /** Name of the thing: the tile's accessible name and its short caption. */
  label: string;
  /** Colour slot for a car or truck, so the two tiles look different from each other. */
  index?: number;
  onAdd(): void;
}

/**
 * A tile that adds one item to the board when pressed: a big picture of it with a short caption.
 *
 * @param props - See {@link PaletteTileProps}.
 * @returns A button.
 */
export function PaletteTile({ kind, orientation, label, index, onAdd }: PaletteTileProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onAdd}
      className="well flex min-h-[7rem] flex-col items-center justify-between gap-2 p-2.5 transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 active:translate-y-0"
    >
      <ItemPicture kind={kind} orientation={orientation} index={index} className="h-[4.5rem] w-full" />
      <span aria-hidden="true" className="text-xs font-bold">
        {label}
      </span>
    </button>
  );
}

/** Props of {@link OrientationToggle}. */
export interface OrientationToggleProps {
  value: Orientation;
  onChange(value: Orientation): void;
  /** Accessible name of the group. */
  label: string;
  horizontalLabel: string;
  verticalLabel: string;
}

/**
 * Two picture toggles (a left-right arrow and an up-down arrow) that set the direction new cars,
 * trucks and broken cars are added in. The pictures on the tiles turn with it, so the choice is visible.
 *
 * @param props - See {@link OrientationToggleProps}.
 * @returns A group of two toggle buttons.
 */
export function OrientationToggle({ value, onChange, label, horizontalLabel, verticalLabel }: OrientationToggleProps) {
  return (
    <div role="group" aria-label={label} className="well grid grid-cols-2 gap-1 p-1">
      {(["horizontal", "vertical"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          aria-label={option === "horizontal" ? horizontalLabel : verticalLabel}
          title={option === "horizontal" ? horizontalLabel : verticalLabel}
          onClick={() => onChange(option)}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-lg px-2 text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 ${
            value === option ? "bg-sun text-ink" : "text-paper hover:bg-paper/10"
          }`}
        >
          <Icon name={option === "horizontal" ? "move-h" : "move-v"} size={22} />
          <span aria-hidden="true">{option === "horizontal" ? horizontalLabel : verticalLabel}</span>
        </button>
      ))}
    </div>
  );
}

/** One thing already on the board, as the strip shows it. */
export interface StripItem {
  id: string;
  kind: PaletteKind;
  orientation: Orientation;
  index?: number;
  escape?: boolean;
  /** What a screen reader hears (name and place on the board). */
  label: string;
}

/** Props of {@link ItemStrip}. */
export interface ItemStripProps {
  items: readonly StripItem[];
  selectedId: string | null;
  onSelect(id: string): void;
  /** Accessible name of the list. */
  label: string;
}

/**
 * A strip of small pictures, one per item on the board: tap one to select it (the same as tapping it on
 * the board), which also gives keyboard and screen-reader users a direct way to pick any item.
 *
 * @param props - See {@link ItemStripProps}.
 * @returns A list of picture buttons.
 */
export function ItemStrip({ items, selectedId, onSelect, label }: ItemStripProps) {
  return (
    <ul aria-label={label} className="flex list-none flex-wrap gap-2">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            aria-pressed={item.id === selectedId}
            aria-label={item.label}
            title={item.label}
            onClick={() => onSelect(item.id)}
            className={`well relative grid h-14 w-[4.75rem] place-items-center p-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 ${
              item.id === selectedId ? "ring-2 ring-sun" : ""
            }`}
          >
            <ItemPicture kind={item.kind} orientation={item.orientation} index={item.index} escape={item.escape} className="h-full w-full" />
            {/* The star marks the escape car by shape, not only by its orange colour. */}
            {item.escape ? (
              <span aria-hidden="true" className="absolute end-1 top-0 text-xs leading-none text-sun">
                ★
              </span>
            ) : null}
          </button>
        </li>
      ))}
    </ul>
  );
}
