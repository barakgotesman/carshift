import { z } from "zod";
import { validateLevel, type LevelDefinition } from "../../game/engine";
import type { LevelRepository } from "../../storage/level-repository";

/** Largest backup file we will read (imported files are untrusted). */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const BACKUP_KIND = "carshift-backup";

const envelopeSchema = z.object({
  schemaVersion: z.literal(1),
  kind: z.literal(BACKUP_KIND),
  exportedAt: z.string().max(40).optional(),
  levels: z.array(z.unknown()).max(1000),
});

/** What happened when restoring a backup. */
export interface RestoreSummary {
  /** Levels added to the library. */
  added: number;
  /** Levels skipped because a level with the same id already exists (never overwritten). */
  skippedExisting: number;
  /** Entries that failed validation. */
  rejected: number;
}

/** Why a backup file could not be read at all. */
export type BackupErrorCode = "too-large" | "not-json" | "not-a-backup";

/** Thrown when a backup file is unusable as a whole. */
export class BackupError extends Error {
  readonly code: BackupErrorCode;

  /**
   * @param code - Machine-readable reason.
   * @param message - Developer-facing description.
   */
  constructor(code: BackupErrorCode, message: string) {
    super(message);
    this.name = "BackupError";
    this.code = code;
  }
}

/**
 * Builds a downloadable backup of the given levels.
 *
 * @param levels - Levels to include (plain data only).
 * @param now - Export time (injectable for tests).
 * @returns A formatted JSON blob.
 */
export function createBackupBlob(levels: readonly LevelDefinition[], now: Date = new Date()): Blob {
  const body = {
    schemaVersion: 1,
    kind: BACKUP_KIND,
    exportedAt: now.toISOString(),
    levels,
  };
  return new Blob([JSON.stringify(body, null, 2)], { type: "application/json" });
}

/**
 * Parses and validates backup text without touching storage.
 *
 * @param text - File contents (parsed as plain JSON, never evaluated).
 * @returns Valid levels plus the number of rejected entries.
 * @throws BackupError if the text is too large, not JSON, or not a backup.
 */
export function parseBackup(text: string): { levels: LevelDefinition[]; rejected: number } {
  if (text.length > MAX_BACKUP_BYTES) throw new BackupError("too-large", "Backup file is too large.");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new BackupError("not-json", "Backup file is not valid JSON.");
  }
  const envelope = envelopeSchema.safeParse(json);
  if (!envelope.success) throw new BackupError("not-a-backup", "File is not a CarShift backup.");
  const levels: LevelDefinition[] = [];
  let rejected = 0;
  for (const entry of envelope.data.levels) {
    const result = validateLevel(entry);
    if (result.valid) levels.push(result.level);
    else rejected += 1;
  }
  return { levels, rejected };
}

/**
 * Restores levels from backup text into the repository. Existing levels are
 * never overwritten: matching ids are skipped and reported.
 *
 * @param repository - Where to store restored levels.
 * @param text - Backup file contents.
 * @returns Counts of added, skipped and rejected levels.
 * @throws BackupError for unusable files; StorageError from the repository.
 */
export async function restoreBackup(
  repository: LevelRepository,
  text: string,
): Promise<RestoreSummary> {
  const { levels, rejected } = parseBackup(text);
  const existing = new Set((await repository.list()).map((level) => level.id));
  let added = 0;
  let skippedExisting = 0;
  for (const level of levels) {
    if (existing.has(level.id)) {
      skippedExisting += 1;
      continue;
    }
    await repository.save(level, "imported");
    existing.add(level.id);
    added += 1;
  }
  return { added, skippedExisting, rejected };
}
