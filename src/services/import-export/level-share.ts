import type { LevelDefinition, ValidationIssue } from "../../game/engine";
import { validateLevel } from "../../game/engine";
import { verifyLevel, type VerificationResult } from "../../game/solver";
import type { LevelRepository } from "../../storage/level-repository";

/** Largest single-map file we will read. A real map is well under 5 KB; imports are untrusted. */
export const MAX_LEVEL_FILE_BYTES = 200 * 1024;

/** Solver budget when checking an imported map: generous, but never freezes the page. */
export const IMPORT_SOLVER_BUDGET = { maxVisitedStates: 400_000, timeLimitMs: 5_000 } as const;

/** Why a shared map file could not be read at all. */
export type LevelFileErrorCode = "too-large" | "not-json" | "invalid";

/** Thrown when a map file is unusable as a whole (before any solving). */
export class LevelFileError extends Error {
  readonly code: LevelFileErrorCode;
  /** Validation problems, present for `invalid`. */
  readonly issues: ValidationIssue[];

  /**
   * @param code - Machine-readable reason.
   * @param message - Developer-facing description.
   * @param issues - Human-readable validation problems, if any.
   */
  constructor(code: LevelFileErrorCode, message: string, issues: ValidationIssue[] = []) {
    super(message);
    this.name = "LevelFileError";
    this.code = code;
    this.issues = issues;
  }
}

/**
 * Serialises a level as readable JSON. Only the validated level fields are
 * written; no runtime state, code or other metadata can ride along.
 *
 * @param level - A valid level.
 * @returns Pretty-printed JSON text.
 */
export function levelToJson(level: LevelDefinition): string {
  return JSON.stringify(level, null, 2);
}

/**
 * Builds the downloadable file for one map.
 *
 * @param level - A valid level.
 * @returns A JSON blob.
 */
export function createLevelBlob(level: LevelDefinition): Blob {
  return new Blob([levelToJson(level)], { type: "application/json" });
}

/**
 * Derives a safe filename from the title and the stable id. Anything outside
 * `a-z0-9` becomes a dash, so no path separators or odd characters survive;
 * non-Latin titles fall back to the id alone.
 *
 * @param level - The level being exported.
 * @returns A name such as `first-escape-custom-1f3a9c2e.json`.
 */
export function levelFileName(level: LevelDefinition): string {
  const clean = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const parts = [clean(level.title).slice(0, 40), clean(level.id).slice(0, 40)].filter(Boolean);
  return `${parts.join("-") || "carshift-map"}.json`;
}

/**
 * Parses and structurally validates map text without solving it.
 *
 * @param text - File or pasted contents (parsed as plain JSON, never evaluated).
 * @returns The validated level.
 * @throws LevelFileError if the text is too large, not JSON, or not a valid level.
 */
export function parseLevelText(text: string): LevelDefinition {
  if (text.length > MAX_LEVEL_FILE_BYTES) {
    throw new LevelFileError("too-large", "Map file is too large.");
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new LevelFileError("not-json", "Map file is not valid JSON.");
  }
  const result = validateLevel(json);
  if (!result.valid) throw new LevelFileError("invalid", "Map data is not valid.", result.errors);
  return result.level;
}

/** Everything the import screen shows before anything is saved. */
export interface ImportPreview {
  /** The level as it would be saved (id already made unique). */
  level: LevelDefinition;
  /** The id the file carried; differs from `level.id` when it clashed with a saved map. */
  sourceId: string;
  /** True when `level.id` was replaced because the file's id already exists locally. */
  idChanged: boolean;
  /** Full solver verdict; only `verified` maps may be saved. */
  verification: VerificationResult;
}

/**
 * Generates a fresh local id for an imported map.
 *
 * @returns An id such as `imported-1f3a9c2e`.
 */
function newImportedId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(16).slice(2, 10);
  return `imported-${random}`;
}

/**
 * Reads map text and checks it end to end: size, JSON, schema and rules, then
 * the solver plus an engine replay. Nothing is stored here.
 *
 * @param text - File or pasted contents.
 * @param existingIds - Ids already in the local library (and built-in packs).
 * @param signal - Optional abort signal for the solver.
 * @returns A preview with the solver verdict.
 * @throws LevelFileError if the text cannot be read as a valid level.
 */
export async function prepareImport(
  text: string,
  existingIds: ReadonlySet<string>,
  signal?: AbortSignal,
): Promise<ImportPreview> {
  const parsed = parseLevelText(text);
  // A clashing id gets a new local one so an existing map is never overwritten.
  const idChanged = existingIds.has(parsed.id);
  const level: LevelDefinition = idChanged ? { ...parsed, id: newImportedId() } : parsed;
  const verification = await verifyLevel(level, { ...IMPORT_SOLVER_BUDGET, ...(signal ? { signal } : {}) });
  return { level, sourceId: parsed.id, idChanged, verification };
}

/**
 * Saves a previewed map to the library. Refuses anything the solver did not verify.
 *
 * @param repository - Where to store the map.
 * @param preview - Result of {@link prepareImport}.
 * @returns The saved level.
 * @throws Error if the preview is not verified, or the id was taken in the meantime.
 */
export async function commitImport(
  repository: LevelRepository,
  preview: ImportPreview,
): Promise<LevelDefinition> {
  if (preview.verification.status !== "verified") {
    throw new Error("Only solver-verified maps can be imported.");
  }
  // Re-check right before writing: the library may have changed since the preview.
  if ((await repository.getById(preview.level.id)) !== undefined) {
    throw new Error("A map with this id already exists.");
  }
  await repository.save(preview.level, "imported");
  return preview.level;
}
