import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { onRemoteApplied } from "../../storage/change-events";
import { toStorageError, type StorageErrorKind } from "../../storage/errors";
import {
  progressRepository,
  recordCompletion as combineCompletion,
  type LevelProgress,
} from "../../storage/progress-repository";
import { ProgressContext, type ProgressValue } from "./progress-context";

/**
 * Loads saved progress once and keeps it in sync with storage. Components
 * never touch storage: they call markPlayed / recordCompletion.
 *
 * @param props - Children to render inside the provider.
 * @returns The provider element.
 */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [progress, setProgress] = useState<Record<string, LevelProgress>>({});
  const [lastPlayed, setLastPlayed] = useState<string | undefined>();
  const [storageError, setStorageError] = useState<StorageErrorKind | null>(null);

  useEffect(() => {
    let cancelled = false;
    /** Reads progress from storage; runs at start-up and again after a cloud sync replaces it. */
    const load = () =>
      Promise.all([progressRepository.getAllProgress(), progressRepository.getLastPlayed()])
        .then(([all, last]) => {
          if (cancelled) return;
          setProgress(Object.fromEntries(all.map((entry) => [entry.levelId, entry])));
          setLastPlayed(last);
        })
        .catch((error: unknown) => {
          if (!cancelled) setStorageError(toStorageError(error).kind);
        })
        .finally(() => {
          if (!cancelled) setLoaded(true);
        });
    void load();
    const stopListening = onRemoteApplied(() => void load());
    return () => {
      cancelled = true;
      stopListening();
    };
  }, []);

  const markPlayed = useCallback((levelId: string) => {
    setLastPlayed(levelId);
    progressRepository.setLastPlayed(levelId).catch((error: unknown) => {
      setStorageError(toStorageError(error).kind);
    });
  }, []);

  const recordCompletion = useCallback((levelId: string, moves: number, timeMs?: number, gold = false) => {
    setProgress((current) => {
      const next = combineCompletion(current[levelId], levelId, moves, new Date(), timeMs, gold);
      progressRepository.saveProgress(next).catch((error: unknown) => {
        setStorageError(toStorageError(error).kind);
      });
      return { ...current, [levelId]: next };
    });
  }, []);

  const dismissError = useCallback(() => setStorageError(null), []);

  const value = useMemo<ProgressValue>(
    () => ({ loaded, progress, lastPlayed, storageError, markPlayed, recordCompletion, dismissError }),
    [loaded, progress, lastPlayed, storageError, markPlayed, recordCompletion, dismissError],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}
