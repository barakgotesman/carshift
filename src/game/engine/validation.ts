import { z } from "zod";
import { blockCells, getVehicleCells } from "./occupancy";
import type {
  LevelDefinition,
  ValidationIssue,
  ValidationResult,
  VehicleDefinition,
} from "./types";

/** Smallest and largest supported board edge length (safe upper bound for imports). */
export const MIN_BOARD_SIZE = 2;
export const MAX_BOARD_SIZE = 12;
/** Upper bound on vehicles per level, to keep imported data and solvers bounded. */
export const MAX_VEHICLES = 60;
/** Upper bound on fixed blocks (rocks and broken cars) per level. */
export const MAX_OBSTACLES = 24;

const vehicleSchema = z
  .object({
    id: z.string().min(1).max(40),
    kind: z.enum(["car", "truck", "escape"]),
    row: z.number().int(),
    col: z.number().int(),
    length: z.union([z.literal(2), z.literal(3)]),
    orientation: z.enum(["horizontal", "vertical"]),
    // Only plain hex colours: never anything that could be interpreted as code.
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional(),
  })
  .strict();

const obstacleSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("rock"), row: z.number().int(), col: z.number().int() }).strict(),
  z
    .object({
      kind: z.literal("wreck"),
      row: z.number().int(),
      col: z.number().int(),
      length: z.union([z.literal(2), z.literal(3)]),
      orientation: z.enum(["horizontal", "vertical"]),
    })
    .strict(),
]);

const levelSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().min(1).max(80),
    title: z.string().min(1).max(80),
    description: z.string().max(500).optional(),
    board: z
      .object({
        rows: z.number().int(),
        cols: z.number().int(),
        exit: z
          .object({
            side: z.enum(["left", "right", "top", "bottom"]),
            index: z.number().int(),
          })
          .strict(),
      })
      .strict(),
    escapeVehicleId: z.string().min(1).max(40),
    difficulty: z.enum(["starter", "easy", "medium", "hard", "expert", "challenge"]),
    vehicles: z.array(vehicleSchema).max(MAX_VEHICLES),
    obstacles: z.array(obstacleSchema).max(MAX_OBSTACLES).optional(),
    author: z.object({ displayName: z.string().max(60).optional() }).strict().optional(),
    createdAt: z.string().max(40).optional(),
    tags: z.array(z.string().max(30)).max(10).optional(),
  })
  .strict();

/**
 * Formats a Zod issue path such as `["vehicles", 2, "row"]` as `vehicles[2].row`.
 *
 * @param path - Path segments from a Zod issue.
 * @returns A readable path, or `level` for the root.
 */
function formatPath(path: readonly PropertyKey[]): string {
  if (path.length === 0) return "level";
  return path.reduce<string>(
    (text, part) =>
      typeof part === "number" ? `${text}[${part}]` : text ? `${text}.${String(part)}` : String(part),
    "",
  );
}

/**
 * Runs the rules that involve several fields or vehicles at once:
 * board size, exit range, unique ids, lengths, bounds, overlaps and the
 * escape vehicle's identity and alignment with the exit.
 *
 * @param level - A level that already passed the structural schema.
 * @returns Every problem found (empty when the level is consistent).
 */
function checkLevelRules(level: LevelDefinition): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { rows, cols, exit } = level.board;

  const sizeOk = (n: number) => n >= MIN_BOARD_SIZE && n <= MAX_BOARD_SIZE;
  if (!sizeOk(rows) || !sizeOk(cols)) {
    issues.push({
      code: "board-size",
      message: `Board must be between ${MIN_BOARD_SIZE}x${MIN_BOARD_SIZE} and ${MAX_BOARD_SIZE}x${MAX_BOARD_SIZE} (got ${rows}x${cols}).`,
      params: { min: MIN_BOARD_SIZE, max: MAX_BOARD_SIZE, rows, cols },
    });
    // Bounds checks below would be meaningless on a nonsensical board.
    return issues;
  }

  // The exit index is a row for left/right exits and a column for top/bottom.
  const exitLimit = exit.side === "left" || exit.side === "right" ? rows : cols;
  if (exit.index < 0 || exit.index >= exitLimit) {
    issues.push({
      code: "exit-out-of-range",
      message: `Exit index ${exit.index} is outside the board (valid: 0 to ${exitLimit - 1}).`,
      params: { index: exit.index, max: exitLimit - 1 },
    });
  }

  // Unique ids.
  const seen = new Set<string>();
  for (const vehicle of level.vehicles) {
    if (seen.has(vehicle.id)) {
      issues.push({
        code: "duplicate-vehicle-id",
        message: `Vehicle id "${vehicle.id}" is used more than once.`,
        vehicleId: vehicle.id,
        params: { id: vehicle.id },
      });
    }
    seen.add(vehicle.id);
  }

  // Per-vehicle length and bounds.
  for (const vehicle of level.vehicles) {
    if (
      (vehicle.kind === "car" && vehicle.length !== 2) ||
      (vehicle.kind === "truck" && vehicle.length !== 3)
    ) {
      issues.push({
        code: "vehicle-length-mismatch",
        message: `Vehicle ${vehicle.id} is a ${vehicle.kind} but has length ${vehicle.length}.`,
        vehicleId: vehicle.id,
        params: { id: vehicle.id, kind: vehicle.kind, length: vehicle.length },
      });
    }
    const cells = getVehicleCells(vehicle, vehicle);
    if (cells.some((c) => c.row < 0 || c.row >= rows || c.col < 0 || c.col >= cols)) {
      issues.push({
        code: "out-of-bounds",
        message: `Vehicle ${vehicle.id} extends beyond the board.`,
        vehicleId: vehicle.id,
        params: { id: vehicle.id },
      });
    }
  }

  // Overlaps: record which vehicle claimed each in-bounds cell first.
  const owner = new Map<string, string>();
  const reported = new Set<string>();
  for (const vehicle of level.vehicles) {
    for (const { row, col } of getVehicleCells(vehicle, vehicle)) {
      if (row < 0 || row >= rows || col < 0 || col >= cols) continue;
      const key = `${row},${col}`;
      const other = owner.get(key);
      if (other === undefined) {
        owner.set(key, vehicle.id);
      } else if (other !== vehicle.id) {
        // Report each unordered pair once, not once per shared cell.
        const pair = [other, vehicle.id].sort().join("|");
        if (!reported.has(pair)) {
          reported.add(pair);
          issues.push({
            code: "overlap",
            message: `Vehicle ${other} overlaps vehicle ${vehicle.id}.`,
            vehicleId: vehicle.id,
            params: { a: other, b: vehicle.id },
          });
        }
      }
    }
  }

  // Fixed blocks: on the board, and not on top of a vehicle or another block.
  const claimed = new Map<string, string>();
  for (const vehicle of level.vehicles) {
    for (const { row, col } of getVehicleCells(vehicle, vehicle)) claimed.set(`${row},${col}`, vehicle.id);
  }
  (level.obstacles ?? []).forEach((block, index) => {
    const cells = blockCells(block);
    const name = `${block.kind} ${index + 1}`;
    if (cells.some((c) => c.row < 0 || c.row >= rows || c.col < 0 || c.col >= cols)) {
      issues.push({
        code: "obstacle-out-of-bounds",
        message: `The ${name} extends beyond the board.`,
        params: { kind: block.kind, n: index + 1 },
      });
      return;
    }
    for (const { row, col } of cells) {
      const key = `${row},${col}`;
      const other = claimed.get(key);
      if (other !== undefined) {
        issues.push({
          code: "obstacle-overlap",
          message: `The ${name} overlaps ${other}.`,
          params: { kind: block.kind, n: index + 1, other },
        });
        return;
      }
      claimed.set(key, name);
    }
  });

  // Exactly one escape vehicle, and it must be the declared one.
  const escapes = level.vehicles.filter((v) => v.kind === "escape");
  if (escapes.length === 0) {
    issues.push({ code: "escape-missing", message: "The level has no escape vehicle." });
  } else if (escapes.length > 1) {
    issues.push({
      code: "escape-multiple",
      message: `The level has ${escapes.length} escape vehicles; exactly one is required.`,
      params: { count: escapes.length },
    });
  }
  const declared = level.vehicles.find((v) => v.id === level.escapeVehicleId);
  if (!declared || declared.kind !== "escape") {
    issues.push({
      code: "escape-mismatch",
      message: `escapeVehicleId "${level.escapeVehicleId}" does not match a vehicle of kind "escape".`,
      params: { id: level.escapeVehicleId },
    });
  } else {
    const misalignment = describeExitMisalignment(declared, level);
    if (misalignment) {
      issues.push({
        code: "escape-misaligned",
        message: misalignment.message,
        vehicleId: declared.id,
        params: misalignment.params,
      });
    } else {
      const blocked = blockInExitPath(declared, level);
      if (blocked) {
        issues.push({
          code: "obstacle-blocks-exit",
          message: `A block at row ${blocked.row + 1}, column ${blocked.col + 1} stands between the escape vehicle and the exit, so it can never leave.`,
          vehicleId: declared.id,
          params: { row: blocked.row + 1, col: blocked.col + 1 },
        });
      }
    }
  }

  return issues;
}

/**
 * Finds a fixed block that lies between the escape vehicle and its exit. Such a level can never be
 * solved. A block behind the vehicle does not count (it only limits how far the vehicle can back up).
 *
 * @param escape - The escape vehicle, already known to line up with the exit.
 * @param level - The level (exit side and blocks).
 * @returns The first blocked cell in the exit path, or `undefined` when the path has no block.
 */
function blockInExitPath(
  escape: VehicleDefinition,
  level: LevelDefinition,
): { row: number; col: number } | undefined {
  const { side } = level.board.exit;
  const cells = getVehicleCells(escape, escape);
  const first = cells[0];
  const last = cells[cells.length - 1];
  if (!first || !last) return undefined;
  const blocks = (level.obstacles ?? []).flatMap(blockCells);
  return blocks.find(({ row, col }) => {
    if (side === "right") return row === escape.row && col > last.col;
    if (side === "left") return row === escape.row && col < first.col;
    if (side === "bottom") return col === escape.col && row > last.row;
    return col === escape.col && row < first.row;
  });
}

/**
 * Explains why the escape vehicle cannot reach the exit, if it cannot.
 *
 * @param escape - The escape vehicle.
 * @param level - The level (for its exit definition).
 * @returns The message and its facts, or `undefined` when the vehicle lines up with the exit.
 */
function describeExitMisalignment(
  escape: VehicleDefinition,
  level: LevelDefinition,
): { message: string; params: Record<string, string | number> } | undefined {
  const { exit } = level.board;
  const horizontalExit = exit.side === "left" || exit.side === "right";
  if (horizontalExit !== (escape.orientation === "horizontal")) {
    return {
      message: `The escape vehicle does not align with the exit: it is ${escape.orientation} but the ${exit.side} exit needs a ${horizontalExit ? "horizontal" : "vertical"} vehicle.`,
      params: {
        variant: "orientation",
        orientation: escape.orientation,
        side: exit.side,
        needed: horizontalExit ? "horizontal" : "vertical",
      },
    };
  }
  // A horizontal vehicle shares the exit's row; a vertical one its column.
  const lane = horizontalExit ? escape.row : escape.col;
  if (lane !== exit.index) {
    return {
      message: `The escape vehicle does not align with the exit: it is in ${horizontalExit ? "row" : "column"} ${lane} but the exit is at ${exit.index}.`,
      params: { variant: "lane", axis: horizontalExit ? "row" : "column", lane, exit: exit.index },
    };
  }
  return undefined;
}

/**
 * Validates untrusted level data (e.g. imported JSON). Never evaluates
 * the input; it is only inspected structurally.
 *
 * @param input - Any value, typically parsed JSON.
 * @returns The typed level when valid, otherwise every problem found with
 *   a human-readable message.
 */
export function validateLevel(input: unknown): ValidationResult {
  const parsed = levelSchema.safeParse(input);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map((issue) => ({
        code: "schema" as const,
        message: `${formatPath(issue.path)}: ${issue.message}`,
      })),
    };
  }
  const level: LevelDefinition = parsed.data;
  const errors = checkLevelRules(level);
  return errors.length > 0 ? { valid: false, errors } : { valid: true, level };
}
