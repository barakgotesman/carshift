import type { LevelDefinition } from "../../game/engine";
import { frontierIndex } from "../../game/progression/unlock";
import { starsFor } from "../../game/rating/stars";
import type { AdminPlayer } from "../../services/cloud/admin-client";

/** One row of the players table: a player plus the numbers worked out from their save. */
export interface PlayerRow {
  player: AdminPlayer;
  /** Bundled levels cleared at least once. */
  cleared: number;
  /** The level they are up to (first not cleared), or `undefined` when they cleared every level. */
  upTo: string | undefined;
  /** Stars earned over all bundled levels. */
  stars: number;
  /** Unlocked achievements. */
  achievementCount: number;
  /** Hints held when they last synced, or -1 when unknown (so the column still sorts as a number). */
  hints: number;
  /** Most recent sign of life: the later of the last level opened and the last sign-in (ISO), or "". */
  lastActive: string;
}

/** Cleared-level counts for one level, used for the funnel. */
export interface LevelStat {
  levelId: string;
  /** Players who cleared it. */
  clears: number;
  /** Players who got a 3-star clear. */
  threeStars: number;
  /** Players for whom it is the next level to clear (they are stuck or still playing it). */
  waiting: number;
}

/** How many players are in each activity window, plus the total. */
export interface PlayerCounts {
  total: number;
  newLast7: number;
  newLast30: number;
  activeLast7: number;
  activeLast30: number;
}

const DAY_MS = 86_400_000;

/**
 * Turns an achievement id into a readable label (the panel is English only).
 *
 * @param id - For example `no-hint-10`.
 * @returns For example "no hint 10".
 */
export function achievementLabel(id: string): string {
  return id.replaceAll("-", " ");
}

/**
 * Formats an ISO date for the admin panel as DD/MM/YY (the owner's preferred format), day precision,
 * in the time zone of whoever is looking at the panel.
 *
 * @param iso - The date, or undefined.
 * @returns For example "08/12/26", or "-" when missing or unreadable.
 */
export function formatDay(iso: string | undefined): string {
  const time = iso ? Date.parse(iso) : Number.NaN;
  return Number.isNaN(time) ? "-" : dayPart(new Date(time));
}

/**
 * Writes a number with at least two digits.
 *
 * @param value - A non-negative whole number.
 * @returns For example "07" or "23".
 */
function two(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * The `DD/MM/YY` part of a date, in the viewer's time zone (the stored values are UTC).
 *
 * @param date - A valid date.
 * @returns For example "11/12/26".
 */
function dayPart(date: Date): string {
  return `${two(date.getDate())}/${two(date.getMonth() + 1)}/${two(date.getFullYear() % 100)}`;
}

/**
 * Formats an ISO date with the time of day for the admin panel as DD/MM/YY hh:mm:ss (24-hour), in
 * the time zone of whoever is looking at the panel (the stored value is UTC).
 *
 * @param iso - The date, or undefined.
 * @returns For example "08/12/26 14:35:07", or "-" when missing or unreadable.
 */
export function formatDayTime(iso: string | undefined): string {
  const time = iso ? Date.parse(iso) : Number.NaN;
  if (Number.isNaN(time)) return "-";
  // Built by hand rather than with Intl: some engines print midnight as "24:00" with hour12:false.
  const date = new Date(time);
  return `${dayPart(date)} ${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`;
}

/**
 * Picks the later of two ISO dates. A player can sign in (or sync) long after the last level they
 * opened, so the last level alone would make them look idle.
 *
 * @param a - One date, or undefined.
 * @param b - Another date, or undefined.
 * @returns The later readable date as given, or "" when neither is readable.
 */
function latestOf(a: string | undefined, b: string | undefined): string {
  const timeA = a ? Date.parse(a) : Number.NaN;
  const timeB = b ? Date.parse(b) : Number.NaN;
  if (Number.isNaN(timeA)) return Number.isNaN(timeB) ? "" : (b ?? "");
  if (Number.isNaN(timeB)) return a ?? "";
  return timeB > timeA ? (b ?? "") : (a ?? "");
}

/**
 * Works out the table row for one player.
 *
 * @param player - The player from the server.
 * @param levels - Bundled levels in play order.
 * @param optimals - Shortest solution of each bundled level.
 * @returns The row. Only bundled levels count: a custom map id in the save is ignored.
 */
export function toPlayerRow(
  player: AdminPlayer,
  levels: readonly Pick<LevelDefinition, "id">[],
  optimals: Readonly<Record<string, number>>,
): PlayerRow {
  const completed = new Set(levels.filter((level) => player.progress[level.id]).map((level) => level.id));
  const frontier = frontierIndex(levels, completed);
  let stars = 0;
  for (const level of levels) {
    const entry = player.progress[level.id];
    const optimal = optimals[level.id];
    if (entry && optimal !== undefined) stars += starsFor(entry[0], optimal);
    else if (entry) stars += 1;
  }
  return {
    player,
    cleared: completed.size,
    upTo: levels[frontier]?.id,
    stars,
    achievementCount: Object.keys(player.achievements).length,
    hints: player.hints ?? -1,
    lastActive: latestOf(player.lastPlayed?.at, player.lastSignInAt),
  };
}

/**
 * Counts how many players cleared each level, in play order.
 *
 * @param rows - The table rows.
 * @param levels - Bundled levels in play order.
 * @param optimals - Shortest solution of each bundled level.
 * @returns One entry per level.
 */
export function levelStats(
  rows: readonly PlayerRow[],
  levels: readonly Pick<LevelDefinition, "id">[],
  optimals: Readonly<Record<string, number>>,
): LevelStat[] {
  return levels.map((level) => {
    let clears = 0;
    let threeStars = 0;
    let waiting = 0;
    for (const row of rows) {
      const entry = row.player.progress[level.id];
      if (entry) {
        clears += 1;
        const optimal = optimals[level.id];
        if (optimal !== undefined && starsFor(entry[0], optimal) === 3) threeStars += 1;
      } else if (row.upTo === level.id) {
        waiting += 1;
      }
    }
    return { levelId: level.id, clears, threeStars, waiting };
  });
}

/**
 * Finds the levels where players stop: the ones with the most players waiting on them.
 *
 * @param stats - Output of {@link levelStats}.
 * @param limit - How many to return.
 * @returns The levels with at least one waiting player, most waiting first.
 */
export function biggestWalls(stats: readonly LevelStat[], limit: number): LevelStat[] {
  return stats
    .filter((stat) => stat.waiting > 0)
    .sort((a, b) => b.waiting - a.waiting || a.levelId.localeCompare(b.levelId))
    .slice(0, limit);
}

/**
 * Counts how many players hold each achievement.
 *
 * @param players - The players.
 * @returns Achievement id to number of holders, for ids held by at least one player.
 */
export function achievementHolders(players: readonly AdminPlayer[]): Record<string, number> {
  const holders: Record<string, number> = {};
  for (const player of players) {
    for (const id of Object.keys(player.achievements)) holders[id] = (holders[id] ?? 0) + 1;
  }
  return holders;
}

/**
 * Counts players by how new and how active they are.
 *
 * @param players - The players.
 * @param nowMs - The current time.
 * @returns The counts. "Active" means a sign-in or a level played inside the window.
 */
export function playerCounts(players: readonly AdminPlayer[], nowMs: number): PlayerCounts {
  const within = (iso: string | undefined, days: number) => {
    const time = iso ? Date.parse(iso) : Number.NaN;
    return !Number.isNaN(time) && nowMs - time <= days * DAY_MS;
  };
  const counts: PlayerCounts = { total: players.length, newLast7: 0, newLast30: 0, activeLast7: 0, activeLast30: 0 };
  for (const player of players) {
    if (within(player.createdAt, 7)) counts.newLast7 += 1;
    if (within(player.createdAt, 30)) counts.newLast30 += 1;
    const active = (days: number) => within(player.lastSignInAt, days) || within(player.lastPlayed?.at, days);
    if (active(7)) counts.activeLast7 += 1;
    if (active(30)) counts.activeLast30 += 1;
  }
  return counts;
}

/**
 * Turns the rows into CSV text (one line per player) for a spreadsheet.
 *
 * @param rows - The rows to export.
 * @returns CSV with a header line. Cells that a spreadsheet could read as a formula are prefixed
 *   with an apostrophe, so a value cannot run as a formula when the file is opened.
 */
export function rowsToCsv(rows: readonly PlayerRow[]): string {
  const cell = (value: string | number) => {
    let text = String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  const header = ["uid", "levels_cleared", "up_to", "stars", "achievements", "hints", "joined", "last_active"];
  const lines = rows.map((row) =>
    [
      row.player.uid,
      row.cleared,
      row.upTo ?? "all cleared",
      row.stars,
      row.achievementCount,
      row.player.hints ?? "",
      row.player.createdAt ?? "",
      row.lastActive,
    ]
      .map(cell)
      .join(","),
  );
  return [header.join(","), ...lines].join("\n");
}
