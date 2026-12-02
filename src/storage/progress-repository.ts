import { z } from "zod";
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
}

/** Storage contract for progress (replaceable later). */
export interface ProgressRepository {
  getProgress(levelId: string): Promise<LevelProgress | undefined>;
  saveProgress(progress: LevelProgress): Promise<void>;
  getAllProgress(): Promise<LevelProgress[]>;
  /** Id of the level the player opened most recently. */
  getLastPlayed(): Promise<string | undefined>;
  setLastPlayed(levelId: string): Promise<void>;
}

const levelEntrySchema = z.object({
  bestMoves: z.number().int().min(0).max(100_000),
  completedAt: z.string().max(40),
  completions: z.number().int().min(1).max(1_000_000),
});

const fileSchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  levels: z.record(z.string().max(80), levelEntrySchema),
  lastPlayed: z.string().max(80).optional(),
});

type ProgressFile = z.infer<typeof fileSchema>;

const EMPTY: ProgressFile = { schemaVersion: CURRENT_VERSION, levels: {} };

/**
 * Combines an earlier record with a new completion: keeps the first
 * completion time and the best (lowest) move count.
 *
 * @param existing - Previous progress for the level, if any.
 * @param levelId - Level that was just completed.
 * @param moves - Moves used this time.
 * @param now - Completion time (injectable for tests).
 * @returns The updated progress; the input is not mutated.
 */
export function recordCompletion(
  existing: LevelProgress | undefined,
  levelId: string,
  moves: number,
  now: Date = new Date(),
): LevelProgress {
  if (!existing) {
    return { levelId, bestMoves: moves, completedAt: now.toISOString(), completions: 1 };
  }
  return {
    ...existing,
    bestMoves: Math.min(existing.bestMoves, moves),
    completions: existing.completions + 1,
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
  },

  async getAllProgress() {
    return Object.entries(readFile().levels).map(([levelId, entry]) => ({ levelId, ...entry }));
  },

  async getLastPlayed() {
    return readFile().lastPlayed;
  },

  async setLastPlayed(levelId) {
    writeFile({ ...readFile(), lastPlayed: levelId });
  },
};
