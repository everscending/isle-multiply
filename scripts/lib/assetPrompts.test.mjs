import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAssetPrompts } from "./assetPrompts.mjs";

const FIXTURE = `
# Isle Multiply — Prompt Pack for Hero Asset Generation

## The style block (prepend to EVERY prompt)

> Vibrant flat paper-cutout style, saturated tropical palette, no
> photorealism, no text, plain solid background

Keeping this block identical across every generation is what makes assets
look like one artist made them.

---

## 1. Mascot sheet

**parrot-idle** (replaces existing placeholder)
> [style block] + A plump cheeky parrot mascot, perched upright and
> smiling, full body, centered

**parrot-cheer**
> [style block] + The same parrot mascot, wings spread wide in
> celebration, full body, centered

## 5. Title art

**logo-wordmark**
> [style block] + Whimsical hand-cut paper letters spelling "ISLE
> MULTIPLY", wide composition
> *(Note: text generation is unreliable — Ideogram handles lettering best.
> If results are poor, skip it; the vector wordmark will do fine.)*

---

## Priority order (if you only generate a few)

1. **parrot-idle + parrot-cheer** — the mascot is in every screen.
2. Everything else is gravy.
`;

describe("parseAssetPrompts", () => {
  it("substitutes [style block] with the parsed style block text in every prompt", () => {
    const { prompts } = parseAssetPrompts(FIXTURE);
    expect(prompts["parrot-idle"]).toBe(
      "Vibrant flat paper-cutout style, saturated tropical palette, no photorealism, no text, plain solid background + A plump cheeky parrot mascot, perched upright and smiling, full body, centered",
    );
  });

  it("joins multi-line blockquote prompts into one line", () => {
    const { prompts } = parseAssetPrompts(FIXTURE);
    expect(prompts["parrot-cheer"]).not.toMatch(/\n/);
    expect(prompts["parrot-cheer"]).toContain("wings spread wide in celebration");
  });

  it("strips a trailing *(Note: ...)* aside from the prompt text", () => {
    const { prompts } = parseAssetPrompts(FIXTURE);
    expect(prompts["logo-wordmark"]).not.toMatch(/Note:/);
    expect(prompts["logo-wordmark"]).toMatch(/wide composition$/);
  });

  it("does not pick up bold text inside the priority-order numbered list", () => {
    const { prompts } = parseAssetPrompts(FIXTURE);
    expect(Object.keys(prompts)).toEqual(["parrot-idle", "parrot-cheer", "logo-wordmark"]);
  });

  it("exposes the raw style block text", () => {
    const { styleBlock } = parseAssetPrompts(FIXTURE);
    expect(styleBlock).toBe(
      "Vibrant flat paper-cutout style, saturated tropical palette, no photorealism, no text, plain solid background",
    );
  });

  it("throws when there is no style block heading", () => {
    expect(() => parseAssetPrompts("**foo**\n> bar\n")).toThrow(/style block/);
  });
});

describe("parseAssetPrompts against the real prompt pack", () => {
  const real = readFileSync(
    join(import.meta.dirname, "..", "..", "assets", "ASSET_PROMPTS.md"),
    "utf8",
  );

  it("parses every documented backdrop with no leftover placeholder or note text", () => {
    const { prompts } = parseAssetPrompts(real);
    for (const name of [
      "island-harbor-bg",
      "island-reef-bg",
      "island-mills-bg",
      "island-cove-bg",
      "title-screen-bg",
    ]) {
      expect(prompts[name]).toBeDefined();
      expect(prompts[name]).not.toContain("[style block]");
      expect(prompts[name]).not.toMatch(/\n/);
    }
  });

  it("keeps the title screen backdrop's upper center clear and islands in both bottom corners", () => {
    // The wordmark lands in the upper center, so that has to stay open. The
    // corner islands are deliberate, and sit behind the boat and the parrot.
    const { prompts } = parseAssetPrompts(real);
    expect(prompts["title-screen-bg"]).toMatch(/completely empty across the upper center/);
    expect(prompts["title-screen-bg"]).toMatch(/bottom left corner/);
    expect(prompts["title-screen-bg"]).toMatch(/bottom right corner/);
  });
});
