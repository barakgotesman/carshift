import type { ExitSide, LevelDefinition, VehicleDefinition } from "../../src/game/engine";

/**
 * Builds a 6x6 test level with an exit on the right of row 2 unless overridden.
 *
 * @param vehicles - Vehicles to place on the board.
 * @param overrides - Optional replacements for top-level fields.
 * @returns A complete level definition (not validated).
 */
export function makeLevel(
  vehicles: VehicleDefinition[],
  overrides: Partial<LevelDefinition> = {},
): LevelDefinition {
  return {
    schemaVersion: 1,
    id: "test-level",
    title: "Test level",
    board: { rows: 6, cols: 6, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles,
    ...overrides,
  };
}

/**
 * Shorthand for a vehicle definition.
 *
 * @param id - Vehicle id.
 * @param kind - car, truck, or escape.
 * @param row - Top row.
 * @param col - Left column.
 * @param orientation - "h" (horizontal) or "v" (vertical).
 * @param length - Cells covered (defaults by kind: truck 3, otherwise 2).
 * @returns The vehicle definition.
 */
export function vehicle(
  id: string,
  kind: VehicleDefinition["kind"],
  row: number,
  col: number,
  orientation: "h" | "v",
  length: 2 | 3 = kind === "truck" ? 3 : 2,
): VehicleDefinition {
  return {
    id,
    kind,
    row,
    col,
    length,
    orientation: orientation === "h" ? "horizontal" : "vertical",
  };
}

/**
 * Hand-authored level solvable in two moves: slide `b` up out of the
 * escape lane, then slide the escape vehicle to the right edge.
 */
export const simpleLevel: LevelDefinition = makeLevel([
  vehicle("escape", "escape", 2, 0, "h"),
  vehicle("b", "car", 1, 3, "v"),
]);

/**
 * Builds a level whose escape vehicle sits on the board edge farthest
 * from the given exit, with the given exit side, for win-condition tests.
 *
 * @param side - Exit side to test.
 * @returns The level and the position that counts as solved.
 */
export function levelForExit(side: ExitSide): {
  level: LevelDefinition;
  solvedPosition: { row: number; col: number };
  startPosition: { row: number; col: number };
} {
  const horizontal = side === "left" || side === "right";
  const level = makeLevel(
    [vehicle("escape", "escape", horizontal ? 2 : 0, horizontal ? 0 : 2, horizontal ? "h" : "v")],
    { board: { rows: 6, cols: 6, exit: { side, index: 2 } } },
  );
  const positions = {
    right: { start: { row: 2, col: 0 }, solved: { row: 2, col: 4 } },
    left: { start: { row: 2, col: 4 }, solved: { row: 2, col: 0 } },
    bottom: { start: { row: 0, col: 2 }, solved: { row: 4, col: 2 } },
    top: { start: { row: 4, col: 2 }, solved: { row: 0, col: 2 } },
  }[side];
  return { level, startPosition: positions.start, solvedPosition: positions.solved };
}

/**
 * Recursively freezes a value so any accidental mutation throws in strict mode.
 *
 * @param value - Object or array to freeze in place.
 * @returns The same value, typed as deeply readonly-compatible input.
 */
export function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  }
  return value;
}
