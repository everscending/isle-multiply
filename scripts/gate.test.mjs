import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const GATE_SH = join(import.meta.dirname, "gate.sh");

function runGate(cwd, args) {
  const result = spawnSync("bash", [GATE_SH, ...args], { cwd, encoding: "utf8" });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function writeFixture(dir, { gatesYaml, scripts }) {
  writeFileSync(join(dir, ".orchestrator.yml"), gatesYaml);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "fixture", scripts }, null, 2));
}

describe("gate.sh", () => {
  let dir;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "gate-test-"));
    writeFixture(dir, {
      gatesYaml: [
        "gates:",
        '  docs:  ["npm run lint"]',
        '  ui:    ["npm run lint", "npm run test", "npm run build"]',
        "  empty: []",
        "",
      ].join("\n"),
      scripts: {
        lint: "echo LINT_RAN",
        test: "echo TEST_RAN && exit 1",
        build: "echo BUILD_RAN",
      },
    });
  });

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("exits non-zero and prints usage when given no tier", () => {
    const { status, stderr } = runGate(dir, []);
    expect(status).not.toBe(0);
    expect(stderr).toMatch(/usage/i);
  });

  it("exits non-zero and prints usage for an unknown tier", () => {
    const { status, stderr } = runGate(dir, ["nope"]);
    expect(status).not.toBe(0);
    expect(stderr).toMatch(/usage/i);
    expect(stderr).toMatch(/unknown tier/i);
  });

  it("rejects a wrong-case tier instead of coercing it", () => {
    const { status, stderr } = runGate(dir, ["DOCS"]);
    expect(status).not.toBe(0);
    expect(stderr).toMatch(/unknown tier/i);
  });

  it("rejects a tier with an empty command list rather than treating it as a pass", () => {
    const { status, stderr } = runGate(dir, ["empty"]);
    expect(status).not.toBe(0);
    expect(stderr).toMatch(/no commands configured/i);
  });

  it("docs runs only the lint command", () => {
    const { status, stdout } = runGate(dir, ["docs"]);
    expect(status).toBe(0);
    expect(stdout).toMatch(/LINT_RAN/);
    expect(stdout).not.toMatch(/TEST_RAN/);
    expect(stdout).not.toMatch(/BUILD_RAN/);
  });

  it("ui stops at the first failing command, never reporting success and never running the rest", () => {
    const { status, stdout } = runGate(dir, ["ui"]);
    expect(status).not.toBe(0);
    expect(stdout).toMatch(/LINT_RAN/);
    expect(stdout).toMatch(/TEST_RAN/);
    expect(stdout).not.toMatch(/BUILD_RAN/);
  });
});
