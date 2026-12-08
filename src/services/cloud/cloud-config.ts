/**
 * The Firebase web settings, read from `VITE_FIREBASE_*` environment variables at build time.
 * They only identify the project (they are not secrets); access is protected by sign-in and by
 * the Firestore rules. When any is missing, cloud save is simply unavailable.
 */
export interface CloudConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

/**
 * Reads the Firebase settings from an environment object.
 *
 * @param env - Build-time environment (`import.meta.env`, or a plain object in tests).
 * @returns The settings, or `undefined` when any required one is missing or empty.
 */
export function readCloudConfig(env: Record<string, unknown>): CloudConfig | undefined {
  const pick = (key: string): string | undefined => {
    const value = env[key];
    return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
  };
  const apiKey = pick("VITE_FIREBASE_API_KEY");
  const authDomain = pick("VITE_FIREBASE_AUTH_DOMAIN");
  const projectId = pick("VITE_FIREBASE_PROJECT_ID");
  const appId = pick("VITE_FIREBASE_APP_ID");
  return apiKey && authDomain && projectId && appId ? { apiKey, authDomain, projectId, appId } : undefined;
}
