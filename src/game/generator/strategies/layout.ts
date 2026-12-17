import {
  blockCells,
  type GameState,
  type LevelDefinition,
  type Orientation,
  type StaticBlock,
  type VehicleDefinition,
  type VehicleLength,
} from "../../engine";
import type { GeneratorConfig } from "../presets";
import type { Rng } from "../rng";

/** The id every generated level gives its escape vehicle. */
export const ESCAPE_ID = "escape";

/** Static description of a non-escape vehicle waiting to be placed. */
export interface VehicleSpec {
  id: string;
  kind: "car" | "truck";
  length: VehicleLength;
}

/** Whether the exit is on the left or right edge (so the escape vehicle is horizontal). */
export function isHorizontalExit(config: Pick<GeneratorConfig, "exitSide">): boolean {
  return config.exitSide === "left" || config.exitSide === "right";
}

/**
 * Chooses the exit lane (row for left/right exits, column for top/bottom).
 *
 * @param config - Generator config.
 * @param rng - Random source (used only when the config leaves the lane open).
 * @returns Zero-based exit index.
 */
export function chooseExitIndex(config: GeneratorConfig, rng: Rng): number {
  if (config.exitIndex !== undefined) return config.exitIndex;
  return rng.int(0, (isHorizontalExit(config) ? config.rows : config.cols) - 1);
}

/**
 * Wraps vehicles in a complete level shell.
 *
 * The difficulty is a placeholder until the solver has measured the layout.
 *
 * @param config - Generator config (board size and exit side).
 * @param exitIndex - Exit lane.
 * @param vehicles - Vehicles including the escape vehicle.
 * @param id - Level id.
 * @returns A level definition (not yet validated).
 */
export function buildLevel(
  config: GeneratorConfig,
  exitIndex: number,
  vehicles: VehicleDefinition[],
  id: string,
  obstacles: readonly StaticBlock[] = [],
): LevelDefinition {
  return {
    schemaVersion: 1,
    id,
    title: id,
    board: { rows: config.rows, cols: config.cols, exit: { side: config.exitSide, index: exitIndex } },
    escapeVehicleId: ESCAPE_ID,
    difficulty: "easy",
    vehicles,
    // Left out when there are none, so a plain level is exactly what it was before blocks existed.
    ...(obstacles.length > 0 ? { obstacles: obstacles.map((block) => ({ ...block })) } : {}),
    tags: ["generated"],
  };
}

/**
 * Chooses where the rocks and broken cars go. They never touch the escape vehicle lane, so the
 * starting arrangement stays a board the escape vehicle can leave, and never overlap each other.
 *
 * Draws no random numbers at all when the config asks for no blocks, so seeds made before blocks
 * existed keep producing byte-identical levels.
 *
 * @param config - Generator config (board size, exit side and the `obstacles` ranges).
 * @param rng - Random source.
 * @param exitIndex - Exit lane, which is kept clear.
 * @returns The blocks (empty without the config option), or `undefined` if they would not fit.
 */
export function chooseObstacles(config: GeneratorConfig, rng: Rng, exitIndex: number): StaticBlock[] | undefined {
  if (!config.obstacles) return [];
  const rocks = rng.int(config.obstacles.rocks[0], config.obstacles.rocks[1]);
  const wrecks = rng.int(config.obstacles.wrecks[0], config.obstacles.wrecks[1]);
  const { rows, cols } = config;
  const horizontalExit = isHorizontalExit(config);
  const taken = new Set<number>();
  const inLane = (row: number, col: number): boolean => (horizontalExit ? row === exitIndex : col === exitIndex);
  const blocks: StaticBlock[] = [];

  /** Tries random spots for one block; gives up after a bounded number of tries. */
  const put = (make: () => StaticBlock): boolean => {
    for (let tries = 0; tries < 60; tries++) {
      const block = make();
      const cells = blockCells(block);
      const fits = cells.every(
        ({ row, col }) => row >= 0 && row < rows && col >= 0 && col < cols && !inLane(row, col) && !taken.has(row * cols + col),
      );
      if (!fits) continue;
      for (const { row, col } of cells) taken.add(row * cols + col);
      blocks.push(block);
      return true;
    }
    return false;
  };

  // Broken cars first: they are bigger, so they are the hardest to fit.
  for (let i = 0; i < wrecks; i++) {
    const ok = put(() => {
      const orientation: Orientation = rng.chance(0.5) ? "horizontal" : "vertical";
      return orientation === "horizontal"
        ? { kind: "wreck", length: 2, orientation, row: rng.int(0, rows - 1), col: rng.int(0, cols - 2) }
        : { kind: "wreck", length: 2, orientation, row: rng.int(0, rows - 2), col: rng.int(0, cols - 1) };
    });
    if (!ok) return undefined;
  }
  for (let i = 0; i < rocks; i++) {
    const ok = put(() => ({ kind: "rock", row: rng.int(0, rows - 1), col: rng.int(0, cols - 1) }));
    if (!ok) return undefined;
  }
  return blocks;
}

/**
 * Picks how many cars and trucks a candidate has.
 *
 * @param config - Generator config (vehicle range and truck share).
 * @param rng - Random source.
 * @returns Specs for every non-escape vehicle, trucks first (placed first
 *   because long vehicles are the hardest to fit).
 */
export function chooseVehicleSpecs(config: GeneratorConfig, rng: Rng): VehicleSpec[] {
  // The escape vehicle counts toward the total.
  const others = rng.int(config.minVehicles, config.maxVehicles) - 1;
  const trucks = Math.min(others, Math.round(others * config.truckRatio));
  const specs: VehicleSpec[] = [];
  for (let i = 1; i <= trucks; i++) specs.push({ id: `truck-${i}`, kind: "truck", length: 3 });
  for (let i = 1; i <= others - trucks; i++) specs.push({ id: `car-${i}`, kind: "car", length: 2 });
  return specs;
}

/**
 * Builds the escape vehicle at a given spot on its lane.
 *
 * @param config - Generator config.
 * @param exitIndex - Exit lane.
 * @param offset - Distance along the lane from the top/left edge.
 * @returns The escape vehicle definition (length 2).
 */
export function escapeAt(config: GeneratorConfig, exitIndex: number, offset: number): VehicleDefinition {
  const horizontal = isHorizontalExit(config);
  return {
    id: ESCAPE_ID,
    kind: "escape",
    row: horizontal ? exitIndex : offset,
    col: horizontal ? offset : exitIndex,
    length: 2,
    orientation: horizontal ? "horizontal" : "vertical",
  };
}

/**
 * Offset along the lane at which the escape vehicle is flush with the exit
 * (the solved position).
 *
 * @param config - Generator config.
 * @returns Offset from the top/left edge for a length-2 escape vehicle.
 */
export function goalOffset(config: GeneratorConfig): number {
  switch (config.exitSide) {
    case "right":
      return config.cols - 2;
    case "bottom":
      return config.rows - 2;
    case "left":
    case "top":
      return 0;
  }
}

/**
 * Offsets at which the escape vehicle may start: every spot on its lane
 * except the solved one, so a candidate is never already solved.
 *
 * @param config - Generator config.
 * @returns Offsets from the top/left edge.
 */
export function startOffsets(config: GeneratorConfig): number[] {
  const laneLength = isHorizontalExit(config) ? config.cols : config.rows;
  return Array.from({ length: laneLength - 1 }, (_, i) => i).filter((o) => o !== goalOffset(config));
}

/**
 * Lists the cells of the escape vehicle's whole lane.
 *
 * @param config - Generator config.
 * @param exitIndex - Exit lane.
 * @returns Every cell in the exit row or column.
 */
export function laneCells(config: GeneratorConfig, exitIndex: number): { row: number; col: number }[] {
  return isHorizontalExit(config)
    ? Array.from({ length: config.cols }, (_, col) => ({ row: exitIndex, col }))
    : Array.from({ length: config.rows }, (_, row) => ({ row, col: exitIndex }));
}

/** One legal anchor position for a vehicle of a given shape. */
interface Placement {
  row: number;
  col: number;
  orientation: Orientation;
}

/**
 * Lists every anchor at which a vehicle of this length fits on the board.
 *
 * @param rows - Board rows.
 * @param cols - Board columns.
 * @param length - Vehicle length.
 * @returns All in-bounds placements in both orientations.
 */
function allPlacements(rows: number, cols: number, length: number): Placement[] {
  const placements: Placement[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col + length <= cols; col++) placements.push({ row, col, orientation: "horizontal" });
  }
  for (let row = 0; row + length <= rows; row++) {
    for (let col = 0; col < cols; col++) placements.push({ row, col, orientation: "vertical" });
  }
  return placements;
}

/** Upper bound on backtracking steps so a crowded board cannot loop for long. */
const MAX_PLACEMENT_STEPS = 400;

/**
 * Places vehicles one by one at random free spots, backing out of dead ends.
 *
 * Plain "drop everything randomly and reject overlaps" wastes most attempts
 * on dense boards. Placing sequentially and undoing the previous choice
 * when a vehicle has no room keeps almost every attempt valid.
 *
 * @param config - Generator config (board size).
 * @param specs - Vehicles to place, in placement order.
 * @param fixed - Vehicles already on the board (at least the escape vehicle).
 * @param rng - Random source.
 * @param reserved - Extra cells that must stay empty (e.g. the escape lane).
 * @returns The placed vehicles (fixed ones first), or `undefined` if the
 *   step budget ran out before everything fit.
 */
export function placeVehicles(
  config: GeneratorConfig,
  specs: readonly VehicleSpec[],
  fixed: readonly VehicleDefinition[],
  rng: Rng,
  reserved: readonly { row: number; col: number }[] = [],
): VehicleDefinition[] | undefined {
  const { rows, cols } = config;
  const taken = new Set<number>();
  /** Flattens a cell to a number so occupancy checks are cheap. */
  const cellKey = (row: number, col: number): number => row * cols + col;
  /** Cells a placement covers. */
  const cellsOf = (p: Placement, length: number): number[] =>
    Array.from({ length }, (_, i) =>
      p.orientation === "horizontal" ? cellKey(p.row, p.col + i) : cellKey(p.row + i, p.col),
    );

  for (const vehicle of fixed) {
    for (const key of cellsOf(vehicle, vehicle.length)) taken.add(key);
  }

  for (const { row, col } of reserved) taken.add(cellKey(row, col));

  const placed: VehicleDefinition[] = [];
  let steps = 0;

  /** Places `specs[index]` and everything after it; returns false on a dead end. */
  const place = (index: number): boolean => {
    const spec = specs[index];
    if (!spec) return true;
    for (const candidate of rng.shuffle(allPlacements(rows, cols, spec.length))) {
      if (++steps > MAX_PLACEMENT_STEPS) return false;
      const cells = cellsOf(candidate, spec.length);
      if (cells.some((key) => taken.has(key))) continue;
      for (const key of cells) taken.add(key);
      placed.push({ id: spec.id, kind: spec.kind, length: spec.length, ...candidate });
      if (place(index + 1)) return true;
      // Dead end further along: undo this choice and try the next spot.
      placed.pop();
      for (const key of cells) taken.delete(key);
    }
    return false;
  };

  return place(0) ? [...fixed, ...placed] : undefined;
}

/**
 * Returns a copy of a level with vehicles moved to the given state.
 *
 * @param level - Level supplying vehicle metadata.
 * @param state - Positions to apply.
 * @param id - Id for the new level.
 * @returns A new level; the input is untouched.
 */
export function withPositions(level: LevelDefinition, state: GameState, id: string): LevelDefinition {
  return {
    ...level,
    id,
    title: id,
    vehicles: level.vehicles.map((vehicle) => {
      const position = state.positions[vehicle.id];
      return position ? { ...vehicle, row: position.row, col: position.col } : { ...vehicle };
    }),
  };
}
