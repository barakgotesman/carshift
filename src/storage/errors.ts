/** Why a storage operation failed, so the UI can show a helpful message. */
export type StorageErrorKind =
  /** Storage is missing or blocked (private mode, disabled site data). */
  | "unavailable"
  /** The browser refused to store more data. */
  | "quota"
  /** Any other failure. */
  | "unknown";

/** Error thrown by repositories; never carries stored user content. */
export class StorageError extends Error {
  readonly kind: StorageErrorKind;

  /**
   * @param kind - Failure category.
   * @param message - Developer-facing description.
   * @param cause - Underlying error, if any.
   */
  constructor(kind: StorageErrorKind, message: string, cause?: unknown) {
    super(message, { cause });
    this.name = "StorageError";
    this.kind = kind;
  }
}

/**
 * Converts anything thrown by a browser storage API into a StorageError.
 *
 * @param error - The caught value.
 * @returns A categorised StorageError (the input if it already is one).
 */
export function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error;
  // DOMExceptions can come from another realm (iframes, jsdom), so instanceof
  // Error is unreliable: read the name from any object instead.
  const name =
    typeof error === "object" && error !== null && "name" in error ? String(error.name) : "";
  // Browsers differ: QuotaExceededError (standard) vs NS_ERROR_DOM_QUOTA_REACHED (Firefox).
  if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") {
    return new StorageError("quota", "Storage quota exceeded.", error);
  }
  if (name === "SecurityError" || name === "InvalidStateError") {
    return new StorageError("unavailable", "Storage is unavailable.", error);
  }
  return new StorageError("unknown", "Storage operation failed.", error);
}
