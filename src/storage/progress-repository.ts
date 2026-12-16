import { z } from "zod";
import { notifyLocalChange } from "./change-events";
import { StorageError, toStorageError } from "./errors";
import { runMigrations } from "./migrations";

/**
 * Progress is small and read on every screen, so it lives in localStorage
 * (see CLAUDE.md storage strategy). The API is async so it can move to
 * IndexedDB later without touching callers.
 */
const STORAGE_KEY = "carshift.progress";
const CURRENT_VERSION = 1;

/** What we remember about one completed level. */
export interface LevelProgress {
  levelId: string;
  /** Fewest moves the player has ever used to finish it. */
  bestMoves: number;
  /** ISO-8601 time of the first completion. */
  completedAt: string;
  /** How many times it has been completed. */
  completions: number;
  /**
   * Fastest finishing time in milliseconds. Optional: progress saved before the
   * timer existed has none, and a missing value never invalidates the record.
   */
  bestTimeMs?: number;
  /**
   * Set once the level was cleared with the exact shortest solution and no hint, undo or restart
   * (the gold medal). Optional: older progress has none, and once set it is never taken back.
   */
  gold?: true;
}

/** Storage contract for progress (replaceable later). */
export interface ProgressRepository {
  getProgress(levelId: string): Promise<LevelProgress | undefined>;
  saveProgress(progress: LevelProgress): Promise<void>;
  getAllProgress(): Promise<LevelProgress[]>;
  /** Id of the level the player opened most recently. */
  getLastPlayed(): Promise<string | undefined>;
  setLastPlayed(levelId: string): Promise<void>;
  /**
   * Replaces every record at once (used when cloud data is applied). Does not announce a
   * local change; the caller decides whether this write should count as one.
   */
  replaceAll(levels: Record<string, Omit<LevelProgress, "levelId">>, lastPlayed?: string): Promise<void>;
}

const levelEntrySchema = z.object({
  bestMoves: z.number().int().min(0).max(100_000),
  completedAt: z.string().max(40),
  completions: z.number().int().min(1).max(1_000_000),
  // Capped at 24 hours: anything larger is corrupt data, not a real run.
  bestTimeMs: z.number().int().min(0).max(86_400_000).optional(),
  gold: z.literal(true).optional(),
});

const fileSchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  levels: z.record(z.string().max(80), levelEntrySchema),
  lastPlayed: z.string().max(80).optional(),
});

type ProgressFile = z.infer<typeof fileSchema>;

const EMPTY: ProgressFile = { schemaVersion: CURRENT_VERSION, levels: {} };

/** How one finished run compares with the player's earlier best. */
export interface RunComparison {
  /** True for the first clear or when this run used fewer moves than ever before. */
  newMovesRecord: boolean;
  /** True for the first timed clear or when this run was faster than ever before. */
  newTimeRecord: boolean;
}

/**
 * Compares a finished run with the saved record, so the completion dialog can
 * say "New record!" without duplicating the rules used when saving.
 *
 * @param existing - Progress before this run, if any.
 * @param moves - Moves used this run.
 * @param timeMs - Time this run took, in milliseconds.
 * @returns Which records this run set. Ties are not records.
 */
export function compareRun(
  existing: LevelProgress | undefined,
  moves: number,
  timeMs: number | undefined,
): RunComparison {
  return {
    newMovesRecord: !existing || moves < existing.bestMoves,
    newTimeRecord:
      timeMs !== undefined && (existing?.bestTimeMs === undefined || timeMs < existing.bestTimeMs),
  };
}

/**
 * Combines an earlier record with a new completion: keeps the first
 * completion time, the best (lowest) move count and the best (fastest) time.
 *
 * @param existing - Previous progress for the level, if any.
 * @param levelId - Level that was just completed.
 * @param moves - Moves used this time.
 * @param now - Completion time (injectable for tests).
 * @param timeMs - How long this run took in milliseconds, when it was timed.
 * @param gold - True when this run earned the gold medal; an earlier medal is always kept.
 * @returns The updated progress; the input is not mutated.
 */
export function recordCompletion(
  existing: LevelProgress | undefined,
  levelId: string,
  moves: number,
  now: Date = new Date(),
  timeMs?: number,
  gold = false,
): LevelProgress {
  // Round so stored times are whole milliseconds, as the schema requires.
  const time = timeMs === undefined ? undefined : Math.max(0, Math.round(timeMs));
  if (!existing) {
    return {
      levelId,
      bestMoves: moves,
      completedAt: now.toISOString(),
      completions: 1,
      ...(time !== undefined ? { bestTimeMs: time } : {}),
      ...(gold ? { gold: true as const } : {}),
    };
  }
  const bestTime =
    time === undefined ? existing.bestTimeMs : Math.min(existing.bestTimeMs ?? time, time);
  return {
    ...existing,
    bestMoves: Math.min(existing.bestMoves, moves),
    completions: existing.completions + 1,
    ...(bestTime !== undefined ? { bestTimeMs: bestTime } : {}),
    // A medal is never taken back, whatever the later runs were like.
    ...(gold || existing.gold ? { gold: true as const } : {}),
  };
}

/**
 * Reads and validates the progress file, falling back to an empty one when
 * storage is blocked or the data is corrupt, so a bad value never breaks play.
 *
 * @returns A valid progress file.
 */
function readFile(): ProgressFile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = fileSchema.safeParse(runMigrations(JSON.parse(raw), CURRENT_VERSION, {}));
    return parsed.success ? parsed.data : EMPTY;
  } catch {
    return EMPTY;
  }
}

/**
 * Writes the progress file.
 *
 * @param file - Data to persist.
 * @throws StorageError when storage is unavailable or full.
 */
function writeFile(file: ProgressFile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(file));
  } catch (error) {
    const converted = toStorageError(error);
    throw converted instanceof StorageError ? converted : new StorageError("unknown", "Write failed.");
  }
}

/** localStorage-backed progress repository. */
export const progressRepository: ProgressRepository = {
  async getProgress(levelId) {
    const entry = readFile().levels[levelId];
    return entry ? { levelId, ...entry } : undefined;
  },

  async saveProgress(progress) {
    const file = readFile();
    const { levelId, ...entry } = progress;
    writeFile({ ...file, levels: { ...file.levels, [levelId]: entry } });
    notifyLocalChange({ area: "progress" });
  },

  async getAllProgress() {
    return Object.entries(readFile().levels).map(([levelId, entry]) => ({ levelId, ...entry }));
  },

  async getLastPlayed() {
    return readFile().lastPlayed;
  },

  async setLastPlayed(levelId) {
    writeFile({ ...readFile(), lastPlayed: levelId });
    notifyLocalChange({ area: "progress" });
  },

  async replaceAll(levels, lastPlayed) {
    writeFile({ schemaVersion: CURRENT_VERSION, levels, ...(lastPlayed ? { lastPlayed } : {}) });
  },
};
