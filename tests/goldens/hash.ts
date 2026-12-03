/**
 * Small, stable hash of a level's JSON (FNV-1a, 32 bit). The goldens store it next to each level's
 * recorded answers, so a level that changed since the goldens were built is detected instead of
 * silently compared against stale answers.
 *
 * @param value - Any JSON-serialisable value (a level definition).
 * @returns An 8-digit hex string.
 */
export function hashJson(value: unknown): string {
  const text = JSON.stringify(value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    // 32-bit multiply by the FNV prime, kept unsigned.
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
