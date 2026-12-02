import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../src/app/App";
import en from "../src/i18n/locales/en.json";
import he from "../src/i18n/locales/he.json";

describe("i18n locales", () => {
  it("has identical key sets in en and he", () => {
    expect(Object.keys(he).sort()).toEqual(Object.keys(en).sort());
  });
});

describe("App shell", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dir = "";
  });

  it("renders English LTR by default", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(en["home.heading"]);
    expect(document.documentElement.dir).toBe("ltr");
    expect(document.documentElement.lang).toBe("en");
  });

  it("switches to Hebrew RTL and persists the choice", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "עברית" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(he["home.heading"]);
    expect(document.documentElement.dir).toBe("rtl");
    expect(window.localStorage.getItem("carshift.settings")).toContain('"he"');
  });

  it("falls back to defaults on corrupt stored settings", () => {
    window.localStorage.setItem("carshift.settings", "{not json");
    render(<App />);
    expect(document.documentElement.dir).toBe("ltr");
  });
});
