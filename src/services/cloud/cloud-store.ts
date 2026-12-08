import type { SaveData } from "./snapshot";

/** Why a cloud operation failed, in terms the player can act on. */
export type CloudErrorCode =
  /** No network, or the server could not be reached. Retried automatically. */
  | "offline"
  /** The account is not allowed to do this (rules, expired sign-in). */
  | "permission"
  /** The free allowance for today is used up. */
  | "quota"
  /** The sign-in window was closed or blocked. */
  | "sign-in-cancelled"
  /** The Firebase project is not set up for this: sign-in is off, or this web address is not allowed. Nothing a retry fixes. */
  | "not-configured"
  /** Anything else. */
  | "unknown";

/** Thrown by cloud code. The sync routine turns it into a status the player can read. */
export class CloudError extends Error {
  readonly code: CloudErrorCode;

  /**
   * @param code - Machine-readable reason.
   * @param message - Developer-facing description.
   */
  constructor(code: CloudErrorCode, message: string) {
    super(message);
    this.name = "CloudError";
    this.code = code;
  }
}

/**
 * Where the cloud copy lives. The sync routine only talks to this interface, so it is
 * tested with an in-memory fake and the real Firebase implementation is added separately.
 * Every method acts on the signed-in player's own data.
 */
export interface CloudStore {
  /**
   * Reads the cloud save.
   *
   * @returns The save, or `undefined` when the account has nothing saved yet.
   * @throws CloudError when the cloud cannot be reached or refuses.
   */
  readSave(): Promise<SaveData | undefined>;

  /**
   * Changes the cloud save safely when another device may write at the same moment: reads
   * the latest copy, passes it to `update`, and writes the result in one transaction
   * (repeating the whole step if another device wrote in between). Without this, two
   * devices uploading at once could overwrite each other's progress.
   *
   * @param update - Builds the new save from the latest cloud copy (empty when none exists).
   * @returns The save that was written.
   * @throws CloudError when the cloud cannot be reached or refuses.
   */
  updateSave(update: (cloud: SaveData) => SaveData): Promise<SaveData>;

  /**
   * Replaces the cloud save outright (used when the player chooses "keep this computer's
   * progress").
   *
   * @param save - What the cloud should hold afterwards.
   * @throws CloudError when the cloud cannot be reached or refuses.
   */
  replaceSave(save: SaveData): Promise<void>;

  /**
   * Keeps a copy of a save that is about to be replaced, so the player can get it back.
   *
   * @param save - The save to keep.
   * @param createdAt - Time of the backup.
   * @throws CloudError when the cloud cannot be reached or refuses.
   */
  writeBackup(save: SaveData, createdAt: Date): Promise<void>;

  /**
   * Deletes the safety copies that are past their 30 days, together with the maps stored inside
   * them. Firestore's own auto-delete needs billing turned on for the project, so the app does
   * this itself whenever a player signs in.
   *
   * @param now - Current time.
   * @returns How many safety copies were deleted.
   * @throws CloudError when the cloud cannot be reached or refuses.
   */
  deleteExpiredBackups(now: Date): Promise<number>;

  /**
   * Claims the hints friends have given through the player's hint link. Each gift is claimed
   * exactly once (in a transaction), so two devices signed in at the same moment never both
   * credit the same gift. Gifts already claimed and older than two days are removed here, as the
   * server only needs them for the rolling 24 hour limit.
   *
   * @returns How many gifts this call claimed (zero when there are none).
   * @throws CloudError when the cloud cannot be reached or refuses.
   */
  claimGifts(): Promise<number>;

  /**
   * Deletes everything stored for this account (saves, maps and backups).
   *
   * @throws CloudError when the cloud cannot be reached or refuses.
   */
  deleteAll(): Promise<void>;
}
