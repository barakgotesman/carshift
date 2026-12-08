import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CloudSyncProvider } from "../../src/app/providers/CloudSyncProvider";
import { ProgressProvider } from "../../src/app/providers/ProgressProvider";
import { useCloudSync } from "../../src/hooks/useCloudSync";
import { useProgress } from "../../src/hooks/useProgress";
import type { CloudBackend, CloudUser } from "../../src/services/cloud/cloud-backend";
import { CloudError } from "../../src/services/cloud/cloud-store";
import { closeDbForTests, DB_NAME } from "../../src/storage/indexed-db";
import { progressRepository } from "../../src/storage/progress-repository";
import { syncMetaRepository } from "../../src/storage/sync-meta-repository";
import { FakeCloudStore, solved } from "../helpers/fake-cloud";

/** Closes the shared connection and deletes the database between tests. */
async function wipe(): Promise<void> {
  await closeDbForTests();
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

/** A backend whose sign-in is a switch the test controls. */
function fakeBackend(store: FakeCloudStore, options: { startSignedIn?: boolean; cancelSignIn?: boolean } = {}) {
  let listener: ((user: CloudUser | null) => void) | undefined;
  let user: CloudUser | null = options.startSignedIn ? { uid: "me" } : null;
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
      user = { uid: "me" };
      listener?.(user);
    }),
    signOut: vi.fn(async () => {
      user = null;
      listener?.(null);
    }),
    reauthenticate: vi.fn(async () => undefined),
    deleteAccount: vi.fn(async () => undefined),
  };
  const backend: CloudBackend = { auth, createStore: () => store };
  return { backend, auth };
}

/** Shows cloud state and exposes the actions as buttons. */
function Probe() {
  const cloud = useCloudSync();
  const { progress } = useProgress();
  return (
    <div>
      <p data-testid="status">{cloud.status.kind}</p>
      <p data-testid="signed-in">{String(cloud.signedIn)}</p>
      <p data-testid="solved">{Object.keys(progress).length}</p>
      <button onClick={() => void cloud.signIn()}>sign-in</button>
      <button onClick={() => void cloud.signOut(true)}>sign-out-keep</button>
      <button onClick={() => void cloud.signOut(false)}>sign-out-remove</button>
      <button onClick={() => void cloud.resolveChoice("use-cloud")}>use-cloud</button>
      <button onClick={() => void cloud.resolveChoice("cancel")}>cancel</button>
      <button onClick={() => void cloud.deleteAccount()}>delete-account</button>
    </div>
  );
}

/** Renders the provider around the probe. */
function mount(props: { available?: boolean; loadBackend: () => Promise<CloudBackend | undefined> }) {
  return render(
    <CloudSyncProvider available={props.available ?? true} loadBackend={props.loadBackend}>
      <ProgressProvider>
        <Probe />
      </ProgressProvider>
    </CloudSyncProvider>,
  );
}

const status = () => screen.getByTestId("status").textContent;

beforeEach(async () => {
  window.localStorage.clear();
  await wipe();
});
afterEach(async () => {
  cleanup();
  await wipe();
});

describe("CloudSyncProvider", () => {
  it("never loads the cloud code for a player who never signs in", async () => {
    const loadBackend = vi.fn(async () => undefined);
    mount({ loadBackend });
    await act(async () => {});
    expect(loadBackend).not.toHaveBeenCalled();
    expect(status()).toBe("idle");
  });

  it("does nothing when cloud save is not available in this build", async () => {
    const loadBackend = vi.fn(async () => undefined);
    mount({ available: false, loadBackend });
    fireEvent.click(screen.getByText("sign-in"));
    await act(async () => {});
    expect(loadBackend).not.toHaveBeenCalled();
    expect(screen.getByTestId("signed-in").textContent).toBe("false");
  });

  it("signs in, loads the cloud save onto a fresh device, and the screens show it without a reload", async () => {
    const store = new FakeCloudStore(solved(7));
    const { backend } = fakeBackend(store);
    mount({ loadBackend: async () => backend });
    expect(screen.getByTestId("solved").textContent).toBe("0");
    fireEvent.click(screen.getByText("sign-in"));
    await waitFor(() => expect(status()).toBe("synced"));
    await waitFor(() => expect(screen.getByTestId("solved").textContent).toBe("7"));
    expect(screen.getByTestId("signed-in").textContent).toBe("true");
    expect(syncMetaRepository.load()).toMatchObject({ boundUid: "me", signedIn: true });
  });

  it("stops at the choice when this device and the cloud differ, and cancelling signs out untouched", async () => {
    await progressRepository.saveProgress({ levelId: "lvl-1", bestMoves: 3, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 });
    const store = new FakeCloudStore(solved(50));
    const { backend, auth } = fakeBackend(store);
    mount({ loadBackend: async () => backend });
    fireEvent.click(screen.getByText("sign-in"));
    await waitFor(() => expect(status()).toBe("needs-choice"));
    // Nothing has changed on either side yet.
    expect((await progressRepository.getAllProgress()).map((p) => p.levelId)).toEqual(["lvl-1"]);
    expect(Object.keys(store.data?.progress ?? {})).toHaveLength(50);

    fireEvent.click(screen.getByText("cancel"));
    await waitFor(() => expect(auth.signOut).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByTestId("signed-in").textContent).toBe("false"));
    expect(status()).toBe("idle");
    expect(Object.keys(store.data?.progress ?? {})).toHaveLength(50);
  });

  it("use my cloud save replaces this device and shows the cloud progress", async () => {
    await progressRepository.saveProgress({ levelId: "lvl-1", bestMoves: 3, completedAt: "2026-12-01T10:00:00.000Z", completions: 1 });
    const store = new FakeCloudStore(solved(50));
    const { backend } = fakeBackend(store);
    mount({ loadBackend: async () => backend });
    fireEvent.click(screen.getByText("sign-in"));
    await waitFor(() => expect(status()).toBe("needs-choice"));
    fireEvent.click(screen.getByText("use-cloud"));
    await waitFor(() => expect(screen.getByTestId("solved").textContent).toBe("50"));
    expect(status()).toBe("synced");
  });

  it("treats closing the sign-in window as a normal choice, not an error", async () => {
    const { backend } = fakeBackend(new FakeCloudStore(), { cancelSignIn: true });
    mount({ loadBackend: async () => backend });
    fireEvent.click(screen.getByText("sign-in"));
    await act(async () => {});
    expect(status()).toBe("idle");
  });

  it("restores the session at start-up for a player who was signed in, without a click", async () => {
    syncMetaRepository.save({ stamps: {}, deletedMaps: {}, signedIn: true, boundUid: "me" });
    const store = new FakeCloudStore(solved(4));
    const { backend } = fakeBackend(store, { startSignedIn: true });
    const loadBackend = vi.fn(async () => backend);
    mount({ loadBackend });
    await waitFor(() => expect(loadBackend).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId("solved").textContent).toBe("4"));
  });

  it("sign out (keep) uploads, signs out of the account and forgets the session", async () => {
    const store = new FakeCloudStore(solved(2));
    const { backend, auth } = fakeBackend(store);
    mount({ loadBackend: async () => backend });
    fireEvent.click(screen.getByText("sign-in"));
    await waitFor(() => expect(status()).toBe("synced"));
    fireEvent.click(screen.getByText("sign-out-keep"));
    await waitFor(() => expect(auth.signOut).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByTestId("signed-in").textContent).toBe("false"));
    expect(syncMetaRepository.load().signedIn).toBe(false);
    expect(screen.getByTestId("solved").textContent).toBe("2");
  });

  it("sign out (remove) empties this computer and its screens", async () => {
    const store = new FakeCloudStore(solved(2));
    const { backend } = fakeBackend(store);
    mount({ loadBackend: async () => backend });
    fireEvent.click(screen.getByText("sign-in"));
    await waitFor(() => expect(screen.getByTestId("solved").textContent).toBe("2"));
    fireEvent.click(screen.getByText("sign-out-remove"));
    await waitFor(() => expect(screen.getByTestId("solved").textContent).toBe("0"));
    expect(Object.keys(store.data?.progress ?? {})).toHaveLength(2);
  });

  it("uploads a waiting change right away when the page is hidden", async () => {
    const store = new FakeCloudStore(solved(1));
    const { backend } = fakeBackend(store);
    mount({ loadBackend: async () => backend });
    fireEvent.click(screen.getByText("sign-in"));
    await waitFor(() => expect(status()).toBe("synced"));
    await progressRepository.saveProgress({ levelId: "lvl-9", bestMoves: 4, completedAt: "2026-12-02T10:00:00.000Z", completions: 1 });
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(Object.keys(store.data?.progress ?? {})).toContain("lvl-9"));
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  });

  it("delete account: asks for a fresh sign-in, deletes the cloud data and the account, and signs out", async () => {
    const store = new FakeCloudStore(solved(2));
    const { backend, auth } = fakeBackend(store);
    mount({ loadBackend: async () => backend });
    fireEvent.click(screen.getByText("sign-in"));
    await waitFor(() => expect(status()).toBe("synced"));
    fireEvent.click(screen.getByText("delete-account"));
    await waitFor(() => expect(auth.deleteAccount).toHaveBeenCalled());
    expect(auth.reauthenticate).toHaveBeenCalled();
    expect(store.deleted).toBe(true);
    await waitFor(() => expect(screen.getByTestId("signed-in").textContent).toBe("false"));
  });
});
