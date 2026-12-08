import type { CloudBackend } from "./cloud-backend";
import { readCloudConfig } from "./cloud-config";

/** Whether cloud save is configured in this build (all `VITE_FIREBASE_*` settings present). */
export const CLOUD_AVAILABLE = readCloudConfig(import.meta.env) !== undefined;

/**
 * Loads the Firebase backend on first use. The import is dynamic, so Vite puts Firebase in its
 * own chunk that is only downloaded when a player signs in (or was already signed in).
 *
 * @returns The backend, or `undefined` when cloud save is not configured in this build.
 */
export async function loadCloudBackend(): Promise<CloudBackend | undefined> {
  const config = readCloudConfig(import.meta.env);
  if (!config) return undefined;
  const { createFirebaseBackend } = await import("./firebase-backend");
  const siteKey: unknown = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY;
  return createFirebaseBackend(config, {
    development: import.meta.env.DEV,
    ...(typeof siteKey === "string" && siteKey.trim() !== "" ? { appCheckSiteKey: siteKey.trim() } : {}),
  });
}
