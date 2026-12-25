import * as THREE from "three";
import {
  blockCells,
  type LevelDefinition,
  type Move,
  type StaticBlock,
  type VehicleDefinition,
  type VehiclePosition,
} from "../engine";
import { AnimationController, type AnimatedPosition } from "./AnimationController";
import { BOARD_PADDING, type BoardScene } from "./BoardScene";
import { VehicleMeshFactory, type VehicleMesh } from "./VehicleMeshFactory";
import { chevronShape } from "./shapes";

/** Board art colours (enamel plate: steel rim, paper field, transit-green exit gate). */
const RIM_EDGE = "#080b18";
const RIM = "#39446d";
const RIM_LOW = "#262e50";
const WELL = "#171d3a";
const PAPER = "#ece8da";
const PAPER_LIGHT = "#f1eee2";
const PAPER_DARK = "#e5e0cf";
/** Tint of the lane the escape vehicle drives along, so the goal reads before a move is made. */
const LANE_LIGHT = "#f7dccb";
const LANE_DARK = "#f2d0bb";
const BOLT = "#98a2c8";
const BOLT_SLOT = "#171d3a";
const GATE = "#12b886";
const GATE_EDGE = "#0b7d5d";
const GATE_MARK = "#f3f0e6";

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
  /**
   * Where the engine says this vehicle is (set by {@link BoardRenderer.sync}).
   * Effects that wiggle `pos` must return to this, never to a mid-slide value.
   */
  rest: AnimatedPosition;
  /** Animated scale used by selection and hint emphasis. */
  emphasis: { scale: number };
  /** Landing squash factors along (x) and across (y) the vehicle axis; 1 = no squash. */
  squash: { x: number; y: number };
  /** Whether the selection emphasis is currently applied, so an unchanged selection never restarts a tween. */
  selected: boolean;
}

/** A rock or broken car on the board. Purely visual: the engine owns where blocks are. */
interface ObstacleVisual {
  block: StaticBlock;
  root: THREE.Group;
  /** World position of the block's centre, which a shake returns to. */
  home: { x: number; y: number };
  /** Offset of a running shake, in cells (animated, then back to zero). */
  shake: { row: number; col: number };
}

/** Seconds between smoke puffs from the broken cars (one puff at a time, then the board idles). */
const SMOKE_EVERY_MS = 4000;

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
  private readonly obstacles: ObstacleVisual[] = [];
  /** Timer of the next smoke puff, if one is scheduled. */
  private smokeTimer: ReturnType<typeof setTimeout> | undefined;
  /** Which broken car smokes next (round robin). */
  private smokeTurn = 0;
  private ambientPaused = false;
  private disposed = false;
  /** Co-op "held by another player" rings, by vehicle id. */
  private readonly holdRings = new Map<string, { color: string; group: THREE.Group }>();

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
    this.buildObstacles();
    this.level.vehicles.forEach((def, index) => this.addVehicle(def, index, positions[def.id]));
    this.boardScene.scene.add(this.boardGroup);
    this.boardScene.requestRender();
    this.scheduleSmoke();
  }

  /**
   * Turns animations on or off (e.g. when the reduced-motion preference changes).
   *
   * @param reduced - `true` to make every transition instant.
   */
  setReducedMotion(reduced: boolean): void {
    this.animation.reducedMotion = reduced;
    // Smoke is decoration: it stops under reduced motion and starts again when allowed.
    if (reduced) this.stopSmoke();
    else this.scheduleSmoke();
  }

  /**
   * Pauses or resumes the occasional smoke puffs (the game is paused, or the level is over).
   *
   * @param paused - `true` to stop new puffs; a puff already rising finishes.
   */
  setAmbientPaused(paused: boolean): void {
    this.ambientPaused = paused;
    if (paused) this.stopSmoke();
    else this.scheduleSmoke();
  }

  /**
   * Gives a rock or broken car a small shake, so a press on something that cannot move still
   * answers. Does nothing where no block sits (or under reduced motion).
   *
   * @param row - Pressed cell row.
   * @param col - Pressed cell column.
   */
  shakeObstacle(row: number, col: number): void {
    const visual = this.obstacles.find((o) => blockCells(o.block).some((c) => c.row === row && c.col === col));
    if (!visual) return;
    // Wobble sideways for a block lying up-down, up-down otherwise, so it never looks like it slides.
    const axis = visual.block.kind === "wreck" && visual.block.orientation === "vertical" ? "col" : "row";
    visual.shake.row = 0;
    visual.shake.col = 0;
    void this.animation.nudge(visual.shake, axis, 0.045, () => this.placeObstacle(visual));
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
      // Remember the authoritative cell before any animation starts.
      visual.rest = { row: target.row, col: target.col };
      visual.mesh.root.visible = true;
      visual.mesh.root.position.z = Z_VEHICLE;
      const instant = reset && visual.def.id === this.level.escapeVehicleId;
      // Already drawn exactly where the engine says (and not mid-drag): nothing to animate. Without this,
      // every unchanged car replayed the landing squash whenever new positions arrived, so a board
      // visibly twitched on each update (in multiplayer, on every other player's move too).
      const settled = visual.pos.row === target.row && visual.pos.col === target.col && !this.animation.isAnimating(visual.pos);
      if (settled && !instant) {
        visual.mesh.root.position.z = Z_VEHICLE;
        continue;
      }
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
            // A little toy-like squash as the vehicle settles into its cell.
            void this.animation.squash(visual.squash, () => this.applyScale(visual));
          }),
        );
      }
    }
    return Promise.all(slides).then(() => undefined);
  }

  /**
   * Plays the opening "settle in": every vehicle pops up from nothing in turn and lands with a
   * small squash, as if the puzzle were being set out for the player.
   *
   * Only the scale is animated, never the position, so the engine cell stays authoritative and
   * the board can be played straight away. Under reduced motion the vehicles are simply there.
   */
  playIntro(): void {
    const count = this.visuals.size;
    // Keep the whole intro short however many vehicles there are: the stagger is capped at 0.4s.
    const step = count > 1 ? Math.min(0.035, 0.4 / (count - 1)) : 0;
    let index = 0;
    for (const visual of this.visuals.values()) {
      const order = index++;
      if (this.animation.reducedMotion) continue;
      visual.emphasis.scale = 0;
      this.applyScale(visual);
      visual.mesh.root.position.z = Z_DRAGGED;
      void this.animation
        .to(visual.emphasis, {
          scale: 1,
          duration: 0.32,
          delay: order * step,
          ease: "back.out(1.6)",
          onUpdate: () => this.applyScale(visual),
        })
        .then(() => {
          visual.mesh.root.position.z = Z_VEHICLE;
          void this.animation.squash(visual.squash, () => this.applyScale(visual));
        });
    }
    this.boardScene.requestRender();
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
      // Nothing changed for this vehicle: leave its scale alone. Tweening it to 1 anyway would cancel
      // a running animation on it, such as the opening settle-in, which starts before the first select.
      if (selected === visual.selected) continue;
      visual.selected = selected;
      void this.animation.to(visual.emphasis, {
        scale: selected ? SELECTED_SCALE : 1,
        duration: 0.14,
        ease: "power2.out",
        onUpdate: () => this.applyScale(visual),
      });
    }
    this.boardScene.requestRender();
  }

  /**
   * Shows which vehicles other players are holding (co-op): a ring in each holder's colour. Vehicles
   * no longer held lose their ring.
   *
   * @param holds - Vehicle id → holder colour (`#rrggbb`).
   */
  setHolds(holds: ReadonlyMap<string, string>): void {
    for (const [id, visual] of this.visuals) {
      const color = holds.get(id);
      const current = this.holdRings.get(id);
      if (current && current.color === color) continue;
      if (current) {
        visual.mesh.root.remove(current.group);
        this.holdRings.delete(id);
      }
      if (color) {
        const group = this.factory.createHoldRing(visual.def.orientation, visual.def.length, color);
        visual.mesh.root.add(group);
        this.holdRings.set(id, { color, group });
      }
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
    // Start from the engine cell: nudging from a mid-slide or mid-drag position would
    // leave the vehicle stuck between cells (and overlapping its neighbours).
    this.animation.kill(visual.pos);
    visual.pos.row = visual.rest.row;
    visual.pos.col = visual.rest.col;
    this.place(visual);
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
    this.animation.pulse(visual.emphasis, "scale", 1, 1.06, () => this.applyScale(visual));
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
    this.stopSmoke();
    // Short "rev" squash before driving away.
    await this.animation.squash(visual.squash, () => this.applyScale(visual));
    await this.animation.slide(visual.pos, target, () => this.place(visual), {
      duration: 0.55,
      ease: "power2.in",
    });
    visual.mesh.root.visible = false;
    this.boardScene.requestRender();
  }

  /** Releases geometries, materials, tweens, and scene objects. Safe to call twice. */
  dispose(): void {
    this.disposed = true;
    this.stopSmoke();
    this.obstacles.length = 0;
    this.animation.dispose();
    this.boardScene.scene.remove(this.boardGroup);
    this.factory.dispose();
    this.visuals.clear();
    this.holdRings.clear();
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

  /**
   * Applies selection/hint emphasis and landing squash to a vehicle pivot.
   * The pivot is rotated to the vehicle axis, so local x is always its length.
   *
   * @param visual - Vehicle to update.
   */
  private applyScale(visual: VehicleVisual): void {
    const { scale } = visual.emphasis;
    visual.mesh.pivot.scale.set(scale * visual.squash.x, scale * visual.squash.y, 1);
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
      rest: { row: position?.row ?? def.row, col: position?.col ?? def.col },
      emphasis: { scale: 1 },
      squash: { x: 1, y: 1 },
      selected: false,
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

  /**
   * Puts the level's rocks and broken cars on the board. They sit above the field and below every
   * vehicle (the factory sets their draw order), and are never selectable.
   */
  private buildObstacles(): void {
    for (const block of this.level.obstacles ?? []) {
      const row = block.row;
      const col = block.col;
      let root: THREE.Group;
      let x: number;
      let y: number;
      if (block.kind === "rock") {
        // The outline varies by cell, so a cluster of rocks does not repeat one shape.
        root = this.factory.createRock(row * 3 + col);
        x = col + 0.5;
        y = -(row + 0.5);
      } else {
        const horizontal = block.orientation === "horizontal";
        // A small crooked angle, alternating by position, kept well inside the wreck's own cells.
        const tilt = (row + col) % 2 === 0 ? 0.05 : -0.05;
        root = this.factory.createWreck(block.length, block.orientation, tilt);
        x = col + (horizontal ? block.length : 1) / 2;
        y = -(row + (horizontal ? 1 : block.length) / 2);
      }
      const visual: ObstacleVisual = { block, root, home: { x, y }, shake: { row: 0, col: 0 } };
      this.placeObstacle(visual);
      this.boardGroup.add(root);
      this.obstacles.push(visual);
    }
  }

  /**
   * Updates a block's world position from its home plus any running shake.
   *
   * @param visual - Block to place.
   */
  private placeObstacle(visual: ObstacleVisual): void {
    visual.root.position.x = visual.home.x + visual.shake.col;
    visual.root.position.y = visual.home.y - visual.shake.row;
  }

  /** Cancels the next smoke puff. A puff already rising finishes by itself. */
  private stopSmoke(): void {
    if (this.smokeTimer !== undefined) clearTimeout(this.smokeTimer);
    this.smokeTimer = undefined;
  }

  /**
   * Schedules the next smoke puff. One small puff from one broken car about every four seconds,
   * then the board is still again: the board renders on demand, so a looping effect would keep
   * the GPU and battery busy forever. Does nothing without a broken car, under reduced motion,
   * while paused, or after the level is finished.
   */
  private scheduleSmoke(): void {
    if (this.smokeTimer !== undefined || this.disposed || this.exited || this.ambientPaused) return;
    if (this.animation.reducedMotion) return;
    if (!this.obstacles.some((o) => o.block.kind === "wreck")) return;
    this.smokeTimer = setTimeout(() => {
      this.smokeTimer = undefined;
      // A hidden tab skips the puff (nobody sees it) but the schedule carries on.
      if (!document.hidden) this.puffSmoke();
      this.scheduleSmoke();
    }, SMOKE_EVERY_MS);
  }

  /** Lets one puff of smoke rise from the next broken car and fade out. */
  private puffSmoke(): void {
    const wrecks = this.obstacles.filter((o) => o.block.kind === "wreck");
    const source = wrecks[this.smokeTurn++ % wrecks.length];
    if (!source || this.disposed) return;
    const { mesh, material } = this.factory.createSmokePuff();
    // Rises from the front of the car (the scorched nose), a little off the centre.
    const wreck = source.block;
    const horizontal = wreck.kind === "wreck" && wreck.orientation === "horizontal";
    const length = wreck.kind === "wreck" ? wreck.length : 1;
    const startX = source.home.x + (horizontal ? length / 2 - 0.3 : 0.1);
    const startY = source.home.y + (horizontal ? 0.05 : -(length / 2 - 0.3));
    mesh.position.set(startX, startY, 0);
    this.boardGroup.add(mesh);
    const puff = { t: 0 };
    void this.animation
      .to(puff, {
        t: 1,
        duration: 1.4,
        ease: "none",
        onUpdate: () => {
          // Drifts up and grows while fading in, then out: a soft rise rather than a blink.
          mesh.position.y = startY + 0.5 * puff.t;
          mesh.position.x = startX + 0.12 * puff.t;
          const scale = 0.6 + 0.9 * puff.t;
          mesh.scale.set(scale, scale, 1);
          material.opacity = 0.42 * Math.sin(Math.PI * puff.t);
        },
      })
      .then(() => {
        this.boardGroup.remove(mesh);
        this.boardScene.requestRender();
      });
  }

  /**
   * Builds the static board: a steel rim with corner bolts around a paper
   * field of enamel cells, the escape lane tinted, and a green exit gate
   * with chevrons that opens the rim.
   */
  private buildBoard(): void {
    const { rows, cols, exit } = this.level.board;
    const cx = cols / 2;
    const cy = -rows / 2;
    const f = this.factory;

    // Rim: dark edge, steel plate, a recessed bevel and a deep well for the field.
    this.boardGroup.add(f.rect(cols + 0.62, rows + 0.62, 0.36, RIM_EDGE, 1, -0.46, cx, cy));
    this.boardGroup.add(f.rect(cols + 0.5, rows + 0.5, 0.3, RIM, 1, -0.44, cx, cy));
    this.boardGroup.add(f.rect(cols + 0.34, rows + 0.34, 0.24, RIM_LOW, 1, -0.43, cx, cy));
    this.boardGroup.add(f.rect(cols + 0.16, rows + 0.16, 0.2, WELL, 1, -0.42, cx, cy));
    this.boardGroup.add(f.rect(cols + 0.1, rows + 0.1, 0.18, PAPER, 1, -0.4, cx, cy));

    // Four bolts sit in the corners of the rim band.
    for (const [bx, by] of [
      [-0.19, 0.19],
      [cols + 0.19, 0.19],
      [-0.19, -rows - 0.19],
      [cols + 0.19, -rows - 0.19],
    ] as const) {
      this.boardGroup.add(f.rect(0.15, 0.15, 0.075, BOLT, 1, -0.38, bx, by));
      this.boardGroup.add(f.rect(0.1, 0.022, 0.011, BOLT_SLOT, 1, -0.37, bx, by));
    }

    const horizontalExit = exit.side === "left" || exit.side === "right";
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        // Two close paper shades make a quiet checkerboard; the exit lane is warmer.
        const even = (row + col) % 2 === 0;
        const inLane = horizontalExit ? row === exit.index : col === exit.index;
        const shade = inLane ? (even ? LANE_LIGHT : LANE_DARK) : even ? PAPER_LIGHT : PAPER_DARK;
        this.boardGroup.add(f.rect(0.94, 0.94, 0.1, shade, 1, -0.3, col + 0.5, -(row + 0.5)));
      }
    }

    // Exit gate: authored pointing +x from the exit cell, then rotated to the side.
    const gate = new THREE.Group();
    // Starts inside the board edge so it overlaps (and "opens") the rim.
    const gateLength = BOARD_PADDING + 0.4;
    gate.add(f.rect(gateLength, 1.06, 0.12, GATE_EDGE, 1, 0, gateLength / 2 - 0.05, 0));
    gate.add(f.rect(gateLength - 0.04, 0.98, 0.09, GATE, 1, 0.01, gateLength / 2 - 0.05, 0));
    for (let i = 0; i < 3; i++) {
      const chevron = f.shape("chevron", () => chevronShape(0.22), GATE_MARK, 1 - i * 0.28);
      chevron.position.set(0.2 + i * 0.24, 0, 0.05);
      gate.add(chevron);
    }
    const angle = { right: 0, left: Math.PI, bottom: -Math.PI / 2, top: Math.PI / 2 }[exit.side];
    gate.rotation.z = angle;
    const mid = exit.index + 0.5;
    const anchor = {
      right: { x: cols, y: -mid },
      left: { x: 0, y: -mid },
      bottom: { x: mid, y: -rows },
      top: { x: mid, y: 0 },
    }[exit.side];
    gate.position.set(anchor.x, anchor.y, -0.2);
    this.boardGroup.add(gate);
  }
}
