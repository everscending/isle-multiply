import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ENGINE_DIR = join(import.meta.dirname, "..", "src", "engine");
const CONTENT_DIR = join(import.meta.dirname, "..", "src", "content");

function listSourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(full);
    if (!entry.name.endsWith(".ts") || entry.name.endsWith(".test.ts")) return [];
    return [full];
  });
}

function rejectsDirectRandom(dir) {
  const offenders = listSourceFiles(dir).filter((file) =>
    readFileSync(file, "utf8").includes("Math.random()"),
  );
  expect(offenders).toEqual([]);
}

describe("src/engine/ randomness", () => {
  it("rejects any direct Math.random() call", () => {
    rejectsDirectRandom(ENGINE_DIR);
  });
});

describe("src/content/ randomness", () => {
  it("rejects any direct Math.random() call — content selection must be seeded from the problem (ADR-0004)", () => {
    rejectsDirectRandom(CONTENT_DIR);
  });
});
