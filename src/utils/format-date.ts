/**
 * Formats a timestamp as a short day/month/year, like `17/12/26`, in the player's local time. This is
 * the project's date style (day first, two-digit year).
 *
 * @param iso - An ISO-8601 timestamp.
 * @returns The date, or an empty string when the timestamp is missing or not a date.
 */
export function formatShortDate(iso: string | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${two(date.getDate())}/${two(date.getMonth() + 1)}/${two(date.getFullYear() % 100)}`;
}
