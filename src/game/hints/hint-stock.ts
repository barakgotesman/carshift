/**
 * Hint allowance: a player holds at most {@link MAX_HINTS} hints, and one new hint is
 * recharged every {@link HINT_RECHARGE_MS} while below the maximum.
 *
 * Pure functions only (no storage, no timers, no React): the caller passes the current
 * time, so every rule here is deterministic and unit-testable.
 */

/** Most hints a player can hold at once. */
export const MAX_HINTS = 7;

/** Most hints a player can receive from friends within any rolling {@link FRIEND_HINT_WINDOW_MS}. */
export const MAX_FRIEND_HINTS_PER_WINDOW = 3;

/** Length of the rolling window for friend hints (24 hours, not a calendar day). */
export const FRIEND_HINT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Milliseconds it takes to recharge one hint (2 hours). */
export const HINT_RECHARGE_MS = 2 * 60 * 60 * 1000;

/**
 * The saved allowance.
 *
 * The stock is stored as "count at a moment" rather than as a running timer, so it keeps
 * recharging while the app is closed: the next read works out how many hints were earned.
 */
export interface HintStock {
  /** Hints available as of `anchorMs`, from 0 to {@link MAX_HINTS}. */
  count: number;
  /**
   * Epoch milliseconds when the current recharge cycle began. Each full
   * {@link HINT_RECHARGE_MS} after it earns one hint. Meaningless while the stock is full.
   */
  anchorMs: number;
}

/** A full allowance, which is what a new player starts with. */
export const FULL_HINT_STOCK: HintStock = { count: MAX_HINTS, anchorMs: 0 };

/**
 * Brings a saved stock up to date by crediting every hint recharged since its anchor.
 *
 * @param stock - The saved stock.
 * @param now - Current time in epoch milliseconds.
 * @returns The stock as it stands at `now`.
 */
export function refreshStock(stock: HintStock, now: number): HintStock {
  if (stock.count >= MAX_HINTS) return { count: MAX_HINTS, anchorMs: now };
  // If the device clock moved backwards the anchor would lie in the future and block all
  // recharging until that time; pulling it back to "now" keeps the player from being stuck.
  const anchorMs = Math.min(stock.anchorMs, now);
  const earned = Math.floor((now - anchorMs) / HINT_RECHARGE_MS);
  if (earned <= 0) return { count: stock.count, anchorMs };
  const count = Math.min(MAX_HINTS, stock.count + earned);
  // Advance the anchor by whole cycles only, so the partly elapsed cycle is not lost.
  return count >= MAX_HINTS ? { count, anchorMs: now } : { count, anchorMs: anchorMs + earned * HINT_RECHARGE_MS };
}

/**
 * Spends one hint.
 *
 * @param stock - The saved stock.
 * @param now - Current time in epoch milliseconds.
 * @returns The stock after spending, or `undefined` when no hint is available.
 */
export function spendHint(stock: HintStock, now: number): HintStock | undefined {
  const fresh = refreshStock(stock, now);
  if (fresh.count <= 0) return undefined;
  // Spending from a full stock starts the recharge clock now; otherwise the cycle that is
  // already running carries on, so using a hint never delays the next one.
  return { count: fresh.count - 1, anchorMs: fresh.count >= MAX_HINTS ? now : fresh.anchorMs };
}

/**
 * Adds hints given by friends, never going above {@link MAX_HINTS}.
 *
 * @param stock - The saved stock.
 * @param amount - How many hints to add (zero or negative changes nothing).
 * @param now - Current time in epoch milliseconds.
 * @returns The stock after the gift; hints over the maximum are lost.
 */
export function addHints(stock: HintStock, amount: number, now: number): HintStock {
  const fresh = refreshStock(stock, now);
  if (amount <= 0) return fresh;
  const count = Math.min(MAX_HINTS, fresh.count + Math.floor(amount));
  // Reaching the maximum ends the recharge cycle; otherwise the running cycle carries on,
  // so a gift never delays the next recharged hint.
  return { count, anchorMs: count >= MAX_HINTS ? now : fresh.anchorMs };
}

/**
 * Time until the next hint is recharged.
 *
 * @param stock - The saved stock.
 * @param now - Current time in epoch milliseconds.
 * @returns Milliseconds to wait, or `undefined` when the stock is already full.
 */
export function msUntilNextHint(stock: HintStock, now: number): number | undefined {
  const fresh = refreshStock(stock, now);
  if (fresh.count >= MAX_HINTS) return undefined;
  return Math.max(0, HINT_RECHARGE_MS - (now - fresh.anchorMs));
}

/**
 * Formats a countdown as `H:MM:SS`, rounding up so it never shows 0:00:00 before the hint
 * is actually ready.
 *
 * @param ms - Milliseconds remaining.
 * @returns For example `1:59:30`.
 */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
