import type { Difficulty, LevelDefinition } from "../../game/engine";

/** Levels shown per page. A page of 24 fills the 2, 4 and 6 column grids with whole rows. */
export const PAGE_SIZE = 24;

/** Difficulty bands in order, matching the pack order. */
const BANDS: readonly Difficulty[] = ["starter", "easy", "medium", "hard", "expert", "challenge"];

/** Which levels to list by the player's own progress. */
export type StatusFilter = "all" | "todo" | "done";

/** Everything the level list can be narrowed or paged by. It lives in the URL. */
export interface LevelFilter {
  /** One difficulty band, or `all`. */
  band: Difficulty | "all";
  status: StatusFilter;
  /** One-based page number. */
  page: number;
}

/** A level with its stable, one-based number in the pack. */
export interface NumberedLevel {
  level: LevelDefinition;
  /** Position in the pack (1-based). Independent of any filter, so a level keeps its number. */
  number: number;
}

/** Completed levels keyed by level id; only the keys matter here. */
export type CompletedMap = Readonly<Record<string, unknown>>;

/**
 * Numbers every level by its position in the pack, once. Doing this up front
 * keeps each lookup O(1), which matters when the pack holds thousands of levels.
 *
 * @param levels - The whole pack in order.
 * @returns The same levels with their numbers.
 */
export function numberLevels(levels: readonly LevelDefinition[]): NumberedLevel[] {
  return levels.map((level, index) => ({ level, number: index + 1 }));
}

/**
 * Reads the filter from URL search parameters. Anything unknown or malformed
 * falls back to the default, so a hand-edited or stale link never breaks the page.
 *
 * @param params - The current URL search parameters.
 * @returns A valid filter (the page is not yet clamped to the result size).
 */
export function parseFilter(params: URLSearchParams): LevelFilter {
  const band = params.get("band");
  const status = params.get("status");
  const page = Number.parseInt(params.get("page") ?? "1", 10);
  return {
    band: BANDS.includes(band as Difficulty) ? (band as Difficulty) : "all",
    status: status === "todo" || status === "done" ? status : "all",
    page: Number.isFinite(page) && page >= 1 ? page : 1,
  };
}

/**
 * Writes a filter back to URL search parameters, leaving defaults out so
 * the unfiltered list has a clean address.
 *
 * @param filter - The filter to encode.
 * @returns Parameters for `setSearchParams`.
 */
export function filterToParams(filter: LevelFilter): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.band !== "all") params.set("band", filter.band);
  if (filter.status !== "all") params.set("status", filter.status);
  if (filter.page > 1) params.set("page", String(filter.page));
  return params;
}

/**
 * Narrows the pack by difficulty and by the player's progress.
 *
 * @param items - Numbered pack levels.
 * @param filter - Band and status to keep (the page is ignored here).
 * @param completed - Completed levels keyed by id.
 * @returns Matching levels, still in pack order.
 */
export function filterLevels(
  items: readonly NumberedLevel[],
  filter: Pick<LevelFilter, "band" | "status">,
  completed: CompletedMap,
): NumberedLevel[] {
  return items.filter(({ level }) => {
    if (filter.band !== "all" && level.difficulty !== filter.band) return false;
    if (filter.status === "done") return completed[level.id] !== undefined;
    if (filter.status === "todo") return completed[level.id] === undefined;
    return true;
  });
}

/**
 * Counts levels per band for the filter chips. The status filter applies, so
 * a chip never promises levels that the current status would hide.
 *
 * @param items - Numbered pack levels.
 * @param status - Current status filter.
 * @param completed - Completed levels keyed by id.
 * @returns Counts keyed by band, with `all` as the total.
 */
export function countByBand(
  items: readonly NumberedLevel[],
  status: StatusFilter,
  completed: CompletedMap,
): Record<Difficulty | "all", number> {
  const counts = { all: 0, starter: 0, easy: 0, medium: 0, hard: 0, expert: 0, challenge: 0 };
  for (const item of filterLevels(items, { band: "all", status }, completed)) {
    counts.all += 1;
    counts[item.level.difficulty] += 1;
  }
  return counts;
}

/** One page of results. */
export interface Page<T> {
  items: T[];
  /** The page actually shown, after clamping into range. */
  page: number;
  pageCount: number;
  total: number;
  /** One-based position of the first and last item shown (0 when empty). */
  from: number;
  to: number;
}

/**
 * Slices one page out of a list. An out-of-range page (for example from an
 * old link after the filter shrank the list) is clamped instead of showing nothing.
 *
 * @param items - The full filtered list.
 * @param page - Requested one-based page.
 * @param pageSize - Items per page.
 * @returns The page and its position in the list.
 */
export function paginate<T>(items: readonly T[], page: number, pageSize: number = PAGE_SIZE): Page<T> {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page)), pageCount);
  const start = (current - 1) * pageSize;
  const slice = items.slice(start, start + pageSize);
  return {
    items: slice,
    page: current,
    pageCount,
    total,
    from: total === 0 ? 0 : start + 1,
    to: start + slice.length,
  };
}

/** A page number to show, or a gap (`"gap"`) where numbers were skipped. */
export type PageSlot = number | "gap";

/**
 * Chooses which page buttons to show: the first and last page, the current
 * page with its neighbours, and a gap in between, such as `1 … 4 5 6 … 42`.
 * With hundreds of pages this keeps the bar short enough for a phone.
 *
 * @param page - Current page (1-based).
 * @param pageCount - Total pages.
 * @param compact - Phone layout: at most three page numbers (first, current, last, plus the
 *   neighbour at either end) with every other stretch collapsed into a gap, so the bar fits
 *   on one line even on a 320 px screen.
 * @returns Page numbers and gaps, in order.
 */
export function pageSlots(page: number, pageCount: number, compact = false): PageSlot[] {
  if (compact) {
    // Up to four pages fit as plain numbers; beyond that only the anchors are shown.
    if (pageCount <= 4) return Array.from({ length: pageCount }, (_, i) => i + 1);
    const wanted = new Set([1, page, pageCount]);
    // On the first or last page add its neighbour, so the bar offers a visible next step.
    if (page === 1) wanted.add(2);
    if (page === pageCount) wanted.add(pageCount - 1);
    const shown = [...wanted].sort((a, b) => a - b);
    const slots: PageSlot[] = [];
    shown.forEach((n, i) => {
      const previous = shown[i - 1];
      // Unlike the wide layout, a one-page gap stays a gap here: showing it would add a fourth button.
      if (previous !== undefined && n - previous > 1) slots.push("gap");
      slots.push(n);
    });
    return slots;
  }
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const wanted = new Set([1, pageCount, page - 1, page, page + 1]);
  // Near either end, show a longer run so the bar keeps a steady width.
  if (page <= 3) [2, 3, 4].forEach((n) => wanted.add(n));
  if (page >= pageCount - 2) [pageCount - 1, pageCount - 2, pageCount - 3].forEach((n) => wanted.add(n));
  const pages = [...wanted].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
  const slots: PageSlot[] = [];
  pages.forEach((n, i) => {
    const previous = pages[i - 1];
    // A gap of exactly one page is shown as that page: "…" would hide no more than the number would.
    if (previous !== undefined && n - previous === 2) slots.push(n - 1);
    else if (previous !== undefined && n - previous > 2) slots.push("gap");
    slots.push(n);
  });
  return slots;
}
