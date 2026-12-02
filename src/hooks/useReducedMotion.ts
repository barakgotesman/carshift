import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Subscribes to the browser's reduced-motion preference.
 *
 * @param onChange - Called when the preference changes.
 * @returns Unsubscribe function.
 */
function subscribe(onChange: () => void): () => void {
  if (typeof window.matchMedia !== "function") return () => undefined;
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * Reads the current reduced-motion preference.
 *
 * @returns `true` when the user asked the OS/browser for less motion.
 */
function getSnapshot(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(QUERY).matches;
}

/**
 * Tracks the user's reduced-motion preference. The in-app setting arrives
 * with the settings screen; until then the OS/browser preference decides.
 *
 * @returns `true` when animations should be skipped or simplified.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
