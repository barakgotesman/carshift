/**
 * VS ranking, shared by the live race panel and the results screen. Pure.
 */
import type { PublicPlayer } from "./protocol";

/** One row of the standings. */
export interface Standing {
  player: PublicPlayer;
  /** 1-based place; players who left share no place (`undefined`). */
  place: number | undefined;
  /** Levels done. */
  cleared: number;
  /** Moves over every level done. */
  totalMoves: number;
}

/**
 * Ranks VS players: whoever finished the playlist first wins; everyone else goes by levels done,
 * then fewer moves in total. Players who left come last, without a place.
 *
 * @param players - Players from the room snapshot.
 * @returns Rows, best first.
 */
export function rankPlayers(players: readonly PublicPlayer[]): Standing[] {
  const rows = players.map((player) => ({
    player,
    place: undefined as number | undefined,
    cleared: player.results.length,
    totalMoves: player.results.reduce((sum, r) => sum + r.moves, 0),
  }));
  rows.sort((a, b) => {
    if (a.player.left !== b.player.left) return a.player.left ? 1 : -1;
    const af = a.player.finishMs;
    const bf = b.player.finishMs;
    if (af !== undefined || bf !== undefined) {
      if (af === undefined) return 1;
      if (bf === undefined) return -1;
      return af - bf;
    }
    return b.cleared - a.cleared || a.totalMoves - b.totalMoves;
  });
  let place = 0;
  for (const row of rows) if (!row.player.left) row.place = ++place;
  return rows;
}

/**
 * How far a player is through the playlist, for the progress bar.
 *
 * @param player - The player.
 * @param length - Playlist length.
 * @returns A fraction from 0 to 1.
 */
export function playlistProgress(player: PublicPlayer, length: number): number {
  return length > 0 ? Math.min(1, player.results.length / length) : 0;
}
