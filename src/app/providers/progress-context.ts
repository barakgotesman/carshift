import { createContext } from "react";
import type { StorageErrorKind } from "../../storage/errors";
import type { LevelProgress } from "../../storage/progress-repository";

/** Progress state shared by the home, level list and gameplay screens. */
export interface ProgressValue {
  /** False until the first read from storage has finished. */
  loaded: boolean;
  /** Completed levels keyed by level id. */
  progress: Readonly<Record<string, LevelProgress>>;
  /** Id of the most recently opened level. */
  lastPlayed: string | undefined;
  /** Set when saving failed, so the UI can warn that progress may be lost. */
  storageError: StorageErrorKind | null;
  /** Remembers which level the player opened. */
  markPlayed: (levelId: string) => void;
  /** Records a finished level (keeps the best move count, the fastest time and any gold medal). */
  recordCompletion: (levelId: string, moves: number, timeMs?: number, gold?: boolean) => void;
  /** Hides the storage warning. */
  dismissError: () => void;
}

export const ProgressContext = createContext<ProgressValue | null>(null);
