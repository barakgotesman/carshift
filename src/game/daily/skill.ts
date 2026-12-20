import type { Difficulty } from "../engine";

/** Difficulty bands from easiest to hardest. */
export const BAND_ORDER: readonly Difficulty[] = ["starter", "easy", "medium", "hard", "expert", "challenge"];

/** Why a band was chosen, shown to the player on the daily card. */
export type PickReason = "start" | "stretch" | "steady" | "easier";

/** The least a band must have solved before it counts as somewhere the player "lives". */
const MIN_SOLVED = 3;
/** Efficiency (shortest solution / moves used) a player must average, over enough clears, to be offered a harder band. */
const READY_EFFICIENCY = 0.85;
/** Clears needed in the band before "ready for harder" is believed. */
const READY_SOLVED = 6;
/** Below this average efficiency the player is working hard for each clear, so the daily gets gentler. */
const STRUGGLE_EFFICIENCY = 0.55;
/** Used when a level's shortest solution is unknown, so missing data neither helps nor hurts. */
const NEUTRAL_EFFICIENCY = 0.7;

/** The part of a bundled level the picker needs. */
export interface PoolLevel {
  id: string;
  difficulty: Difficulty;
}

/** The part of saved progress the picker needs: the fewest moves the player has used on a level. */
export interface SolvedRecord {
  bestMoves: number;
}

/** What the picker learned about the player. */
export interface PlayerAssessment {
  /** Band the daily puzzle comes from. */
  band: Difficulty;
  /** The reason, in plain terms the UI can translate. */
  reason: PickReason;
}

/** The chosen daily puzzle. */
export interface DailyPick extends PlayerAssessment {
  levelId: string;
}

/**
 * Hashes text to a 32-bit number (FNV-1a), so the same date always picks the same level.
 *
 * @param text - Text to hash, here the date key.
 * @returns An unsigned 32-bit integer.
 */
export function hashText(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    // Multiply by the FNV prime with 32-bit wrap-around (Math.imul keeps it an integer).
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * How close a clear was to perfect: 1 for the shortest solution, lower for longer ones.
 *
 * @param bestMoves - Fewest moves the player has used.
 * @param optimal - Shortest known solution, if known.
 * @returns A value in (0, 1].
 */
function efficiency(bestMoves: number, optimal: number | undefined): number {
  if (optimal === undefined || bestMoves <= 0) return NEUTRAL_EFFICIENCY;
  return Math.min(1, optimal / bestMoves);
}

/**
 * Works out which band the daily puzzle should come from, from what the player has already done.
 *
 * The idea: find the hardest band the player has really played (at least 3 clears), then look at
 * how efficiently they clear it. Near-perfect clears mean they are ready for the next band; long,
 * wasteful clears mean the daily should be gentler. Everything else keeps them at their level.
 * Efficiency is used rather than raw clear counts because every level is open, so a player can have
 * many clears of a band without being comfortable in it.
 *
 * @param pool - Every bundled level.
 * @param progress - Saved clears by level id.
 * @param optimals - Shortest solution length by level id.
 * @returns The band and the reason for it.
 */
export function assessPlayer(
  pool: readonly PoolLevel[],
  progress: Readonly<Record<string, SolvedRecord>>,
  optimals: Readonly<Record<string, number>>,
): PlayerAssessment {
  const solved = BAND_ORDER.map(() => 0);
  const efficiencySum = BAND_ORDER.map(() => 0);
  for (const level of pool) {
    const record = progress[level.id];
    if (!record) continue;
    const index = BAND_ORDER.indexOf(level.difficulty);
    if (index < 0) continue;
    solved[index] = (solved[index] ?? 0) + 1;
    efficiencySum[index] = (efficiencySum[index] ?? 0) + efficiency(record.bestMoves, optimals[level.id]);
  }

  // The hardest band with enough clears to say something about the player.
  let frontier = -1;
  for (let i = BAND_ORDER.length - 1; i >= 0; i--) {
    if ((solved[i] ?? 0) >= MIN_SOLVED) {
      frontier = i;
      break;
    }
  }
  // Too little history: start gently, whatever little has been played.
  if (frontier < 0) return { band: "starter", reason: "start" };

  const count = solved[frontier] ?? 0;
  const average = (efficiencySum[frontier] ?? 0) / count;
  if (average >= READY_EFFICIENCY && count >= READY_SOLVED) {
    const next = Math.min(BAND_ORDER.length - 1, frontier + 1);
    return { band: BAND_ORDER[next] ?? "challenge", reason: "stretch" };
  }
  if (average < STRUGGLE_EFFICIENCY) {
    const easier = Math.max(0, frontier - 1);
    return { band: BAND_ORDER[easier] ?? "starter", reason: "easier" };
  }
  return { band: BAND_ORDER[frontier] ?? "starter", reason: "steady" };
}

/**
 * Picks today's puzzle for this player from the bundled, solver-verified levels.
 *
 * Levels the player has not cleared come first, so the daily is something new. Within the band the
 * level is chosen from the easier, middle or harder third (by shortest solution) to match the
 * assessment. The date is the only source of variety, so the same player gets the same level all day.
 *
 * @param dateKey - Local date `YYYY-MM-DD`.
 * @param pool - Every bundled level.
 * @param progress - Saved clears by level id.
 * @param optimals - Shortest solution length by level id.
 * @returns The chosen level and why, or `undefined` when the pool is empty.
 */
export function pickDailyLevel(
  dateKey: string,
  pool: readonly PoolLevel[],
  progress: Readonly<Record<string, SolvedRecord>>,
  optimals: Readonly<Record<string, number>>,
): DailyPick | undefined {
  const assessment = assessPlayer(pool, progress, optimals);
  const sortByDepth = (a: PoolLevel, b: PoolLevel): number =>
    (optimals[a.id] ?? 0) - (optimals[b.id] ?? 0) || a.id.localeCompare(b.id);
  let candidates = pool.filter((level) => level.difficulty === assessment.band).sort(sortByDepth);
  // A band the player has fully cleared still gives a replay rather than nothing.
  const fresh = candidates.filter((level) => !progress[level.id]);
  if (fresh.length > 0) candidates = fresh;
  if (candidates.length === 0) candidates = [...pool].sort(sortByDepth);
  if (candidates.length === 0) return undefined;

  // Thirds of the list, easiest first. Short lists fall back to the whole list.
  const third = Math.ceil(candidates.length / 3);
  const lower = candidates.slice(0, third);
  const upper = candidates.slice(candidates.length - third);
  const middle = candidates.slice(third, candidates.length - third);
  const slice = assessment.reason === "stretch" ? upper : assessment.reason === "steady" ? middle : lower;
  const from = slice.length > 0 ? slice : candidates;
  const chosen = from[hashText(dateKey) % from.length] ?? candidates[0];
  if (!chosen) return undefined;
  return { ...assessment, levelId: chosen.id };
}
