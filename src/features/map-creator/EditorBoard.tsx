import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { BoardThumb } from "../../components/common/BoardThumb";
import { blockCells, type ExitDefinition } from "../../game/engine";
import {
  blockId,
  canPlaceId,
  draftToLevel,
  getVehicleCells,
  itemShape,
  nearestExit,
  stepExit,
  type EditorDraft,
} from "./editor-state";

/** Margin (in cells) that BoardThumb draws around the grid for the exit gate. */
const PAD = 0.62;

/** Props of {@link EditorBoard}. */
export interface EditorBoardProps {
  draft: EditorDraft;
  selectedId: string | null;
  ariaLabel: string;
  onSelect(id: string | null): void;
  /** Asks the reducer to put a vehicle's (or rock's, or broken car's) top-left cell at (row, col). */
  onPlace(id: string, row: number, col: number): void;
  onRotate(id: string): void;
  onDelete(id: string): void;
  /** Called when a drop or key press could not be applied (overlap, off-board). */
  onInvalid(): void;
  /** True while the Exit panel is open: the board dims and the gate is outlined. */
  exitFocus: boolean;
  /** Asks the reducer to move the exit gate (dragging snaps it to an edge cell). */
  onExitChange(exit: ExitDefinition): void;
  /** Accessible name of the gate handle (it says where the gate is and how to move it). */
  exitHandleLabel: string;
  /**
   * Actions for the selected vehicle. On wide screens the board floats it beside the vehicle; on
   * narrow screens it sits under the board. `null` when nothing is selected or actions are off.
   */
  selectionBar?: ReactNode;
}

/** A drag in progress: which vehicle or block, where it was grabbed, and where it would land. */
interface DragState {
  id: string;
  /** Cell offset between the grabbed cell and the vehicle's top-left cell. */
  offRow: number;
  offCol: number;
  row: number;
  col: number;
  valid: boolean;
}

/**
 * Interactive board for the map editor. It draws with the same SVG art the
 * level picker uses and lays an input layer on top: drag a vehicle to move
 * it, tap a vehicle to select it, tap an empty cell to drop the selection
 * there, or use the arrow keys. Dragging previews the landing spot with a
 * solid (valid) or dashed (invalid) frame, so validity never relies on colour.
 *
 * @param props - See {@link EditorBoardProps}.
 * @returns A focusable board.
 */
export function EditorBoard(props: EditorBoardProps) {
  const { draft, selectedId, onSelect, onPlace, onRotate, onDelete, onInvalid, exitFocus, onExitChange } = props;
  const layerRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  // Where the exit gate would land while it is being dragged (null when it is not).
  const [exitDrag, setExitDrag] = useState<ExitDefinition | null>(null);
  // The same two values mirrored in refs. Pointer events can arrive faster than React re-renders
  // (a quick flick fires down, move and up within one frame), so the handlers read the refs, which
  // are updated the instant a drag starts, and the state only drives what is drawn.
  const dragRef = useRef<DragState | null>(null);
  const exitRef = useRef<ExitDefinition | null>(null);
  const updateDrag = (next: DragState | null) => {
    dragRef.current = next;
    setDrag(next);
  };
  const updateExit = (next: ExitDefinition | null) => {
    exitRef.current = next;
    setExitDrag(next);
  };
  // Gesture bookkeeping that must not trigger renders.
  const gesture = useRef<{ id: string | null; startRow: number; startCol: number } | null>(null);
  const level = useMemo(() => draftToLevel(draft, "preview", ""), [draft]);
  const width = draft.cols + 2 * PAD;
  const height = draft.rows + 2 * PAD;

  /**
   * Converts a pointer position into a board cell (may be off-board).
   *
   * @param event - Pointer event on the input layer.
   * @returns Zero-based row and column.
   */
  const cellAt = (event: PointerEvent): { row: number; col: number } => {
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return { row: -1, col: -1 };
    // Screen -> board units, then remove the exit-gate margin.
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * width - PAD);
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * height - PAD);
    return { row, col };
  };

  /**
   * Converts a pointer position into continuous board units (cells from the top-left corner).
   *
   * @param event - Pointer event on the input layer.
   * @returns Position in cells; negative or beyond the size when over the gate margin.
   */
  const unitsAt = (event: PointerEvent): { u: number; v: number } => {
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return { u: -99, v: -99 };
    return {
      u: ((event.clientX - rect.left) / rect.width) * width - PAD,
      v: ((event.clientY - rect.top) / rect.height) * height - PAD,
    };
  };

  /**
   * Tells whether a point is on the exit gate (the strip in the margin beside the exit lane),
   * with a little slack so a fingertip does not have to be exact.
   *
   * @param u - Horizontal position in cells.
   * @param v - Vertical position in cells.
   * @returns True when the point is over the gate.
   */
  const onGate = (u: number, v: number): boolean => {
    const { side, index } = draft.exit;
    const slack = 0.15;
    const along = side === "left" || side === "right" ? v : u;
    const across = side === "left" || side === "right" ? u : v;
    const acrossSize = side === "left" || side === "right" ? draft.cols : draft.rows;
    const inLane = along >= index - slack && along <= index + 1 + slack;
    const outward = side === "right" || side === "bottom";
    const edge = outward ? acrossSize : 0;
    // The gate sticks out of the board edge by the margin; allow a sliver inside the board too.
    const inMargin = outward ? across >= edge - 0.2 && across <= edge + PAD + 0.15 : across <= edge + 0.2 && across >= edge - PAD - 0.15;
    return inLane && inMargin;
  };

  /**
   * Finds the vehicle covering a cell.
   *
   * @param row - Cell row.
   * @param col - Cell column.
   * @returns The vehicle, or `undefined` for an empty cell.
   */
  const vehicleAt = (row: number, col: number) =>
    draft.vehicles.find((v) => getVehicleCells(v, v).some((c) => c.row === row && c.col === col));

  /**
   * Finds whatever stands on a cell: a vehicle, or a rock or broken car. Blocks are selected by a
   * position-based id (see `blockId`), so the rest of the board treats both alike.
   *
   * @param row - Cell row.
   * @param col - Cell column.
   * @returns The selection id, or `undefined` for an empty cell.
   */
  const itemAt = (row: number, col: number): string | undefined => {
    const vehicle = vehicleAt(row, col);
    if (vehicle) return vehicle.id;
    const index = (draft.obstacles ?? []).findIndex((block) => blockCells(block).some((c) => c.row === row && c.col === col));
    return index >= 0 ? blockId(index) : undefined;
  };

  const handleDown = (event: PointerEvent<HTMLDivElement>) => {
    // The gate can be dragged at any time, from any panel, so it is tested before the vehicles.
    const units = unitsAt(event);
    if (onGate(units.u, units.v)) {
      event.currentTarget.setPointerCapture(event.pointerId);
      gesture.current = { id: null, startRow: -1, startCol: -1 };
      updateExit(draft.exit);
      return;
    }
    // While the exit is being edited only the gate responds: no selecting, dragging or dropping
    // vehicles, so a slip of the finger cannot move a car while the player is placing the exit.
    if (exitFocus) return;
    const { row, col } = cellAt(event);
    const hitId = itemAt(row, col);
    const hit = hitId ? itemShape(draft, hitId) : undefined;
    gesture.current = { id: hitId ?? null, startRow: row, startCol: col };
    if (!hitId || !hit) return;
    // Keep receiving moves even if the finger leaves the board.
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelect(hitId);
    updateDrag({ id: hitId, offRow: row - hit.row, offCol: col - hit.col, row: hit.row, col: hit.col, valid: true });
  };

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const exitDrag = exitRef.current;
    const units = unitsAt(event);
    if (exitDrag) {
      const next = nearestExit(units.u, units.v, draft.rows, draft.cols);
      if (next.side !== exitDrag.side || next.index !== exitDrag.index) updateExit(next);
      return;
    }
    // Hint that the gate can be grabbed: the cursor changes only while hovering it.
    if (!drag && layerRef.current) layerRef.current.style.cursor = onGate(units.u, units.v) ? "grab" : "";
    if (!drag) return;
    if (!itemShape(draft, drag.id)) return;
    const cell = cellAt(event);
    const row = cell.row - drag.offRow;
    const col = cell.col - drag.offCol;
    if (row === drag.row && col === drag.col) return;
    updateDrag({ ...drag, row, col, valid: canPlaceId(draft, drag.id, row, col) });
  };

  const handleUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const exitDrag = exitRef.current;
    const start = gesture.current;
    gesture.current = null;
    if (!start) return;
    if (exitDrag) {
      const target = exitDrag;
      updateExit(null);
      if (target.side !== draft.exit.side || target.index !== draft.exit.index) onExitChange(target);
      return;
    }
    if (drag) {
      updateDrag(null);
      const shape = itemShape(draft, drag.id);
      if (shape && (drag.row !== shape.row || drag.col !== shape.col)) {
        if (drag.valid) onPlace(drag.id, drag.row, drag.col);
        else onInvalid();
      }
      return;
    }
    // A tap on an empty cell drops the selected vehicle or block there (tap-to-place).
    const { row, col } = cellAt(event);
    if (selectedId && row >= 0 && col >= 0) {
      if (itemShape(draft, selectedId) && canPlaceId(draft, selectedId, row, col)) onPlace(selectedId, row, col);
      else onInvalid();
    } else {
      onSelect(null);
    }
  };

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    // The gate handle has its own keys (and stops them from reaching this handler).
    if (exitFocus) return;
    const { key } = event;
    const selected = selectedId ? itemShape(draft, selectedId) : undefined;
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      // Vehicles first, then the rocks and broken cars.
      const ids = [...draft.vehicles.map((v) => v.id), ...(draft.obstacles ?? []).map((_, i) => blockId(i))];
      onSelect(ids[(ids.indexOf(selectedId ?? "") + 1) % ids.length] ?? null);
    } else if (key === "Escape") {
      onSelect(null);
    } else if (selectedId && selected && (key === "Delete" || key === "Backspace")) {
      event.preventDefault();
      onDelete(selectedId);
    } else if (selectedId && selected && (key === "r" || key === "R")) {
      onRotate(selectedId);
    } else if (selectedId && selected && key.startsWith("Arrow")) {
      event.preventDefault();
      // Arrow keys mean screen directions; the grid is never mirrored.
      const dRow = key === "ArrowUp" ? -1 : key === "ArrowDown" ? 1 : 0;
      const dCol = key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : 0;
      if (canPlaceId(draft, selectedId, selected.row + dRow, selected.col + dCol)) {
        onPlace(selectedId, selected.row + dRow, selected.col + dCol);
      } else {
        onInvalid();
      }
    }
  };

  /**
   * Positions a box over a block of cells.
   *
   * @param row - Top row.
   * @param col - Left column.
   * @param rows - Height in cells.
   * @param cols - Width in cells.
   * @returns Inline percentage styles.
   */
  const box = (row: number, col: number, rows: number, cols: number) => ({
    left: `${((PAD + col) / width) * 100}%`,
    top: `${((PAD + row) / height) * 100}%`,
    width: `${(cols / width) * 100}%`,
    height: `${(rows / height) * 100}%`,
  });
  /**
   * Positions a box over the gate strip for an exit (the margin beside its lane).
   *
   * @param exit - Exit side and index.
   * @returns Inline percentage styles.
   */
  const gateBox = (exit: ExitDefinition) => {
    switch (exit.side) {
      case "right":
        return box(exit.index, draft.cols, 1, PAD);
      case "left":
        return box(exit.index, -PAD, 1, PAD);
      case "bottom":
        return box(draft.rows, exit.index, PAD, 1);
      case "top":
        return box(-PAD, exit.index, PAD, 1);
    }
  };
  const frame = (v: { row: number; col: number; orientation: string; length: number }) =>
    box(v.row, v.col, v.orientation === "vertical" ? v.length : 1, v.orientation === "vertical" ? 1 : v.length);

  const selected = selectedId ? itemShape(draft, selectedId) : undefined;
  const dragging = drag ? itemShape(draft, drag.id) : undefined;

  // Where the floating toolbar goes on wide screens, as percentages of the board: centred on the
  // selected vehicle (kept inside the board), above it when there is room, otherwise below it.
  const barStyle: CSSProperties | undefined = (() => {
    if (!selected) return undefined;
    const horizontal = selected.orientation === "horizontal";
    const left = ((PAD + selected.col) / width) * 100;
    const top = ((PAD + selected.row) / height) * 100;
    const w = ((horizontal ? selected.length : 1) / width) * 100;
    const h = ((horizontal ? 1 : selected.length) / height) * 100;
    const x = Math.max(33, Math.min(67, left + w / 2));
    const above = top > 24;
    return {
      "--bar-x": `${x}%`,
      "--bar-y": `${above ? top - 1.5 : top + h + 1.5}%`,
      "--bar-shift": above ? "-100%" : "0%",
    } as CSSProperties;
  })();
  return (
    <div className="flex w-full flex-col items-center">
      <div className="relative w-full max-w-md">
      <div
        role="group"
        tabIndex={0}
        aria-label={props.ariaLabel}
        onKeyDown={handleKey}
        // The grid is never mirrored in RTL.
        dir="ltr"
        className="relative w-full select-none drop-shadow-[0_18px_22px_rgb(0_0_0/0.55)]"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <BoardThumb level={level} className="absolute inset-0 h-full w-full" />
        <div
          ref={layerRef}
          className="absolute inset-0 touch-none"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={() => {
            gesture.current = null;
            updateDrag(null);
            updateExit(null);
          }}
        >
          {/* Exit focus: veil the grid so the gate is the one thing that stands out. */}
          {exitFocus ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute rounded-lg bg-night/45"
              style={box(0, 0, draft.rows, draft.cols)}
            />
          ) : null}
          {/* The gate's drag target: outlined in white (dashed) while the Exit panel is open. The
              keyboard handle sits here too: focus it and use the arrow keys to walk the gate round
              the edge. White, not yellow: yellow is the selection colour. */}
          <button
            type="button"
            aria-label={props.exitHandleLabel}
            onKeyDown={(event) => {
              const clockwise = event.key === "ArrowRight" || event.key === "ArrowDown";
              const counter = event.key === "ArrowLeft" || event.key === "ArrowUp";
              if (!clockwise && !counter) return;
              // Arrow keys belong to the gate while it has focus, not to the selected vehicle.
              event.preventDefault();
              event.stopPropagation();
              onExitChange(stepExit(draft.exit, clockwise ? 1 : -1, draft.rows, draft.cols));
            }}
            className={`pointer-events-none absolute rounded-md border-2 outline-none focus-visible:border-solid focus-visible:ring-2 focus-visible:ring-paper ${
              exitFocus ? "border-dashed border-paper/90" : "border-transparent"
            }`}
            style={gateBox(draft.exit)}
          />
          {exitDrag ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute rounded-md border-[3px] border-solid border-paper bg-transit/40"
              style={gateBox(exitDrag)}
            />
          ) : null}
          {selected && !exitFocus ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute rounded-lg border-[3px] border-sun"
              style={frame(selected)}
            />
          ) : null}
          {drag && dragging ? (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute grid place-items-center rounded-lg border-[3px] font-display text-lg font-black ${
                drag.valid ? "border-solid border-transit bg-transit/25" : "border-dashed border-orange bg-orange/25"
              }`}
              style={frame({ ...dragging, row: drag.row, col: drag.col })}
            >
              {drag.valid ? "" : "✕"}
            </div>
          ) : null}
        </div>
      </div>
      {/* One element, two places: a floating bar beside the vehicle on wide screens, and a strip
          under the board on phones, so a fingertip never covers the vehicle. Hidden while a
          vehicle is being dragged. */}
      {props.selectionBar && !drag ? (
        <div
          style={barStyle}
          className="mt-3 w-full lg:absolute lg:left-[var(--bar-x)] lg:top-[var(--bar-y)] lg:z-10 lg:mt-0 lg:w-max lg:-translate-x-1/2 lg:translate-y-[var(--bar-shift)]"
        >
          {props.selectionBar}
        </div>
      ) : null}
      </div>
    </div>
  );
}
