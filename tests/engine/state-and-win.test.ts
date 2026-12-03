// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  applyMove,
  createInitialState,
  isSolved,
  serializeState,
  type ExitSide,
  type GameState,
} from "../../src/game/engine";
import { levelForExit, simpleLevel } from "./fixtures";

describe("createInitialState", () => {
  it("copies vehicle start cells and starts at zero moves", () => {
    const state = createInitialState(simpleLevel);
    expect(state.moveCount).toBe(0);
    expect(state.positions).toEqual({ escape: { row: 2, col: 0 }, b: { row: 1, col: 3 } });
  });

  it("returns independent objects (no aliasing of level data)", () => {
    const a = createInitialState(simpleLevel);
    const b = createInitialState(simpleLevel);
    expect(a.positions.escape).not.toBe(b.positions.escape);
  });
});

describe("serializeState", () => {
  it("is independent of key order and move count", () => {
    const a: GameState = {
      positions: { x: { row: 1, col: 2 }, a: { row: 0, col: 0 } },
      moveCount: 5,
    };
    const b: GameState = {
      positions: { a: { row: 0, col: 0 }, x: { row: 1, col: 2 } },
      moveCount: 0,
    };
    expect(serializeState(a)).toBe("a:0,0|x:1,2");
    expect(serializeState(a)).toBe(serializeState(b));
  });

  it("differs when any vehicle position differs", () => {
    const start = createInitialState(simpleLevel);
    const moved = applyMove(simpleLevel, start, {
      vehicleId: "b", fromRow: 1, fromCol: 3, toRow: 0, toCol: 3,
    });
    expect(serializeState(moved)).not.toBe(serializeState(start));
  });
});

describe("isSolved", () => {
  it("is false at the start and true after the two-move solution", () => {
    const start = createInitialState(simpleLevel);
    expect(isSolved(simpleLevel, start)).toBe(false);
    const s1 = applyMove(simpleLevel, start, {
      vehicleId: "b", fromRow: 1, fromCol: 3, toRow: 0, toCol: 3,
    });
    expect(isSolved(simpleLevel, s1)).toBe(false);
    const s2 = applyMove(simpleLevel, s1, {
      vehicleId: "escape", fromRow: 2, fromCol: 0, toRow: 2, toCol: 4,
    });
    expect(isSolved(simpleLevel, s2)).toBe(true);
    expect(s2.moveCount).toBe(2);
  });

  it.each<ExitSide>(["left", "right", "top", "bottom"])(
    "detects arrival at the %s exit and not before",
    (side) => {
      const { level, startPosition, solvedPosition } = levelForExit(side);
      const at = (position: { row: number; col: number }): GameState => ({
        positions: { escape: position },
        moveCount: 0,
      });
      expect(isSolved(level, at(startPosition))).toBe(false);
      expect(isSolved(level, at(solvedPosition))).toBe(true);
    },
  );
});
