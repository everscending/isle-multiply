#!/usr/bin/env bash
# scripts/gate.sh <tier> — the repo's single definition of done.
#
# Reads the tier's command list from .orchestrator.yml (in the current
# working directory) and runs each command in order, stopping at the first
# non-zero exit. CI and any orchestrated wave both invoke this; neither
# reimplements the tier -> command map.
set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFIG_FILE="$(pwd)/.orchestrator.yml"
TIER="${1:-}"

usage() {
  echo "usage: scripts/gate.sh <tier>" >&2
  echo "  tier must be one of the keys under 'gates:' in .orchestrator.yml (e.g. docs, logic, api, ui)" >&2
}

if [[ -z "$TIER" ]]; then
  usage
  exit 1
fi

if [[ ! -f "$CONFIG_FILE" ]]; then
  echo "error: $CONFIG_FILE not found" >&2
  exit 1
fi

COMMANDS_OUTPUT="$(node "$SCRIPT_DIR/gate-commands.mjs" "$CONFIG_FILE" "$TIER" 2>&1)"
NODE_STATUS=$?

if [[ $NODE_STATUS -ne 0 ]]; then
  echo "$COMMANDS_OUTPUT" >&2
  usage
  exit 1
fi

while IFS= read -r cmd; do
  [[ -z "$cmd" ]] && continue
  echo "+ $cmd"
  sh -c "$cmd"
  CMD_STATUS=$?
  if [[ $CMD_STATUS -ne 0 ]]; then
    echo "gate failed: '$cmd' exited $CMD_STATUS" >&2
    exit "$CMD_STATUS"
  fi
done <<< "$COMMANDS_OUTPUT"

exit 0
