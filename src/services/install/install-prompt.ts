/**
 * Catches the browser's "this site can be installed" signal so a button can use it later.
 *
 * Chrome and other Chromium browsers fire `beforeinstallprompt` once, when the page qualifies,
 * and only let the page show the install dialog if it kept that event. The event can fire before
 * the home screen is on screen, so it is caught here at start-up and kept in a small store that
 * React reads with `useSyncExternalStore`. iPhones and Safari never fire it (installing there is
 * "Share, Add to Home Screen"), which is why the button has a how-to dialog as well.
 */

/** The non-standard event Chromium fires. It is not in TypeScript's DOM types. */
export interface BeforeInstallPromptEvent extends Event {
  /** Shows the browser's install dialog. Can only be used once. */
  prompt(): Promise<void>;
  /** Resolves with the player's answer to the dialog. */
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** What the rest of the app can see. */
export interface InstallSnapshot {
  /** True when the browser has offered a native install dialog that has not been used yet. */
  canPrompt: boolean;
  /** True once the app was installed (from this page or elsewhere). */
  installed: boolean;
}

let deferred: BeforeInstallPromptEvent | undefined;
let installed = false;
let snapshot: InstallSnapshot = { canPrompt: false, installed: false };
const listeners = new Set<() => void>();

/** Rebuilds the snapshot and tells listeners. A new object each time, as `useSyncExternalStore` needs. */
function publish(): void {
  snapshot = { canPrompt: deferred !== undefined, installed };
  for (const listener of [...listeners]) listener();
}

/**
 * Starts listening for the install signals. Call once at start-up.
 *
 * @param win - The window to listen on (injectable for tests).
 * @returns A function that stops listening and forgets what was caught.
 */
export function startInstallPromptListener(win: Window = window): () => void {
  const onBefore = (event: Event) => {
    // Without this Chrome shows its own small install bar; the page offers its own button instead.
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    publish();
  };
  const onInstalled = () => {
    deferred = undefined;
    installed = true;
    publish();
  };
  win.addEventListener("beforeinstallprompt", onBefore);
  win.addEventListener("appinstalled", onInstalled);
  return () => {
    win.removeEventListener("beforeinstallprompt", onBefore);
    win.removeEventListener("appinstalled", onInstalled);
    deferred = undefined;
    installed = false;
    publish();
  };
}

/**
 * Subscribes to changes (for `useSyncExternalStore`).
 *
 * @param listener - Called after every change.
 * @returns A function that unsubscribes.
 */
export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** @returns The current snapshot (the same object until something changes). */
export function getInstallSnapshot(): InstallSnapshot {
  return snapshot;
}

/**
 * Shows the browser's install dialog, if it offered one.
 *
 * @returns `accepted` or `dismissed` with the player's answer, or `unavailable` when the browser
 *   has not offered a dialog (the caller should show the how-to steps instead).
 */
export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  const event = deferred;
  if (!event) return "unavailable";
  // The event is single-use: after prompt() it cannot be used again, whatever the answer.
  deferred = undefined;
  publish();
  try {
    await event.prompt();
    const { outcome } = await event.userChoice;
    return outcome;
  } catch {
    return "unavailable";
  }
}
