import { describe, expect, it } from "vitest";
import { resolveTargets } from "./resolveTargets.mjs";

const AVAILABLE = ["island-harbor-bg", "island-reef-bg", "crate-full"];

describe("resolveTargets", () => {
  it("returns every available name when called with no args", () => {
    expect(resolveTargets([], AVAILABLE)).toEqual(AVAILABLE);
  });

  it("returns only the requested names, in the order given", () => {
    expect(resolveTargets(["crate-full", "island-harbor-bg"], AVAILABLE)).toEqual([
      "crate-full",
      "island-harbor-bg",
    ]);
  });

  it("throws on a single unknown name rather than silently skipping it", () => {
    expect(() => resolveTargets(["not-a-real-asset"], AVAILABLE)).toThrow(/not-a-real-asset/);
  });

  it("throws listing every unknown name when several are given", () => {
    expect(() => resolveTargets(["nope", "island-harbor-bg", "nada"], AVAILABLE)).toThrow(
      /nope.*nada|nada.*nope/s,
    );
  });

  it("does not throw when every requested name is known", () => {
    expect(() => resolveTargets(["island-reef-bg"], AVAILABLE)).not.toThrow();
  });
});
