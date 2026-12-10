/** How many stars a finished level earns. */
export type Stars = 1 | 2 | 3;

/**
 * Tunable star thresholds. Three stars need the shortest solution; two stars allow a few
 * extra moves, scaled to the level so long puzzles are not judged as harshly as short ones.
 */
export const STAR_CONFIG = {
  /** Extra moves over the optimum that still earn two stars, as a share of the optimum. */
  twoStarShare: 0.3,
  /** Two stars always allow at least this many extra moves (short levels would otherwise get none). */
  twoStarMinExtra: 2,
} as const;

/**
 * Rates a finished run against the shortest known solution.
 *
 * Stars are always derived from the player's best move count, never stored, so existing
 * progress is rated retroactively and the cloud merge (which keeps the lowest move count)
 * automatically keeps the best rating.
 *
 * @param moves - Moves the player used (their best for the level).
 * @param optimal - Length of the shortest solution.
 * @returns 3 for a shortest solution, 2 for a close one, otherwise 1.
 */
export function starsFor(moves: number, optimal: number): Stars {
  // `moves < optimal` cannot happen with a correct solver; treating it as 3 is the safe reading.
  if (moves <= optimal) return 3;
  const allowance = Math.max(STAR_CONFIG.twoStarMinExtra, Math.ceil(optimal * STAR_CONFIG.twoStarShare));
  return moves <= optimal + allowance ? 2 : 1;
}
