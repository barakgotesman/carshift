import type { DeviceBackupRepository } from "../../storage/device-backup-repository";
import type { SyncMetaRepository } from "../../storage/sync-meta-repository";
import { CloudError, type CloudErrorCode, type CloudStore } from "./cloud-store";
import { mergeSaves } from "./merge";
import {
  applyChoice,
  decideSignInFlow,
  recommendChoice,
  summarizeSave,
  type SaveSummary,
  type SyncChoice,
} from "./save-summary";
import { EMPTY_SAVE, type SaveData } from "./snapshot";

/** What the player is asked when this device and the cloud hold different progress. */
export interface PendingChoice {
  /** Why we are asking: first sign-in on this device, or another account's data is here. */
  reason: "first-sync" | "other-account";
  /** The numbers for each side of the dialog. */
  localSummary: SaveSummary;
  cloudSummary: SaveSummary;
  /** The option the dialog suggests (the player still picks). */
  recommended: SyncChoice;
}

/** Where cloud save stands, for the Settings panel and the home-screen icon. */
export type SyncStatus =
  /** Nobody is signed in. */
  | { kind: "idle" }
  | { kind: "syncing" }
  | { kind: "synced"; at: string }
  /** The network is unreachable; the engine retries on its own. */
  | { kind: "offline" }
  | { kind: "error"; code: CloudErrorCode | "backup-failed" }
  /** Waiting for the player to choose, before anything is changed. */
  | { kind: "needs-choice"; pending: PendingChoice };

/** Everything the engine needs from the outside, so tests can replace all of it. */
export interface EngineDeps {
  store: CloudStore;
  /** Reads this device's whole save. */
  readLocal(): Promise<SaveData>;
  /** Makes this device hold the given save, optionally recording which account it now belongs to. */
  writeLocal(save: SaveData, binding?: { uid: string; at: string }): Promise<void>;
  /** Removes all progress, maps, hints and settings from this device. */
  clearLocal(): Promise<void>;
  meta: SyncMetaRepository;
  deviceBackup: DeviceBackupRepository;
  /**
   * Adds hints friends gave to this device's allowance (capped at the maximum), and tells the
   * screens. Called only with a count the cloud just claimed for this device.
   */
  applyGifts(count: number): void | Promise<void>;
  /** A level's position in the pack (for "up to level 400"). */
  levelNumberOf(levelId: string): number | undefined;
  now(): Date;
}

/** How long to wait after the last change before uploading, so a burst becomes one write. */
export const PUSH_DELAY_MS = 3_000;
/** Pulls triggered by returning to the tab or coming back online happen at most this often. */
export const MIN_PULL_INTERVAL_MS = 60_000;
/** Waits before retrying after a failure; the last value repeats. */
export const RETRY_DELAYS_MS = [5_000, 15_000, 60_000, 300_000] as const;

/**
 * Keeps this device and the player's cloud copy in step. It owns the whole sign-in decision,
 * debounced and retried uploads, and sign-out. It knows nothing about Firebase or React: it
 * talks to a {@link CloudStore} and reports a {@link SyncStatus}, so it is tested with fakes.
 *
 * Syncs never overlap: each one waits for the previous to finish.
 */
export class CloudSyncEngine {
  private status: SyncStatus = { kind: "idle" };
  private readonly listeners = new Set<(status: SyncStatus) => void>();
  private readonly giftListeners = new Set<(count: number) => void>();
  private uid: string | undefined;
  private queue: Promise<unknown> = Promise.resolve();
  private pushTimer: ReturnType<typeof setTimeout> | undefined;
  private retryCount = 0;
  private lastPullAt = Number.NEGATIVE_INFINITY;
  /** Whether this session has already removed expired safety copies (once is enough). */
  private cleanedBackups = false;

  private readonly deps: EngineDeps;

  /** @param deps - The engine's collaborators. */
  constructor(deps: EngineDeps) {
    this.deps = deps;
  }

  /** @returns The current status. */
  getStatus(): SyncStatus {
    return this.status;
  }

  /**
   * Listens for status changes.
   *
   * @param listener - Called with every new status.
   * @returns A function that removes the listener.
   */
  subscribe(listener: (status: SyncStatus) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Sets the status and tells listeners.
   *
   * @param next - The new status.
   */
  private setStatus(next: SyncStatus): void {
    this.status = next;
    for (const listener of [...this.listeners]) listener(next);
  }

  /**
   * Runs work after every earlier job has finished, whether those succeeded or failed.
   *
   * @param job - The work.
   * @returns What the job returns.
   */
  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const result = this.queue.then(job, job);
    this.queue = result.catch(() => undefined);
    return result;
  }

  /**
   * Turns a failure into a status and schedules a retry when it may pass by itself.
   *
   * @param error - What was thrown.
   */
  private fail(error: unknown): void {
    const code: CloudErrorCode | "backup-failed" = error instanceof CloudError ? error.code : "unknown";
    this.setStatus(code === "offline" ? { kind: "offline" } : { kind: "error", code });
    // Offline and unknown failures often pass; a refusal or a used-up quota will not.
    if (code === "offline" || code === "unknown") this.scheduleRetry();
  }

  /** Schedules another sync after a growing delay. */
  private scheduleRetry(): void {
    const delay = RETRY_DELAYS_MS[Math.min(this.retryCount, RETRY_DELAYS_MS.length - 1)]!;
    this.retryCount += 1;
    this.schedule(delay);
  }

  /**
   * Replaces any waiting upload with one in `delay` milliseconds.
   *
   * @param delay - Wait before syncing.
   */
  private schedule(delay: number): void {
    if (this.pushTimer !== undefined) clearTimeout(this.pushTimer);
    this.pushTimer = setTimeout(() => {
      this.pushTimer = undefined;
      void this.syncNow();
    }, delay);
  }

  /** Cancels a waiting upload. */
  private cancelTimer(): void {
    if (this.pushTimer !== undefined) clearTimeout(this.pushTimer);
    this.pushTimer = undefined;
  }

  /**
   * Starts syncing for an account that just signed in. Decides whether to merge quietly,
   * load or upload one side, or stop and ask the player which save they want.
   *
   * @param uid - The account that signed in.
   * @returns The status afterwards (`needs-choice` means nothing was changed yet).
   */
  signIn(uid: string): Promise<SyncStatus> {
    this.uid = uid;
    return this.enqueue(async () => {
      this.setStatus({ kind: "syncing" });
      try {
        await this.reconcile(uid);
      } catch (error) {
        this.fail(error);
      }
      return this.status;
    });
  }

  /**
   * Compares this device with the cloud copy and acts on {@link decideSignInFlow}: loads or
   * merges quietly, or stops in `needs-choice` without changing anything.
   *
   * @param uid - The signed-in account.
   */
  private async reconcile(uid: string): Promise<void> {
    const [local, cloudOrNone] = await Promise.all([this.deps.readLocal(), this.deps.store.readSave()]);
    const cloud = cloudOrNone ?? EMPTY_SAVE;
    const flow = decideSignInFlow({ local, cloud, boundUid: this.deps.meta.load().boundUid, uid });
    if (flow.kind === "choose") {
      this.setStatus({
        kind: "needs-choice",
        pending: {
          reason: flow.reason,
          localSummary: summarizeSave(local, this.deps.levelNumberOf),
          cloudSummary: summarizeSave(cloud, this.deps.levelNumberOf),
          recommended: recommendChoice(local, cloud),
        },
      });
    } else if (flow.kind === "load-cloud") {
      await this.deps.writeLocal(cloud, this.binding(uid));
      await this.markSynced();
    } else {
      // "merge" and "upload-local" both end as: merge into the cloud, then keep the result here.
      await this.pushMerged(uid, local);
    }
  }

  /**
   * Finishes the first-sync dialog with the player's choice. Both sides are read again first,
   * so the result reflects any change made while the dialog was open, and the side that is
   * about to be replaced is backed up before anything is written.
   *
   * @param choice - The player's pick, or `cancel` to stop without changing anything.
   * @returns The status afterwards.
   */
  resolveChoice(choice: SyncChoice | "cancel"): Promise<SyncStatus> {
    return this.enqueue(async () => {
      const uid = this.uid;
      if (this.status.kind !== "needs-choice" || uid === undefined) return this.status;
      if (choice === "cancel") {
        this.uid = undefined;
        this.setStatus({ kind: "idle" });
        return this.status;
      }
      this.setStatus({ kind: "syncing" });
      try {
        const [local, cloudOrNone] = await Promise.all([this.deps.readLocal(), this.deps.store.readSave()]);
        const result = applyChoice(choice, local, cloudOrNone ?? EMPTY_SAVE, this.deps.now().getTime());
        // Back up first, and refuse to replace anything when the backup could not be made.
        if (result.replaced?.side === "device" && !this.deps.deviceBackup.save(result.replaced.save, this.deps.now())) {
          this.setStatus({ kind: "error", code: "backup-failed" });
          return this.status;
        }
        if (result.replaced?.side === "cloud") await this.deps.store.writeBackup(result.replaced.save, this.deps.now());

        if (choice === "use-cloud") {
          await this.deps.writeLocal(result.nextLocal, this.binding(uid));
        } else if (choice === "keep-device") {
          await this.deps.store.replaceSave(result.nextCloud);
          this.deps.meta.save({ ...this.deps.meta.load(), boundUid: uid, lastSyncAt: this.deps.now().toISOString() });
        } else {
          await this.pushMerged(uid, local);
          return this.status;
        }
        await this.markSynced();
      } catch (error) {
        this.fail(error);
      }
      return this.status;
    });
  }

  /**
   * Merges this device into the cloud copy (safely, in one transaction) and keeps the result
   * on this device too.
   *
   * @param uid - The signed-in account.
   * @param local - This device's save as just read.
   */
  private async pushMerged(uid: string, local: SaveData): Promise<void> {
    const merged = await this.deps.store.updateSave((cloud) => mergeSaves(cloud, local, this.deps.now().getTime()));
    await this.deps.writeLocal(merged, this.binding(uid));
    await this.markSynced();
  }

  /**
   * The account binding to record after a successful sync.
   *
   * @param uid - The account.
   * @returns The account and the time of this sync.
   */
  private binding(uid: string): { uid: string; at: string } {
    return { uid, at: this.deps.now().toISOString() };
  }

  /**
   * Claims friend hints from the cloud and credits them on this device. Best effort: a failure
   * here must not turn a successful sync into an error, and unclaimed gifts simply wait for
   * the next sync.
   */
  private async collectGifts(): Promise<void> {
    try {
      const count = await this.deps.store.claimGifts();
      if (count <= 0) return;
      await this.deps.applyGifts(count);
      for (const listener of [...this.giftListeners]) listener(count);
    } catch {
      // Left for the next sync.
    }
  }

  /**
   * Listens for friend hints that were just credited.
   *
   * @param listener - Called with how many hints arrived.
   * @returns A function that removes the listener.
   */
  subscribeGifts(listener: (count: number) => void): () => void {
    this.giftListeners.add(listener);
    return () => {
      this.giftListeners.delete(listener);
    };
  }

  /** Records success: friend hints, status, retry counter and the time of this sync. */
  private async markSynced(): Promise<void> {
    await this.collectGifts();
    // Housekeeping, once per session: delete safety copies older than 30 days. It runs in the
    // background and its failure is ignored: the player's sync already succeeded.
    if (!this.cleanedBackups) {
      this.cleanedBackups = true;
      void this.deps.store.deleteExpiredBackups(this.deps.now()).catch(() => undefined);
    }
    this.retryCount = 0;
    this.lastPullAt = this.deps.now().getTime();
    this.setStatus({ kind: "synced", at: this.deps.now().toISOString() });
  }

  /**
   * Syncs now: merges this device with the cloud copy in both directions. For a device that
   * belongs to a different account it goes through the sign-in decision instead, so data is
   * never mixed without asking.
   *
   * @returns The status afterwards.
   */
  syncNow(): Promise<SyncStatus> {
    return this.enqueue(async () => {
      const uid = this.uid;
      // Nothing to do when signed out, or while the player still has to choose.
      if (uid === undefined || this.status.kind === "needs-choice") return this.status;
      this.cancelTimer();
      this.setStatus({ kind: "syncing" });
      try {
        // A device that belongs to another account (or to none) must go through the sign-in
        // decision, so data is never mixed without asking.
        if (this.deps.meta.load().boundUid !== uid) await this.reconcile(uid);
        else await this.pushMerged(uid, await this.deps.readLocal());
      } catch (error) {
        this.fail(error);
      }
      return this.status;
    });
  }

  /** Call after a local change (a level finished, a setting changed, a map saved): uploads soon. */
  localChanged(): void {
    if (this.uid === undefined || this.status.kind === "needs-choice") return;
    this.schedule(PUSH_DELAY_MS);
  }

  /**
   * Uploads a waiting change right away. Used when the page is about to be hidden, so a
   * level finished just before closing the tab is not left behind.
   *
   * @returns The status afterwards.
   */
  async flush(): Promise<SyncStatus> {
    if (this.pushTimer === undefined) return this.status;
    this.cancelTimer();
    return this.syncNow();
  }

  /**
   * Call when the tab becomes visible or the network returns: pulls the other devices' changes,
   * at most once a minute.
   *
   * @returns The status afterwards.
   */
  async refresh(): Promise<SyncStatus> {
    if (this.deps.now().getTime() - this.lastPullAt < MIN_PULL_INTERVAL_MS) return this.status;
    return this.syncNow();
  }

  /**
   * Signs out of cloud save. Any waiting upload finishes first, so nothing unsynced is lost.
   *
   * @param keepLocal - True to keep this computer's progress; false to remove it from this
   *   computer (the cloud copy stays).
   */
  signOut(keepLocal: boolean): Promise<void> {
    return this.enqueue(async () => {
      this.cancelTimer();
      const uid = this.uid;
      if (uid !== undefined && this.status.kind !== "needs-choice") {
        try {
          await this.pushMerged(uid, await this.deps.readLocal());
        } catch (error) {
          // Never remove local data when the last upload did not reach the cloud.
          if (!keepLocal) {
            this.fail(error);
            return;
          }
        }
      }
      if (!keepLocal) await this.deps.clearLocal();
      this.uid = undefined;
      this.retryCount = 0;
      this.setStatus({ kind: "idle" });
    });
  }

  /**
   * Deletes everything stored for the account in the cloud. This computer's data is kept but no
   * longer belongs to any account.
   *
   * @throws CloudError when the cloud refuses (the status shows the error too).
   */
  deleteCloudData(): Promise<void> {
    return this.enqueue(async () => {
      this.cancelTimer();
      try {
        await this.deps.store.deleteAll();
      } catch (error) {
        this.fail(error);
        throw error;
      }
      const { boundUid: _bound, lastSyncAt: _last, ...rest } = this.deps.meta.load();
      void _bound;
      void _last;
      this.deps.meta.save(rest);
      this.uid = undefined;
      this.setStatus({ kind: "idle" });
    });
  }

  /** Stops timers; call when the app unmounts. */
  dispose(): void {
    this.cancelTimer();
    this.listeners.clear();
    this.giftListeners.clear();
  }
}
