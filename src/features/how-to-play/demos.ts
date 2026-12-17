import type { LevelDefinition, StaticBlock, VehicleDefinition } from "../../game/engine";
import type { MessageKey } from "../../i18n";

/**
 * One scripted action of a demo. A `move` is a real, legal slide the engine accepts. A `bump` is an
 * attempt the engine would refuse (the car runs into something): it only nudges toward the target and
 * comes back, so the demo teaches "this does not work" without ever showing an illegal slide.
 */
export type DemoStep =
  | { type: "move"; vehicleId: string; row: number; col: number }
  | { type: "bump"; vehicleId: string; row: number; col: number };

/** What one frame of a demo shows: where every car is, who the pointer is holding, and for how long. */
export interface DemoFrame {
  /** Position of every vehicle, in (possibly fractional) cells. */
  positions: Record<string, { row: number; col: number }>;
  /** Vehicle the pointer is holding in this frame, if any. */
  pointerOn?: string;
  /** Milliseconds this frame stays before the next one. */
  ms: number;
}

/** A small scripted lesson: a tiny board, the steps played on it and the words that explain them. */
export interface DemoDefinition {
  id: "goal" | "move" | "blocked" | "rock" | "wreck";
  level: LevelDefinition;
  steps: DemoStep[];
  titleKey: MessageKey;
  bodyKey: MessageKey;
}

/** Milliseconds a car takes to slide in a demo, and how long the first and last frames are held. */
const SLIDE_MS = 900;
const BUMP_OUT_MS = 220;
const BUMP_BACK_MS = 700;
const FIRST_HOLD_MS = 1100;
const LAST_HOLD_MS = 2200;
/** How far, in cells, a bumping car pushes toward the thing in its way before it comes back. */
const BUMP_DISTANCE = 0.3;

/**
 * Builds a vehicle for a demo board.
 *
 * @param id - Vehicle id.
 * @param kind - Car, truck or the escape car.
 * @param row - Top row.
 * @param col - Left column.
 * @param orientation - `h` along a row, `v` along a column.
 * @returns The vehicle definition (length 2 for cars, 3 for trucks).
 */
function v(
  id: string,
  kind: VehicleDefinition["kind"],
  row: number,
  col: number,
  orientation: "h" | "v",
): VehicleDefinition {
  return {
    id,
    kind,
    row,
    col,
    length: kind === "truck" ? 3 : 2,
    orientation: orientation === "h" ? "horizontal" : "vertical",
  };
}

/**
 * Builds a small 5x5 demo board with the exit on the right of row 2.
 *
 * @param id - Level id.
 * @param vehicles - Vehicles, including the escape car.
 * @param obstacles - Rocks and broken cars, if the lesson has any.
 * @returns A level the engine can validate.
 */
function board(id: string, vehicles: VehicleDefinition[], obstacles: StaticBlock[] = []): LevelDefinition {
  return {
    schemaVersion: 1,
    id,
    title: id,
    board: { rows: 5, cols: 5, exit: { side: "right", index: 2 } },
    escapeVehicleId: "escape",
    difficulty: "starter",
    vehicles,
    ...(obstacles.length > 0 ? { obstacles } : {}),
  };
}

/** The lessons, in the order the page shows them. */
export const DEMOS: readonly DemoDefinition[] = [
  {
    id: "goal",
    level: board("demo-goal", [v("escape", "escape", 2, 0, "h"), v("a", "car", 1, 3, "v"), v("c", "car", 4, 1, "h")]),
    // The blue car is in the way: slide it up, then the orange car drives out.
    steps: [
      { type: "move", vehicleId: "a", row: 0, col: 3 },
      { type: "move", vehicleId: "escape", row: 2, col: 3 },
    ],
    titleKey: "howto.goal.title",
    bodyKey: "howto.goal.body",
  },
  {
    id: "move",
    level: board("demo-move", [v("escape", "escape", 2, 0, "h"), v("b", "car", 4, 0, "h"), v("d", "car", 0, 2, "v")]),
    // One car slides along its row, another along its column: never sideways.
    steps: [
      { type: "move", vehicleId: "b", row: 4, col: 2 },
      { type: "move", vehicleId: "d", row: 1, col: 2 },
    ],
    titleKey: "howto.move.title",
    bodyKey: "howto.move.body",
  },
  {
    id: "blocked",
    level: board("demo-blocked", [v("escape", "escape", 2, 0, "h"), v("b", "car", 4, 0, "h"), v("f", "car", 3, 3, "v")]),
    // The car slides one cell, then runs into the car in its way and cannot go further.
    steps: [
      { type: "move", vehicleId: "b", row: 4, col: 1 },
      { type: "bump", vehicleId: "b", row: 4, col: 2 },
    ],
    titleKey: "howto.blocked.title",
    bodyKey: "howto.blocked.body",
  },
  {
    id: "rock",
    level: board(
      "demo-rock",
      [v("escape", "escape", 2, 0, "h"), v("b", "car", 1, 0, "h")],
      [{ kind: "rock", row: 1, col: 2 }],
    ),
    // The car cannot pass the rock, so the plan goes another way: the orange car has a free road.
    steps: [
      { type: "bump", vehicleId: "b", row: 1, col: 1 },
      { type: "move", vehicleId: "escape", row: 2, col: 3 },
    ],
    titleKey: "howto.rock.title",
    bodyKey: "howto.rock.body",
  },
  {
    id: "wreck",
    level: board(
      "demo-wreck",
      [v("escape", "escape", 2, 0, "h"), v("v", "car", 1, 2, "v")],
      [{ kind: "wreck", row: 3, col: 1, length: 2, orientation: "horizontal" }],
    ),
    // The car cannot go down through the broken car, so it goes up instead.
    steps: [
      { type: "bump", vehicleId: "v", row: 2, col: 2 },
      { type: "move", vehicleId: "v", row: 0, col: 2 },
    ],
    titleKey: "howto.wreck.title",
    bodyKey: "howto.wreck.body",
  },
];

/**
 * Turns a demo's steps into the frames the player shows one after another.
 *
 * @param demo - The lesson.
 * @returns Frames, starting with the untouched board and ending on the finished one (held longer).
 */
export function demoFrames(demo: DemoDefinition): DemoFrame[] {
  const current: DemoFrame["positions"] = {};
  for (const vehicle of demo.level.vehicles) current[vehicle.id] = { row: vehicle.row, col: vehicle.col };
  const snapshot = (): DemoFrame["positions"] =>
    Object.fromEntries(Object.entries(current).map(([id, position]) => [id, { ...position }]));

  const frames: DemoFrame[] = [{ positions: snapshot(), ms: FIRST_HOLD_MS }];
  for (const step of demo.steps) {
    if (step.type === "move") {
      current[step.vehicleId] = { row: step.row, col: step.col };
      frames.push({ positions: snapshot(), pointerOn: step.vehicleId, ms: SLIDE_MS });
      continue;
    }
    // A bump: lean a little toward the attempted cell, then settle back where it was.
    const from = current[step.vehicleId]!;
    const lean = snapshot();
    lean[step.vehicleId] = {
      row: from.row + Math.sign(step.row - from.row) * BUMP_DISTANCE,
      col: from.col + Math.sign(step.col - from.col) * BUMP_DISTANCE,
    };
    frames.push({ positions: lean, pointerOn: step.vehicleId, ms: BUMP_OUT_MS });
    frames.push({ positions: snapshot(), pointerOn: step.vehicleId, ms: BUMP_BACK_MS });
  }
  // The finished board stays up a little longer before the loop starts again.
  const last = frames[frames.length - 1]!;
  last.ms = Math.max(last.ms, LAST_HOLD_MS);
  return frames;
}
