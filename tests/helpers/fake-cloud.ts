import { vi } from "vitest";
import type { CloudBackend, CloudUser } from "../../src/services/cloud/cloud-backend";
import { CloudError, type CloudErrorCode, type CloudStore } from "../../src/services/cloud/cloud-store";
import type { EngineDeps } from "../../src/services/cloud/sync-engine";
import { EMPTY_SAVE, type SaveData } from "../../src/services/cloud/snapshot";
import type { DeviceBackupRepository } from "../../src/storage/device-backup-repository";
import { EMPTY_META, type SyncMeta, type SyncMetaRepository } from "../../src/storage/sync-meta-repository";

/** An in-memory stand-in for the cloud, with switches for the failures real networks cause. */
export class FakeCloudStore implements CloudStore {
  /** What the cloud holds; `undefined` means the account has nothing saved. */
  data: SaveData | undefined;
  backups: SaveData[] = [];
  deleted = false;
  /** Times the engine asked to delete expired safety copies. */
  purgeCalls: Date[] = [];
  /** Set to make the cleanup fail. */
  failPurge = false;
  updateCalls = 0;
  /** Highest number of operations that were running at once (a sync must never overlap). */
  maxConcurrent = 0;
  private running = 0;
  private failure: CloudErrorCode | undefined;
  private failuresLeft = 0;
  /** Runs inside the next update, before the callback reads the cloud: another device writing at that moment. */
  concurrentWriter: (() => void) | undefined;

  /** @param initial - The cloud's starting contents. */
  constructor(initial?: SaveData) {
    this.data = initial;
  }

  /**
   * Makes the next operations fail.
   *
   * @param code - The failure to raise.
   * @param times - How many operations fail before it passes (default: all of them).
   */
  failWith(code: CloudErrorCode | undefined, times: number = Number.POSITIVE_INFINITY): void {
    this.failure = code;
    this.failuresLeft = times;
  }

  /** Throws the configured failure, if any is still pending. */
  private maybeFail(): void {
    if (this.failure && this.failuresLeft > 0) {
      this.failuresLeft -= 1;
      throw new CloudError(this.failure, `fake ${this.failure}`);
    }
  }

  /**
   * Counts overlapping operations, to prove syncs are serialised.
   *
   * @param work - The operation.
   * @returns Its result.
   */
  private async track<T>(work: () => T): Promise<T> {
    this.running += 1;
    this.maxConcurrent = Math.max(this.maxConcurrent, this.running);
    try {
      await Promise.resolve();
      this.maybeFail();
      return work();
    } finally {
      this.running -= 1;
    }
  }

  readSave() {
    return this.track(() => this.data);
  }

  updateSave(update: (cloud: SaveData) => SaveData) {
    return this.track(() => {
      this.updateCalls += 1;
      this.concurrentWriter?.();
      this.concurrentWriter = undefined;
      this.data = update(this.data ?? EMPTY_SAVE);
      return this.data;
    });
  }

  replaceSave(save: SaveData) {
    return this.track(() => {
      this.data = save;
    });
  }

  writeBackup(save: SaveData) {
    return this.track(() => {
      this.backups.push(save);
    });
  }

  deleteExpiredBackups(now: Date) {
    return this.track(() => {
      this.purgeCalls.push(now);
      if (this.failPurge) throw new CloudError("unknown", "purge failed");
      return 0;
    });
  }

  /** Gifts friends have given that nobody has claimed yet. */
  pendingGifts = 0;
  claimCalls = 0;

  claimGifts() {
    return this.track(() => {
      this.claimCalls += 1;
      const claimed = this.pendingGifts;
      this.pendingGifts = 0;
      return claimed;
    });
  }

  deleteAll() {
    return this.track(() => {
      this.data = undefined;
      this.deleted = true;
    });
  }
}

/** An in-memory sync bookkeeping record. */
export function memoryMeta(initial: SyncMeta = EMPTY_META): SyncMetaRepository & { current: SyncMeta } {
  const repo = {
    current: initial,
    load: () => repo.current,
    save: (meta: SyncMeta) => {
      repo.current = meta;
    },
    clear: () => {
      repo.current = EMPTY_META;
    },
  };
  return repo;
}

/** Everything the engine needs, backed by memory, plus handles for the test to inspect. */
export function makeDeps(options: {
  local?: SaveData;
  store: FakeCloudStore;
  meta?: SyncMeta;
  backupWorks?: boolean;
}) {
  const state = { local: options.local ?? EMPTY_SAVE, backup: undefined as SaveData | undefined, cleared: false, gifted: 0 };
  const meta = memoryMeta(options.meta);
  const deviceBackup: DeviceBackupRepository = {
    save: (save) => {
      if (options.backupWorks === false) return false;
      state.backup = save;
      return true;
    },
    load: () => undefined,
    clear: () => {
      state.backup = undefined;
    },
  };
  const deps: EngineDeps = {
    store: options.store,
    readLocal: async () => state.local,
    writeLocal: async (save, binding) => {
      state.local = save;
      if (binding) meta.current = { ...meta.current, boundUid: binding.uid, lastSyncAt: binding.at };
    },
    clearLocal: async () => {
      state.local = EMPTY_SAVE;
      state.cleared = true;
      meta.current = EMPTY_META;
    },
    meta,
    deviceBackup,
    applyGifts: (count) => {
      state.gifted += count;
    },
    levelNumberOf: (id) => {
      const match = /^lvl-(\d+)$/.exec(id);
      return match ? Number(match[1]) : undefined;
    },
    now: () => new Date(),
  };
  return { deps, state, meta };
}

/**
 * A save with the given levels completed. Ids are `lvl-1`, `lvl-2` and so on.
 *
 * @param count - How many of the first levels are completed.
 * @returns The save.
 */
export function solved(count: number): SaveData {
  return {
    ...EMPTY_SAVE,
    progress: Object.fromEntries(
      Array.from({ length: count }, (_, i) => [
        `lvl-${i + 1}`,
        { bestMoves: 5, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 },
      ]),
    ),
  };
}

/**
 * A backend whose sign-in is a switch the test controls.
 *
 * @param store - The fake cloud the account's data lives in.
 * @param options - Start already signed in, or make the sign-in window "close".
 * @returns The backend and its auth spies.
 */
export function fakeBackend(
  store: FakeCloudStore,
  options: { startSignedIn?: boolean; cancelSignIn?: boolean; profile?: { displayName?: string; photoURL?: string; memberSince?: string } } = {},
) {
  let listener: ((user: CloudUser | null) => void) | undefined;
  const me: CloudUser = { uid: "me", ...options.profile };
  let user: CloudUser | null = options.startSignedIn ? me : null;
  const auth = {
    onAuthChange: (cb: (user: CloudUser | null) => void) => {
      listener = cb;
      cb(user);
      return () => {
        listener = undefined;
      };
    },
    signInWithGoogle: vi.fn(async () => {
      if (options.cancelSignIn) throw new CloudError("sign-in-cancelled", "closed");
      user = me;
      listener?.(user);
    }),
    signOut: vi.fn(async () => {
      user = null;
      listener?.(null);
    }),
    getIdToken: vi.fn(async () => "fake-id-token"),
    reauthenticate: vi.fn(async () => undefined),
    deleteAccount: vi.fn(async () => undefined),
  };
  const backend: CloudBackend = { auth, createStore: () => store };
  return { backend, auth };
}
