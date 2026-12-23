import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../../src/app/App";
import { LEVEL_OPTIMALS } from "../../src/data/level-optimals";
import en from "../../src/i18n/locales/en.json";
import { claimWeeklyClear, getWeeklyToday } from "../../src/services/daily/weekly-service";

describe("weekly card", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "#/";
  });

  it("invites the player to this week's level and says how long is left", async () => {
    render(<App />);
    expect(await screen.findByText(en["weekly.title"])).toBeInTheDocument();
    expect(screen.getByText(en["weekly.open"])).toBeInTheDocument();
    const week = getWeeklyToday()!;
    expect(screen.getByRole("link", { name: new RegExp(en["weekly.title"]) })).toHaveAttribute("href", `#/play/${week.levelId}`);
    // Either "N days left" or, on a Sunday, "Last day": always a sentence.
    expect(screen.getByText(/days left|Last day/)).toBeInTheDocument();
  });

  it("shows the result once the challenge is cleared", async () => {
    const week = getWeeklyToday()!;
    claimWeeklyClear(week.levelId, LEVEL_OPTIMALS[week.levelId]!);
    render(<App />);
    expect(await screen.findByText(`Cleared in ${LEVEL_OPTIMALS[week.levelId]} moves: the shortest possible.`)).toBeInTheDocument();
    expect(screen.queryByText(/days left|Last day/)).not.toBeInTheDocument();
  });
});
