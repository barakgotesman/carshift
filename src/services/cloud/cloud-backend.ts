import type { CloudStore } from "./cloud-store";

/**
 * The signed-in player, as far as the app is concerned: the account id, and the name and photo
 * Google provides so the player can see which account is active. The name and photo are only
 * shown to the player on their own device; they are never stored by CarShift and never written
 * to the database. The email is deliberately not part of this type.
 */
export interface CloudUser {
  uid: string;
  /** The Google account's display name, if it has one. */
  displayName?: string;
  /** Address of the Google profile photo, if the account has one. */
  photoURL?: string;
  /**
   * When the account was first created (ISO 8601), so the personal area can say "member since".
   * Like the name and photo it is read at runtime and never stored by CarShift.
   */
  memberSince?: string;
}

/** Sign-in and account actions. Implemented by Firebase Authentication in phase 3. */
export interface CloudAuth {
  /**
   * Listens for sign-in and sign-out, including a session restored when the app starts.
   *
   * @param listener - Called with the account, or `null` when nobody is signed in.
   * @returns A function that removes the listener.
   */
  onAuthChange(listener: (user: CloudUser | null) => void): () => void;
  /**
   * Opens Google sign-in.
   *
   * @throws CloudError with code `sign-in-cancelled` when the window is closed or blocked.
   */
  signInWithGoogle(): Promise<void>;
  /**
   * Gets a fresh sign-in token that proves the account to the CarShift hint-link server.
   *
   * @returns The token (short-lived; ask again for each request).
   * @throws CloudError when nobody is signed in or the token cannot be fetched.
   */
  getIdToken(): Promise<string>;
  /** Signs out of the account (this device's data is not touched here). */
  signOut(): Promise<void>;
  /**
   * Asks the player to sign in with Google again. Deleting an account needs a recent sign-in.
   *
   * @throws CloudError with code `sign-in-cancelled` when the player backs out.
   */
  reauthenticate(): Promise<void>;
  /** Deletes the sign-in account itself (the stored data is deleted separately through the store). */
  deleteAccount(): Promise<void>;
}

/** Everything the app needs from the cloud. Loaded lazily so players who never sign in download none of it. */
export interface CloudBackend {
  auth: CloudAuth;
  /**
   * Opens the cloud store of one account.
   *
   * @param uid - The signed-in account.
   * @returns A store that only touches that account's data.
   */
  createStore(uid: string): CloudStore;
}

/** Loads the backend on first use. Resolves to `undefined` when cloud save is not available in this build. */
export type CloudBackendLoader = () => Promise<CloudBackend | undefined>;
