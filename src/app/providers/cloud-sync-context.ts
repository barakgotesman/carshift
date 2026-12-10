import { createContext } from "react";
import type { SyncChoice } from "../../services/cloud/save-summary";
import type { SyncStatus } from "../../services/cloud/sync-engine";

/** Cloud save state and actions shared by Settings, the home screen and the sign-in dialogs. */
export interface CloudSyncValue {
  /** Whether cloud save exists in this build at all (Firebase settings present). */
  available: boolean;
  /** Whether a player is signed in (or being signed in). */
  signedIn: boolean;
  /**
   * Who is signed in, for display only: the account id and the Google name and photo, when the account has them.
   * Kept in memory while signed in and never stored.
   */
  profile?: { uid?: string; name?: string; photoUrl?: string; memberSince?: string };
  /** Where syncing stands. */
  status: SyncStatus;
  /** Opens Google sign-in; on success the first sync starts by itself. */
  signIn: () => Promise<void>;
  /**
   * Signs out after uploading the last changes.
   *
   * @param keepLocal - Keep this computer's progress (true) or remove it from this computer (false).
   */
  signOut: (keepLocal: boolean) => Promise<void>;
  /** Syncs right now. */
  syncNow: () => Promise<void>;
  /** Answers the "which save do you want?" dialog. `cancel` also signs out. */
  resolveChoice: (choice: SyncChoice | "cancel") => Promise<void>;
  /**
   * A fresh sign-in token for the CarShift hint-link server, or `undefined` when nobody is
   * signed in or the token could not be fetched.
   */
  getIdToken: () => Promise<string | undefined>;
  /**
   * The latest batch of hints friends gave, for a short "a friend sent you a hint" notice.
   * `id` changes with every batch so the notice shows again.
   */
  friendHints?: { id: number; count: number };
  /** Deletes the cloud data and the sign-in account, after a fresh sign-in. */
  deleteAccount: () => Promise<void>;
}

export const CloudSyncContext = createContext<CloudSyncValue | null>(null);
