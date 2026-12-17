import { obstacleCells, type LevelDefinition } from "../../engine";
import type { GenerationStrategy, GeneratorConfig } from "../presets";
import type { Rng } from "../rng";
import {
  buildLevel,
  chooseExitIndex,
  chooseObstacles,
  chooseVehicleSpecs,
  escapeAt,
  laneCells,
  placeVehicles,
  startOffsets,
  withPositions,
} from "./layout";
import { pickStateByDistance, randomWalk } from "./walk";

/**
 * Cap on boards explored per reverse-solve candidate. Bigger components are
 * only partially explored, which keeps one attempt well under a second; the
 * real solver re-measures the chosen board anyway.
 */
const EXPLORATION_CAP = 25_000;

/** A freshly constructed, unverified layout. */
export interface Candidate {
  level: LevelDefinition;
  strategy: GenerationStrategy;
  /** Id of the level a mutation started from. */
  parentId?: string;
}

/**
 * Reverse-solving construction.
 *
 * The other vehicles are packed around the escape vehicle with its whole
 * lane kept empty, which gives a board that is solvable by construction. All
 * boards reachable from it are then labelled with their distance from a
 * solved board, and one at the preset's target distance is chosen. Every
 * move is reversible, so the chosen board is solvable and needs about the
 * requested number of moves; the solver still confirms and measures it.
 *
 * @param config - Generator config.
 * @param rng - Random source.
 * @returns A candidate, or `undefined` if the vehicles did not fit.
 */
export function reverseSolve(config: GeneratorConfig, rng: Rng): Candidate | undefined {
  const exitIndex = chooseExitIndex(config, rng);
  const escape = escapeAt(config, exitIndex, rng.pick(startOffsets(config)));
  // Rocks and broken cars go down first (none, and no random draws, unless the config asks for them).
  const obstacles = chooseObstacles(config, rng, exitIndex);
  if (!obstacles) return undefined;
  // Reserving the lane keeps the origin solvable in one move, so the search
  // is guaranteed to find at least one solved board. Blocks are kept out of it too.
  const vehicles = placeVehicles(
    config,
    chooseVehicleSpecs(config, rng),
    [escape],
    rng,
    [...laneCells(config, exitIndex), ...obstacleCells({ obstacles })],
  );
  if (!vehicles) return undefined;

  const originLevel = buildLevel(config, exitIndex, vehicles, "candidate", obstacles);
  const state = pickStateByDistance(
    originLevel,
    rng,
    config.targetMoves,
    Math.min(config.solverMaxVisitedStates, EXPLORATION_CAP),
  );
  if (!state) return undefined;
  return { level: withPositions(originLevel, state, "candidate"), strategy: "reverse-solve" };
}

/**
 * Constraint-based placement: drop the escape vehicle somewhere on its lane
 * and fill the board with vehicles using backtracking. Nothing guarantees
 * solvability here; the solver decides.
 *
 * @param config - Generator config.
 * @param rng - Random source.
 * @returns A candidate, or `undefined` if the vehicles did not fit.
 */
export function randomPlacement(config: GeneratorConfig, rng: Rng): Candidate | undefined {
  const exitIndex = chooseExitIndex(config, rng);
  const escape = escapeAt(config, exitIndex, rng.pick(startOffsets(config)));
  const obstacles = chooseObstacles(config, rng, exitIndex);
  if (!obstacles) return undefined;
  const vehicles = placeVehicles(config, chooseVehicleSpecs(config, rng), [escape], rng, obstacleCells({ obstacles }));
  if (!vehicles) return undefined;
  return { level: buildLevel(config, exitIndex, vehicles, "candidate", obstacles), strategy: "random-placement" };
}

/**
 * Mutation: scramble an already verified level a few more moves. Moves are
 * reversible, so the child stays solvable and shares the parent's style but
 * not its exact layout.
 *
 * @param parent - A level the generator already verified.
 * @param rng - Random source.
 * @returns A candidate derived from the parent.
 */
export function mutate(parent: LevelDefinition, rng: Rng): Candidate {
  const steps = rng.int(3, 8);
  const child = withPositions(parent, randomWalk(parent, steps, rng), "candidate");
  return { level: child, strategy: "mutation", parentId: parent.id };
}
