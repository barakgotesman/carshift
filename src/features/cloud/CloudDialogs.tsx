import { useCloudSync } from "../../hooks/useCloudSync";
import { SyncChoiceDialog } from "./SyncChoiceDialog";

/**
 * Shows the dialogs that cloud save can open by itself, wherever the player is in the app.
 * Today that is the "which save do you want?" question after signing in; the sign-out and
 * delete dialogs are opened from the Settings panel.
 *
 * @returns The open dialog, or nothing.
 */
export function CloudDialogs() {
  const { status, resolveChoice } = useCloudSync();
  if (status.kind !== "needs-choice") return null;
  return <SyncChoiceDialog pending={status.pending} onChoose={(choice) => void resolveChoice(choice)} />;
}
