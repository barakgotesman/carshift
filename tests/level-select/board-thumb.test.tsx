import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BoardThumb } from "../../src/components/common/BoardThumb";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";

/**
 * The level list and Home screens draw these pictures. Tests that render dozens of them at once
 * replace the component with a stub, because building thousands of SVG nodes in jsdom is slow, so
 * this file is where the real component is exercised.
 */
describe("BoardThumb", () => {
  it("draws the board and every vehicle as decorative SVG", () => {
    const level = BUILT_IN_LEVELS[0]!;
    const { container } = render(<BoardThumb level={level} />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    // Decorative: the parent link carries the accessible name.
    expect(svg).toHaveAttribute("aria-hidden", "true");
    // One rounded cell per board square, plus vehicle shapes on top.
    const { rows, cols } = level.board;
    expect(svg!.querySelectorAll("rect").length).toBeGreaterThan(rows * cols);
    expect(svg!.getAttribute("viewBox")).toBeTruthy();
  });

  it("draws every exit side without throwing", () => {
    const sides = new Set<string>();
    for (const level of BUILT_IN_LEVELS) {
      if (sides.has(level.board.exit.side)) continue;
      sides.add(level.board.exit.side);
      const { container, unmount } = render(<BoardThumb level={level} />);
      expect(container.querySelector("svg")).not.toBeNull();
      unmount();
    }
    expect([...sides].sort()).toEqual(["bottom", "left", "right", "top"]);
  });
});
