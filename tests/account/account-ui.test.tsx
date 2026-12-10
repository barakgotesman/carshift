import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AchievementProvider } from "../../src/app/providers/AchievementProvider";
import { CloudSyncProvider } from "../../src/app/providers/CloudSyncProvider";
import { I18nProvider } from "../../src/app/providers/I18nProvider";
import { ProgressProvider } from "../../src/app/providers/ProgressProvider";
import { SettingsProvider } from "../../src/app/providers/SettingsProvider";
import { AccountPage } from "../../src/features/account/AccountPage";
import { CloudSavePanel } from "../../src/features/settings/CloudSavePanel";
import { AccountButton } from "../../src/features/cloud/AccountButton";
import { closeDbForTests, DB_NAME } from "../../src/storage/indexed-db";
import { DEFAULT_SETTINGS, settingsRepository } from "../../src/storage/settings-repository";
import { syncMetaRepository } from "../../src/storage/sync-meta-repository";
import { FakeCloudStore, fakeBackend, solved } from "../helpers/fake-cloud";

const TOKEN = "abcdefghijklmnopqrstuv";

/** Deletes the shared database between tests. */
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
  vi.stubGlobal("fetch", vi.fn());
  await wipe();
});
afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  await wipe();
});

/** Providers the account screens need, with a controllable fake backend. */
function Everything({
  children,
  available = true,
  signedIn = false,
  profile,
}: {
  children: ReactNode;
  available?: boolean;
  signedIn?: boolean;
  profile?: { displayName?: string; photoURL?: string; memberSince?: string };
}) {
  const made = fakeBackend(new FakeCloudStore(solved(3)), { startSignedIn: signedIn, profile });
  // The provider restores a session only when an earlier visit recorded one.
  if (signedIn) syncMetaRepository.save({ ...syncMetaRepository.load(), signedIn: true });
  return (
    <SettingsProvider>
      <I18nProvider>
        <CloudSyncProvider available={available} loadBackend={async () => made.backend}>
          <ProgressProvider>
            <AchievementProvider>
              <MemoryRouter>
                <Routes>
                  <Route path="/" element={children} />
                  <Route path="/me" element={<p>personal area</p>} />
                </Routes>
              </MemoryRouter>
            </AchievementProvider>
          </ProgressProvider>
        </CloudSyncProvider>
      </I18nProvider>
    </SettingsProvider>
  );
}

describe("the header account button", () => {
  it("is hidden when cloud save is not available", () => {
    render(
      <Everything available={false}>
        <AccountButton />
      </Everything>,
    );
    expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
    expect(screen.queryByRole("link", { name: "My account" })).toBeNull();
  });

  it("offers Sign in to a signed-out player", async () => {
    render(
      <Everything>
        <AccountButton />
      </Everything>,
    );
    expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("shows the player's initial as a link to the personal area once signed in", async () => {
    render(
      <Everything signedIn profile={{ displayName: "Dana Levi" }}>
        <AccountButton />
      </Everything>,
    );
    const link = await screen.findByRole("link", { name: "My account" });
    expect(link).toHaveAttribute("href", "/me");
    expect(link).toHaveTextContent("D");
  });

  it("shows the Google photo when there is one", async () => {
    const { container } = render(
      <Everything signedIn profile={{ displayName: "Dana", photoURL: "https://example.com/p.png" }}>
        <AccountButton />
      </Everything>,
    );
    await screen.findByRole("link", { name: "My account" });
    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.com/p.png");
  });
});

describe("the personal area", () => {
  it("shows name, since when the player registered, hints and the friend link", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify({ token: TOKEN }), { status: 200 }));
    render(
      <Everything signedIn profile={{ displayName: "Dana Levi", memberSince: "2026-03-15T10:00:00.000Z" }}>
        <AccountPage />
      </Everything>,
    );
    expect(await screen.findByRole("heading", { level: 1, name: "My account" })).toBeInTheDocument();
    expect(await screen.findByText("Dana Levi")).toBeInTheDocument();
    expect(screen.getByText("Member since 15 March 2026")).toBeInTheDocument();
    expect(screen.getByText("Signed in with Google")).toBeInTheDocument();
    // Hints notice and the private link, fetched without a click.
    expect(screen.getByText(/hints ready/)).toBeInTheDocument();
    expect(await screen.findByDisplayValue(new RegExp(`#/help/${TOKEN}$`))).toBeInTheDocument();
    // The request used the player's sign-in token.
    const init = vi.mocked(fetch).mock.calls[0]![1] as RequestInit;
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer fake-id-token");
  });

  it("omits the member-since line when the date is unknown", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ token: TOKEN }), { status: 200 }));
    render(
      <Everything signedIn profile={{ displayName: "Dana Levi" }}>
        <AccountPage />
      </Everything>,
    );
    await screen.findByText("Dana Levi");
    expect(screen.queryByText(/Member since/)).toBeNull();
  });

  it("invites a signed-out player to sign in and fetches no link", async () => {
    render(
      <Everything>
        <AccountPage />
      </Everything>,
    );
    expect(await screen.findByRole("heading", { level: 1, name: "My account" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Sign in/ }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Member since/)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps the cloud save controls (sign out) within reach", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ token: TOKEN }), { status: 200 }));
    render(
      <Everything signedIn profile={{ displayName: "Dana Levi" }}>
        <AccountPage />
      </Everything>,
    );
    await screen.findByText("Dana Levi");
    expect(await screen.findByRole("button", { name: "Sign out" })).toBeInTheDocument();
    // The name is shown once (the cloud panel's own copy is hidden here).
    expect(screen.getAllByText("Dana Levi")).toHaveLength(1);
  });

  it("formats the date in Hebrew when the language is Hebrew", async () => {
    settingsRepository.save({ ...DEFAULT_SETTINGS, language: "he" });
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ token: TOKEN }), { status: 200 }));
    render(
      <Everything signedIn profile={{ displayName: "דנה", memberSince: "2026-03-15T10:00:00.000Z" }}>
        <AccountPage />
      </Everything>,
    );
    expect(await screen.findByRole("heading", { level: 1, name: "האזור האישי" })).toBeInTheDocument();
    const line = await screen.findByText(/חבר\/ה מאז/);
    expect(line).toHaveTextContent("2026");
    expect(within(line.closest("section") as HTMLElement).getByText("דנה")).toBeInTheDocument();
  });
});

describe("the cloud save panel is never shown twice", () => {
  it("is a short summary with a link to the personal area on Settings when signed in", async () => {
    render(
      <Everything signedIn profile={{ displayName: "Dana Levi" }}>
        <CloudSavePanel compactWhenSignedIn />
      </Everything>,
    );
    // The signed-out panel renders first; wait for the restored sign-in to turn it into the summary.
    expect(await screen.findByRole("link", { name: "Manage in my account" })).toHaveAttribute("href", "/me");
    expect(screen.getByRole("heading", { level: 2, name: "Cloud save" })).toBeInTheDocument();
    // The full controls live only in the personal area.
    expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Sync now" })).toBeNull();
  });

  it("is still the full panel on Settings when signed out (that is where sign-in is explained)", async () => {
    render(
      <Everything>
        <CloudSavePanel compactWhenSignedIn />
      </Everything>,
    );
    expect(await screen.findByRole("button", { name: /Sign in with Google/ })).toBeInTheDocument();
  });

  it("appears once in the personal area when signed in, and not at all when signed out", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ token: TOKEN }), { status: 200 }));
    const signedIn = render(
      <Everything signedIn profile={{ displayName: "Dana Levi" }}>
        <AccountPage />
      </Everything>,
    );
    await screen.findByRole("button", { name: "Sign out" });
    expect(screen.getAllByRole("heading", { level: 2, name: "Cloud save" })).toHaveLength(1);
    signedIn.unmount();
    render(
      <Everything>
        <AccountPage />
      </Everything>,
    );
    await screen.findByRole("heading", { level: 1, name: "My account" });
    expect(screen.queryByRole("heading", { name: "Cloud save" })).toBeNull();
  });
});
