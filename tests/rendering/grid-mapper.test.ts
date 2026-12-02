import { describe, expect, it } from "vitest";
import { GridMapper } from "../../src/game/rendering/GridMapper";
import { PointerController } from "../../src/game/rendering/PointerController";

describe("GridMapper", () => {
  it("fits the padded board and keeps cells square", () => {
    const mapper = new GridMapper(6, 6, 0.5);
    mapper.resize(700, 700);
    // 7 cells of view across 700px.
    expect(mapper.pixelsPerCell).toBeCloseTo(100);
    // The board's top-left corner sits half a cell in from the canvas corner.
    expect(mapper.pixelToCell(50, 50)).toEqual({ row: 0, col: 0 });
    expect(mapper.pixelToCell(650, 650)).toEqual({ row: 6, col: 6 });
  });

  it("letterboxes in a wide canvas without stretching", () => {
    const mapper = new GridMapper(6, 6, 0.5);
    mapper.resize(1400, 700);
    expect(mapper.pixelsPerCell).toBeCloseTo(100);
    expect(mapper.pixelToCell(700, 350)).toEqual({ row: 3, col: 3 });
  });

  it("camera bounds agree with the pixel mapping", () => {
    const mapper = new GridMapper(6, 6, 0.5);
    mapper.resize(700, 700);
    const b = mapper.getCameraBounds();
    expect(b.left).toBeCloseTo(-0.5);
    expect(b.right).toBeCloseTo(6.5);
    expect(b.top).toBeCloseTo(0.5);
    expect(b.bottom).toBeCloseTo(-6.5);
  });

  it("flips rows into world y", () => {
    expect(new GridMapper(6, 6, 0.5).cellToWorld({ row: 2, col: 3 })).toEqual({ x: 3, y: -2 });
  });
});

describe("PointerController.rubberBand", () => {
  it("passes through values inside the range", () => {
    expect(PointerController.rubberBand(2, 1, 4)).toBe(2);
  });

  it("resists, but only slightly, past a blocked end", () => {
    const over = PointerController.rubberBand(10, 1, 4);
    expect(over).toBeGreaterThan(4);
    expect(over).toBeLessThan(4.15);
    const under = PointerController.rubberBand(-10, 1, 4);
    expect(under).toBeLessThan(1);
    expect(under).toBeGreaterThan(0.85);
  });
});
