import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import {
  deleteUser,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "firebase/auth";
import { initializeFirestore } from "firebase/firestore/lite";
import type { CloudAuth, CloudBackend } from "./cloud-backend";
import type { CloudConfig } from "./cloud-config";
import { CloudError } from "./cloud-store";
import { toCloudError } from "./firebase-errors";
import { createFirestoreStore } from "./firestore-store";

/** Extra settings that are not part of the Firebase project identity. */
export interface FirebaseBackendOptions {
  /** reCAPTCHA Enterprise site key for App Check. Without it App Check is not started. */
  appCheckSiteKey?: string;
  /** True in development, where App Check uses a debug token instead of reCAPTCHA. */
  development?: boolean;
}

/** Error codes that mean "popups do not work here, try a full-page redirect instead". */
const POPUP_UNSUPPORTED = new Set(["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"]);

/**
 * Turns Firebase's account creation time into ISO 8601.
 *
 * @param creationTime - The value Firebase provides (an HTTP date string), if any.
 * @returns The ISO string, or `undefined` when missing or unreadable.
 */
function memberSinceIso(creationTime: string | undefined): string | undefined {
  const ms = creationTime ? Date.parse(creationTime) : Number.NaN;
  return Number.isFinite(ms) ? new Date(ms).toISOString() : undefined;
}

/**
 * Whether sign-in must use a full-page redirect instead of a popup.
 *
 * Safari on iPhone and iPad (and every iOS browser, which all use WebKit) partitions storage
 * between sites, so a popup can finish the Google login and close without the result ever
 * reaching the game page: the player sees nothing happen. Installed home-screen apps cannot
 * open popups at all. iPadOS reports itself as a Mac, so a touch screen on "MacIntel" counts too.
 *
 * @returns True on iOS/iPadOS browsers and iOS standalone web apps.
 */
function mustUseRedirect(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  const iPhoneOrPod = /iPhone|iPod|iPad/.test(nav.userAgent);
  const iPadOs = nav.platform === "MacIntel" && nav.maxTouchPoints > 1;
  return iPhoneOrPod || iPadOs;
}

/**
 * Creates the real cloud backend: Firebase Authentication (Google) and Firestore Lite. This
 * file is only ever loaded through a dynamic `import()`, so players who never sign in do not
 * download any of the Firebase code.
 *
 * Only the account id, display name and photo leave this module as "who is signed in", and the
 * name and photo are only shown to the player themselves (never stored, never sent to the
 * database). The email is never read by the app.
 *
 * @param config - The Firebase project settings.
 * @param options - App Check settings.
 * @returns The backend.
 */
export function createFirebaseBackend(config: CloudConfig, options: FirebaseBackendOptions = {}): CloudBackend {
  if (options.development) {
    // Must be set before App Check starts; the first run prints a token to register in the console.
    (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  const app = initializeApp(config);
  if (options.appCheckSiteKey) {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(options.appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }
  const firebaseAuth = getAuth(app);
  // Firestore rejects `undefined` field values; this drops them instead of failing a whole sync.
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });

  // Finishes a sign-in that went through a page redirect. The new account then arrives
  // through onAuthStateChanged like any other sign-in, so the result itself is not needed.
  void getRedirectResult(firebaseAuth).catch(() => undefined);

  /**
   * Gets the signed-in user for an action that needs one.
   *
   * @returns The current Firebase user.
   * @throws CloudError when nobody is signed in.
   */
  const requireUser = () => {
    const user = firebaseAuth.currentUser;
    if (!user) throw new CloudError("permission", "Nobody is signed in.");
    return user;
  };

  const auth: CloudAuth = {
    onAuthChange: (listener) =>
      onAuthStateChanged(firebaseAuth, (user) =>
        listener(
          user
            ? {
                uid: user.uid,
                // Only what the Settings panel shows; the email is never passed on.
                ...(user.displayName ? { displayName: user.displayName } : {}),
                ...(user.photoURL ? { photoURL: user.photoURL } : {}),
                // Firebase reports the creation time as an HTTP date string; keep it as ISO.
                ...(memberSinceIso(user.metadata.creationTime) ? { memberSince: memberSinceIso(user.metadata.creationTime) } : {}),
              }
            : null,
        ),
      ),

    async signInWithGoogle() {
      // Default Google scopes only (basic profile and email); the app never asks for more.
      const provider = new GoogleAuthProvider();
      try {
        if (mustUseRedirect()) {
          await signInWithRedirect(firebaseAuth, provider);
          return;
        }
        await signInWithPopup(firebaseAuth, provider);
      } catch (error) {
        const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "";
        if (POPUP_UNSUPPORTED.has(code)) {
          // Popups are blocked or unsupported: leave the page for Google and come back signed in.
          try {
            await signInWithRedirect(firebaseAuth, provider);
            return;
          } catch (redirectError) {
            throw toCloudError(redirectError);
          }
        }
        throw toCloudError(error);
      }
    },

    async signOut() {
      try {
        await signOut(firebaseAuth);
      } catch (error) {
        throw toCloudError(error);
      }
    },

    async getIdToken() {
      try {
        return await requireUser().getIdToken();
      } catch (error) {
        throw toCloudError(error);
      }
    },

    async reauthenticate() {
      try {
        await reauthenticateWithPopup(requireUser(), new GoogleAuthProvider());
      } catch (error) {
        throw toCloudError(error);
      }
    },

    async deleteAccount() {
      try {
        await deleteUser(requireUser());
      } catch (error) {
        throw toCloudError(error);
      }
    },
  };

  return { auth, createStore: (uid) => createFirestoreStore(db, uid) };
}
