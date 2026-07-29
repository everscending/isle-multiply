// Regression test for the Chart screen's tool-rack/island-plate overlap bug: the tool
// rack (`.tool-rack--chart`, screens.css) is pinned to the bottom of the fixed 1280x800
// logical stage (ui/Stage.tsx), independent of island position, so any island placed too
// low gets its name plate painted over by the rack. This asserts the rule, not just
// today's coordinates, so a future edit to POSITIONS can't silently reintroduce it.

import { describe, expect, it } from 'vitest';
import { ISLAND_BOTTOM_SAFE, POSITIONS } from './chartLayout';

describe('Chart island positions stay clear of the tool rack', () => {
  for (const [id, pos] of Object.entries(POSITIONS)) {
    it(`${id}'s y position leaves its name plate above the rack`, () => {
      expect(pos.y).toBeLessThanOrEqual(ISLAND_BOTTOM_SAFE);
    });
  }
});
