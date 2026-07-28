import { readFileSync } from "node:fs";

// Deliberately narrow: only understands the pinned .orchestrator.yml shape
// (a top-level `gates:` map of `tier: ["cmd", ...]` flow-sequence lines).
// Not a general YAML parser.
export function parseGates(yamlText) {
  const lines = yamlText.split("\n");
  const gatesIndex = lines.findIndex((line) => /^gates:\s*$/.test(line));
  if (gatesIndex === -1) {
    throw new Error("error: no top-level 'gates:' key found in config");
  }

  const gates = {};
  for (let i = gatesIndex + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\S/.test(line)) break; // dedented back to top level: gates block ended
    const match = line.match(/^\s{2}([A-Za-z0-9_-]+):\s*(\[.*\])\s*$/);
    if (!match) continue;
    const [, tier, arrayLiteral] = match;
    let commands;
    try {
      commands = JSON.parse(arrayLiteral);
    } catch {
      throw new Error(`error: could not parse command list for tier '${tier}'`);
    }
    if (!Array.isArray(commands) || !commands.every((c) => typeof c === "string")) {
      throw new Error(`error: tier '${tier}' must be a list of strings`);
    }
    gates[tier] = commands;
  }
  return gates;
}

export function resolveGateCommands(yamlText, tier) {
  const gates = parseGates(yamlText);
  if (!Object.prototype.hasOwnProperty.call(gates, tier)) {
    const known = Object.keys(gates).join(", ") || "none";
    throw new Error(`error: unknown tier '${tier}' (known tiers: ${known})`);
  }
  const commands = gates[tier];
  if (commands.length === 0) {
    throw new Error(`error: tier '${tier}' has no commands configured`);
  }
  return commands;
}

function main() {
  const [, , configPath, tier] = process.argv;
  if (!configPath || !tier) {
    console.error("usage: node gate-commands.mjs <config-path> <tier>");
    process.exit(1);
  }

  let yamlText;
  try {
    yamlText = readFileSync(configPath, "utf8");
  } catch (err) {
    console.error(`error: could not read ${configPath}: ${err.message}`);
    process.exit(1);
  }

  try {
    const commands = resolveGateCommands(yamlText, tier);
    for (const cmd of commands) console.log(cmd);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
