/**
 * A tiny event bus for "local data changed". Repositories announce their writes here, and
 * the cloud-sync code listens, so no repository has to know that sync exists (and the game
 * works the same when cloud save is unavailable: nobody is listening).
 *
 * It is plain TypeScript with no React or browser dependencies.
 */

/** Which kind of saved data changed. */
export type ChangeArea = "progress" | "settings" | "hints" | "maps" | "achievements";

/** One local change. */
export interface LocalChange {
  area: ChangeArea;
  /** Set when a map was deleted, so a deletion record ("tombstone") can be kept for sync. */
  mapDeleted?: string;
}

type ChangeListener = (change: LocalChange) => void;

const changeListeners = new Set<ChangeListener>();
const remoteListeners = new Set<() => void>();

/** How many {@link withoutNotifications} calls are running right now. */
let mutedDepth = 0;

/**
 * Listens for local changes.
 *
 * @param listener - Called after every announced local write.
 * @returns A function that removes the listener.
 */
export function onLocalChange(listener: ChangeListener): () => void {
  changeListeners.add(listener);
  return () => {
    changeListeners.delete(listener);
  };
}

/**
 * Announces a local write. Does nothing while notifications are muted, so
 * data written by a sync is not mistaken for something the player just did.
 *
 * @param change - What changed.
 */
export function notifyLocalChange(change: LocalChange): void {
  if (mutedDepth > 0) return;
  for (const listener of [...changeListeners]) listener(change);
}

/**
 * Runs a function with change announcements muted. Used when a sync writes cloud data
 * into local storage: those writes must not trigger another upload.
 *
 * The mute covers everything announced while `run` is pending, including a real player
 * action in that short window. Such an action is still saved, but its upload waits for the
 * next sync trigger.
 *
 * @param run - Work to do while muted (may be async).
 * @returns Whatever `run` returns.
 */
export async function withoutNotifications<T>(run: () => Promise<T> | T): Promise<T> {
  mutedDepth += 1;
  try {
    return await run();
  } finally {
    mutedDepth -= 1;
  }
}

/**
 * Listens for "a sync replaced local data", so screens and providers can read storage again.
 *
 * @param listener - Called after cloud data has been written locally.
 * @returns A function that removes the listener.
 */
export function onRemoteApplied(listener: () => void): () => void {
  remoteListeners.add(listener);
  return () => {
    remoteListeners.delete(listener);
  };
}

/** Announces that cloud data was written into local storage. */
export function notifyRemoteApplied(): void {
  for (const listener of [...remoteListeners]) listener();
}
