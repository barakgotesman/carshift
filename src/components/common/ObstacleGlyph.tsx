import type { StaticBlock } from "../../game/engine";
import {
  ROCK_BASE,
  ROCK_LIGHT,
  ROCK_TOP,
  WRECK_BODY,
  WRECK_RIM,
  WRECK_SCORCH,
  mixHex,
  rockOutline,
  shadeHex,
} from "../../game/rendering/palette";

/** Ink colours shared with the Three.js broken car. */
const NAVY = "#0c1124";
const TYRE = "#0f1430";
const HAZARD = "#e5342e";
const PAPER = "#f3f0e6";
const BODY_WIDTH = 0.72;

/** Props of {@link ObstacleGlyph}. */
export interface ObstacleGlyphProps {
  block: StaticBlock;
}

/**
 * Turns outline points into an SVG `points` attribute.
 *
 * @param points - Points `[x, y]`.
 * @param dx - Offset added to every x.
 * @param dy - Offset added to every y.
 * @returns The attribute text.
 */
function toPoints(points: readonly (readonly [number, number])[], dx = 0, dy = 0): string {
  return points.map(([x, y]) => `${(x + dx).toFixed(3)},${(y + dy).toFixed(3)}`).join(" ");
}

/**
 * Draws one fixed block (a rock or a broken car) in board cell units. It mirrors the Three.js
 * props (same outline, colours and hazard triangle), so thumbnails, the editor and the live board
 * show the same thing. Must be rendered inside an SVG whose user units are board cells.
 *
 * @param props - See {@link ObstacleGlyphProps}.
 * @returns An SVG group.
 */
export function ObstacleGlyph({ block }: ObstacleGlyphProps) {
  if (block.kind === "rock") {
    const variant = block.row * 3 + block.col;
    return (
      <g transform={`translate(${block.col + 0.5} ${block.row + 0.5})`}>
        <rect x={-0.4 + 0.04} y={-0.4 + 0.07} width={0.8} height={0.8} rx={0.34} fill={NAVY} opacity={0.16} />
        <polygon points={toPoints(rockOutline(variant, 0.42))} fill={ROCK_BASE} />
        <polygon points={toPoints(rockOutline(variant + 1, 0.3), -0.04, -0.05)} fill={ROCK_TOP} />
        <rect x={-0.18} y={-0.165} width={0.16} height={0.07} rx={0.03} fill={ROCK_LIGHT} opacity={0.85} transform="rotate(-29)" />
      </g>
    );
  }

  const { length, orientation } = block;
  const horizontal = orientation === "horizontal";
  const cx = horizontal ? block.col + length / 2 : block.col + 0.5;
  const cy = horizontal ? block.row + 0.5 : block.row + length / 2;
  const bl = length - 0.14;
  const tilt = (block.row + block.col) % 2 === 0 ? 3 : -3;
  const cabinX = length === 3 ? bl / 2 - 0.55 : -0.08;
  const cabinLength = length === 3 ? 0.6 : 0.74;
  const glass = mixHex("#e9f2ff", WRECK_BODY, 0.5);
  const wheelXs = [-bl / 2 + 0.34, bl / 2 - 0.34];

  return (
    <g transform={`translate(${cx} ${cy}) rotate(${horizontal ? 0 : 90})`}>
      <rect x={-bl / 2 + 0.04} y={-BODY_WIDTH / 2 - 0.05 + 0.07} width={bl} height={BODY_WIDTH + 0.06} rx={0.24} fill={NAVY} opacity={0.3} />
      <g transform={`rotate(${tilt})`}>
        {/* Three wheels: the front-right one has come off and left a dark mark. */}
        {wheelXs.flatMap((x) =>
          [-1, 1].map((side) =>
            x > 0 && side === -1 ? null : (
              <rect key={`${x}${side}`} x={x - 0.13} y={side * (BODY_WIDTH / 2 + 0.03) - 0.05} width={0.26} height={0.1} rx={0.04} fill={TYRE} />
            ),
          ),
        )}
        <rect x={(wheelXs[1] as number) - 0.1} y={-(BODY_WIDTH / 2 + 0.03) - 0.06} width={0.2} height={0.12} rx={0.05} fill={WRECK_SCORCH} opacity={0.5} />
        <rect x={-(bl + 0.06) / 2} y={-(BODY_WIDTH + 0.06) / 2} width={bl + 0.06} height={BODY_WIDTH + 0.06} rx={0.24} fill={WRECK_RIM} />
        <rect x={-bl / 2} y={-BODY_WIDTH / 2} width={bl} height={BODY_WIDTH} rx={0.2} fill={WRECK_BODY} />
        <rect x={bl / 2 - 0.2 - 0.17} y={-(BODY_WIDTH - 0.1) / 2} width={0.34} height={BODY_WIDTH - 0.1} rx={0.08} fill={WRECK_SCORCH} opacity={0.55} />
        <rect x={cabinX - cabinLength / 2} y={-0.29} width={cabinLength} height={0.58} rx={0.12} fill={glass} />
        {/* Two cracks across the windscreen. */}
        <polyline
          points={`${cabinX - 0.28},-0.04 ${cabinX - 0.14},-0.14 ${cabinX - 0.02},0 ${cabinX + 0.12},-0.1 ${cabinX + 0.26},0.04`}
          fill="none"
          stroke={NAVY}
          strokeWidth={0.035}
          opacity={0.85}
        />
        <polyline
          points={`${cabinX - 0.24},0.14 ${cabinX - 0.08},0.06 ${cabinX + 0.06},0.18 ${cabinX + 0.22},0.1`}
          fill="none"
          stroke={NAVY}
          strokeWidth={0.035}
          opacity={0.85}
        />
        <rect x={cabinX - 0.01 - (cabinLength - 0.34) / 2} y={-0.26} width={cabinLength - 0.34} height={0.52} rx={0.09} fill={shadeHex(WRECK_BODY, 0.85)} />
        {/* Hazard triangle on the roof: a shape cue, so a wreck is never told apart by colour alone. */}
        <g transform={`translate(${cabinX - 0.01} 0) rotate(${horizontal ? 0 : -90})`}>
          <polygon points="0,-0.2 0.18,0.12 -0.18,0.12" fill={HAZARD} />
          <polygon points="0,-0.1 0.09,0.07 -0.09,0.07" fill={PAPER} transform="translate(0 0.02)" />
        </g>
      </g>
    </g>
  );
}
