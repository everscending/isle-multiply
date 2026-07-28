import { describe, expect, it } from "vitest";
import { parseGates, resolveGateCommands } from "./gate-commands.mjs";

const FIXTURE = `
gates:
  docs:  ["npm run lint"]
  logic: ["npm run lint", "npm run test"]
  api:   ["npm run lint", "npm run test"]
  ui:    ["npm run lint", "npm run test", "npm run build"]
`;

describe("parseGates", () => {
  it("parses each tier to its literal command list", () => {
    expect(parseGates(FIXTURE)).toEqual({
      docs: ["npm run lint"],
      logic: ["npm run lint", "npm run test"],
      api: ["npm run lint", "npm run test"],
      ui: ["npm run lint", "npm run test", "npm run build"],
    });
  });

  it("throws when there is no top-level gates key", () => {
    expect(() => parseGates('not-gates:\n  docs: ["echo hi"]\n')).toThrow(/gates/);
  });
});

describe("resolveGateCommands", () => {
  it("returns the literal commands for a known tier", () => {
    expect(resolveGateCommands(FIXTURE, "docs")).toEqual(["npm run lint"]);
  });

  it("rejects an unknown tier rather than defaulting to one", () => {
    expect(() => resolveGateCommands(FIXTURE, "nope")).toThrow(/unknown tier/);
  });

  it("rejects a wrong-case tier instead of silently coercing it", () => {
    expect(() => resolveGateCommands(FIXTURE, "UI")).toThrow(/unknown tier/);
  });

  it("rejects a tier with an empty command list rather than treating it as a pass", () => {
    const withEmptyTier = `${FIXTURE}  empty: []\n`;
    expect(() => resolveGateCommands(withEmptyTier, "empty")).toThrow(/no commands configured/);
  });
});
