import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LEVEL_OPTIMALS } from "../../data/level-optimals";
import { BUILT_IN_LEVELS } from "../../data/level-packs";
import { evaluateAchievements, type AchievementContext as EvaluationContext, type AchievementEvent } from "../../game/achievements";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useProgress } from "../../hooks/useProgress";
import { useSettings } from "../../hooks/useSettings";
import { achievementRepository } from "../../storage/achievement-repository";
import { onLocalChange, onRemoteApplied } from "../../storage/change-events";
import { levelRepository } from "../../storage/level-repository";
import { AchievementContext, type AchievementNotice, type AchievementValue } from "./achievement-context";

/** Bundled levels with their band, built once (the pure evaluator takes plain data). */
const LEVELS = BUILT_IN_LEVELS.map((level) => ({ id: level.id, difficulty: level.difficulty }));

/** Counts saved maps by where they came from. */
async function countMaps(): Promise<{ created: number; imported: number }> {
  const counts = { created: 0, imported: 0 };
  try {
    for (const record of await levelRepository.listRecords()) counts[record.source] += 1;
  } catch {
    // Blocked storage: no maps to count; the map badges simply wait.
  }
  return counts;
}

/**
 * Keeps the achievements up to date. It checks them whenever progress, saved maps or sign-in
 * change (so players who already had progress earn the matching badges straight away), and
 * whenever the game reports an event such as a finished run. Unlocks are saved and announced as a
 * toast. Components never touch storage: they call `report`.
 *
 * Must sit inside the progress, cloud-sync and settings providers.
 *
 * @param props - Children to render inside the provider.
 * @returns The provider element.
 */
export function AchievementProvider({ children }: { children: ReactNode }) {
  const { loaded, progress } = useProgress();
  const { signedIn, friendHints } = useCloudSync();
  const { settings } = useSettings();
  const [data, setData] = useState(() => achievementRepository.load());
  const [maps, setMaps] = useState({ created: 0, imported: 0 });
  const [mapsLoaded, setMapsLoaded] = useState(false);
  const [notice, setNotice] = useState<AchievementNotice | undefined>();

  // The evaluator runs from callbacks and events, so it reads the latest values through refs
  // (refreshed in effects, before the effects below that evaluate).
  const dataRef = useRef(data);
  const progressRef = useRef(progress);
  const mapsRef = useRef(maps);
  const signedInRef = useRef(signedIn);
  const noticeId = useRef(0);
  useEffect(() => {
    progressRef.current = progress;
    mapsRef.current = maps;
    signedInRef.current = signedIn;
  }, [progress, maps, signedIn]);

  /**
   * Checks for new unlocks, saves them and (optionally) announces them.
   *
   * @param event - What happened, if this check was caused by something.
   * @param toast - Show a notice for what unlocked.
   * @returns Ids unlocked by this check.
   */
  const commit = useCallback((event?: AchievementEvent, toast = true): string[] => {
    const ctx: EvaluationContext = {
      levels: LEVELS,
      optimals: LEVEL_OPTIMALS,
      progress: progressRef.current,
      maps: mapsRef.current,
      signedIn: signedInRef.current,
      ...(event ? { event } : {}),
    };
    const result = evaluateAchievements(dataRef.current, ctx);
    const countersChanged = JSON.stringify(result.data.counters) !== JSON.stringify(dataRef.current.counters);
    if (result.unlocked.length === 0 && !countersChanged) return [];
    dataRef.current = result.data;
    setData(result.data);
    try {
      achievementRepository.save(result.data);
    } catch {
      // Storage full or blocked: the badge still shows this session and is earned again next time.
    }
    if (toast && result.unlocked.length > 0) {
      noticeId.current += 1;
      // Many at once with no event behind them means past play was counted; say it once.
      setNotice({ id: noticeId.current, ids: result.unlocked, retroactive: !event && result.unlocked.length > 3 });
    }
    return result.unlocked;
  }, []);

  // Saved maps: counted at start-up and after every change to the library.
  useEffect(() => {
    let cancelled = false;
    const refresh = () =>
      void countMaps().then((counts) => {
        if (cancelled) return;
        setMaps(counts);
        setMapsLoaded(true);
      });
    refresh();
    const stopChanges = onLocalChange((change) => {
      if (change.area === "maps") refresh();
    });
    // A sync can replace the maps and the achievements, so read both again.
    const stopRemote = onRemoteApplied(() => {
      refresh();
      dataRef.current = achievementRepository.load();
      setData(dataRef.current);
    });
    return () => {
      cancelled = true;
      stopChanges();
      stopRemote();
    };
  }, []);

  // The state-based check: runs once everything has loaded, then after each change.
  useEffect(() => {
    if (loaded && mapsLoaded) commit();
  }, [loaded, mapsLoaded, progress, maps, signedIn, data.unlocked, commit]);

  // A friend gave hints: remember how many (for "A Little Help") and check.
  const lastFriendBatch = useRef(0);
  useEffect(() => {
    if (!friendHints || friendHints.id === lastFriendBatch.current) return;
    lastFriendBatch.current = friendHints.id;
    commit({ type: "friend-hints", count: friendHints.count });
  }, [friendHints, commit]);

  // Switching the language counts once; the first value after loading is the starting point.
  const lastLanguage = useRef(settings.language);
  useEffect(() => {
    if (lastLanguage.current === settings.language) return;
    lastLanguage.current = settings.language;
    commit({ type: "language-changed" });
  }, [settings.language, commit]);

  const report = useCallback(
    (event: AchievementEvent, options?: { toast?: boolean }) => commit(event, options?.toast ?? true),
    [commit],
  );
  const dismissNotice = useCallback(() => setNotice(undefined), []);

  const value = useMemo<AchievementValue>(
    () => ({ data, maps, report, dismissNotice, ...(notice ? { notice } : {}) }),
    [data, maps, notice, report, dismissNotice],
  );
  return <AchievementContext.Provider value={value}>{children}</AchievementContext.Provider>;
}
