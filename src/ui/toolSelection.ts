// Pure selection logic for the tool rack — split out from the React
// component (ADR-0003: no component-test rig, so behaviour that can be pure
// lives in a plain module and gets a plain unit test).

import type { ToolId, ToolStatus } from '../engine/tools';

/**
 * Tapping an unearned peg is inert (nothing to select yet). Tapping an
 * earned/worn tool toggles it: tap again to put it down, tap a different one
 * to swap which tool is in hand.
 */
export function selectTool(current: ToolId | null, tapped: ToolId, status: ToolStatus): ToolId | null {
  if (status === 'unearned') return current;
  return current === tapped ? null : tapped;
}
