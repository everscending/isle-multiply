import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ENGINE_DIR = join(import.meta.dirname, "..", "src", "engine");

function listEngineSourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return listEngineSourceFiles(full);
    if (!entry.name.endsWith(".ts") || entry.name.endsWith(".test.ts")) return [];
    return [full];
  });
}

describe("src/engine/ randomness", () => {
  it("rejects any direct Math.random() call", () => {
    const offenders = listEngineSourceFiles(ENGINE_DIR).filter((file) =>
      readFileSync(file, "utf8").includes("Math.random()"),
    );
    expect(offenders).toEqual([]);
  });
});
