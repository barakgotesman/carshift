import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/app/App";
import en from "../src/i18n/locales/en.json";

// The level pictures are decorative (aria-hidden) and building dozens of them is the slowest part of
// rendering this page in jsdom, so these behaviour tests use a stub. The real component is tested
// in board-thumb.test.tsx.
vi.mock("../src/components/common/BoardThumb", () => ({ BoardThumb: () => null }));


describe("settings and progress in the app", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "#/";
  });

  it("applies high contrast and reduced motion to the root element and saves them", async () => {
    window.location.hash = "#/settings";
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: en["settings.title"] });
    await user.click(screen.getByRole("switch", { name: en["settings.contrast"] }));
    await user.click(screen.getByRole("button", { name: en["settings.motionReduced"] }));
    expect(document.documentElement.dataset.contrast).toBe("high");
    expect(document.documentElement.dataset.motion).toBe("reduced");
    const saved = JSON.parse(window.localStorage.getItem("carshift.settings") ?? "{}");
    expect(saved).toMatchObject({ schemaVersion: 4, highContrast: true, motion: "reduced" });
  });

  it("offers Continue at the first unfinished level and marks finished levels", async () => {
    window.localStorage.setItem(
      "carshift.progress",
      JSON.stringify({
        schemaVersion: 1,
        levels: { "starter-01": { bestMoves: 4, completedAt: "2026-01-01T00:00:00Z", completions: 1 } },
        lastPlayed: "starter-01",
      }),
    );
    render(<App />);
    // Level 1 is finished, so Continue skips ahead to the first unfinished level.
    // The text comes from the locale file, so rewording the button does not break this test.
    const cont = await screen.findByRole("link", { name: en["home.continueLevel"].replace("{n}", "2") });
    expect(cont).toHaveAttribute("href", "#/play/starter-02");
    window.location.hash = "#/levels";
    const done = await screen.findByRole("link", { name: /Play level 1.*Solved, best 4 moves. 3 of 3 stars$/ });
    expect(done).toBeInTheDocument();
  });
});
