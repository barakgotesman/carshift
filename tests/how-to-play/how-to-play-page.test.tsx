import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../../src/app/App";
import { DEMOS } from "../../src/features/how-to-play/demos";
import en from "../../src/i18n/locales/en.json";
import he from "../../src/i18n/locales/he.json";

describe("How to play screen", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "#/how-to-play";
  });

  it("shows one lesson at a time and walks through all of them", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: en["howto.title"] })).toBeInTheDocument();
    const lessons = DEMOS.length + 2;
    // First lesson: the goal. Only one lesson is on screen, and Back is not available yet.
    expect(screen.getByText(en["howto.step"].replace("{n}", "1").replace("{total}", String(lessons)))).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: en[DEMOS[0]!.titleKey] })).toBeInTheDocument();
    expect(screen.queryByText(en[DEMOS[1]!.bodyKey])).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: en["howto.back"] })).toBeDisabled();

    for (const demo of DEMOS.slice(1)) {
      await user.click(screen.getByRole("button", { name: en["howto.next"] }));
      expect(screen.getByRole("heading", { level: 2, name: en[demo.titleKey] })).toBeInTheDocument();
      expect(screen.getByText(en[demo.bodyKey])).toBeInTheDocument();
    }
    await user.click(screen.getByRole("button", { name: en["howto.next"] }));
    expect(screen.getByRole("heading", { level: 2, name: en["howto.tools.title"] })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en["howto.next"] }));
    expect(screen.getByRole("heading", { level: 2, name: en["howto.stars.title"] })).toBeInTheDocument();
    // The last lesson ends with the way into the game, and Back goes back.
    expect(screen.queryByRole("button", { name: en["howto.next"] })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: en["howto.start"] })).toHaveAttribute("href", "#/levels");
    await user.click(screen.getByRole("button", { name: en["howto.back"] }));
    expect(screen.getByRole("heading", { level: 2, name: en["howto.tools.title"] })).toBeInTheDocument();
  });

  it("is a link in the main navigation", async () => {
    render(<App />);
    const nav = await screen.findByRole("navigation", { name: en["nav.main"] });
    expect(within(nav).getByRole("link", { name: en["nav.howToPlay"] })).toHaveAttribute("href", "#/how-to-play");
  });

  it("reads in Hebrew, right to left", async () => {
    const user = userEvent.setup();
    // The language switch is on the home page: switch there, then open the lessons from the menu.
    window.location.hash = "#/";
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "עברית" }));
    const nav = await screen.findByRole("navigation", { name: he["nav.main"] });
    await user.click(within(nav).getByRole("link", { name: he["nav.howToPlay"] }));
    expect(await screen.findByRole("heading", { level: 1, name: he["howto.title"] })).toBeInTheDocument();
    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getByRole("heading", { level: 2, name: he[DEMOS[0]!.titleKey] })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: he["howto.next"] })).toBeInTheDocument();
  });
});

describe("home page entry", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "#/";
  });

  it("offers How to play to a player with no progress yet, and it opens the lessons", async () => {
    const user = userEvent.setup();
    render(<App />);
    const links = await screen.findAllByRole("link", { name: en["nav.howToPlay"] });
    expect(links.length).toBeGreaterThan(0);
    await user.click(links[links.length - 1]!);
    expect(await screen.findByRole("heading", { level: 1, name: en["howto.title"] })).toBeInTheDocument();
  });
});
