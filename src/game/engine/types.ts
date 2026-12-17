/**
 * Core data types for the CarShift puzzle engine.
 *
 * These types are plain, serializable data: no Three.js objects, GSAP
 * timelines, DOM nodes, or React state may ever be stored in them.
 */

/** Axis a vehicle lies along (and may slide along). Fixed for a level. */
export type Orientation = "horizontal" | "vertical";

/** Board edge through which the escape vehicle leaves. */
export type ExitSide = "left" | "right" | "top" | "bottom";

/** Product difficulty bands (calibrated later by solver metrics). */
export type Difficulty =
  | "starter"
  | "easy"
  | "medium"
  | "hard"
  | "expert"
  | "challenge";

/** Kinds of vehicle a level may contain. */
export type VehicleKind = "car" | "truck" | "escape";

/** Supported vehicle lengths in cells. Stored in data, never inferred from art. */
export type VehicleLength = 2 | 3;

/**
 * Static description of one vehicle. The stored `row`/`col` is its
 * starting top-most / left-most cell (zero-based, row grows downward).
 */
export interface VehicleDefinition {
  /** Unique, non-empty identifier within the level. */
  id: string;
  kind: VehicleKind;
  row: number;
  col: number;
  length: VehicleLength;
  orientation: Orientation;
  /** Optional hex colour (e.g. `#ff8800`), validated against the palette later. */
  color?: string;
}

/** Position of a vehicle's top-most / left-most occupied cell. */
export interface VehiclePosition {
  row: number;
  col: number;
}

/** Where the escape vehicle leaves the board. */
export interface ExitDefinition {
  side: ExitSide;
  /** Row index for left/right exits, column index for top/bottom exits. */
  index: number;
}

/**
 * A fixed block on the board that nothing can enter: a one-cell rock, or a broken-down car that
 * never moves. Blocks are level data, not vehicles, so they never appear in the game state, the
 * move count or the solver's vehicle list. A wreck lies along its cells like a vehicle does
 * (`row`/`col` is its top-most / left-most cell).
 */
export type StaticBlock =
  | { kind: "rock"; row: number; col: number }
  | { kind: "wreck"; row: number; col: number; length: VehicleLength; orientation: Orientation };

/** Versioned, serializable level definition (schema version 1). */
export interface LevelDefinition {
  schemaVersion: 1;
  id: string;
  title: string;
  description?: string;
  board: {
    rows: number;
    cols: number;
    exit: ExitDefinition;
  };
  escapeVehicleId: string;
  difficulty: Difficulty;
  vehicles: VehicleDefinition[];
  /**
   * Optional fixed blocks (rocks, broken cars). Omitted, never an empty list, when there are none,
   * so every level made before blocks existed is byte-identical.
   */
  obstacles?: StaticBlock[];
  author?: {
    displayName?: string;
  };
  /** ISO-8601 timestamp. */
  createdAt?: string;
  tags?: string[];
}

/**
 * Mutable part of a puzzle session. Static vehicle data stays in the
 * level; the state holds only positions and counters. Always treated as
 * immutable: transitions return new objects.
 */
export interface GameState {
  /** Current top-left cell of every vehicle, keyed by vehicle id. */
  positions: Record<string, VehiclePosition>;
  /** Number of moves applied since the initial state. */
  moveCount: number;
}

/**
 * One move: a single vehicle sliding one or more cells along its axis.
 * Sliding a vehicle again later is a separate move.
 */
export interface Move {
  vehicleId: string;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
}

/** Machine-readable category of a level validation problem. */
export type ValidationCode =
  | "schema"
  | "board-size"
  | "exit-out-of-range"
  | "duplicate-vehicle-id"
  | "vehicle-length-mismatch"
  | "out-of-bounds"
  | "overlap"
  | "escape-missing"
  | "escape-multiple"
  | "escape-mismatch"
  | "escape-misaligned"
  | "obstacle-out-of-bounds"
  | "obstacle-overlap"
  | "obstacle-blocks-exit";

/** One human-readable validation problem. */
export interface ValidationIssue {
  code: ValidationCode;
  message: string;
  /** Vehicle the problem refers to, when applicable. */
  vehicleId?: string;
  /**
   * The facts the message is built from (vehicle ids, sizes, positions). UIs use them with the
   * `code` to write the sentence in the player's language; `message` stays English for logs and
   * for callers that do not translate.
   */
  params?: Record<string, string | number>;
}

/** Result of validating untrusted level data. */
export type ValidationResult =
  | { valid: true; level: LevelDefinition }
  | { valid: false; errors: ValidationIssue[] };
