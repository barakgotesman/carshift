import { useContext } from "react";
import { CloudSyncContext, type CloudSyncValue } from "../app/providers/cloud-sync-context";

/**
 * Reads cloud save state and its actions.
 *
 * @returns The cloud save value.
 * @throws Error when used outside the cloud sync provider.
 */
export function useCloudSync(): CloudSyncValue {
  const ctx = useContext(CloudSyncContext);
  if (!ctx) throw new Error("useCloudSync must be used inside <CloudSyncProvider>");
  return ctx;
}
