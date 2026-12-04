import { useCallback, useEffect, useState } from "react";

/** Safari (iPad) still ships the prefixed Fullscreen API, so both spellings are read. */
type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type FullscreenTarget = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

/** What {@link useFullscreen} returns. */
export interface FullscreenControl {
  /** False where the browser has no Fullscreen API (iPhone Safari): the button should be hidden. */
  supported: boolean;
  /** Whether the page is currently fullscreen. */
  active: boolean;
  /** Enters fullscreen, or leaves it if already there. Never throws. */
  toggle(): void;
}

/**
 * Reads whether the page can go fullscreen and whether it is now, and offers a toggle.
 * The state follows the browser's own `fullscreenchange` event, so leaving with the Escape
 * key (which the page cannot intercept) keeps the button in sync.
 *
 * @returns Support flag, current state and a toggle function.
 */
export function useFullscreen(): FullscreenControl {
  const doc = typeof document === "undefined" ? undefined : (document as FullscreenDocument);
  const supported = Boolean(doc && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled));
  const [active, setActive] = useState(() => Boolean(doc?.fullscreenElement ?? doc?.webkitFullscreenElement));

  useEffect(() => {
    if (!doc) return;
    /** Re-reads the browser's state after it enters or leaves fullscreen. */
    const sync = () => setActive(Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement));
    doc.addEventListener("fullscreenchange", sync);
    doc.addEventListener("webkitfullscreenchange", sync);
    return () => {
      doc.removeEventListener("fullscreenchange", sync);
      doc.removeEventListener("webkitfullscreenchange", sync);
    };
  }, [doc]);

  const toggle = useCallback(() => {
    if (!doc) return;
    const target = doc.documentElement as FullscreenTarget;
    // Requests can be refused (no user gesture, blocked by policy): that must never break the game.
    const run = async () => {
      try {
        if (doc.fullscreenElement ?? doc.webkitFullscreenElement) {
          await (doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
        } else {
          await (target.requestFullscreen?.() ?? target.webkitRequestFullscreen?.());
        }
      } catch {
        // Refused: stay as we are.
      }
    };
    void run();
  }, [doc]);

  return { supported, active, toggle };
}
