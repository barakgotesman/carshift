import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { BoardThumb } from "../../components/common/BoardThumb";
import {
  canPlace,
  draftToLevel,
  getVehicleCells,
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
  /** Asks the reducer to put a vehicle's top-left cell at (row, col). */
  onPlace(id: string, row: number, col: number): void;
  onRotate(id: string): void;
  onDelete(id: string): void;
  /** Called when a drop or key press could not be applied (overlap, off-board). */
  onInvalid(): void;
}

/** A drag in progress: which vehicle, where it was grabbed, and where it would land. */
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
  const { draft, selectedId, onSelect, onPlace, onRotate, onDelete, onInvalid } = props;
  const layerRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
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
   * Finds the vehicle covering a cell.
   *
   * @param row - Cell row.
   * @param col - Cell column.
   * @returns The vehicle, or `undefined` for an empty cell.
   */
  const vehicleAt = (row: number, col: number) =>
    draft.vehicles.find((v) => getVehicleCells(v, v).some((c) => c.row === row && c.col === col));

  const handleDown = (event: PointerEvent<HTMLDivElement>) => {
    const { row, col } = cellAt(event);
    const hit = vehicleAt(row, col);
    gesture.current = { id: hit?.id ?? null, startRow: row, startCol: col };
    if (!hit) return;
    // Keep receiving moves even if the finger leaves the board.
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelect(hit.id);
    setDrag({ id: hit.id, offRow: row - hit.row, offCol: col - hit.col, row: hit.row, col: hit.col, valid: true });
  };

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const vehicle = draft.vehicles.find((v) => v.id === drag.id);
    if (!vehicle) return;
    const cell = cellAt(event);
    const row = cell.row - drag.offRow;
    const col = cell.col - drag.offCol;
    if (row === drag.row && col === drag.col) return;
    setDrag({ ...drag, row, col, valid: canPlace(draft, vehicle, row, col) });
  };

  const handleUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current;
    gesture.current = null;
    if (!start) return;
    if (drag) {
      setDrag(null);
      const vehicle = draft.vehicles.find((v) => v.id === drag.id);
      if (vehicle && (drag.row !== vehicle.row || drag.col !== vehicle.col)) {
        if (drag.valid) onPlace(drag.id, drag.row, drag.col);
        else onInvalid();
      }
      return;
    }
    // A tap on an empty cell drops the selected vehicle there (tap-to-place).
    const { row, col } = cellAt(event);
    if (selectedId && row >= 0 && col >= 0) {
      const vehicle = draft.vehicles.find((v) => v.id === selectedId);
      if (vehicle && canPlace(draft, vehicle, row, col)) onPlace(selectedId, row, col);
      else onInvalid();
    } else {
      onSelect(null);
    }
  };

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const { key } = event;
    const selected = draft.vehicles.find((v) => v.id === selectedId);
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      const ids = draft.vehicles.map((v) => v.id);
      onSelect(ids[(ids.indexOf(selectedId ?? "") + 1) % ids.length] ?? null);
    } else if (key === "Escape") {
      onSelect(null);
    } else if (selected && (key === "Delete" || key === "Backspace")) {
      event.preventDefault();
      onDelete(selected.id);
    } else if (selected && (key === "r" || key === "R")) {
      onRotate(selected.id);
    } else if (selected && key.startsWith("Arrow")) {
      event.preventDefault();
      // Arrow keys mean screen directions; the grid is never mirrored.
      const dRow = key === "ArrowUp" ? -1 : key === "ArrowDown" ? 1 : 0;
      const dCol = key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : 0;
      if (canPlace(draft, selected, selected.row + dRow, selected.col + dCol)) {
        onPlace(selected.id, selected.row + dRow, selected.col + dCol);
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
  const frame = (v: { row: number; col: number; orientation: string; length: number }) =>
    box(v.row, v.col, v.orientation === "vertical" ? v.length : 1, v.orientation === "vertical" ? 1 : v.length);

  const selected = draft.vehicles.find((v) => v.id === selectedId);
  const dragging = drag ? draft.vehicles.find((v) => v.id === drag.id) : undefined;
  return (
    <div className="flex w-full justify-center">
      <div
        role="group"
        tabIndex={0}
        aria-label={props.ariaLabel}
        onKeyDown={handleKey}
        // The grid is never mirrored in RTL.
        dir="ltr"
        className="relative w-full max-w-md select-none drop-shadow-[0_18px_22px_rgb(0_0_0/0.55)]"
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
            setDrag(null);
          }}
        >
          {selected ? (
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
    </div>
  );
}
