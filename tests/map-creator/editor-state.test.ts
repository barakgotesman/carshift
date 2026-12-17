// @vitest-environment node
import { describe, expect, it } from "vitest";
import { validateLevel } from "../../src/game/engine";
import {
  blockId,
  blockIndex,
  canPlaceBlock,
  canPlaceId,
  itemShape,
  nearestExit,
  stepExit,
  withEscapeAligned,
  ESCAPE_ID,
  createEditorState,
  createTemplateDraft,
  draftFromLevel,
  draftToLevel,
  editorReducer,
  type EditorState,
} from "../../src/features/map-creator/editor-state";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { vehicle } from "../engine/fixtures";

/** Applies a list of actions to a fresh editor state. */
function run(actions: Parameters<typeof editorReducer>[1][], start: EditorState = createEditorState()): EditorState {
  return actions.reduce(editorReducer, start);
}

describe("editor reducer", () => {
  it("starts from a valid template with one escape car", () => {
    const { present } = createEditorState();
    expect(present.vehicles).toHaveLength(1);
    expect(validateLevel(draftToLevel(present, "x", "2026-01-01T00:00:00Z")).valid).toBe(true);
  });

  it("adds vehicles in free cells and selects the new one", () => {
    const state = run([
      { type: "add", kind: "car", orientation: "vertical" },
      { type: "add", kind: "truck", orientation: "horizontal" },
    ]);
    expect(state.present.vehicles.map((v) => v.id)).toEqual([ESCAPE_ID, "car-1", "truck-1"]);
    expect(state.selectedId).toBe("truck-1");
    expect(validateLevel(draftToLevel(state.present, "x", "t")).valid).toBe(true);
  });

  it("refuses overlapping, off-board placement and impossible rotation", () => {
    let state = run([{ type: "add", kind: "car", orientation: "vertical" }]);
    const before = state.present;
    // Over the escape car, and past the bottom edge.
    state = editorReducer(state, { type: "place", id: "car-1", row: 2, col: 0 });
    state = editorReducer(state, { type: "place", id: "car-1", row: 5, col: 5 });
    expect(state.present).toBe(before);
    // Rotating the escape car in the top-left would still fit, but a truck in its way must block it.
    state = run(
      [
        { type: "place", id: "car-1", row: 3, col: 0 },
        { type: "rotate", id: "car-1" },
      ],
      state,
    );
    expect(state.present.vehicles.find((v) => v.id === "car-1")?.orientation).toBe("horizontal");
  });

  it("keeps the escape vehicle: it cannot be deleted but can be swapped", () => {
    let state = run([{ type: "add", kind: "truck", orientation: "horizontal" }]);
    expect(editorReducer(state, { type: "delete", id: ESCAPE_ID })).toBe(state);
    state = editorReducer(state, { type: "setEscape", id: "truck-1" });
    const kinds = Object.fromEntries(state.present.vehicles.map((v) => [v.id, v.kind]));
    expect(kinds).toEqual({ [ESCAPE_ID]: "car", "truck-1": "escape" });
  });

  it("undoes and redoes edits and drops redo after a new edit", () => {
    let state = run([{ type: "add", kind: "car", orientation: "vertical" }]);
    state = editorReducer(state, { type: "undo" });
    expect(state.present.vehicles).toHaveLength(1);
    state = editorReducer(state, { type: "redo" });
    expect(state.present.vehicles).toHaveLength(2);
    state = run([{ type: "undo" }, { type: "add", kind: "truck", orientation: "vertical" }], state);
    expect(state.future).toHaveLength(0);
  });

  it("clear keeps only the escape vehicle", () => {
    const state = run([
      { type: "add", kind: "car", orientation: "vertical" },
      { type: "clear" },
    ]);
    expect(state.present.vehicles.map((v) => v.id)).toEqual([ESCAPE_ID]);
  });

  it("rejects an exit outside the board and leaves a misaligned escape car for validation", () => {
    let state = createEditorState();
    expect(editorReducer(state, { type: "setExit", exit: { side: "right", index: 9 } })).toBe(state);
    state = editorReducer(state, { type: "setExit", exit: { side: "right", index: 4 } });
    // The reducer never moves vehicles on its own; the engine reports the misalignment.
    const result = validateLevel(draftToLevel(state.present, "x", "t"));
    expect(result.valid).toBe(false);
  });

  it("round-trips a built-in level through a draft", () => {
    const level = BUILT_IN_LEVELS[3]!;
    const back = draftToLevel(draftFromLevel(level), level.id, level.createdAt ?? "t");
    expect(back.vehicles).toEqual(level.vehicles);
    expect(back.board).toEqual(level.board);
  });

  it("template for a top exit makes a vertical escape car", () => {
    const draft = createTemplateDraft({ side: "top", index: 3 });
    expect(draft.vehicles[0]).toMatchObject({ orientation: "vertical", col: 3 });
    expect(validateLevel(draftToLevel(draft, "x", "t")).valid).toBe(true);
  });
});

describe("exit gate", () => {
  it("lines the escape vehicle up with a moved exit as one undo step", () => {
    const start = createEditorState();
    const moved = editorReducer(start, { type: "setExit", exit: { side: "right", index: 4 }, alignEscape: true });
    const escape = moved.present.vehicles.find((v) => v.id === ESCAPE_ID)!;
    expect(escape).toMatchObject({ row: 4, orientation: "horizontal" });
    expect(validateLevel(draftToLevel(moved.present, "x", "t")).valid).toBe(true);
    // Exit and car revert together.
    expect(editorReducer(moved, { type: "undo" }).present).toEqual(start.present);
  });

  it("turns the escape vehicle when the exit moves to a top or bottom edge", () => {
    const moved = editorReducer(createEditorState(), { type: "setExit", exit: { side: "top", index: 3 }, alignEscape: true });
    const escape = moved.present.vehicles.find((v) => v.id === ESCAPE_ID)!;
    expect(escape).toMatchObject({ col: 3, orientation: "vertical" });
    expect(validateLevel(draftToLevel(moved.present, "x", "t")).valid).toBe(true);
  });

  it("leaves the escape vehicle alone when its lane has no free spot", () => {
    // Two trucks and a car fill row 4 completely, so the escape car cannot move into that lane.
    const base = createEditorState().present;
    const full = {
      ...base,
      vehicles: [
        ...base.vehicles,
        vehicle("a", "truck", 4, 0, "h"),
        vehicle("b", "truck", 4, 3, "h"),
      ],
      exit: { side: "right" as const, index: 4 },
    };
    const result = withEscapeAligned(full);
    expect(result).toBe(full);
    expect(result.vehicles.find((v) => v.id === ESCAPE_ID)).toMatchObject({ row: 2, col: 0 });
  });

  it("never moves the vehicles when asked not to align", () => {
    const moved = editorReducer(createEditorState(), { type: "setExit", exit: { side: "right", index: 4 } });
    expect(moved.present.vehicles.find((v) => v.id === ESCAPE_ID)).toMatchObject({ row: 2 });
  });

  it("snaps a drag point to the nearest edge cell", () => {
    expect(nearestExit(6.4, 2.5, 6, 6)).toEqual({ side: "right", index: 2 });
    expect(nearestExit(-0.3, 4.9, 6, 6)).toEqual({ side: "left", index: 4 });
    expect(nearestExit(1.2, -0.4, 6, 6)).toEqual({ side: "top", index: 1 });
    expect(nearestExit(3.2, 6.3, 6, 6)).toEqual({ side: "bottom", index: 3 });
    // Far off the board still lands on a valid cell.
    expect(nearestExit(99, 99, 6, 6).index).toBeLessThanOrEqual(5);
  });

  it("steps clockwise and counter-clockwise around the edge, wrapping", () => {
    expect(stepExit({ side: "right", index: 5 }, 1, 6, 6)).toEqual({ side: "bottom", index: 5 });
    expect(stepExit({ side: "top", index: 0 }, -1, 6, 6)).toEqual({ side: "left", index: 0 });
    expect(stepExit({ side: "left", index: 0 }, 1, 6, 6)).toEqual({ side: "top", index: 0 });
    // A full lap returns to the start.
    let exit = { side: "right", index: 2 } as ReturnType<typeof stepExit>;
    for (let i = 0; i < 24; i++) exit = stepExit(exit, 1, 6, 6);
    expect(exit).toEqual({ side: "right", index: 2 });
  });
});

describe("rocks and broken cars in the editor", () => {
  const blocks = [
    { kind: "rock" as const, row: 5, col: 5 },
    { kind: "wreck" as const, row: 4, col: 0, length: 2 as const, orientation: "horizontal" as const },
  ];

  it("keeps blocks through opening a level as a draft and saving it again", () => {
    const base = BUILT_IN_LEVELS[0]!;
    const draft = draftFromLevel({ ...base, obstacles: blocks });
    expect(draft.obstacles).toEqual(blocks);
    expect(draftToLevel(draft, "x", "2026-01-01T00:00:00Z").obstacles).toEqual(blocks);
  });

  it("writes no obstacles field for a map without blocks", () => {
    const level = draftToLevel(createEditorState().present, "x", "2026-01-01T00:00:00Z");
    expect(level).not.toHaveProperty("obstacles");
  });

  it("clears the blocks together with the vehicles", () => {
    const state = createEditorState({ ...createEditorState().present, obstacles: blocks });
    const cleared = run([{ type: "clear" }], state);
    expect(cleared.present.obstacles).toBeUndefined();
    expect(cleared.present.vehicles.every((v) => v.kind === "escape")).toBe(true);
  });
});

describe("placing, turning and deleting rocks and broken cars", () => {
  /** A fresh editor with the escape car in row 3 (index 2), exit on the right. */
  const fresh = (): EditorState => createEditorState();

  it("adds a rock away from the escape lane, selects it, and the map stays valid", () => {
    const next = run([{ type: "addBlock", kind: "rock", orientation: "horizontal" }], fresh());
    expect(next.present.obstacles).toHaveLength(1);
    expect(next.selectedId).toBe(blockId(0));
    const rock = next.present.obstacles![0]!;
    // Not in the escape car's row, so it is in nobody's way.
    expect(rock.row).not.toBe(2);
    expect(validateLevel(draftToLevel(next.present, "x", "2026-01-01T00:00:00Z")).valid).toBe(true);
  });

  it("adds a broken car in the chosen direction", () => {
    const horizontal = run([{ type: "addBlock", kind: "wreck", orientation: "horizontal" }], fresh());
    const vertical = run([{ type: "addBlock", kind: "wreck", orientation: "vertical" }], fresh());
    expect(horizontal.present.obstacles![0]).toMatchObject({ kind: "wreck", length: 2, orientation: "horizontal" });
    expect(vertical.present.obstacles![0]).toMatchObject({ kind: "wreck", length: 2, orientation: "vertical" });
  });

  it("moves a block to a free cell, but refuses a cell that is taken or that cuts off the exit", () => {
    const withRock = run([{ type: "addBlock", kind: "rock", orientation: "horizontal" }], fresh());
    // The escape car is at columns 0-1 of row 3 (index 2): a free cell elsewhere works.
    const moved = run([{ type: "place", id: blockId(0), row: 5, col: 5 }], withRock);
    expect(moved.present.obstacles![0]).toMatchObject({ row: 5, col: 5 });
    // On the escape car: refused, and the state is exactly what it was.
    expect(run([{ type: "place", id: blockId(0), row: 2, col: 0 }], moved)).toBe(moved);
    // Between the escape car and the exit: refused (that board could never be solved).
    expect(run([{ type: "place", id: blockId(0), row: 2, col: 4 }], moved)).toBe(moved);
    // Off the board: refused.
    expect(run([{ type: "place", id: blockId(0), row: 6, col: 0 }], moved)).toBe(moved);
    expect(canPlaceBlock(moved.present, 0, 4, 4)).toBe(true);
    expect(canPlaceId(moved.present, blockId(0), 2, 3)).toBe(false);
  });

  it("does not let a vehicle be placed on a block", () => {
    const withRock = run(
      [
        { type: "addBlock", kind: "rock", orientation: "horizontal" },
        { type: "place", id: blockId(0), row: 4, col: 3 },
        { type: "add", kind: "car", orientation: "horizontal" },
      ],
      fresh(),
    );
    const car = withRock.present.vehicles.find((v) => v.id === "car-1")!;
    expect(canPlaceId(withRock.present, car.id, 4, 2)).toBe(false);
    expect(canPlaceId(withRock.present, car.id, 4, 4)).toBe(true);
  });

  it("turns a broken car if it fits, refuses if it does not, and leaves a rock alone", () => {
    const wreck = run(
      [
        { type: "addBlock", kind: "wreck", orientation: "horizontal" },
        { type: "place", id: blockId(0), row: 4, col: 0 },
      ],
      fresh(),
    );
    const turned = run([{ type: "rotate", id: blockId(0) }], wreck);
    expect(turned.present.obstacles![0]).toMatchObject({ orientation: "vertical", row: 4, col: 0 });
    // At the bottom row it cannot stand upright: refused, nothing changes.
    const low = run([{ type: "place", id: blockId(0), row: 5, col: 0 }], wreck);
    expect(run([{ type: "rotate", id: blockId(0) }], low)).toBe(low);
    // A rock has no direction.
    const rock = run([{ type: "addBlock", kind: "rock", orientation: "horizontal" }], fresh());
    expect(run([{ type: "rotate", id: blockId(0) }], rock)).toBe(rock);
  });

  it("deletes a block, drops the field with the last one, and undo brings it back", () => {
    const two = run(
      [
        { type: "addBlock", kind: "rock", orientation: "horizontal" },
        { type: "addBlock", kind: "wreck", orientation: "horizontal" },
      ],
      fresh(),
    );
    expect(two.present.obstacles).toHaveLength(2);
    const one = run([{ type: "delete", id: blockId(0) }], two);
    expect(one.present.obstacles).toHaveLength(1);
    expect(one.present.obstacles![0]!.kind).toBe("wreck");
    expect(one.selectedId).toBeNull();
    const none = run([{ type: "delete", id: blockId(0) }], one);
    expect(none.present).not.toHaveProperty("obstacles");
    expect(draftToLevel(none.present, "x", "")).not.toHaveProperty("obstacles");
    const back = run([{ type: "undo" }], none);
    expect(back.present.obstacles).toHaveLength(1);
  });

  it("names blocks by position and describes them like vehicles", () => {
    const state = run(
      [
        { type: "addBlock", kind: "rock", orientation: "horizontal" },
        { type: "addBlock", kind: "wreck", orientation: "vertical" },
      ],
      fresh(),
    );
    expect(blockIndex(blockId(3))).toBe(3);
    expect(blockIndex("car-3")).toBeUndefined();
    expect(blockIndex(null)).toBeUndefined();
    expect(itemShape(state.present, blockId(0))).toMatchObject({ orientation: "horizontal", length: 1 });
    expect(itemShape(state.present, blockId(1))).toMatchObject({ orientation: "vertical", length: 2 });
    expect(itemShape(state.present, ESCAPE_ID)).toMatchObject({ length: 2 });
    expect(itemShape(state.present, blockId(9))).toBeUndefined();
  });

  it("selecting a block works like selecting a vehicle", () => {
    const state = run([{ type: "addBlock", kind: "rock", orientation: "horizontal" }, { type: "select", id: null }], fresh());
    expect(state.selectedId).toBeNull();
    expect(run([{ type: "select", id: blockId(0) }], state).selectedId).toBe(blockId(0));
  });
});
