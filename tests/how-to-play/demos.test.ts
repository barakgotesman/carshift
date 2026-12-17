// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  applyMove,
  canApplyMove,
  createInitialState,
  isSolved,
  validateLevel,
  type Move,
} from "../../src/game/engine";
import { DEMOS, demoFrames, type DemoStep } from "../../src/features/how-to-play/demos";
import en from "../../src/i18n/locales/en.json";
import he from "../../src/i18n/locales/he.json";

/**
 * Builds the engine move a demo step stands for.
 *
 * @param state - Current state of the lesson board.
 * @param step - The step.
 * @returns The move from where the car is now to the step's cell.
 */
function moveOf(state: ReturnType<typeof createInitialState>, step: DemoStep): Move {
  const from = state.positions[step.vehicleId]!;
  return { vehicleId: step.vehicleId, fromRow: from.row, fromCol: from.col, toRow: step.row, toCol: step.col };
}

describe("How to play demos only show what the real game allows", () => {
  it.each(DEMOS.map((demo) => [demo.id, demo] as const))("%s: a valid board", (_id, demo) => {
    expect(validateLevel(demo.level).valid).toBe(true);
  });

  it.each(DEMOS.map((demo) => [demo.id, demo] as const))("%s: every slide is legal and every bump is refused", (_id, demo) => {
    let state = createInitialState(demo.level);
    for (const step of demo.steps) {
      const move = moveOf(state, step);
      if (step.type === "move") {
        // A shown slide must be a slide the engine accepts, so the lesson never teaches something false.
        expect(canApplyMove(demo.level, state, move), `${demo.id}: ${step.vehicleId} to ${step.row},${step.col}`).toBe(true);
        state = applyMove(demo.level, state, move);
      } else {
        // A shown bump must be a slide the engine refuses, otherwise "this does not work" would be a lie.
        expect(canApplyMove(demo.level, state, move), `${demo.id}: bump ${step.vehicleId}`).toBe(false);
      }
    }
  });

  it("the first lesson ends with the orange car out of the exit", () => {
    const demo = DEMOS.find((d) => d.id === "goal")!;
    let state = createInitialState(demo.level);
    for (const step of demo.steps) if (step.type === "move") state = applyMove(demo.level, state, moveOf(state, step));
    expect(isSolved(demo.level, state)).toBe(true);
  });

  it("the rock and broken-car lessons really have those blocks on the board", () => {
    expect(DEMOS.find((d) => d.id === "rock")!.level.obstacles?.[0]?.kind).toBe("rock");
    expect(DEMOS.find((d) => d.id === "wreck")!.level.obstacles?.[0]?.kind).toBe("wreck");
  });
});

describe("demo frames", () => {
  it.each(DEMOS.map((demo) => [demo.id, demo] as const))("%s: starts on the untouched board and ends held on the final one", (_id, demo) => {
    const frames = demoFrames(demo);
    const first = frames[0]!;
    for (const vehicle of demo.level.vehicles) {
      expect(first.positions[vehicle.id]).toEqual({ row: vehicle.row, col: vehicle.col });
    }
    expect(first.pointerOn).toBeUndefined();
    // The last frame stays long enough to read before the loop restarts.
    expect(frames[frames.length - 1]!.ms).toBeGreaterThanOrEqual(2000);
    // A bump leans then returns: two frames, the second back on a whole cell.
    const bumps = demo.steps.filter((s) => s.type === "bump").length;
    const moves = demo.steps.filter((s) => s.type === "move").length;
    expect(frames).toHaveLength(1 + moves + 2 * bumps);
  });

  it("a bump frame leans only a part of a cell toward the blocked cell", () => {
    const demo = DEMOS.find((d) => d.id === "blocked")!;
    const frames = demoFrames(demo);
    const lean = frames.find((f) => f.ms < 400)!;
    const b = lean.positions.b!;
    // The car is at column 1 after its slide and leans toward column 2, but by less than a cell.
    expect(b.col).toBeGreaterThan(1);
    expect(b.col).toBeLessThan(1.5);
    expect(b.row).toBe(4);
  });
});

describe("demo text", () => {
  it("has English and Hebrew words for every lesson", () => {
    for (const demo of DEMOS) {
      for (const key of [demo.titleKey, demo.bodyKey]) {
        expect((en as Record<string, string>)[key], key).toBeTruthy();
        expect((he as Record<string, string>)[key], key).toBeTruthy();
      }
    }
  });
});
