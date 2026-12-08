import type { CloudBackend } from "./cloud-backend";
import { readCloudConfig } from "./cloud-config";

/** Whether cloud save is configured in this build (all `VITE_FIREBASE_*` settings present). */
export const CLOUD_AVAILABLE = readCloudConfig(import.meta.env) !== undefined;

/**
 * Loads the cloud backend on first use. The Firebase implementation arrives in phase 3 of the
 * cloud save plan (docs/cloud-sync-plan.md); until then there is no backend, so cloud save is
 * reported as unavailable even when the settings are present.
 *
 * @returns The backend, or `undefined` when none exists yet.
 */
export async function loadCloudBackend(): Promise<CloudBackend | undefined> {
  return undefined;
}
