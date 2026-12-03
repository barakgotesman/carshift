import type { Orientation, VehicleKind, VehicleLength } from "../../game/engine";
import { mixHex, resolveVehicleColor, roofMarkFor, shadeHex } from "../../game/rendering/palette";

/** Enamel ink colours shared with the Three.js vehicles. */
const PAPER = "#f3f0e6";
const GLASS = "#e9f2ff";
const TYRE = "#0f1430";
const NAVY = "#0c1124";
const TAIL = "#ff3d3d";
const BODY_WIDTH = 0.72;

/** Props of {@link VehicleGlyph}. */
export interface VehicleGlyphProps {
  kind: VehicleKind;
  length: VehicleLength;
  orientation: Orientation;
  /** Top-left cell of the vehicle, in (possibly fractional) cells. */
  col: number;
  row: number;
  /** Authored colour from level data, if any. */
  color?: string;
  /** Position in the level's vehicle list (palette and roof-mark pick). */
  index: number;
  /** +1: the front points right/down; -1: left/up. */
  facing: 1 | -1;
}

/**
 * Draws one top-down vehicle pictogram in board cell units. It mirrors the
 * Three.js vehicles (same proportions, colours and roof marks) so the title
 * screen, level thumbnails and the live board all speak one visual language.
 * Must be rendered inside an SVG whose user units are board cells.
 *
 * @param props - See {@link VehicleGlyphProps}.
 * @returns An SVG group.
 */
export function VehicleGlyph({ kind, length, orientation, col, row, color, index, facing }: VehicleGlyphProps) {
  const base = resolveVehicleColor({ kind, color, index });
  const rim = shadeHex(base, 0.62);
  const roof = mixHex(base, PAPER, 0.12);
  const horizontal = orientation === "horizontal";
  const cx = horizontal ? col + length / 2 : col + 0.5;
  const cy = horizontal ? row + 0.5 : row + length / 2;
  const bl = length - 0.14;
  const truck = length === 3;
  const axles = truck ? [-0.9, 0.05, 0.88] : [-bl / 2 + 0.34, bl / 2 - 0.34];
  const roofX = truck ? -0.44 : -0.08;
  // Authored facing +x; rotate onto the lane and mirror for the opposite facing.
  const transform = `translate(${cx} ${cy}) rotate(${horizontal ? 0 : 90}) scale(${facing} 1)`;

  return (
    <g transform={transform}>
      <rect x={-bl / 2 + 0.04} y={-BODY_WIDTH / 2 - 0.05 + 0.07} width={bl} height={BODY_WIDTH + 0.06} rx={0.24} fill={NAVY} opacity={0.3} />
      {axles.map((x) => (
        <rect key={x} x={x - 0.15} y={-(BODY_WIDTH + 0.12) / 2} width={0.3} height={BODY_WIDTH + 0.12} rx={0.05} fill={TYRE} />
      ))}
      {kind === "escape" ? (
        <>
          {/* Same white-in-navy rim as the Three.js board (never yellow: that is the selection colour). */}
          <rect x={-(bl + 0.3) / 2} y={-(BODY_WIDTH + 0.3) / 2} width={bl + 0.3} height={BODY_WIDTH + 0.3} rx={0.34} fill={NAVY} />
          <rect x={-(bl + 0.22) / 2} y={-(BODY_WIDTH + 0.22) / 2} width={bl + 0.22} height={BODY_WIDTH + 0.22} rx={0.3} fill={PAPER} />
        </>
      ) : null}
      <rect x={-(bl + 0.06) / 2} y={-(BODY_WIDTH + 0.06) / 2} width={bl + 0.06} height={BODY_WIDTH + 0.06} rx={0.24} fill={rim} />
      {truck ? <TruckBody bl={bl} base={base} roof={roof} /> : <CarBody bl={bl} base={base} roof={roof} />}
      <RoofMark kind={kind} index={index} bl={bl} roofX={roofX} />
      {[-1, 1].map((side) => (
        <g key={side}>
          <rect x={bl / 2 - 0.1} y={side * 0.2 - 0.065} width={0.07} height={0.13} rx={0.03} fill={PAPER} />
          <rect x={-bl / 2 + 0.03} y={side * 0.2 - 0.065} width={0.06} height={0.13} rx={0.03} fill={TAIL} />
        </g>
      ))}
    </g>
  );
}

/**
 * Body of a two-cell car: enamel body, windscreen band and roof panel.
 *
 * @param props - Body length and the base and roof colours.
 * @returns An SVG fragment.
 */
function CarBody({ bl, base, roof }: { bl: number; base: string; roof: string }) {
  return (
    <>
      <rect x={-bl / 2} y={-BODY_WIDTH / 2} width={bl} height={BODY_WIDTH} rx={0.2} fill={base} />
      <rect x={-(bl - 0.34) / 2} y={-BODY_WIDTH / 2 + 0.05} width={bl - 0.34} height={0.07} rx={0.03} fill={PAPER} opacity={0.4} />
      <rect x={-0.08 - 0.37} y={-0.29} width={0.74} height={0.58} rx={0.12} fill={GLASS} />
      <rect x={-0.09 - 0.2} y={-0.26} width={0.4} height={0.52} rx={0.09} fill={roof} />
    </>
  );
}

/**
 * Body of a three-cell truck: ribbed cargo box behind a cab.
 *
 * @param props - Body length and the base and roof colours.
 * @returns An SVG fragment.
 */
function TruckBody({ bl, base, roof }: { bl: number; base: string; roof: string }) {
  const cabLength = 0.82;
  const cargoLength = bl - cabLength - 0.06;
  const cargoX = -bl / 2 + cargoLength / 2;
  const cabX = bl / 2 - cabLength / 2;
  return (
    <>
      <rect x={cargoX - cargoLength / 2} y={-(BODY_WIDTH - 0.04) / 2} width={cargoLength} height={BODY_WIDTH - 0.04} rx={0.12} fill={mixHex(base, PAPER, 0.3)} />
      {[-0.55, -0.18, 0.18, 0.55].map((o) => (
        <rect key={o} x={cargoX + o - 0.02} y={-(BODY_WIDTH - 0.2) / 2} width={0.04} height={BODY_WIDTH - 0.2} fill={NAVY} opacity={0.22} />
      ))}
      <rect x={cabX - cabLength / 2} y={-BODY_WIDTH / 2} width={cabLength} height={BODY_WIDTH} rx={0.2} fill={base} />
      <rect x={cabX + 0.18 - 0.15} y={-0.28} width={0.3} height={0.56} rx={0.1} fill={GLASS} />
      <rect x={cabX - 0.12 - 0.11} y={-0.24} width={0.22} height={0.48} rx={0.08} fill={roof} />
    </>
  );
}

/**
 * Roof mark: an arrow plus stripes on the escape vehicle, one of four shapes on the rest.
 *
 * @param props - Vehicle kind, palette index, body length and roof centre.
 * @returns An SVG fragment, or `null` for the plain mark.
 */
function RoofMark({ kind, index, bl, roofX }: { kind: VehicleKind; index: number; bl: number; roofX: number }) {
  if (kind === "escape") {
    const x0 = roofX - 0.17;
    const x1 = roofX + 0.17;
    const neck = x1 - 0.16;
    return (
      <>
        {[-1, 1].map((side) => (
          <rect key={side} x={-(bl - 0.28) / 2} y={side * 0.22 - 0.03} width={bl - 0.28} height={0.06} fill={PAPER} />
        ))}
        <polygon
          points={`${x0},-0.045 ${neck},-0.045 ${neck},-0.1 ${x1},0 ${neck},0.1 ${neck},0.045 ${x0},0.045`}
          fill={PAPER}
        />
      </>
    );
  }
  const mark = roofMarkFor(index);
  if (mark === "bar") return <rect x={roofX - 0.15} y={-0.04} width={0.3} height={0.08} rx={0.02} fill={PAPER} opacity={0.95} />;
  if (mark === "pair") {
    return (
      <>
        {[-0.08, 0.08].map((dx) => (
          <rect key={dx} x={roofX + dx - 0.05} y={-0.05} width={0.1} height={0.1} rx={0.02} fill={PAPER} opacity={0.95} />
        ))}
      </>
    );
  }
  if (mark === "diamond") {
    return <polygon points={`${roofX + 0.14},0 ${roofX},0.14 ${roofX - 0.14},0 ${roofX},-0.14`} fill={PAPER} opacity={0.95} />;
  }
  if (mark === "ring") return <circle cx={roofX} cy={0} r={0.105} fill="none" stroke={PAPER} strokeWidth={0.05} opacity={0.95} />;
  return null;
}
