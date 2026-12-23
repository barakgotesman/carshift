import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../../src/app/App";
import { dateKey } from "../../src/game/daily/daily-streak";
import en from "../../src/i18n/locales/en.json";

/** Saves a goal state for today, as the game screen would have after some clears. */
function seedGoal(levels: string[], rewarded = false): void {
  window.localStorage.setItem(
    "carshift.daily-goal",
    JSON.stringify({ schemaVersion: 1, date: dateKey(new Date()), levels, rewarded }),
  );
}

describe("daily card goal", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "#/";
  });

  it("invites a new day's first clear and mentions the free hint", async () => {
    render(<App />);
    expect(await screen.findByText(en["goal.reward"])).toBeInTheDocument();
  });

  it("shows progress in words, not only in dots", async () => {
    seedGoal(["starter-01", "starter-02"]);
    render(<App />);
    expect(await screen.findByText("Today's goal: 2 of 3 levels")).toBeInTheDocument();
  });

  it("shows a warm note once the goal is done", async () => {
    seedGoal(["starter-01", "starter-02", "starter-03"], true);
    render(<App />);
    expect(await screen.findByText(en["goal.done"])).toBeInTheDocument();
  });

  it("starts the count again when the saved goal belongs to another day", async () => {
    window.localStorage.setItem(
      "carshift.daily-goal",
      JSON.stringify({ schemaVersion: 1, date: "2020-01-01", levels: ["a", "b", "c"], rewarded: true }),
    );
    render(<App />);
    expect(await screen.findByText(en["goal.reward"])).toBeInTheDocument();
  });
});
