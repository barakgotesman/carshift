import type { CellPoint, GridMapper } from "./GridMapper";

/** Limits of a drag, supplied by the engine (never computed from visuals). */
export interface DragBounds {
  /** Row for vertical vehicles, column for horizontal ones. */
  axis: "row" | "col";
  /** Lowest legal position along the axis (current position if it cannot go lower). */
  min: number;
  /** Highest legal position along the axis. */
  max: number;
  /** Position along the axis when the drag began. */
  start: number;
}

/** Hooks through which the controller reports intent; it never changes game state itself. */
export interface PointerCallbacks {
  /** Returns the id of the vehicle covering a whole cell, if any. */
  hitTest(cell: { row: number; col: number }): string | undefined;
  /** Called once when a press turns into a drag; returns the legal range. */
  beginDrag(vehicleId: string): DragBounds | undefined;
  /** Called while dragging with the (rubber-banded) visual axis position. */
  onDrag(vehicleId: string, axisPosition: number): void;
  /** Called on release with the snapped destination (equals `start` for "no move"). */
  onDrop(vehicleId: string, snappedPosition: number, bounds: DragBounds): void;
  /** Called for a tap: the tapped vehicle id, or `undefined` for an empty cell. */
  onTap(vehicleId: string | undefined): void;
}

/** Pixels the pointer must travel before a press counts as a drag, not a tap. */
const DRAG_THRESHOLD_PX = 6;
/**
 * Distance (cells) a vehicle may be pulled past a blocked end. Zero: a vehicle
 * must never visually overlap the one blocking it, so blocked ends are hard stops.
 */
const MAX_OVERSHOOT = 0;

/**
 * Turns raw pointer events (mouse, touch, pen) into select/drag/drop intents.
 *
 * It handles one pointer at a time, captures it so drags continue outside
 * the canvas, and snaps to whole cells on release. A vehicle can never be
 * dragged beyond the range reported by the engine; pulling against a
 * blocked end gives a small elastic resistance as gentle feedback.
 */
export class PointerController {
  private readonly element: HTMLElement;
  private readonly mapper: GridMapper;
  private readonly callbacks: PointerCallbacks;
  private activePointer: number | null = null;
  private pressedId: string | undefined;
  private startClient = { x: 0, y: 0 };
  private grabCell: CellPoint = { row: 0, col: 0 };
  private bounds: DragBounds | undefined;
  private dragging = false;
  private lastValue = 0;

  private readonly handleDown = (event: PointerEvent): void => this.down(event);
  private readonly handleMove = (event: PointerEvent): void => this.move(event);
  private readonly handleUp = (event: PointerEvent): void => this.up(event, false);
  private readonly handleCancel = (event: PointerEvent): void => this.up(event, true);

  /**
   * @param element - Element receiving pointer events (the canvas).
   * @param mapper - Converts client coordinates to board cells.
   * @param callbacks - Intent hooks.
   */
  constructor(element: HTMLElement, mapper: GridMapper, callbacks: PointerCallbacks) {
    this.element = element;
    this.mapper = mapper;
    this.callbacks = callbacks;
    element.addEventListener("pointerdown", this.handleDown);
    element.addEventListener("pointermove", this.handleMove);
    element.addEventListener("pointerup", this.handleUp);
    element.addEventListener("pointercancel", this.handleCancel);
    element.addEventListener("lostpointercapture", this.handleCancel);
  }

  /** Removes all listeners. Safe to call twice. */
  dispose(): void {
    this.element.removeEventListener("pointerdown", this.handleDown);
    this.element.removeEventListener("pointermove", this.handleMove);
    this.element.removeEventListener("pointerup", this.handleUp);
    this.element.removeEventListener("pointercancel", this.handleCancel);
    this.element.removeEventListener("lostpointercapture", this.handleCancel);
    this.activePointer = null;
  }

  /**
   * Keeps a drag inside the legal range (see {@link MAX_OVERSHOOT}).
   *
   * @param value - Raw (unclamped) axis position.
   * @param min - Lowest legal position.
   * @param max - Highest legal position.
   * @returns A position within `[min - MAX_OVERSHOOT, max + MAX_OVERSHOOT]`.
   */
  static rubberBand(value: number, min: number, max: number): number {
    if (value < min) return min - MAX_OVERSHOOT * Math.tanh((min - value) / 0.5);
    if (value > max) return max + MAX_OVERSHOOT * Math.tanh((value - max) / 0.5);
    return value;
  }

  /**
   * Starts tracking a press.
   *
   * @param event - Pointer-down event.
   */
  private down(event: PointerEvent): void {
    // Ignore extra fingers and non-primary mouse buttons.
    if (this.activePointer !== null || !event.isPrimary) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const rect = this.element.getBoundingClientRect();
    const cell = this.mapper.clientToCell(event.clientX, event.clientY, rect);
    this.activePointer = event.pointerId;
    this.pressedId = this.callbacks.hitTest({ row: Math.floor(cell.row), col: Math.floor(cell.col) });
    this.startClient = { x: event.clientX, y: event.clientY };
    this.grabCell = cell;
    this.bounds = undefined;
    this.dragging = false;
    // Capture so the drag keeps working if the finger leaves the canvas.
    this.element.setPointerCapture?.(event.pointerId);
  }

  /**
   * Updates a drag in progress.
   *
   * @param event - Pointer-move event.
   */
  private move(event: PointerEvent): void {
    if (event.pointerId !== this.activePointer || this.pressedId === undefined) return;
    // The button was released somewhere we never heard about (outside the window, over
    // another app, a screenshot tool): end the gesture instead of dragging with no button down.
    if (event.pointerType === "mouse" && event.buttons === 0) {
      this.up(event, false);
      return;
    }
    if (!this.dragging) {
      const travelled = Math.hypot(
        event.clientX - this.startClient.x,
        event.clientY - this.startClient.y,
      );
      if (travelled < DRAG_THRESHOLD_PX) return;
      this.bounds = this.callbacks.beginDrag(this.pressedId);
      // A vehicle with no legal slide cannot be dragged; treat it as a tap-hold.
      if (!this.bounds) return;
      this.dragging = true;
    }
    const bounds = this.bounds;
    if (!bounds) return;
    const rect = this.element.getBoundingClientRect();
    const cell = this.mapper.clientToCell(event.clientX, event.clientY, rect);
    // Follow the pointer relative to where it grabbed the vehicle (no jump on grab).
    const delta = cell[bounds.axis] - this.grabCell[bounds.axis];
    this.lastValue = bounds.start + delta;
    this.callbacks.onDrag(
      this.pressedId,
      PointerController.rubberBand(this.lastValue, bounds.min, bounds.max),
    );
  }

  /**
   * Ends the press: drops a drag, or reports a tap.
   *
   * @param event - Pointer-up or pointer-cancel event.
   * @param cancelled - True when the browser cancelled the gesture.
   */
  private up(event: PointerEvent, cancelled: boolean): void {
    if (event.pointerId !== this.activePointer) return;
    this.activePointer = null;
    if (this.element.hasPointerCapture?.(event.pointerId)) {
      this.element.releasePointerCapture(event.pointerId);
    }
    const id = this.pressedId;
    const bounds = this.bounds;
    const wasDragging = this.dragging;
    this.pressedId = undefined;
    this.bounds = undefined;
    this.dragging = false;

    if (wasDragging && id !== undefined && bounds) {
      // Cancelled gestures snap back; otherwise round to the nearest legal cell.
      const target = cancelled
        ? bounds.start
        : Math.min(bounds.max, Math.max(bounds.min, Math.round(this.lastValue)));
      this.callbacks.onDrop(id, target, bounds);
    } else if (!cancelled) {
      this.callbacks.onTap(id);
    }
  }
}
