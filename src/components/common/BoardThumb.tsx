import type { CSSProperties, ReactNode } from "react";
import type { LevelDefinition } from "../../game/engine";
import { ObstacleGlyph } from "./ObstacleGlyph";
import { VehicleGlyph } from "./VehicleGlyph";

/** Plate colours (same values the Three.js board uses). */
const RIM_EDGE = "#080b18";
const RIM = "#39446d";
const WELL = "#171d3a";
const PAPER_LIGHT = "#f1eee2";
const PAPER_DARK = "#e5e0cf";
const LANE_LIGHT = "#f7dccb";
const LANE_DARK = "#f2d0bb";
const GATE = "#12b886";
const GATE_EDGE = "#0b7d5d";
const GATE_MARK = "#f3f0e6";

/** Idle shuffle for one vehicle on the title screen: distance in cells along its lane. */
export interface LaneSlide {
  /** Distance in cells (negative slides toward lower row/col). */
  distance: number;
  /** Seconds for one full there-and-back cycle. */
  duration: number;
}

/** Props of {@link BoardThumb}. */
export interface BoardThumbProps {
  level: LevelDefinition;
  className?: string;
  /** Vehicles that drift back and forth, keyed by vehicle id (title screen only). */
  slides?: Record<string, LaneSlide>;
  /** Show the animated exit chevrons (title screen only). */
  animateGate?: boolean;
  /**
   * Shifts vehicles away from the cell the level puts them in, in cells, keyed by vehicle id. The
   * How to play demos use it to slide cars around; a change glides when `offsetMs` is above 0.
   */
  offsets?: Record<string, { dx: number; dy: number }>;
  /** Milliseconds a change in `offsets` takes to glide (0 = jump at once). */
  offsetMs?: number;
  /** Extra SVG drawn on top of the board, in board cell units (for example the demo's pointer). */
  children?: ReactNode;
}

/**
 * Draws a level as a small SVG plate-board. Level select uses it so players
 * pick a puzzle they can see; the title screen uses it with idle slides.
 * Purely decorative (`aria-hidden`): the parent carries the accessible name.
 *
 * @param props - See {@link BoardThumbProps}.
 * @returns An inline SVG whose user units are board cells.
 */
export function BoardThumb({ level, className, slides, animateGate, offsets, offsetMs = 0, children }: BoardThumbProps) {
  const { rows, cols, exit } = level.board;
  const horizontalExit = exit.side === "left" || exit.side === "right";
  const mid = exit.index + 0.5;
  // Room outside the rim for the exit gate.
  const pad = 0.62;
  // Gate is authored pointing +x then rotated onto its side.
  const gateAngle = { right: 0, bottom: 90, left: 180, top: 270 }[exit.side];
  const anchor = {
    right: { x: cols, y: mid },
    left: { x: 0, y: mid },
    bottom: { x: mid, y: rows },
    top: { x: mid, y: 0 },
  }[exit.side];

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`${-pad} ${-pad} ${cols + 2 * pad} ${rows + 2 * pad}`}
      className={className}
    >
      <rect x={-0.31} y={-0.31} width={cols + 0.62} height={rows + 0.62} rx={0.36} fill={RIM_EDGE} />
      <rect x={-0.25} y={-0.25} width={cols + 0.5} height={rows + 0.5} rx={0.3} fill={RIM} />
      <rect x={-0.08} y={-0.08} width={cols + 0.16} height={rows + 0.16} rx={0.2} fill={WELL} />
      {Array.from({ length: rows * cols }, (_, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const even = (row + col) % 2 === 0;
        const inLane = horizontalExit ? row === exit.index : col === exit.index;
        const fill = inLane ? (even ? LANE_LIGHT : LANE_DARK) : even ? PAPER_LIGHT : PAPER_DARK;
        return <rect key={i} x={col + 0.03} y={row + 0.03} width={0.94} height={0.94} rx={0.1} fill={fill} />;
      })}
      {/* Rocks and broken cars sit on the field, under the vehicles. */}
      {level.obstacles?.map((block, i) => (
        <ObstacleGlyph key={`block-${i}`} block={block} />
      ))}
      <g transform={`translate(${anchor.x} ${anchor.y}) rotate(${gateAngle})`}>
        <rect x={-0.05} y={-0.53} width={pad + 0.35} height={1.06} rx={0.12} fill={GATE_EDGE} />
        <rect x={-0.03} y={-0.49} width={pad + 0.31} height={0.98} rx={0.09} fill={GATE} />
        {[0, 1, 2].map((i) => (
          <polygon
            key={i}
            className={animateGate ? "chevron-run" : undefined}
            style={animateGate ? ({ "--delay": `${i * 0.6}s` } as CSSProperties) : undefined}
            points={`${0.1 + i * 0.24},-0.2 ${0.1 + i * 0.24 + 0.2},0 ${0.1 + i * 0.24},0.2 ${0.1 + i * 0.24 - 0.08},0.2 ${0.1 + i * 0.24 + 0.12},0 ${0.1 + i * 0.24 - 0.08},-0.2`}
            fill={GATE_MARK}
            opacity={animateGate ? undefined : 1 - i * 0.28}
          />
        ))}
      </g>
      {level.vehicles.map((vehicle, index) => {
        const glyph = (
          <VehicleGlyph
            kind={vehicle.kind}
            length={vehicle.length}
            orientation={vehicle.orientation}
            col={vehicle.col}
            row={vehicle.row}
            color={vehicle.color}
            index={index}
            facing={
              vehicle.id === level.escapeVehicleId
                ? exit.side === "right" || exit.side === "bottom"
                  ? 1
                  : -1
                : index % 2 === 0
                  ? 1
                  : -1
            }
          />
        );
        const offset = offsets?.[vehicle.id];
        if (offset) {
          // A CSS transform on the group glides the car; its units are board cells (the SVG's user units).
          return (
            <g
              key={vehicle.id}
              style={{
                transform: `translate(${offset.dx}px, ${offset.dy}px)`,
                transition: offsetMs > 0 ? `transform ${offsetMs}ms ease-in-out` : "none",
              }}
            >
              {glyph}
            </g>
          );
        }
        const slide = slides?.[vehicle.id];
        if (!slide) return <g key={vehicle.id}>{glyph}</g>;
        const horizontal = vehicle.orientation === "horizontal";
        return (
          <g
            key={vehicle.id}
            className="lane-slide"
            style={
              {
                "--dx": horizontal ? `${slide.distance}px` : "0px",
                "--dy": horizontal ? "0px" : `${slide.distance}px`,
                "--dur": `${slide.duration}s`,
              } as CSSProperties
            }
          >
            {glyph}
          </g>
        );
      })}
      {children}
    </svg>
  );
}
