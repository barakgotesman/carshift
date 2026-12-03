// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  applyMove,
  canApplyMove,
  createInitialState,
  getLegalMoves,
  type Move,
} from "../../src/game/engine";
import { deepFreeze, makeLevel, simpleLevel, vehicle } from "./fixtures";

/**
 * Builds a move for a vehicle from its current cell to a destination.
 *
 * @param id - Vehicle id.
 * @param from - [row, col] start.
 * @param to - [row, col] destination.
 * @returns The move object.
 */
function mv(id: string, from: [number, number], to: [number, number]): Move {
  return { vehicleId: id, fromRow: from[0], fromCol: from[1], toRow: to[0], toCol: to[1] };
}

describe("canApplyMove / applyMove", () => {
  const level = makeLevel([
    vehicle("escape", "escape", 2, 0, "h"),
    vehicle("v", "car", 0, 3, "v"),
    vehicle("t", "truck", 4, 1, "h"),
  ]);
  const state = createInitialState(level);

  it("slides a horizontal vehicle forward, multiple cells", () => {
    expect(canApplyMove(level, state, mv("escape", [2, 0], [2, 4]))).toBe(true);
    const next = applyMove(level, state, mv("escape", [2, 0], [2, 4]));
    expect(next.positions.escape).toEqual({ row: 2, col: 4 });
    expect(next.moveCount).toBe(1);
  });

  it("slides a horizontal vehicle backward", () => {
    const moved = applyMove(level, state, mv("t", [4, 1], [4, 3]));
    expect(canApplyMove(level, moved, mv("t", [4, 3], [4, 0]))).toBe(true);
  });

  it("slides a vertical vehicle in both directions", () => {
    // Down two cells (truck t occupies row 4, so (4,3) would be blocked).
    const down = applyMove(level, state, mv("v", [0, 3], [2, 3]));
    expect(down.positions.v).toEqual({ row: 2, col: 3 });
    // Back up, then it is a separate move (count 2).
    const up = applyMove(level, down, mv("v", [2, 3], [0, 3]));
    expect(up.positions.v).toEqual({ row: 0, col: 3 });
    expect(up.moveCount).toBe(2);
  });

  it("rejects a move that would pass through another vehicle", () => {
    // v occupies (0..1,3); escape needs col 3 free at row 2 only. Block it with v.
    const blocked = applyMove(level, state, mv("v", [0, 3], [1, 3]));
    expect(canApplyMove(level, blocked, mv("escape", [2, 0], [2, 4]))).toBe(false);
    // Landing past the obstacle is illegal even if the destination is empty.
    expect(canApplyMove(level, blocked, mv("escape", [2, 0], [2, 5]))).toBe(false);
  });

  it("rejects a destination occupied by another vehicle", () => {
    const blocked = applyMove(level, state, mv("v", [0, 3], [1, 3]));
    expect(canApplyMove(level, blocked, mv("escape", [2, 0], [2, 3]))).toBe(false);
  });

  it("rejects a move past the left edge", () => {
    expect(canApplyMove(level, state, mv("escape", [2, 0], [2, -1]))).toBe(false);
  });

  it("rejects a vehicle ending partly off the right edge", () => {
    // Escape length 2 at col 5 would cover cols 5 and 6.
    expect(canApplyMove(level, state, mv("escape", [2, 0], [2, 5]))).toBe(false);
  });

  it("rejects vertical moves beyond top and bottom edges", () => {
    expect(canApplyMove(level, state, mv("v", [0, 3], [-1, 3]))).toBe(false);
    expect(canApplyMove(level, state, mv("v", [0, 3], [5, 3]))).toBe(false);
  });

  it("rejects diagonal, sideways, zero-length and stale moves", () => {
    expect(canApplyMove(level, state, mv("escape", [2, 0], [3, 1]))).toBe(false);
    expect(canApplyMove(level, state, mv("escape", [2, 0], [3, 0]))).toBe(false);
    expect(canApplyMove(level, state, mv("v", [0, 3], [0, 4]))).toBe(false);
    expect(canApplyMove(level, state, mv("escape", [2, 0], [2, 0]))).toBe(false);
    expect(canApplyMove(level, state, mv("escape", [2, 1], [2, 2]))).toBe(false);
  });

  it("rejects unknown vehicles", () => {
    expect(canApplyMove(level, state, mv("ghost", [0, 0], [0, 1]))).toBe(false);
  });

  it("throws from applyMove on an illegal move", () => {
    expect(() => applyMove(level, state, mv("escape", [2, 0], [3, 0]))).toThrow(/Illegal move/);
  });

  it("does not mutate the level or state", () => {
    const frozenLevel = deepFreeze(structuredClone(level));
    const frozenState = deepFreeze(createInitialState(frozenLevel));
    const next = applyMove(frozenLevel, frozenState, mv("escape", [2, 0], [2, 2]));
    expect(next).not.toBe(frozenState);
    expect(frozenState.positions.escape).toEqual({ row: 2, col: 0 });
    expect(frozenState.moveCount).toBe(0);
  });
});

describe("getLegalMoves", () => {
  it("lists every slide for the simple level", () => {
    const state = createInitialState(simpleLevel);
    const moves = getLegalMoves(simpleLevel, state);
    // escape: right 1 only (at col 2 it would cover col 3, where b sits);
    // b: up 1, down 1..3.
    expect(moves).toHaveLength(5);
    expect(moves.filter((m) => m.vehicleId === "escape").map((m) => m.toCol)).toEqual([1]);
    expect(moves.filter((m) => m.vehicleId === "b").map((m) => m.toRow)).toEqual([0, 2, 3, 4]);
  });

  it("returns only moves that canApplyMove accepts", () => {
    const state = createInitialState(simpleLevel);
    for (const move of getLegalMoves(simpleLevel, state)) {
      expect(canApplyMove(simpleLevel, state, move)).toBe(true);
    }
  });

  it("returns no moves when every vehicle is wedged in", () => {
    // 2x2 board: two horizontal cars fill it completely.
    const boxed = makeLevel(
      [vehicle("escape", "escape", 0, 0, "h"), vehicle("a", "car", 1, 0, "h")],
      { board: { rows: 2, cols: 2, exit: { side: "right", index: 0 } } },
    );
    expect(getLegalMoves(boxed, createInitialState(boxed))).toEqual([]);
  });
});
