import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CloudSyncProvider } from "../../src/app/providers/CloudSyncProvider";
import { I18nProvider } from "../../src/app/providers/I18nProvider";
import { ProgressProvider } from "../../src/app/providers/ProgressProvider";
import { SettingsProvider } from "../../src/app/providers/SettingsProvider";
import { HelpFriendPage } from "../../src/features/friend-hints/HelpFriendPage";
import { FriendHintCard } from "../../src/features/level-select/FriendHintCard";
import { closeDbForTests, DB_NAME } from "../../src/storage/indexed-db";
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

/** Providers the friend-hint screens need, with a controllable fake backend. */
function Everything({ children, available = true, signedIn = false, path = "/" }: { children: ReactNode; available?: boolean; signedIn?: boolean; path?: string }) {
  const made = fakeBackend(new FakeCloudStore(solved(3)), { startSignedIn: signedIn });
  // The provider restores a session only when an earlier visit recorded one.
  if (signedIn) syncMetaRepository.save({ ...syncMetaRepository.load(), signedIn: true });
  return (
    <SettingsProvider>
      <I18nProvider>
        <CloudSyncProvider available={available} loadBackend={async () => made.backend}>
          <ProgressProvider>
            <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
          </ProgressProvider>
        </CloudSyncProvider>
      </I18nProvider>
    </SettingsProvider>
  );
}

/** Makes the next `fetch` answer with a status and JSON body. */
function answer(status: number, body: unknown): void {
  vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
}

describe("the friend page", () => {
  /** Renders the page at a hint-link address. */
  const open = (token: string) =>
    render(
      <Everything path={`/help/${token}`}>
        <Routes>
          <Route path="/help/:token" element={<HelpFriendPage />} />
        </Routes>
      </Everything>,
    );

  it("gives nothing away until the button is pressed", async () => {
    open(TOKEN);
    expect(await screen.findByRole("button", { name: "Give a hint" })).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends one hint when pressed and then offers no second press", async () => {
    answer(200, { result: "sent" });
    open(TOKEN);
    await userEvent.setup().click(await screen.findByRole("button", { name: "Give a hint" }));
    expect(await screen.findByText("Done! Your friend got a hint. Thank you!")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Give a hint" })).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Play CarShift" })).toBeInTheDocument();
  });

  it.each([
    ["already-helped", "You already helped this friend. You can give another hint in 24 hours."],
    ["limit-reached", "This friend already got all the hints friends can give in 24 hours. Try again later."],
    ["own-link", "This is your own link. Send it to a friend instead."],
  ])("explains %s", async (result, text) => {
    answer(200, { result });
    open(TOKEN);
    await userEvent.setup().click(await screen.findByRole("button", { name: "Give a hint" }));
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it("lets the friend try again after a network failure or a rate limit", async () => {
    answer(429, { error: "rate-limited" });
    open(TOKEN);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Give a hint" }));
    expect(await screen.findByText(/Too many tries/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Give a hint" })).toBeEnabled();
  });

  it("rejects a malformed link without calling the server", async () => {
    open("not-a-real-token");
    expect(await screen.findByText("This link does not work any more. Ask your friend for a new one.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Give a hint" })).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("the owner's card", () => {
  const openCard = (props: { available?: boolean; signedIn?: boolean } = {}) =>
    render(
      <Everything {...props}>
        <FriendHintCard />
      </Everything>,
    );

  it("is hidden when cloud save is not available", () => {
    openCard({ available: false });
    expect(screen.queryByRole("button", { name: "Ask a friend for a hint" })).toBeNull();
  });

  it("invites a signed-out player to sign in, and gets no link", async () => {
    openCard({ signedIn: false });
    await userEvent.setup().click(await screen.findByRole("button", { name: "Ask a friend for a hint" }));
    expect(await screen.findByRole("button", { name: "Sign in to ask a friend" })).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("fetches the private link for a signed-in player and shows it", async () => {
    answer(200, { token: TOKEN });
    // No share sheet in jsdom, so the link is copied (user-event provides the clipboard).
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    openCard({ signedIn: true });
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Ask a friend for a hint" }));
    await user.click(await screen.findByRole("button", { name: "Get my link" }));
    expect(await screen.findByDisplayValue(new RegExp(`#/help/${TOKEN}$`))).toBeInTheDocument();
    expect(await screen.findByText("Link copied. Send it to a friend.")).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toMatch(new RegExp(`#/help/${TOKEN}$`));
    // The server was asked with the player's sign-in token.
    const init = vi.mocked(fetch).mock.calls[0]![1] as RequestInit;
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer fake-id-token");
  });

  it("says so when the link cannot be fetched", async () => {
    answer(500, { error: "server-error" });
    openCard({ signedIn: true });
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Ask a friend for a hint" }));
    await user.click(await screen.findByRole("button", { name: "Get my link" }));
    expect(await screen.findByText("Could not get your link. Check your connection and try again.")).toBeInTheDocument();
  });
});
