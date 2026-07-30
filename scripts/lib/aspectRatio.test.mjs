import { describe, expect, it } from "vitest";
import { nearestAspectRatio } from "./aspectRatio.mjs";

describe("nearestAspectRatio", () => {
  it("matches an exact square", () => {
    expect(nearestAspectRatio(256, 256)).toBe("1x1");
  });

  it("matches the real island backdrop dimensions exactly (1280x800 = 16:10)", () => {
    expect(nearestAspectRatio(1280, 800)).toBe("16x10");
  });

  it("matches a wide 16:9 target", () => {
    expect(nearestAspectRatio(1920, 1080)).toBe("16x9");
  });

  it("matches a tall 9:16 target", () => {
    expect(nearestAspectRatio(1080, 1920)).toBe("9x16");
  });

  it("is symmetric: swapping width/height swaps a wide ratio for its tall counterpart", () => {
    expect(nearestAspectRatio(800, 1280)).toBe("10x16");
  });

  it("rounds a near-square target to 1x1 rather than a distant wide ratio", () => {
    expect(nearestAspectRatio(300, 290)).toBe("1x1");
  });

  it("throws on non-positive dimensions", () => {
    expect(() => nearestAspectRatio(0, 100)).toThrow();
    expect(() => nearestAspectRatio(100, -1)).toThrow();
  });
});
