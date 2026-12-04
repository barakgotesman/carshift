import { useSyncExternalStore } from "react";

/**
 * Tells whether a CSS media query currently matches, and re-renders when that changes.
 * Where `matchMedia` does not exist (older browsers, jsdom in tests) the query counts as
 * not matching, so the default (desktop) rendering is used.
 *
 * @param query - A media query such as `(max-width: 639px)`.
 * @returns True while the query matches.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches,
    // No window on the server: render the default layout.
    () => false,
  );
}
