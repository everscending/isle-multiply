// Regression test for ticket #18: the array-staging row stack
// (`.harbor-groups--rows`) must never grow taller/wider than the real budget
// left inside the fixed 1280x800 stage once the header/footer/tool rack take
// their share — clipped by `.stage`'s `overflow: hidden` with no scroll
// anywhere in the app (index.css). This asserts the rule across every
// (rows, per) combination reachable by the skills that route through
// HarborOfGroups (equal-groups with Crate-Grid, arrays, square-facts), not
// just the 8x8/9x9 case from the ticket's screenshot.

import { describe, expect, it } from 'vitest';
import {
  HARBOR_ROW_LAYOUT_BUDGET,
  ITEM_SIZE_DEFAULT,
  harborItemSize,
  predictedRowGridBox,
} from './harborRowLayout';

// engine/problems.ts's reachable ranges for the skills HarborOfGroups stages
// as an array: equal-groups rows 2-5, arrays rows 2-6, square-facts rows 2-9
// (rows === per there); `per`/`b` reaches 2-9 across equal-groups/arrays.
const REACHABLE_ROWS = Array.from({ length: 8 }, (_, i) => i + 2); // 2..9
const REACHABLE_PER = Array.from({ length: 8 }, (_, i) => i + 2); // 2..9

describe('the array-staging row grid always fits its stage budget', () => {
  for (const rows of REACHABLE_ROWS) {
    for (const per of REACHABLE_PER) {
      it(`${rows} rows of ${per} clears both the width and height budget`, () => {
        const itemSize = harborItemSize(rows, per, true);
        const box = predictedRowGridBox(rows, per, itemSize);

        expect(box.totalWidth).toBeLessThanOrEqual(HARBOR_ROW_LAYOUT_BUDGET.WIDTH_BUDGET);
        expect(box.totalHeight).toBeLessThanOrEqual(HARBOR_ROW_LAYOUT_BUDGET.HEIGHT_BUDGET);
      });
    }
  }

  it('never shrinks below a legible floor', () => {
    for (const rows of REACHABLE_ROWS) {
      for (const per of REACHABLE_PER) {
        expect(harborItemSize(rows, per, true)).toBeGreaterThanOrEqual(12);
      }
    }
  });

  it('never grows past the unshrunk default', () => {
    for (const rows of REACHABLE_ROWS) {
      for (const per of REACHABLE_PER) {
        expect(harborItemSize(rows, per, true)).toBeLessThanOrEqual(ITEM_SIZE_DEFAULT);
      }
    }
  });

  it('the worst reachable case (9 rows of 9) still renders, not just clamps to the floor by luck', () => {
    // Guards against a future constant tweak silently pushing the true worst
    // case's required width/height back over budget while still passing the
    // exhaustive sweep above by coincidence elsewhere in the domain.
    const itemSize = harborItemSize(9, 9, true);
    const box = predictedRowGridBox(9, 9, itemSize);
    expect(box.totalWidth).toBeLessThanOrEqual(HARBOR_ROW_LAYOUT_BUDGET.WIDTH_BUDGET);
    expect(box.totalHeight).toBeLessThanOrEqual(HARBOR_ROW_LAYOUT_BUDGET.HEIGHT_BUDGET);
  });

  it('more rows never needs a larger item size than fewer rows, for the same per', () => {
    // columns only grow (or stay level) as rows grow, so width pressure is
    // monotonic — a regression here would mean the column math went wrong.
    for (const per of REACHABLE_PER) {
      let prev = Infinity;
      for (const rows of REACHABLE_ROWS) {
        const size = harborItemSize(rows, per, true);
        expect(size).toBeLessThanOrEqual(prev);
        prev = size;
      }
    }
  });
});

describe('non-array (equal-groups plain crate) staging is untouched', () => {
  it('always returns the unshrunk non-array item size, regardless of rows/per', () => {
    expect(harborItemSize(2, 2, false)).toBe(34);
    expect(harborItemSize(9, 9, false)).toBe(34);
  });
});
