import {
  buildOccupancy,
  getVehicleCells,
  isPlacementClear,
  type Difficulty,
  type ExitDefinition,
  type ExitSide,
  type LevelDefinition,
  type Orientation,
  type StaticBlock,
  type VehicleDefinition,
  type VehicleKind,
} from "../../game/engine";

/** Id of the escape vehicle in every editor-made level. */
export const ESCAPE_ID = "escape";

/**
 * Everything the author edits. It is plain data, so it can be diffed for
 * undo/redo and turned into a `LevelDefinition` at any time.
 */
export interface EditorDraft {
  title: string;
  description: string;
  difficulty: Difficulty;
  /** Comma-free tags shown in My Maps. */
  tags: string[];
  rows: number;
  cols: number;
  exit: ExitDefinition;
  vehicles: VehicleDefinition[];
  /**
   * Rocks and broken cars. The editor cannot place them yet, but a map that has them (imported, or a
   * built-in level opened as a copy) keeps them through every edit instead of silently losing them.
   */
  obstacles?: StaticBlock[];
}

/** Draft plus undo/redo history and the current selection. */
export interface EditorState {
  past: EditorDraft[];
  present: EditorDraft;
  future: EditorDraft[];
  /** Selected vehicle id, or `null`. */
  selectedId: string | null;
}

/** Things the author can do. Every action that changes the draft is undoable. */
export type EditorAction =
  | { type: "add"; kind: "car" | "truck"; orientation: Orientation }
  | { type: "place"; id: string; row: number; col: number }
  | { type: "rotate"; id: string }
  | { type: "delete"; id: string }
  | { type: "setEscape"; id: string }
  | { type: "select"; id: string | null }
  | { type: "setExit"; exit: ExitDefinition; alignEscape?: boolean }
  | { type: "setMeta"; meta: Partial<Pick<EditorDraft, "title" | "description" | "difficulty" | "tags">> }
  | { type: "clear" }
  | { type: "template" }
  | { type: "undo" }
  | { type: "redo" };

/**
 * Builds the starter template: an escape car in the exit row and nothing else.
 *
 * @param exit - Exit to line the escape car up with.
 * @returns A fresh draft.
 */
export function createTemplateDraft(exit: ExitDefinition = { side: "right", index: 2 }): EditorDraft {
  const horizontal = exit.side === "left" || exit.side === "right";
  return {
    title: "",
    description: "",
    difficulty: "easy",
    tags: [],
    rows: 6,
    cols: 6,
    exit,
    vehicles: [
      {
        id: ESCAPE_ID,
        kind: "escape",
        // Start on the side opposite the exit so there is a path to clear.
        row: horizontal ? exit.index : exit.side === "top" ? 4 : 0,
        col: horizontal ? (exit.side === "right" ? 0 : 4) : exit.index,
        length: 2,
        orientation: horizontal ? "horizontal" : "vertical",
      },
    ],
  };
}

/**
 * Creates the editor state for a new or existing draft.
 *
 * @param draft - Draft to start from.
 * @returns State with empty history.
 */
export function createEditorState(draft: EditorDraft = createTemplateDraft()): EditorState {
  return { past: [], present: draft, future: [], selectedId: null };
}

/**
 * Converts a saved level back into an editable draft.
 *
 * @param level - A validated level.
 * @returns The matching draft (vehicle order is kept).
 */
export function draftFromLevel(level: LevelDefinition): EditorDraft {
  return {
    title: level.title,
    description: level.description ?? "",
    difficulty: level.difficulty,
    tags: level.tags ?? [],
    rows: level.board.rows,
    cols: level.board.cols,
    exit: { ...level.board.exit },
    vehicles: level.vehicles.map((vehicle) => ({ ...vehicle })),
    ...(level.obstacles && level.obstacles.length > 0 ? { obstacles: level.obstacles.map((block) => ({ ...block })) } : {}),
  };
}

/**
 * Turns a draft into level data. The result may still be invalid: run it
 * through `validateLevel` before trusting it.
 *
 * @param draft - Draft to convert.
 * @param id - Level id to use.
 * @param createdAt - ISO timestamp to store.
 * @returns A level definition candidate.
 */
export function draftToLevel(draft: EditorDraft, id: string, createdAt: string): LevelDefinition {
  const escape = draft.vehicles.find((v) => v.kind === "escape");
  return {
    schemaVersion: 1,
    id,
    // An empty title would fail validation; give the map a readable fallback.
    title: draft.title.trim() || "Untitled map",
    ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
    board: { rows: draft.rows, cols: draft.cols, exit: { ...draft.exit } },
    escapeVehicleId: escape?.id ?? ESCAPE_ID,
    difficulty: draft.difficulty,
    vehicles: draft.vehicles.map((vehicle) => ({ ...vehicle })),
    // Omitted when empty: a level without blocks must stay exactly as before.
    ...(draft.obstacles && draft.obstacles.length > 0 ? { obstacles: draft.obstacles.map((block) => ({ ...block })) } : {}),
    createdAt,
    ...(draft.tags.length > 0 ? { tags: draft.tags } : {}),
  };
}

/**
 * Wraps a draft in a throwaway level so engine geometry helpers can be reused.
 *
 * @param draft - Draft to wrap.
 * @returns A level-shaped object (not validated).
 */
function asLevel(draft: EditorDraft): LevelDefinition {
  return draftToLevel(draft, "draft", "");
}

/**
 * Checks whether a vehicle could stand at a cell without overlapping others
 * or leaving the board. Used for drag previews and for every placement.
 *
 * @param draft - Current draft.
 * @param vehicle - Vehicle (with its orientation and length) being placed.
 * @param row - Candidate top-most row.
 * @param col - Candidate left-most column.
 * @returns `true` when the placement is legal.
 */
export function canPlace(
  draft: EditorDraft,
  vehicle: Pick<VehicleDefinition, "id" | "orientation" | "length">,
  row: number,
  col: number,
): boolean {
  const level = asLevel(draft);
  const state = { positions: Object.fromEntries(draft.vehicles.map((v) => [v.id, { row: v.row, col: v.col }])), moveCount: 0 };
  // Leave the vehicle itself out so it never blocks its own new spot.
  const grid = buildOccupancy(level, state, vehicle.id);
  return isPlacementClear(level, grid, vehicle, { row, col });
}

/**
 * Picks an unused id such as `car-3`.
 *
 * @param vehicles - Existing vehicles.
 * @param kind - Kind of the new vehicle.
 * @returns A unique id.
 */
function nextId(vehicles: readonly VehicleDefinition[], kind: VehicleKind): string {
  const taken = new Set(vehicles.map((v) => v.id));
  for (let n = 1; ; n++) {
    const id = `${kind}-${n}`;
    if (!taken.has(id)) return id;
  }
}

/**
 * Finds the first free spot (reading order) for a new vehicle.
 *
 * @param draft - Current draft.
 * @param vehicle - The vehicle to place.
 * @returns Its top-left cell, or `undefined` if the board has no room.
 */
function findFreeSpot(
  draft: EditorDraft,
  vehicle: Pick<VehicleDefinition, "id" | "orientation" | "length">,
): { row: number; col: number } | undefined {
  for (let row = 0; row < draft.rows; row++) {
    for (let col = 0; col < draft.cols; col++) {
      if (canPlace(draft, vehicle, row, col)) return { row, col };
    }
  }
  return undefined;
}

/**
 * Commits a new draft to history. Returns the same state if nothing changed,
 * so no-op actions never create empty undo steps.
 *
 * @param state - Current editor state.
 * @param next - Replacement draft.
 * @param selectedId - Selection after the change.
 * @returns The next editor state.
 */
function commit(state: EditorState, next: EditorDraft, selectedId: string | null): EditorState {
  if (next === state.present) return { ...state, selectedId };
  return { past: [...state.past, state.present], present: next, future: [], selectedId };
}

/**
 * Pure reducer for the map editor. Impossible edits (overlap, off-board,
 * rotating into a wall) are rejected by returning the state unchanged, so the
 * editor never silently moves a vehicle somewhere unexpected.
 *
 * @param state - Current state.
 * @param action - What the author did.
 * @returns The next state.
 */
export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  const draft = state.present;
  switch (action.type) {
    case "select":
      return { ...state, selectedId: action.id };
    case "add": {
      const length = action.kind === "truck" ? 3 : 2;
      const id = nextId(draft.vehicles, action.kind);
      const probe = { id, orientation: action.orientation, length } as const;
      const spot = findFreeSpot(draft, probe);
      if (!spot) return state;
      const vehicle: VehicleDefinition = { id, kind: action.kind, ...spot, length, orientation: action.orientation };
      return commit(state, { ...draft, vehicles: [...draft.vehicles, vehicle] }, id);
    }
    case "place": {
      const vehicle = draft.vehicles.find((v) => v.id === action.id);
      if (!vehicle || !canPlace(draft, vehicle, action.row, action.col)) return state;
      if (vehicle.row === action.row && vehicle.col === action.col) return { ...state, selectedId: vehicle.id };
      const vehicles = draft.vehicles.map((v) =>
        v.id === action.id ? { ...v, row: action.row, col: action.col } : v,
      );
      return commit(state, { ...draft, vehicles }, vehicle.id);
    }
    case "rotate": {
      const vehicle = draft.vehicles.find((v) => v.id === action.id);
      if (!vehicle) return state;
      const turned = { ...vehicle, orientation: vehicle.orientation === "horizontal" ? "vertical" : "horizontal" } as VehicleDefinition;
      // Rotate around the anchor cell; refuse if the new footprint does not fit.
      if (!canPlace(draft, turned, turned.row, turned.col)) return state;
      return commit(state, { ...draft, vehicles: draft.vehicles.map((v) => (v.id === action.id ? turned : v)) }, vehicle.id);
    }
    case "delete": {
      const vehicle = draft.vehicles.find((v) => v.id === action.id);
      // The escape vehicle is required; it can be swapped but not deleted.
      if (!vehicle || vehicle.kind === "escape") return state;
      return commit(state, { ...draft, vehicles: draft.vehicles.filter((v) => v.id !== action.id) }, null);
    }
    case "setEscape": {
      const chosen = draft.vehicles.find((v) => v.id === action.id);
      if (!chosen || chosen.kind === "escape") return state;
      const vehicles = draft.vehicles.map((v): VehicleDefinition => {
        if (v.id === action.id) return { ...v, kind: "escape" };
        // The old escape vehicle becomes an ordinary car or truck by its length.
        return v.kind === "escape" ? { ...v, kind: v.length === 3 ? "truck" : "car" } : v;
      });
      return commit(state, { ...draft, vehicles }, action.id);
    }
    case "setExit": {
      const limit = action.exit.side === "left" || action.exit.side === "right" ? draft.rows : draft.cols;
      if (action.exit.index < 0 || action.exit.index >= limit) return state;
      if (action.exit.side === draft.exit.side && action.exit.index === draft.exit.index) return state;
      const moved = { ...draft, exit: action.exit };
      // Moving the exit and lining the escape car up with it is ONE undo step.
      return commit(state, action.alignEscape ? withEscapeAligned(moved) : moved, state.selectedId);
    }
    case "setMeta":
      return commit(state, { ...draft, ...action.meta }, state.selectedId);
    case "clear": {
      // Keep only the escape vehicle so the board stays a valid starting point.
      const escape = draft.vehicles.filter((v) => v.kind === "escape");
      const hasBlocks = (draft.obstacles?.length ?? 0) > 0;
      if (draft.vehicles.length === escape.length && !hasBlocks) return state;
      // Rocks and broken cars go too: the editor has no tool to remove them one by one yet.
      const { obstacles: _obstacles, ...rest } = draft;
      void _obstacles;
      return commit(state, { ...rest, vehicles: escape }, null);
    }
    case "template":
      return commit(state, { ...createTemplateDraft(draft.exit), title: draft.title, description: draft.description, difficulty: draft.difficulty, tags: draft.tags }, null);
    case "undo": {
      const previous = state.past[state.past.length - 1];
      if (!previous) return state;
      return { past: state.past.slice(0, -1), present: previous, future: [draft, ...state.future], selectedId: null };
    }
    case "redo": {
      const [next, ...rest] = state.future;
      if (!next) return state;
      return { past: [...state.past, draft], present: next, future: rest, selectedId: null };
    }
  }
}

/**
 * Moves the escape vehicle into the exit's lane (and turns it to match the exit's side) when
 * there is room, so dragging the exit does not leave the map invalid. If no free spot exists in
 * the lane the draft is returned unchanged and the validation panel explains the problem.
 *
 * @param draft - Draft whose exit has just changed.
 * @returns A draft with the escape vehicle lined up with the exit, or `draft` itself.
 */
export function withEscapeAligned(draft: EditorDraft): EditorDraft {
  const escape = draft.vehicles.find((v) => v.kind === "escape");
  if (!escape) return draft;
  const horizontal = draft.exit.side === "left" || draft.exit.side === "right";
  const orientation: Orientation = horizontal ? "horizontal" : "vertical";
  const lane = draft.exit.index;
  const room = (horizontal ? draft.cols : draft.rows) - escape.length;
  // Keep the car near where it was along the lane: try that spot first, then the nearest others.
  const along = Math.max(0, Math.min(room, horizontal ? escape.col : escape.row));
  const candidates = Array.from({ length: room + 1 }, (_, pos) => pos).sort(
    (a, b) => Math.abs(a - along) - Math.abs(b - along) || a - b,
  );
  for (const pos of candidates) {
    const row = horizontal ? lane : pos;
    const col = horizontal ? pos : lane;
    const moved: VehicleDefinition = { ...escape, orientation, row, col };
    if (!canPlace(draft, moved, row, col)) continue;
    if (moved.row === escape.row && moved.col === escape.col && moved.orientation === escape.orientation) return draft;
    return { ...draft, vehicles: draft.vehicles.map((v) => (v.id === escape.id ? moved : v)) };
  }
  return draft;
}

/**
 * Finds the exit position nearest to a point on the board, so dragging the exit gate snaps to
 * the closest edge cell.
 *
 * @param u - Horizontal position in cells from the board's left edge (may be outside the board).
 * @param v - Vertical position in cells from the board's top edge (may be outside the board).
 * @param rows - Board rows.
 * @param cols - Board columns.
 * @returns The side and index of the nearest edge cell.
 */
export function nearestExit(u: number, v: number, rows: number, cols: number): ExitDefinition {
  const toTop = Math.abs(v);
  const toBottom = Math.abs(v - rows);
  const toLeft = Math.abs(u);
  const toRight = Math.abs(u - cols);
  const nearest = Math.min(toTop, toBottom, toLeft, toRight);
  const clamp = (x: number, size: number) => Math.max(0, Math.min(size - 1, Math.floor(x)));
  if (nearest === toTop) return { side: "top", index: clamp(u, cols) };
  if (nearest === toBottom) return { side: "bottom", index: clamp(u, cols) };
  if (nearest === toLeft) return { side: "left", index: clamp(v, rows) };
  return { side: "right", index: clamp(v, rows) };
}

/**
 * Lists every exit position around the board's edge in clockwise order, starting at the top-left.
 *
 * @param rows - Board rows.
 * @param cols - Board columns.
 * @returns One entry per edge cell.
 */
export function exitSlots(rows: number, cols: number): ExitDefinition[] {
  return [
    ...Array.from({ length: cols }, (_, i): ExitDefinition => ({ side: "top", index: i })),
    ...Array.from({ length: rows }, (_, i): ExitDefinition => ({ side: "right", index: i })),
    ...Array.from({ length: cols }, (_, i): ExitDefinition => ({ side: "bottom", index: cols - 1 - i })),
    ...Array.from({ length: rows }, (_, i): ExitDefinition => ({ side: "left", index: rows - 1 - i })),
  ];
}

/**
 * Moves the exit one step around the board's edge (the keyboard way to drag the gate).
 *
 * @param exit - Current exit.
 * @param delta - +1 for clockwise, -1 for counter-clockwise.
 * @param rows - Board rows.
 * @param cols - Board columns.
 * @returns The neighbouring exit position (wraps around).
 */
export function stepExit(exit: ExitDefinition, delta: 1 | -1, rows: number, cols: number): ExitDefinition {
  const slots = exitSlots(rows, cols);
  const at = slots.findIndex((slot) => slot.side === exit.side && slot.index === exit.index);
  return slots[(Math.max(0, at) + delta + slots.length) % slots.length] ?? exit;
}

/** Cells a vehicle covers, re-exported so UI code needs only this module. */
export { getVehicleCells };

/** Exit sides in the order the exit picker shows them. */
export const EXIT_SIDES: readonly ExitSide[] = ["left", "right", "top", "bottom"];
