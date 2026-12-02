import * as THREE from "three";
import type { LevelDefinition, Move, VehicleDefinition, VehiclePosition } from "../engine";
import { AnimationController, type AnimatedPosition } from "./AnimationController";
import { BOARD_PADDING, type BoardScene } from "./BoardScene";
import { VehicleMeshFactory, type VehicleMesh } from "./VehicleMeshFactory";
import { chevronShape } from "./shapes";

/** Local depth of resting vehicles and of a vehicle being dragged. */
const Z_VEHICLE = 0.2;
const Z_DRAGGED = 0.4;
/** Selected vehicles are drawn slightly larger as an extra non-colour cue. */
const SELECTED_SCALE = 1.035;

/** Everything the renderer tracks per vehicle. Purely visual; never authoritative. */
interface VehicleVisual {
  def: VehicleDefinition;
  mesh: VehicleMesh;
  /** Current drawn position in (fractional) cells; tweened by GSAP. */
  pos: AnimatedPosition;
  /** Animated scale used by selection and hint emphasis. */
  emphasis: { scale: number };
}

/**
 * Draws the board, exit and vehicles, and animates them toward positions
 * supplied by the engine/React layer.
 *
 * The renderer is a visual projection: it never decides whether a move is
 * legal and can always be re-synchronised with {@link BoardRenderer.sync}.
 */
export class BoardRenderer {
  private readonly boardScene: BoardScene;
  private readonly level: LevelDefinition;
  private readonly factory = new VehicleMeshFactory();
  private readonly animation: AnimationController;
  private readonly visuals = new Map<string, VehicleVisual>();
  private readonly boardGroup = new THREE.Group();
  private ghost: THREE.Group | null = null;
  private exited = false;

  /**
   * @param boardScene - Scene, camera and canvas to draw into.
   * @param level - Static level data (board size, exit, vehicle metadata).
   * @param positions - Initial vehicle positions from the engine.
   * @param reducedMotion - Whether to skip animations.
   */
  constructor(
    boardScene: BoardScene,
    level: LevelDefinition,
    positions: Record<string, VehiclePosition>,
    reducedMotion: boolean,
  ) {
    this.boardScene = boardScene;
    this.level = level;
    this.animation = new AnimationController(boardScene.requestRender, reducedMotion);
    this.buildBoard();
    this.level.vehicles.forEach((def, index) => this.addVehicle(def, index, positions[def.id]));
    this.boardScene.scene.add(this.boardGroup);
    this.boardScene.requestRender();
  }

  /**
   * Turns animations on or off (e.g. when the reduced-motion preference changes).
   *
   * @param reduced - `true` to make every transition instant.
   */
  setReducedMotion(reduced: boolean): void {
    this.animation.reducedMotion = reduced;
  }

  /**
   * Moves every vehicle to the positions the engine reports.
   *
   * Used after moves, undo/redo, restart, and to resynchronise after an
   * interrupted drag, so the drawing can never drift from the engine state.
   *
   * @param positions - Authoritative positions keyed by vehicle id.
   * @param animate - Slide to the targets (`true`) or jump there (`false`).
   * @returns Resolves when all slides have finished.
   */
  sync(positions: Record<string, VehiclePosition>, animate: boolean): Promise<void> {
    // After the drive-off the escape vehicle is hidden: bring it back instantly.
    const reset = this.exited;
    if (reset) this.exited = false;
    const slides: Promise<void>[] = [];
    for (const visual of this.visuals.values()) {
      const target = positions[visual.def.id];
      if (!target) continue;
      visual.mesh.root.visible = true;
      visual.mesh.root.position.z = Z_VEHICLE;
      const instant = reset && visual.def.id === this.level.escapeVehicleId;
      if (instant || !animate) {
        this.animation.kill(visual.pos);
        visual.pos.row = target.row;
        visual.pos.col = target.col;
        this.place(visual);
        this.boardScene.requestRender();
      } else {
        slides.push(
          this.animation.slide(visual.pos, target, () => this.place(visual)).then(() => {
            visual.mesh.root.position.z = Z_VEHICLE;
          }),
        );
      }
    }
    return Promise.all(slides).then(() => undefined);
  }

  /**
   * Shows a vehicle at an exact (fractional) position while it is dragged.
   *
   * @param vehicleId - Vehicle being dragged.
   * @param axisPosition - Row (vertical vehicle) or column (horizontal) in cells.
   */
  setDragPosition(vehicleId: string, axisPosition: number): void {
    const visual = this.visuals.get(vehicleId);
    if (!visual) return;
    this.animation.kill(visual.pos);
    if (visual.def.orientation === "horizontal") visual.pos.col = axisPosition;
    else visual.pos.row = axisPosition;
    // Raise the dragged vehicle above its neighbours while it moves.
    visual.mesh.root.position.z = Z_DRAGGED;
    this.place(visual);
    this.boardScene.requestRender();
  }

  /**
   * Highlights the selected vehicle with an outline ring and a slight scale-up.
   *
   * @param vehicleId - Id to select, or `null` to clear the selection.
   */
  setSelected(vehicleId: string | null): void {
    for (const visual of this.visuals.values()) {
      const selected = visual.def.id === vehicleId;
      visual.mesh.ring.visible = selected;
      void this.animation.to(visual.emphasis, {
        scale: selected ? SELECTED_SCALE : 1,
        duration: 0.14,
        ease: "power2.out",
        onUpdate: () => visual.mesh.pivot.scale.setScalar(visual.emphasis.scale),
      });
    }
    this.boardScene.requestRender();
  }

  /**
   * Plays the gentle "blocked" nudge: the vehicle leans toward the obstacle and settles back.
   *
   * @param vehicleId - Vehicle that could not move.
   * @param direction - -1 toward lower row/col, +1 toward higher.
   */
  nudge(vehicleId: string, direction: -1 | 1): void {
    const visual = this.visuals.get(vehicleId);
    if (!visual) return;
    const axis = visual.def.orientation === "horizontal" ? "col" : "row";
    void this.animation.nudge(visual.pos, axis, direction * 0.12, () => this.place(visual));
  }

  /**
   * Shows (or clears) a hint: a ghost at the destination plus a soft pulse on the vehicle.
   *
   * @param move - Suggested move, or `null` to clear any hint.
   */
  showHint(move: Move | null): void {
    this.clearGhost();
    if (!move) return;
    const visual = this.visuals.get(move.vehicleId);
    if (!visual) return;
    const ghost = this.factory.createGhost(visual.def.orientation, visual.def.length);
    const center = this.centerOf(visual.def, { row: move.toRow, col: move.toCol });
    ghost.position.set(center.x, center.y, Z_VEHICLE - 0.05);
    this.boardGroup.add(ghost);
    this.ghost = ghost;
    this.animation.pulse(visual.emphasis, "scale", 1, 1.06, () =>
      visual.mesh.pivot.scale.setScalar(visual.emphasis.scale),
    );
    this.boardScene.requestRender();
  }

  /**
   * Drives the escape vehicle off the board through its exit.
   *
   * @returns Resolves when the vehicle has left the board.
   */
  async playExit(): Promise<void> {
    const visual = this.visuals.get(this.level.escapeVehicleId);
    if (!visual) return;
    const { rows, cols, exit } = this.level.board;
    const length = visual.def.length;
    // Target puts the whole vehicle just past the exit edge.
    const target: AnimatedPosition = { row: visual.pos.row, col: visual.pos.col };
    if (exit.side === "right") target.col = cols + 1;
    else if (exit.side === "left") target.col = -length - 1;
    else if (exit.side === "bottom") target.row = rows + 1;
    else target.row = -length - 1;
    this.exited = true;
    await this.animation.slide(visual.pos, target, () => this.place(visual), {
      duration: 0.55,
      ease: "power2.in",
    });
    visual.mesh.root.visible = false;
    this.boardScene.requestRender();
  }

  /** Releases geometries, materials, tweens, and scene objects. Safe to call twice. */
  dispose(): void {
    this.animation.dispose();
    this.boardScene.scene.remove(this.boardGroup);
    this.factory.dispose();
    this.visuals.clear();
    this.ghost = null;
  }

  /**
   * Updates a vehicle mesh's world position from its visual cell position.
   *
   * @param visual - Vehicle to place.
   */
  private place(visual: VehicleVisual): void {
    const center = this.centerOf(visual.def, visual.pos);
    visual.mesh.root.position.x = center.x;
    visual.mesh.root.position.y = center.y;
  }

  /**
   * Converts a vehicle's top-left cell to the world position of its centre.
   *
   * @param def - Vehicle definition (orientation and length).
   * @param pos - Top-left cell in (fractional) cells.
   * @returns World x/y of the vehicle's centre.
   */
  private centerOf(def: VehicleDefinition, pos: AnimatedPosition): { x: number; y: number } {
    const spanCols = def.orientation === "horizontal" ? def.length : 1;
    const spanRows = def.orientation === "vertical" ? def.length : 1;
    // World y is flipped relative to rows (see GridMapper).
    return { x: pos.col + spanCols / 2, y: -(pos.row + spanRows / 2) };
  }

  /** Removes the hint ghost, if any. */
  private clearGhost(): void {
    if (this.ghost) this.boardGroup.remove(this.ghost);
    this.ghost = null;
  }

  /**
   * Creates the mesh for one vehicle and registers it.
   *
   * @param def - Vehicle definition.
   * @param index - Position in the level's vehicle list (palette pick).
   * @param position - Starting cell from the engine.
   */
  private addVehicle(def: VehicleDefinition, index: number, position?: VehiclePosition): void {
    const mesh = this.factory.create({
      kind: def.kind,
      length: def.length,
      orientation: def.orientation,
      color: def.color,
      index,
      facing: this.facingFor(def, index),
    });
    const visual: VehicleVisual = {
      def,
      mesh,
      pos: { row: position?.row ?? def.row, col: position?.col ?? def.col },
      emphasis: { scale: 1 },
    };
    mesh.root.position.z = Z_VEHICLE;
    this.place(visual);
    this.boardGroup.add(mesh.root);
    this.visuals.set(def.id, visual);
  }

  /**
   * Chooses which way a vehicle's front points. The escape vehicle faces its
   * exit; others alternate so the board looks lively.
   *
   * @param def - Vehicle definition.
   * @param index - Position in the vehicle list.
   * @returns +1 (front toward right/down) or -1 (toward left/up).
   */
  private facingFor(def: VehicleDefinition, index: number): 1 | -1 {
    if (def.id === this.level.escapeVehicleId) {
      const side = this.level.board.exit.side;
      return side === "right" || side === "bottom" ? 1 : -1;
    }
    return index % 2 === 0 ? 1 : -1;
  }

  /** Builds the static board: frame, cells, and the exit road with arrows. */
  private buildBoard(): void {
    const { rows, cols, exit } = this.level.board;
    const cx = cols / 2;
    const cy = -rows / 2;

    const frame = this.factory.rect(cols + 0.36, rows + 0.36, 0.34, "#0f172a", 1, -0.4, cx, cy);
    this.boardGroup.add(frame);
    this.boardGroup.add(this.factory.rect(cols + 0.1, rows + 0.1, 0.26, "#1e293b", 1, -0.38, cx, cy));

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        // Subtle checkerboard helps the eye read the grid without heavy lines.
        const shade = (row + col) % 2 === 0 ? "#2a3649" : "#263244";
        this.boardGroup.add(this.factory.rect(0.94, 0.94, 0.14, shade, 1, -0.3, col + 0.5, -(row + 0.5)));
      }
    }

    // Exit road: authored pointing +x from the exit cell, then rotated to the side.
    const road = new THREE.Group();
    // Starts slightly inside the board edge so it overlaps (and "opens") the frame.
    const roadLength = BOARD_PADDING + 0.35;
    road.add(this.factory.rect(roadLength, 1, 0.1, "#334155", 1, 0, roadLength / 2 - 0.05, 0));
    for (let i = 0; i < 2; i++) {
      const chevron = this.factory.shape("chevron", () => chevronShape(0.2), "#f59e0b", 1 - i * 0.35);
      chevron.position.set(0.12 + i * 0.26, 0, 0.05);
      road.add(chevron);
    }
    const angle = { right: 0, left: Math.PI, bottom: -Math.PI / 2, top: Math.PI / 2 }[exit.side];
    road.rotation.z = angle;
    const mid = exit.index + 0.5;
    const anchor = {
      right: { x: cols, y: -mid },
      left: { x: 0, y: -mid },
      bottom: { x: mid, y: -rows },
      top: { x: mid, y: 0 },
    }[exit.side];
    road.position.set(anchor.x, anchor.y, -0.2);
    this.boardGroup.add(road);

  }
}
