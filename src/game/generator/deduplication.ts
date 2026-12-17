import type { LevelDefinition, StaticBlock, VehicleDefinition } from "../engine";

/** A layout reduced to what matters for "is this the same puzzle?". */
interface LayoutSignature {
  /** Board size and exit; layouts with different headers never match. */
  header: string;
  /** Sorted per-vehicle descriptors with ids and colours stripped out. */
  vehicles: string[];
}

/**
 * Describes one vehicle by role, length, orientation and position only.
 *
 * Ids and colours are cosmetic, so two levels that differ only in them are
 * the same puzzle and must produce the same descriptor.
 *
 * @param level - Level the vehicle belongs to.
 * @param vehicle - Vehicle to describe.
 * @param mirror - Describe the layout flipped across the exit lane.
 * @returns A compact descriptor such as `E2h2,0` or `3v0,4`.
 */
function describeVehicle(level: LevelDefinition, vehicle: VehicleDefinition, mirror: boolean): string {
  const { rows, cols, exit } = level.board;
  const horizontalExit = exit.side === "left" || exit.side === "right";
  let { row, col } = vehicle;
  if (mirror) {
    // Flip across the axis the escape vehicle travels along. The span a
    // vehicle covers on the flipped axis is its length if it lies on that
    // axis and one cell otherwise, so the top-left anchor moves accordingly.
    if (horizontalExit) row = rows - row - (vehicle.orientation === "vertical" ? vehicle.length : 1);
    else col = cols - col - (vehicle.orientation === "horizontal" ? vehicle.length : 1);
  }
  const role = vehicle.id === level.escapeVehicleId ? `E${vehicle.length}` : String(vehicle.length);
  return `${role}${vehicle.orientation === "horizontal" ? "h" : "v"}${row},${col}`;
}

/**
 * Describes one fixed block (rock or broken car) by kind, size, orientation and position.
 *
 * @param level - Level the block belongs to.
 * @param block - Block to describe.
 * @param mirror - Describe the layout flipped across the exit lane.
 * @returns A compact descriptor such as `R2,3` (rock) or `W3v0,4` (wreck).
 */
function describeBlock(level: LevelDefinition, block: StaticBlock, mirror: boolean): string {
  const { rows, cols, exit } = level.board;
  const horizontalExit = exit.side === "left" || exit.side === "right";
  // A rock covers one cell; a wreck covers its length along its orientation.
  const length = block.kind === "wreck" ? block.length : 1;
  const orientation = block.kind === "wreck" ? block.orientation : "horizontal";
  let { row, col } = block;
  if (mirror) {
    // Same flip as for vehicles: the anchor moves by the span the block covers on the flipped axis.
    if (horizontalExit) row = rows - row - (orientation === "vertical" ? length : 1);
    else col = cols - col - (orientation === "horizontal" ? length : 1);
  }
  return block.kind === "rock"
    ? `R${row},${col}`
    : `W${length}${orientation === "horizontal" ? "h" : "v"}${row},${col}`;
}

/**
 * Builds the signature of a level, optionally mirrored.
 *
 * @param level - Level to describe.
 * @param mirror - Flip across the exit lane (exit index flips with it).
 * @returns The signature.
 */
function signatureOf(level: LevelDefinition, mirror: boolean): LayoutSignature {
  const { rows, cols, exit } = level.board;
  const horizontalExit = exit.side === "left" || exit.side === "right";
  const index = mirror ? (horizontalExit ? rows : cols) - 1 - exit.index : exit.index;
  // Fixed blocks are part of the header, so layouts with different blocks never count as the same
  // puzzle. Nothing is appended for a level without blocks: every older key stays byte-identical.
  const blocks = (level.obstacles ?? []).map((b) => describeBlock(level, b, mirror)).sort();
  return {
    header: `${rows}x${cols}:${exit.side}${index}${blocks.length > 0 ? `#${blocks.join(",")}` : ""}`,
    vehicles: level.vehicles.map((v) => describeVehicle(level, v, mirror)).sort(),
  };
}

/**
 * Counts how many vehicles two signatures disagree on.
 *
 * Both lists are sorted, so a single merge pass finds the multiset
 * intersection; whatever is not shared is a difference.
 *
 * @param a - First signature's vehicle descriptors (sorted).
 * @param b - Second signature's vehicle descriptors (sorted).
 * @returns `max(|a|, |b|) − |a ∩ b|`; 0 means identical layouts.
 */
function vehicleDistance(a: readonly string[], b: readonly string[]): number {
  let i = 0;
  let j = 0;
  let shared = 0;
  while (i < a.length && j < b.length) {
    const left = a[i] as string;
    const right = b[j] as string;
    if (left === right) {
      shared++;
      i++;
      j++;
    } else if (left < right) i++;
    else j++;
  }
  return Math.max(a.length, b.length) - shared;
}

/**
 * Canonical identity of a layout: equal for puzzles that differ only in
 * vehicle ids, colours, or a mirror flip across the exit lane.
 *
 * @param level - Level to identify.
 * @returns A stable string key.
 */
export function canonicalLayoutKey(level: LevelDefinition): string {
  const render = (s: LayoutSignature): string => `${s.header}|${s.vehicles.join(";")}`;
  const plain = render(signatureOf(level, false));
  const mirrored = render(signatureOf(level, true));
  // The lexicographically smaller form represents both orientations.
  return plain <= mirrored ? plain : mirrored;
}

/**
 * Remembers accepted layouts and rejects exact and near duplicates.
 *
 * "Near" means within `nearDistance` vehicles of an accepted layout (one
 * car nudged elsewhere is a cosmetic variation, not a new puzzle), also
 * checked against the mirrored form.
 */
export class LayoutIndex {
  private readonly entries: LayoutSignature[] = [];
  private readonly nearDistance: number;

  /**
   * @param nearDistance - Largest vehicle difference still treated as a duplicate.
   */
  constructor(nearDistance = 1) {
    // Assigned explicitly: parameter properties are not allowed under erasableSyntaxOnly.
    this.nearDistance = nearDistance;
  }

  /** Number of layouts accepted so far. */
  get size(): number {
    return this.entries.length;
  }

  /**
   * Tests a level against everything already accepted.
   *
   * @param level - Candidate level.
   * @returns `true` if it is an exact or near duplicate.
   */
  isDuplicate(level: LevelDefinition): boolean {
    // Compare both the candidate and its mirror against stored layouts, which
    // are kept in their original orientation only.
    return [signatureOf(level, false), signatureOf(level, true)].some((candidate) =>
      this.entries.some(
        (stored) =>
          stored.header === candidate.header &&
          vehicleDistance(stored.vehicles, candidate.vehicles) <= this.nearDistance,
      ),
    );
  }

  /**
   * Records a level unless it duplicates one already stored.
   *
   * @param level - Level to remember.
   * @returns `true` if it was added, `false` if it was a duplicate.
   */
  add(level: LevelDefinition): boolean {
    if (this.isDuplicate(level)) return false;
    this.entries.push(signatureOf(level, false));
    return true;
  }
}
