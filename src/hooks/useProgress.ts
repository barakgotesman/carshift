import { useContext } from "react";
import { ProgressContext, type ProgressValue } from "../app/providers/progress-context";

/**
 * Reads saved progress and the actions that change it.
 *
 * @returns The progress value.
 * @throws Error when used outside the progress provider.
 */
export function useProgress(): ProgressValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside <ProgressProvider>");
  return ctx;
}
