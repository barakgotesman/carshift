import type { LevelDefinition } from "../../src/game/engine";
import { solveLevelSync } from "../../src/game/solver";

/** Key presses that perform one move of the shortest solution from the keyboard. */
export interface MoveKeys {
  /** Enter presses that select the moving vehicle (may be empty if already selected). */
  select: string[];
  /** One arrow press per cell the vehicle slides. */
  steps: string[];
}

/**
 * Translates a level's shortest solution into keyboard input, so tests do not
 * depend on any particular bundled layout. Mirrors the board's key handling:
 * the first Enter selects the escape vehicle, each further Enter selects the
 * next vehicle in level order, and arrows slide the selection one cell.
 *
 * @param level - A solvable level.
 * @returns One entry per solution move.
 * @throws Error if the level has no solution.
 */
export function keyPlan(level: LevelDefinition): MoveKeys[] {
  const result = solveLevelSync(level);
  if (!result.solution) throw new Error(`Level ${level.id} has no solution.`);
  const ids = level.vehicles.map((v) => v.id);
  let selected = -1;
  return result.solution.map((move) => {
    const select: string[] = [];
    if (selected === -1) {
      select.push("Enter");
      selected = ids.indexOf(level.escapeVehicleId);
    }
    const target = ids.indexOf(move.vehicleId);
    for (let presses = (target - selected + ids.length) % ids.length; presses > 0; presses--) {
      select.push("Enter");
    }
    selected = target;

    const vehicle = level.vehicles[target]!;
    const horizontal = vehicle.orientation === "horizontal";
    const delta = horizontal ? move.toCol - move.fromCol : move.toRow - move.fromRow;
    const key = horizontal ? (delta > 0 ? "ArrowRight" : "ArrowLeft") : delta > 0 ? "ArrowDown" : "ArrowUp";
    return { select, steps: Array.from({ length: Math.abs(delta) }, () => key) };
  });
}
