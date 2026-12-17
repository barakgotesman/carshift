// @vitest-environment node
import { describe, expect, it } from "vitest";
import { slideRate, varyRate } from "../../src/services/audio/variation";

describe("sound variation", () => {
  it("stays within the spread around the base rate", () => {
    expect(varyRate(1, 0.06, () => 0)).toBeCloseTo(0.94);
    expect(varyRate(1, 0.06, () => 0.5)).toBeCloseTo(1);
    expect(varyRate(1, 0.06, () => 0.999999)).toBeCloseTo(1.06, 4);
    expect(varyRate(0.9, 0.05, () => 1)).toBeCloseTo(0.945);
  });

  it("makes trucks sound deeper than cars", () => {
    const middle = () => 0.5;
    expect(slideRate(3, 1, middle)).toBeLessThan(slideRate(2, 1, middle));
  });

  it("lowers a long slide a little, but never by more than 4%", () => {
    const middle = () => 0.5;
    expect(slideRate(2, 3, middle)).toBeLessThan(slideRate(2, 1, middle));
    expect(slideRate(2, 20, middle)).toBeCloseTo(0.96);
  });
});
