import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseInventoryDimensions } from "./inventoryDimensions.mjs";

const FIXTURE = `
# Isle Multiply — Asset Inventory

## Characters (HERO)

| Asset | Size (1x) | Status | Notes |
|---|---|---|---|
| parrot-idle | 256×256 | svg | First mate, default pose. |
| customer-otter | 224×224 | todo/gen | Harbor of Groups customer |

## Island key art (HERO)

| Asset | Size (1x) | Status | Notes |
|---|---|---|---|
| island-harbor-bg | 1280×800 | svg/gen | Harbor of Groups scene backdrop. |
| island-fogged | 320×280 | todo | Fog-wrapped island silhouette |
`;

describe("parseInventoryDimensions", () => {
  it("maps each asset name to its 1x width/height", () => {
    expect(parseInventoryDimensions(FIXTURE)).toEqual({
      "parrot-idle": { width: 256, height: 256 },
      "customer-otter": { width: 224, height: 224 },
      "island-harbor-bg": { width: 1280, height: 800 },
      "island-fogged": { width: 320, height: 280 },
    });
  });

  it("skips header and separator rows", () => {
    const dims = parseInventoryDimensions(FIXTURE);
    expect(dims["Asset"]).toBeUndefined();
    expect(Object.keys(dims)).not.toContain("---");
  });

  it("returns an empty map for a document with no tables", () => {
    expect(parseInventoryDimensions("# Just a heading\n\nSome text.\n")).toEqual({});
  });
});

describe("parseInventoryDimensions against the real inventory", () => {
  const real = readFileSync(join(import.meta.dirname, "..", "..", "assets", "INVENTORY.md"), "utf8");

  it("finds dimensions for all 4 island backdrops", () => {
    const dims = parseInventoryDimensions(real);
    expect(dims["island-harbor-bg"]).toEqual({ width: 1280, height: 800 });
    expect(dims["island-reef-bg"]).toEqual({ width: 1280, height: 800 });
    expect(dims["island-mills-bg"]).toEqual({ width: 1280, height: 800 });
    expect(dims["island-cove-bg"]).toEqual({ width: 1280, height: 800 });
  });

  it("sizes the title screen backdrop to the fixed 1280×800 stage", () => {
    const dims = parseInventoryDimensions(real);
    expect(dims["title-screen-bg"]).toEqual({ width: 1280, height: 800 });
  });
});
