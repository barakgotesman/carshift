import { useSyncExternalStore } from "react";
import { useSettings } from "./useSettings";

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Subscribes to the OS/browser reduced-motion preference.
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
 * Reads the OS/browser reduced-motion preference.
 *
 * @returns True when the user asked for less motion.
 */
function getSnapshot(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(QUERY).matches;
}

/**
 * Decides whether animations should be skipped. The in-app setting wins when
 * it is "reduced" or "full"; "system" follows the OS/browser preference.
 *
 * @returns True when animations should be skipped or simplified.
 */
export function useReducedMotion(): boolean {
  const { settings } = useSettings();
  const system = useSyncExternalStore(subscribe, getSnapshot, () => false);
  if (settings.motion === "reduced") return true;
  if (settings.motion === "full") return false;
  return system;
}
