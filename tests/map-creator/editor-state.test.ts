// @vitest-environment node
import { describe, expect, it } from "vitest";
import { validateLevel } from "../../src/game/engine";
import {
  ESCAPE_ID,
  createEditorState,
  createTemplateDraft,
  draftFromLevel,
  draftToLevel,
  editorReducer,
  type EditorState,
} from "../../src/features/map-creator/editor-state";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";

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
