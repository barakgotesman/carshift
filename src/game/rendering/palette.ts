import type { VehicleKind } from "../engine";

/**
 * Enamel colours for ordinary vehicles. Signal orange is reserved for the
 * escape vehicle, so no ordinary slot may sit close to it.
 */
export const VEHICLE_PALETTE = [
  "#2f6bff", // signal blue
  "#10a874", // transit green
  "#ffc21a", // sun yellow
  "#7a4dff", // violet
  "#ff5c93", // pink
  "#00a3a3", // teal
  "#8bc21f", // lime
  "#243a8c", // deep navy
] as const;

/** Colour of the escape vehicle: signal orange, plus an arrow and stripes so colour is never the only cue. */
export const ESCAPE_COLOR = "#ff5a00";

/** Roof mark kinds; every palette slot gets one so neighbours differ by shape, not only colour. */
export const ROOF_MARKS = ["none", "bar", "pair", "diamond", "ring"] as const;
/** A roof mark name from {@link ROOF_MARKS}. */
export type RoofMark = (typeof ROOF_MARKS)[number];

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/**
 * Chooses the final body colour for a vehicle.
 *
 * @param spec - Vehicle kind, optional authored colour and palette index.
 * @returns A `#rrggbb` colour string.
 */
export function resolveVehicleColor(spec: { kind: VehicleKind; color?: string; index: number }): string {
  if (spec.kind === "escape") return ESCAPE_COLOR;
  if (spec.color && HEX_COLOR.test(spec.color)) return spec.color;
  return VEHICLE_PALETTE[spec.index % VEHICLE_PALETTE.length] ?? VEHICLE_PALETTE[0];
}

/**
 * Picks the roof mark for a palette index.
 *
 * @param index - Position of the vehicle in the level's vehicle list.
 * @returns The mark to draw on the roof.
 */
export function roofMarkFor(index: number): RoofMark {
  return ROOF_MARKS[index % ROOF_MARKS.length] ?? "none";
}

/**
 * Darkens or lightens a `#rrggbb` colour by scaling each channel.
 *
 * @param hex - Source colour.
 * @param factor - Below 1 darkens, above 1 lightens (channels are clamped).
 * @returns The scaled `#rrggbb` colour.
 */
export function shadeHex(hex: string, factor: number): string {
  const channel = (offset: number) =>
    Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(offset, offset + 2), 16) * factor)));
  return `#${[1, 3, 5].map((o) => channel(o).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Mixes a `#rrggbb` colour toward another.
 *
 * @param hex - Source colour.
 * @param other - Colour to mix in.
 * @param amount - 0 keeps `hex`, 1 gives `other`.
 * @returns The mixed `#rrggbb` colour.
 */
export function mixHex(hex: string, other: string, amount: number): string {
  const mix = (offset: number) => {
    const a = parseInt(hex.slice(offset, offset + 2), 16);
    const b = parseInt(other.slice(offset, offset + 2), 16);
    return Math.round(a + (b - a) * amount)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${mix(1)}${mix(3)}${mix(5)}`;
}
