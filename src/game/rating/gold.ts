/** What the player used during one run of a level, as far as the game screen can tell. */
export interface RunAssist {
  /** Undos used. */
  undos: number;
  /** Hints shown. */
  hints: number;
  /** Restarts used since the level was opened. */
  restarts: number;
  /** True when the run was picked up from a saved session, so what came before is unknown. */
  resumed: boolean;
}

/** What a finished run is judged on for the gold medal. */
export interface GoldRun extends RunAssist {
  /** Moves used. */
  moves: number;
  /** Length of the shortest solution, when known. */
  optimal: number | undefined;
  /** User-made maps never earn gold: their creator could make them trivial. */
  custom: boolean;
}

/**
 * Decides whether a finished run earns the gold medal (owner decision 2026-12-16): the exact
 * shortest solution in one go, with no hint, no undo and no restart at any point.
 *
 * A resumed play is never gold: the earlier part of the run was not tracked, so it cannot be
 * proved clean. Without a known optimum the run cannot be compared, so it is not gold either.
 *
 * @param run - The finished run.
 * @returns True when the run earns gold.
 */
export function isGoldRun(run: GoldRun): boolean {
  if (run.custom || run.resumed || run.optimal === undefined) return false;
  return run.moves === run.optimal && run.undos === 0 && run.hints === 0 && run.restarts === 0;
}
