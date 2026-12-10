import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../../src/app/providers/I18nProvider";
import { SettingsProvider } from "../../src/app/providers/SettingsProvider";
import { CloudSyncContext, type CloudSyncValue } from "../../src/app/providers/cloud-sync-context";
import { FriendHintToast } from "../../src/features/friend-hints/FriendHintToast";

/** A cloud-sync value with just what the toast reads. */
function value(friendHints: CloudSyncValue["friendHints"]): CloudSyncValue {
  return { friendHints } as CloudSyncValue;
}

/** Renders the toast under a controllable sync value. */
function show(friendHints: CloudSyncValue["friendHints"]) {
  return render(
    <SettingsProvider>
      <I18nProvider>
        <CloudSyncContext.Provider value={value(friendHints)}>
          <FriendHintToast />
        </CloudSyncContext.Provider>
      </I18nProvider>
    </SettingsProvider>,
  );
}

afterEach(() => vi.useRealTimers());

describe("the friend-hint toast", () => {
  it("shows nothing when no friend has given a hint", () => {
    show(undefined);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("announces a gift, goes away on its own, and is not repeated for the same batch", () => {
    vi.useFakeTimers();
    const first = show({ id: 101, count: 1 });
    expect(screen.getByRole("status")).toHaveTextContent("A friend gave you a hint!");
    act(() => {
      vi.advanceTimersByTime(7_100);
    });
    expect(screen.queryByRole("status")).toBeNull();
    first.unmount();
    // Entering another screen later mounts it again with the same batch: no repeat.
    show({ id: 101, count: 1 });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("counts several hints, can be closed, and shows again for a new batch", async () => {
    show({ id: 202, count: 2 });
    expect(screen.getByRole("status")).toHaveTextContent("Friends gave you 2 hints!");
    await userEvent.setup().click(screen.getByRole("button", { name: "Close message" }));
    expect(screen.queryByRole("status")).toBeNull();
    show({ id: 303, count: 1 });
    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});
