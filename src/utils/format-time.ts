/**
 * Formats a duration for the timer and the completion dialog.
 *
 * @param ms - Duration in milliseconds (negative values are treated as 0).
 * @param tenths - Include tenths of a second ("1:05.3"); used for records,
 *   where two runs often differ by less than a second.
 * @returns "m:ss", or "m:ss.t" when `tenths` is set. Minutes are not capped,
 *   so a long session reads "75:02" rather than wrapping.
 */
export function formatTime(ms: number, tenths = false): string {
  const total = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(total / 60_000);
  const seconds = Math.floor((total % 60_000) / 1000);
  const base = `${minutes}:${String(seconds).padStart(2, "0")}`;
  return tenths ? `${base}.${Math.floor((total % 1000) / 100)}` : base;
}
