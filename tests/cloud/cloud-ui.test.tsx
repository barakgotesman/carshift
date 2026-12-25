import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CloudSyncProvider } from "../../src/app/providers/CloudSyncProvider";
import { I18nProvider } from "../../src/app/providers/I18nProvider";
import { ProgressProvider } from "../../src/app/providers/ProgressProvider";
import { SettingsProvider } from "../../src/app/providers/SettingsProvider";
import { CloudStatusIcon } from "../../src/features/cloud/CloudStatusIcon";
import { DeleteAccountDialog } from "../../src/features/cloud/DeleteAccountDialog";
import { SignInPrompt } from "../../src/features/cloud/SignInPrompt";
import { SignOutDialog } from "../../src/features/cloud/SignOutDialog";
import { SyncChoiceDialog } from "../../src/features/cloud/SyncChoiceDialog";
import { formatSyncTime, indicatorFor, statusMessageKey } from "../../src/features/cloud/status-text";
import { PrivacyPage } from "../../src/features/privacy/PrivacyPage";
import { CloudSavePanel } from "../../src/features/settings/CloudSavePanel";
import en from "../../src/i18n/locales/en.json";
import he from "../../src/i18n/locales/he.json";
import { CloudError } from "../../src/services/cloud/cloud-store";
import type { PendingChoice, SyncStatus } from "../../src/services/cloud/sync-engine";
import { deviceBackupRepository } from "../../src/storage/device-backup-repository";
import { closeDbForTests, DB_NAME } from "../../src/storage/indexed-db";
import { progressRepository } from "../../src/storage/progress-repository";
import { DEFAULT_SETTINGS, settingsRepository } from "../../src/storage/settings-repository";
import { syncMetaRepository } from "../../src/storage/sync-meta-repository";
import { FakeCloudStore, fakeBackend, solved } from "../helpers/fake-cloud";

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

beforeEach(async () => {
  window.localStorage.clear();
  document.documentElement.dir = "";
  await wipe();
});
afterEach(async () => {
  cleanup();
  await wipe();
});

/** Settings and translations, which every piece of UI needs. */
function Basics({ children }: { children: ReactNode }) {
  return (
    <SettingsProvider>
      <I18nProvider>{children}</I18nProvider>
    </SettingsProvider>
  );
}

/** Everything the panel, icon and prompt need, with a controllable fake backend. */
function Everything({ children, available = true, backend }: { children: ReactNode; available?: boolean; backend?: ReturnType<typeof fakeBackend> }) {
  const made = backend ?? fakeBackend(new FakeCloudStore(solved(3)));
  return (
    <Basics>
      <CloudSyncProvider available={available} loadBackend={async () => made.backend}>
        <ProgressProvider>
          <MemoryRouter>{children}</MemoryRouter>
        </ProgressProvider>
      </CloudSyncProvider>
    </Basics>
  );
}

const pending: PendingChoice = {
  reason: "first-sync",
  recommended: "use-cloud",
  localSummary: { solved: 2, highestLevel: 2, maps: 0, hasData: true, lastActivity: "2026-12-08T10:00:00.000Z" },
  cloudSummary: { solved: 400, highestLevel: 400, maps: 3, hasData: true, lastActivity: "2026-12-03T10:00:00.000Z" },
};

describe("SyncChoiceDialog", () => {
  it("shows both saves side by side and suggests one without preselecting it", () => {
    render(
      <Basics>
        <SyncChoiceDialog pending={pending} onChoose={() => undefined} />
      </Basics>,
    );
    const dialog = screen.getByRole("dialog", { name: en["choice.title"] });
    expect(dialog).toHaveFocus();
    const table = within(dialog).getByRole("table");
    expect(within(table).getByRole("row", { name: new RegExp(en["choice.levels"]) })).toHaveTextContent("2");
    expect(within(table).getByRole("row", { name: new RegExp(en["choice.levels"]) })).toHaveTextContent("400");
    expect(within(table).getByRole("row", { name: new RegExp(en["choice.maps"]) })).toHaveTextContent("3");
    // The suggestion is stated in words, and only on one option.
    expect(screen.getAllByText(new RegExp(en["choice.recommended"]))).toHaveLength(1);
    expect(screen.getByRole("button", { name: `${en["choice.useCloud"]} · ${en["choice.recommended"]}` })).toBeInTheDocument();
    expect(screen.getByText(en["choice.useCloudNote"])).toBeInTheDocument();
  });

  it("explains why it is asking, for a first sync and for another account", () => {
    const { rerender } = render(
      <Basics>
        <SyncChoiceDialog pending={pending} onChoose={() => undefined} />
      </Basics>,
    );
    expect(screen.getByText(en["choice.firstSync"])).toBeInTheDocument();
    rerender(
      <Basics>
        <SyncChoiceDialog pending={{ ...pending, reason: "other-account" }} onChoose={() => undefined} />
      </Basics>,
    );
    expect(screen.getByText(en["choice.otherAccount"])).toBeInTheDocument();
  });

  it("sends the player's choice, once", async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    render(
      <Basics>
        <SyncChoiceDialog pending={pending} onChoose={onChoose} />
      </Basics>,
    );
    const combine = screen.getByRole("button", { name: en["choice.combine"] });
    await user.click(combine);
    await user.click(combine);
    expect(onChoose).toHaveBeenCalledTimes(1);
    expect(onChoose).toHaveBeenCalledWith("combine");
  });

  it("asks a second time before replacing the cloud save, and names what will be replaced", async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    render(
      <Basics>
        <SyncChoiceDialog pending={pending} onChoose={onChoose} />
      </Basics>,
    );
    await user.click(screen.getByRole("button", { name: en["choice.keepDevice"] }));
    expect(onChoose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: en["choice.confirmTitle"] })).toBeInTheDocument();
    expect(screen.getByText("400 solved levels and 3 maps in your cloud save will be replaced. A copy is kept for 30 days.")).toBeInTheDocument();

    // Back returns to the question without sending anything.
    await user.click(screen.getByRole("button", { name: en["choice.confirmBack"] }));
    expect(screen.getByRole("dialog", { name: en["choice.title"] })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: en["choice.keepDevice"] }));
    await user.click(screen.getByRole("button", { name: en["choice.confirmYes"] }));
    expect(onChoose).toHaveBeenCalledWith("keep-device");
  });

  it("treats Escape as Cancel", async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    render(
      <Basics>
        <SyncChoiceDialog pending={pending} onChoose={onChoose} />
      </Basics>,
    );
    await user.keyboard("{Escape}");
    expect(onChoose).toHaveBeenCalledWith("cancel");
  });

  it("reads in Hebrew, right to left", () => {
    settingsRepository.save({ ...DEFAULT_SETTINGS, language: "he" });
    render(
      <Basics>
        <SyncChoiceDialog pending={pending} onChoose={() => undefined} />
      </Basics>,
    );
    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getByRole("dialog", { name: he["choice.title"] })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: he["choice.cancel"] })).toBeInTheDocument();
  });
});

describe("SignOutDialog", () => {
  it("offers keep, remove and cancel, and reports which", async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    const onCancel = vi.fn();
    render(
      <Basics>
        <SignOutDialog onChoose={onChoose} onCancel={onCancel} />
      </Basics>,
    );
    expect(screen.getByRole("dialog", { name: en["signout.title"] })).toBeInTheDocument();
    expect(screen.getByText(en["signout.removeNote"])).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en["signout.keep"] }));
    await user.click(screen.getByRole("button", { name: en["signout.remove"] }));
    expect(onChoose.mock.calls).toEqual([[true], [false]]);
    await user.click(screen.getByRole("button", { name: en["signout.cancel"] }));
    await user.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});

describe("DeleteAccountDialog", () => {
  it("closes after a successful deletion", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn(async () => undefined);
    const onClose = vi.fn();
    render(
      <Basics>
        <DeleteAccountDialog onConfirm={onConfirm} onClose={onClose} />
      </Basics>,
    );
    await user.click(screen.getByRole("button", { name: en["delete.confirm"] }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("stays open with a message when deleting fails", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Basics>
        <DeleteAccountDialog onConfirm={() => Promise.reject(new CloudError("offline", "x"))} onClose={onClose} />
      </Basics>,
    );
    await user.click(screen.getByRole("button", { name: en["delete.confirm"] }));
    expect(await screen.findByText(en["delete.failed"])).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: en["delete.confirm"] })).toBeEnabled();
  });

  it("stays quiet when the player backs out of the fresh sign-in", async () => {
    const user = userEvent.setup();
    render(
      <Basics>
        <DeleteAccountDialog onConfirm={() => Promise.reject(new CloudError("sign-in-cancelled", "x"))} onClose={() => undefined} />
      </Basics>,
    );
    await user.click(screen.getByRole("button", { name: en["delete.confirm"] }));
    await waitFor(() => expect(screen.getByRole("button", { name: en["delete.confirm"] })).toBeEnabled());
    expect(screen.queryByText(en["delete.failed"])).not.toBeInTheDocument();
  });

  it("warns that it cannot be undone and cancels with Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Basics>
        <DeleteAccountDialog onConfirm={async () => undefined} onClose={onClose} />
      </Basics>,
    );
    expect(screen.getByText(en["delete.body"])).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});

describe("CloudSavePanel", () => {
  it("says cloud save is unavailable when this build has no Firebase settings", () => {
    render(
      <Everything available={false}>
        <CloudSavePanel />
      </Everything>,
    );
    expect(screen.getByText(en["cloud.unavailable"])).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: en["cloud.signIn"] })).not.toBeInTheDocument();
  });

  it("explains the optional account and offers sign-in when signed out", () => {
    render(
      <Everything>
        <CloudSavePanel />
      </Everything>,
    );
    expect(screen.getByText(en["cloud.intro"])).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en["cloud.signIn"] })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: en["cloud.privacyLink"] })).toHaveAttribute("href", "/privacy");
  });

  it("signs in and then shows the state and the account actions", async () => {
    const user = userEvent.setup();
    render(
      <Everything>
        <CloudSavePanel />
      </Everything>,
    );
    await user.click(screen.getByRole("button", { name: en["cloud.signIn"] }));
    expect(await screen.findByText(en["cloud.signedIn"])).toBeInTheDocument();
    expect(await screen.findByText(/Saved to the cloud/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en["cloud.syncNow"] })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en["cloud.signOut"] })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en["cloud.delete"] })).toBeInTheDocument();
    // Name, email and photo are never shown.
    expect(screen.queryByText(/@/)).not.toBeInTheDocument();
  });

  it("signs out through the dialog", async () => {
    const user = userEvent.setup();
    const made = fakeBackend(new FakeCloudStore(solved(3)));
    render(
      <Everything backend={made}>
        <CloudSavePanel />
      </Everything>,
    );
    await user.click(screen.getByRole("button", { name: en["cloud.signIn"] }));
    await screen.findByText(/Saved to the cloud/);
    await user.click(screen.getByRole("button", { name: en["cloud.signOut"] }));
    expect(screen.getByRole("dialog", { name: en["signout.title"] })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en["signout.keep"] }));
    await waitFor(() => expect(made.auth.signOut).toHaveBeenCalled());
    expect(await screen.findByRole("button", { name: en["cloud.signIn"] })).toBeInTheDocument();
  });

  it("deletes the account through the dialog", async () => {
    const user = userEvent.setup();
    const store = new FakeCloudStore(solved(3));
    const made = fakeBackend(store);
    render(
      <Everything backend={made}>
        <CloudSavePanel />
      </Everything>,
    );
    await user.click(screen.getByRole("button", { name: en["cloud.signIn"] }));
    await screen.findByText(/Saved to the cloud/);
    await user.click(screen.getByRole("button", { name: en["cloud.delete"] }));
    // The panel's own button has the same label, so answer inside the open dialog.
    const dialog = screen.getByRole("dialog", { name: en["delete.title"] });
    await user.click(within(dialog).getByRole("button", { name: en["delete.confirm"] }));
    await waitFor(() => expect(made.auth.deleteAccount).toHaveBeenCalled());
    expect(store.deleted).toBe(true);
  });

  it("offers to bring back the progress a 'use my cloud save' choice replaced, and adds it back", async () => {
    const user = userEvent.setup();
    const kept = solved(5);
    deviceBackupRepository.save(kept, new Date());
    render(
      <Everything available={false}>
        <CloudSavePanel />
      </Everything>,
    );
    // The restore offer needs a panel that is not the "unavailable" note.
    cleanup();
    render(
      <Everything>
        <CloudSavePanel />
      </Everything>,
    );
    await user.click(screen.getByRole("button", { name: /Restore the progress this device had before/ }));
    expect(await screen.findByText(en["cloud.restoreDone"])).toBeInTheDocument();
    expect((await progressRepository.getAllProgress()).map((p) => p.levelId).sort()).toEqual(Object.keys(kept.progress).sort());
    expect(screen.queryByRole("button", { name: /Restore the progress/ })).not.toBeInTheDocument();
  });

  it("shows an error in words with a way to try again when sign-in fails", async () => {
    const user = userEvent.setup();
    const made = fakeBackend(new FakeCloudStore());
    made.auth.signInWithGoogle.mockRejectedValueOnce(new CloudError("permission", "no"));
    render(
      <Everything backend={made}>
        <CloudSavePanel />
      </Everything>,
    );
    await user.click(screen.getByRole("button", { name: en["cloud.signIn"] }));
    expect(await screen.findByText(en["cloud.error.permission"])).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en["cloud.signIn"] })).toBeInTheDocument();
  });
});

describe("CloudSavePanel: who is signed in", () => {
  /** Signs in through the panel with a fake account that has the given profile. */
  async function signInAs(profile: { displayName?: string; photoURL?: string }) {
    const user = userEvent.setup();
    render(
      <Everything backend={fakeBackend(new FakeCloudStore(solved(3)), { profile })}>
        <CloudSavePanel />
      </Everything>,
    );
    await user.click(screen.getByRole("button", { name: en["cloud.signIn"] }));
    await screen.findByText(en["cloud.signedIn"]);
  }

  it("shows the Google name and photo once signed in", async () => {
    await signInAs({ displayName: "Barak Gotesman", photoURL: "https://lh3.example.com/photo.jpg" });
    expect(screen.getByText("Barak Gotesman")).toBeInTheDocument();
    const photo = document.querySelector("img");
    expect(photo).toHaveAttribute("src", "https://lh3.example.com/photo.jpg");
    // Decorative (the name is beside it) and sent without a referrer.
    expect(photo).toHaveAttribute("alt", "");
    expect(photo).toHaveAttribute("referrerpolicy", "no-referrer");
  });

  it("falls back to the first letter of the name when there is no photo, or the photo does not load", async () => {
    await signInAs({ displayName: "Dana Levi" });
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText("D")).toBeInTheDocument();
    cleanup();

    await signInAs({ displayName: "Dana Levi", photoURL: "https://lh3.example.com/broken.jpg" });
    const photo = document.querySelector("img");
    expect(photo).not.toBeNull();
    fireEvent.error(photo as Element);
    await waitFor(() => expect(document.querySelector("img")).toBeNull());
    expect(screen.getByText("D")).toBeInTheDocument();
  });

  it("still works for an account with no name or photo, and never shows an email", async () => {
    await signInAs({});
    expect(screen.getByText(en["cloud.signedIn"])).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
    expect(screen.queryByText(/@/)).not.toBeInTheDocument();
  });

  it("shows a Hebrew name from right to left without breaking the layout", async () => {
    await signInAs({ displayName: "ברק גוטסמן" });
    const name = screen.getByText("ברק גוטסמן");
    expect(name).toHaveAttribute("dir", "auto");
  });

  it("drops the name and photo again after signing out", async () => {
    const user = userEvent.setup();
    await signInAs({ displayName: "Barak Gotesman", photoURL: "https://lh3.example.com/photo.jpg" });
    await user.click(screen.getByRole("button", { name: en["cloud.signOut"] }));
    await user.click(screen.getByRole("button", { name: en["signout.keep"] }));
    await screen.findByRole("button", { name: /Sign in with Google/ });
    expect(screen.queryByText("Barak Gotesman")).not.toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
  });

  it("never writes the name or photo to local storage", async () => {
    await signInAs({ displayName: "Barak Gotesman", photoURL: "https://lh3.example.com/photo.jpg" });
    const stored = JSON.stringify(Object.entries(window.localStorage));
    expect(stored).not.toContain("Barak Gotesman");
    expect(stored).not.toContain("photo.jpg");
  });
});

describe("Google logo", () => {
  it("sits on the sign-in key as a decorative SVG, without changing the key's name", () => {
    render(
      <Everything>
        <CloudSavePanel />
      </Everything>,
    );
    const key = screen.getByRole("button", { name: en["cloud.signIn"] });
    const logo = key.querySelector("svg");
    expect(logo).not.toBeNull();
    expect(logo).toHaveAttribute("aria-hidden", "true");
    // The four brand colours are all present.
    const colours = Array.from(key.querySelectorAll("svg path")).map((path) => path.getAttribute("fill"));
    expect(colours).toEqual(["#EA4335", "#4285F4", "#FBBC05", "#34A853"]);
  });
});

describe("CloudStatusIcon", () => {
  it("is hidden when cloud save is unavailable", () => {
    render(
      <Everything available={false}>
        <CloudStatusIcon />
      </Everything>,
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("says signed out, then synced, in its accessible name, and links to Settings", async () => {
    const user = userEvent.setup();
    render(
      <Everything>
        <CloudStatusIcon />
        <CloudSavePanel />
      </Everything>,
    );
    expect(screen.getByRole("link", { name: en["cloud.icon.signedOut"] })).toHaveAttribute("href", "/settings");
    await user.click(screen.getByRole("button", { name: en["cloud.signIn"] }));
    expect(await screen.findByRole("link", { name: en["cloud.icon.synced"] })).toBeInTheDocument();
  });
});

describe("SignInPrompt", () => {
  it("waits until a few levels are done", () => {
    render(
      <Everything>
        <SignInPrompt solved={2} />
      </Everything>,
    );
    expect(screen.queryByText(en["prompt.title"])).not.toBeInTheDocument();
  });

  it("appears after three levels, and 'No thanks' hides it for good", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <Everything>
        <SignInPrompt solved={3} />
      </Everything>,
    );
    expect(screen.getByText(en["prompt.title"])).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en["prompt.no"] }));
    expect(screen.queryByText(en["prompt.title"])).not.toBeInTheDocument();
    expect(syncMetaRepository.load().promptDismissed).toBe(true);
    unmount();
    render(
      <Everything>
        <SignInPrompt solved={50} />
      </Everything>,
    );
    expect(screen.queryByText(en["prompt.title"])).not.toBeInTheDocument();
  });

  it("is never shown when cloud save is unavailable", () => {
    render(
      <Everything available={false}>
        <SignInPrompt solved={50} />
      </Everything>,
    );
    expect(screen.queryByText(en["prompt.title"])).not.toBeInTheDocument();
  });

  it("starts the sign-in from the prompt and disappears once signed in", async () => {
    const user = userEvent.setup();
    const made = fakeBackend(new FakeCloudStore(solved(3)));
    render(
      <Everything backend={made}>
        <SignInPrompt solved={3} />
      </Everything>,
    );
    await user.click(screen.getByRole("button", { name: en["cloud.signIn"] }));
    await waitFor(() => expect(made.auth.signInWithGoogle).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText(en["prompt.title"])).not.toBeInTheDocument());
  });
});

describe("PrivacyPage", () => {
  it("shows every section in English and in Hebrew", () => {
    const { unmount } = render(
      <Basics>
        <MemoryRouter>
          <PrivacyPage />
        </MemoryRouter>
      </Basics>,
    );
    expect(screen.getByRole("heading", { level: 1, name: en["privacy.title"] })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(8);
    expect(screen.getByText(en["privacy.account"])).toBeInTheDocument();
    expect(screen.getByText(en["privacy.together"])).toBeInTheDocument();
    unmount();
    settingsRepository.save({ ...DEFAULT_SETTINGS, language: "he" });
    render(
      <Basics>
        <MemoryRouter>
          <PrivacyPage />
        </MemoryRouter>
      </Basics>,
    );
    expect(screen.getByRole("heading", { level: 1, name: he["privacy.title"] })).toBeInTheDocument();
    expect(screen.getByText(he["privacy.account"])).toBeInTheDocument();
  });
});

describe("status helpers", () => {
  const synced: SyncStatus = { kind: "synced", at: "2026-12-08T10:00:00.000Z" };

  it("describes each state, leaving 'synced' and 'idle' to the caller", () => {
    expect(statusMessageKey({ kind: "syncing" })).toBe("cloud.status.syncing");
    expect(statusMessageKey({ kind: "offline" })).toBe("cloud.status.offline");
    expect(statusMessageKey({ kind: "error", code: "permission" })).toBe("cloud.error.permission");
    expect(statusMessageKey({ kind: "error", code: "quota" })).toBe("cloud.error.quota");
    expect(statusMessageKey({ kind: "error", code: "not-configured" })).toBe("cloud.error.notConfigured");
    expect(statusMessageKey({ kind: "error", code: "backup-failed" })).toBe("cloud.error.backupFailed");
    expect(statusMessageKey({ kind: "error", code: "unknown" })).toBe("cloud.error.unknown");
    expect(statusMessageKey(synced)).toBeUndefined();
    expect(statusMessageKey({ kind: "idle" })).toBeUndefined();
  });

  it("reduces state to an indicator", () => {
    expect(indicatorFor(false, synced)).toBe("signed-out");
    expect(indicatorFor(true, synced)).toBe("synced");
    expect(indicatorFor(true, { kind: "offline" })).toBe("offline");
    expect(indicatorFor(true, { kind: "error", code: "quota" })).toBe("error");
    expect(indicatorFor(true, { kind: "syncing" })).toBe("syncing");
    expect(indicatorFor(true, { kind: "idle" })).toBe("syncing");
  });

  it("shows the time for today and the date for another day", () => {
    const now = new Date("2026-12-08T18:00:00.000Z");
    expect(formatSyncTime("2026-12-08T10:00:00.000Z", "en", now)).toMatch(/\d{1,2}:\d{2}/);
    expect(formatSyncTime("2026-11-01T10:00:00.000Z", "en", now)).toMatch(/Nov/);
  });
});
