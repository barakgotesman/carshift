// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CloudSyncEngine,
  MIN_PULL_INTERVAL_MS,
  PUSH_DELAY_MS,
  RETRY_DELAYS_MS,
  type SyncStatus,
} from "../../src/services/cloud/sync-engine";
import { EMPTY_SAVE } from "../../src/services/cloud/snapshot";
import { FakeCloudStore, makeDeps, solved } from "../helpers/fake-cloud";

beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-08T12:00:00.000Z") }));
afterEach(() => vi.useRealTimers());

/** Builds an engine over memory-backed collaborators. */
function setup(options: { local?: ReturnType<typeof solved>; cloud?: ReturnType<typeof solved>; boundUid?: string; backupWorks?: boolean } = {}) {
  const store = new FakeCloudStore(options.cloud);
  const built = makeDeps({
    local: options.local,
    store,
    backupWorks: options.backupWorks,
    meta: { stamps: {}, deletedMaps: {}, ...(options.boundUid ? { boundUid: options.boundUid } : {}) },
  });
  const engine = new CloudSyncEngine(built.deps);
  const statuses: SyncStatus["kind"][] = [];
  engine.subscribe((status) => statuses.push(status.kind));
  return { engine, store, statuses, ...built };
}

const count = (save: { progress: object } | undefined) => Object.keys(save?.progress ?? {}).length;

describe("signing in", () => {
  it("loads the cloud copy onto a fresh device without asking", async () => {
    const t = setup({ cloud: solved(400) });
    const status = await t.engine.signIn("me");
    expect(status.kind).toBe("synced");
    expect(count(t.state.local)).toBe(400);
    expect(t.meta.current.boundUid).toBe("me");
  });

  it("uploads this device's progress on a first sign-in when the cloud is empty", async () => {
    const t = setup({ local: solved(3) });
    await t.engine.signIn("me");
    expect(count(t.store.data)).toBe(3);
    expect(t.meta.current.boundUid).toBe("me");
  });

  it("merges quietly for the same account as last time", async () => {
    const t = setup({ local: solved(5), cloud: solved(8), boundUid: "me" });
    const status = await t.engine.signIn("me");
    expect(status.kind).toBe("synced");
    expect(count(t.store.data)).toBe(8);
    expect(count(t.state.local)).toBe(8);
  });

  it("ASKS, and changes nothing yet, when a new computer with 2 levels meets a cloud save with 400", async () => {
    const t = setup({ local: solved(2), cloud: solved(400) });
    const status = await t.engine.signIn("me");
    expect(status.kind).toBe("needs-choice");
    if (status.kind !== "needs-choice") return;
    expect(status.pending).toMatchObject({
      reason: "first-sync",
      recommended: "use-cloud",
      localSummary: { solved: 2, highestLevel: 2 },
      cloudSummary: { solved: 400, highestLevel: 400 },
    });
    // Nothing was written on either side.
    expect(count(t.state.local)).toBe(2);
    expect(count(t.store.data)).toBe(400);
    expect(t.state.backup).toBeUndefined();
    expect(t.meta.current.boundUid).toBeUndefined();
  });

  it("asks when a different account signs in on a device that holds someone else's progress", async () => {
    const t = setup({ local: solved(2), cloud: solved(10), boundUid: "alex" });
    const status = await t.engine.signIn("me");
    expect(status.kind === "needs-choice" && status.pending.reason).toBe("other-account");
  });

  it("does not schedule uploads while the player still has to choose", async () => {
    const t = setup({ local: solved(2), cloud: solved(400) });
    await t.engine.signIn("me");
    t.engine.localChanged();
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS * 2);
    expect(t.store.updateCalls).toBe(0);
  });
});

describe("the player's choice", () => {
  /** A device and a cloud that disagree, stopped at the dialog. */
  async function atDialog() {
    const t = setup({ local: solved(2), cloud: solved(400) });
    await t.engine.signIn("me");
    return t;
  }

  it("use my cloud save: backs up this device first, then replaces it; the cloud is untouched", async () => {
    const t = await atDialog();
    const status = await t.engine.resolveChoice("use-cloud");
    expect(status.kind).toBe("synced");
    expect(count(t.state.backup)).toBe(2);
    expect(count(t.state.local)).toBe(400);
    expect(count(t.store.data)).toBe(400);
    expect(t.meta.current.boundUid).toBe("me");
  });

  it("use my cloud save: refuses to replace anything when the safety copy cannot be made", async () => {
    const t = setup({ local: solved(2), cloud: solved(400), backupWorks: false });
    await t.engine.signIn("me");
    const status = await t.engine.resolveChoice("use-cloud");
    expect(status).toEqual({ kind: "error", code: "backup-failed" });
    expect(count(t.state.local)).toBe(2);
    expect(count(t.store.data)).toBe(400);
  });

  it("keep this computer's progress: backs up the cloud copy first, then replaces it", async () => {
    const t = await atDialog();
    const status = await t.engine.resolveChoice("keep-device");
    expect(status.kind).toBe("synced");
    expect(count(t.store.backups[0])).toBe(400);
    expect(count(t.store.data)).toBe(2);
    expect(count(t.state.local)).toBe(2);
    expect(t.meta.current.boundUid).toBe("me");
  });

  it("combine both: each side ends with everything and nothing is replaced", async () => {
    const local = { ...EMPTY_SAVE, progress: { "only-here": { bestMoves: 3, completedAt: "2026-12-02T10:00:00.000Z", completions: 1 } } };
    const t = setup({ local, cloud: solved(3) });
    await t.engine.signIn("me");
    await t.engine.resolveChoice("combine");
    expect(Object.keys(t.state.local.progress).sort()).toEqual(["lvl-1", "lvl-2", "lvl-3", "only-here"]);
    expect(t.store.data).toEqual(t.state.local);
    expect(t.state.backup).toBeUndefined();
    expect(t.store.backups).toHaveLength(0);
  });

  it("cancel: signs out and changes nothing on either side", async () => {
    const t = await atDialog();
    const status = await t.engine.resolveChoice("cancel");
    expect(status.kind).toBe("idle");
    expect(count(t.state.local)).toBe(2);
    expect(count(t.store.data)).toBe(400);
    expect(t.meta.current.boundUid).toBeUndefined();
  });

  it("uses the data as it is when the choice is made, not as it was when the dialog opened", async () => {
    const t = await atDialog();
    // The player finishes another level while the dialog is open.
    t.state.local = solved(3);
    await t.engine.resolveChoice("use-cloud");
    expect(count(t.state.backup)).toBe(3);
  });

  it("ignores a choice when no question is pending", async () => {
    const t = setup({ cloud: solved(3) });
    await t.engine.signIn("me");
    expect((await t.engine.resolveChoice("keep-device")).kind).toBe("synced");
    expect(count(t.store.data)).toBe(3);
  });
});

describe("saving changes", () => {
  it("turns a burst of changes into one upload after the delay", async () => {
    const t = setup({ cloud: solved(1) });
    await t.engine.signIn("me");
    const before = t.store.updateCalls;
    t.state.local = solved(2);
    t.engine.localChanged();
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS - 100);
    t.engine.localChanged();
    t.engine.localChanged();
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS - 100);
    expect(t.store.updateCalls).toBe(before);
    await vi.advanceTimersByTimeAsync(200);
    expect(t.store.updateCalls).toBe(before + 1);
    expect(count(t.store.data)).toBe(2);
  });

  it("flush uploads a waiting change immediately (closing the tab after finishing a level)", async () => {
    const t = setup({ cloud: solved(1) });
    await t.engine.signIn("me");
    t.state.local = solved(2);
    t.engine.localChanged();
    await t.engine.flush();
    expect(count(t.store.data)).toBe(2);
    // The timer was cancelled, so there is no second upload later.
    const calls = t.store.updateCalls;
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS * 2);
    expect(t.store.updateCalls).toBe(calls);
  });

  it("flush does nothing when no change is waiting", async () => {
    const t = setup({ cloud: solved(1) });
    await t.engine.signIn("me");
    const calls = t.store.updateCalls;
    await t.engine.flush();
    expect(t.store.updateCalls).toBe(calls);
  });

  it("does not lose a level another device finished at the same moment", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    t.state.local = solved(2);
    // Another device saves level 7 after we decided what to send but before our write lands.
    t.store.concurrentWriter = () => {
      t.store.data = { ...(t.store.data ?? EMPTY_SAVE), progress: { ...t.store.data?.progress, "lvl-7": { bestMoves: 9, completedAt: "2026-12-03T10:00:00.000Z", completions: 1 } } };
    };
    await t.engine.syncNow();
    expect(Object.keys(t.store.data?.progress ?? {}).sort()).toEqual(["lvl-1", "lvl-2", "lvl-7"]);
    expect(Object.keys(t.state.local.progress)).toContain("lvl-7");
  });

  it("never runs two syncs at once", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    await Promise.all([t.engine.syncNow(), t.engine.syncNow(), t.engine.syncNow()]);
    expect(t.store.maxConcurrent).toBe(1);
  });

  it("pulls other devices' changes when the tab returns, at most once a minute", async () => {
    const t = setup({ cloud: solved(1) });
    await t.engine.signIn("me");
    t.store.data = solved(5);
    await t.engine.refresh();
    expect(count(t.state.local)).toBe(1);
    await vi.advanceTimersByTimeAsync(MIN_PULL_INTERVAL_MS + 1);
    await t.engine.refresh();
    expect(count(t.state.local)).toBe(5);
  });
});

describe("failures", () => {
  it("shows offline, retries by itself with a growing delay, and recovers", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    t.store.failWith("offline", 2);
    t.engine.localChanged();
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS);
    expect(t.engine.getStatus().kind).toBe("offline");
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0]);
    expect(t.engine.getStatus().kind).toBe("offline");
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[1]);
    expect(t.engine.getStatus().kind).toBe("synced");
  });

  it("does not retry a refusal: permission and quota errors need the player or time", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    t.store.failWith("permission", 1);
    await t.engine.syncNow();
    expect(t.engine.getStatus()).toEqual({ kind: "error", code: "permission" });
    const calls = t.store.updateCalls;
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[3] * 2);
    expect(t.store.updateCalls).toBe(calls);
  });

  it("keeps the device's data intact when a sync fails", async () => {
    const t = setup({ local: solved(4), cloud: solved(1), boundUid: "me" });
    t.store.failWith("offline");
    await t.engine.signIn("me");
    expect(count(t.state.local)).toBe(4);
  });

  it("turns unexpected errors into an 'unknown' status instead of throwing", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    t.state.local = solved(2);
    t.store.updateSave = () => Promise.reject(new Error("surprise"));
    await expect(t.engine.syncNow()).resolves.toEqual({ kind: "error", code: "unknown" });
  });
});

describe("signing out and deleting", () => {
  it("sign out and keep: uploads the last changes first, then forgets the account", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    t.state.local = solved(3);
    await t.engine.signOut(true);
    expect(count(t.store.data)).toBe(3);
    expect(count(t.state.local)).toBe(3);
    expect(t.state.cleared).toBe(false);
    expect(t.engine.getStatus().kind).toBe("idle");
  });

  it("sign out and remove: the cloud keeps everything, this computer is emptied", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    t.state.local = solved(3);
    await t.engine.signOut(false);
    expect(count(t.store.data)).toBe(3);
    expect(t.state.cleared).toBe(true);
    expect(count(t.state.local)).toBe(0);
  });

  it("never removes local data when the last upload failed", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    t.state.local = solved(3);
    t.store.failWith("offline");
    await t.engine.signOut(false);
    expect(t.state.cleared).toBe(false);
    expect(count(t.state.local)).toBe(3);
    expect(t.engine.getStatus().kind).toBe("offline");
  });

  it("stops uploading after sign out", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    await t.engine.signOut(true);
    const calls = t.store.updateCalls;
    t.engine.localChanged();
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS * 2);
    expect(t.store.updateCalls).toBe(calls);
  });

  it("delete account data: empties the cloud, keeps this device, and unbinds it", async () => {
    const t = setup({ local: solved(3), cloud: solved(3), boundUid: "me" });
    await t.engine.signIn("me");
    await t.engine.deleteCloudData();
    expect(t.store.deleted).toBe(true);
    expect(t.store.data).toBeUndefined();
    expect(count(t.state.local)).toBe(3);
    expect(t.meta.current.boundUid).toBeUndefined();
    expect(t.engine.getStatus().kind).toBe("idle");
  });

  it("delete account data: reports the failure and keeps everything when the cloud refuses", async () => {
    const t = setup({ local: solved(3), cloud: solved(3), boundUid: "me" });
    await t.engine.signIn("me");
    t.store.failWith("permission", 1);
    await expect(t.engine.deleteCloudData()).rejects.toThrow();
    expect(count(t.store.data)).toBe(3);
    expect(t.meta.current.boundUid).toBe("me");
  });
});

describe("cleaning up old safety copies", () => {
  it("deletes expired safety copies once after the first successful sync of a session", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    expect(t.store.purgeCalls).toHaveLength(1);
    expect(t.store.purgeCalls[0]?.getTime()).toBe(Date.now());
    await t.engine.syncNow();
    await t.engine.syncNow();
    expect(t.store.purgeCalls).toHaveLength(1);
  });

  it("waits for the player's choice: nothing is cleaned up while the dialog is open", async () => {
    const t = setup({ local: solved(2), cloud: solved(400) });
    await t.engine.signIn("me");
    expect(t.store.purgeCalls).toHaveLength(0);
    await t.engine.resolveChoice("combine");
    expect(t.store.purgeCalls).toHaveLength(1);
  });

  it("never lets a failing cleanup disturb the sync", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    t.store.failPurge = true;
    const status = await t.engine.signIn("me");
    expect(status.kind).toBe("synced");
    expect(t.engine.getStatus().kind).toBe("synced");
  });

  it("does not run when the sync itself failed", async () => {
    const t = setup({ cloud: solved(1), boundUid: "me" });
    t.store.failWith("offline");
    await t.engine.signIn("me");
    expect(t.store.purgeCalls).toHaveLength(0);
  });
});

describe("hints given by friends", () => {
  it("credits claimed gifts to this device after a successful sync", async () => {
    const t = setup({ local: solved(2), boundUid: "me" });
    t.store.pendingGifts = 2;
    const heard: number[] = [];
    t.engine.subscribeGifts((n) => heard.push(n));
    await t.engine.signIn("me");
    expect(t.state.gifted).toBe(2);
    expect(heard).toEqual([2]);
    expect(t.store.pendingGifts).toBe(0);
  });

  it("credits nothing when there are no gifts", async () => {
    const t = setup({ local: solved(1), boundUid: "me" });
    await t.engine.signIn("me");
    expect(t.state.gifted).toBe(0);
  });

  it("never claims gifts while the player still has to choose a save", async () => {
    const t = setup({ local: solved(3), cloud: solved(9) });
    t.store.pendingGifts = 3;
    const status = await t.engine.signIn("me");
    expect(status.kind).toBe("needs-choice");
    expect(t.store.claimCalls).toBe(0);
    expect(t.state.gifted).toBe(0);
  });

  it("does not turn a failed claim into a sync error", async () => {
    const t = setup({ local: solved(1), boundUid: "me" });
    t.store.claimGifts = () => Promise.reject(new Error("boom"));
    const status = await t.engine.signIn("me");
    expect(status.kind).toBe("synced");
    expect(t.state.gifted).toBe(0);
  });
});
