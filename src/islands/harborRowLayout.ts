// Sizing for the array-staging row stack (`.harbor-groups--rows` in
// HarborOfGroups.tsx) — ticket #18. On the fixed 1280x800 logical stage
// (ui/Stage.tsx), a row per group stacked in a single column overflows
// `.island-play`'s real available height once a handful of rows are ordered:
// square-facts rolls up to 9x9 (problems.ts, tier >= 1), and both `.stage`
// and `html`/`body`/`#root` clip overflow with no scroll (index.css) — so an
// unbounded stack silently pushes `.island-footer`'s answer chips and
// `.tool-rack--island` past the clip boundary, off-stage and untappable.
//
// The chrome around `.island-play` is real content, not fixed boxes — the
// order card/Tallyman memo (`.island-header`) wrap onto more lines for
// longer order text/memos. HEADER_MAX_H below is not summed from CSS rules;
// it's measured (headless Chrome, screens.css as authored) against the
// longest order text and Tallyman memo actually reachable for the skills
// that route through this mechanic (arrays/square-facts/equal-groups — see
// content/cargo.ts's longest cargo word and content/characters.ts's longest
// TALLYMAN_MEMOS entry): 251px. Used as a fixed worst case, not a per-render
// measurement — this module has no DOM access, and a given (rows, per)
// order is reachable on any island regardless of which island's memo/cargo
// roll produced that worst case, so the row grid must fit under it always.
const STAGE_H = 800;
const HEADER_MAX_H = 260; // measured worst case 251px, rounded up
const FOOTER_H = 190; // .island-footer { min-height }, screens.css — content
                       // (parrot art + answer chips) stays under this, so the
                       // min-height governs the real rendered height
const RACK_H = 96; // .tool-peg { height: 68px } + .tool-rack { padding: 10px
                    // 22px, border-top/bottom: 4px } — content-driven, taller
                    // than `.tool-rack--island`'s own 88px min-height, which
                    // never actually governs
const SAFETY_MARGIN = 12; // cross-browser font-rendering cushion

const HINT_H = 40; // .harbor-hint { min-height: 36px } + padding rounding
const TALLY_H = 64; // .harbor-tally, measured ~60px
const PLAY_GAP = 22; // .harbor-play { gap }, screens.css — appears twice
                      // (hint→rows, rows→tally) while the hint is showing,
                      // which is the tallest reachable moment: staging can
                      // finish with every row filled and the hint still up,
                      // for the ~550ms before onStagingDone flips the phase.

const ROWS_BUDGET_H =
  STAGE_H - HEADER_MAX_H - FOOTER_H - RACK_H - SAFETY_MARGIN - HINT_H - TALLY_H - 2 * PLAY_GAP;

/** Rows per grid column — fixed, not derived from `rows`. Crate chrome alone
 * (padding + border, CRATE_PAD_BORDER_Y) leaves too little of ROWS_BUDGET_H
 * for a 3rd row at any legible item size, so wider orders always gain more
 * *columns* rather than taller columns. Mirrored in screens.css's
 * `.harbor-groups--rows { grid-template-rows: repeat(2, auto) }`. */
export const ROWS_PER_COLUMN = 2;

const CRATE_PAD_BORDER_X = 32; // .harbor-crate padding(12*2) + border(4*2), border-box
const CRATE_PAD_BORDER_Y = 22; // .harbor-crate--row padding(7*2) + border(4*2), border-box
const ITEM_GAP = 6; // .harbor-slots--row { gap }, screens.css — unchanged
const COL_GAP = 20; // .harbor-groups--rows column-gap, mirrored in screens.css
const ROW_GAP = 8; // .harbor-groups--rows row-gap, mirrored in screens.css
const WIDTH_BUDGET = 1150; // .harbor-groups--rows { max-width }, mirrored in screens.css —
                            // wider than equal-groups' unmodified 1050px (screens.css
                            // .harbor-groups), but still well clear of the 1280px stage

const ITEM_SIZE_DEFAULT = 30; // today's harbor-slots--row img width
const ITEM_SIZE_MIN = 14; // legibility floor for the densest reachable order (9x9)

/** The largest item size (crate row height, via CRATE_PAD_BORDER_Y) that keeps
 * ROWS_PER_COLUMN stacked rows within ROWS_BUDGET_H, regardless of `rows` or
 * `per` — the per-column height budget doesn't change with either. */
const ITEM_SIZE_HEIGHT_CAP = Math.floor(
  (ROWS_BUDGET_H - (ROWS_PER_COLUMN - 1) * ROW_GAP) / ROWS_PER_COLUMN - CRATE_PAD_BORDER_Y,
);

/**
 * Item size (px, square) for one crate row in the array-staging grid, sized
 * so ROWS_PER_COLUMN-tall columns of `ceil(rows / ROWS_PER_COLUMN)` crates —
 * each `per` items wide — never exceed ROWS_BUDGET_H or WIDTH_BUDGET. Always
 * shrinks height-first via ITEM_SIZE_HEIGHT_CAP (uniformly, independent of
 * `rows`, since the per-column row count is fixed); width only bites for
 * wide/dense orders (high `per` forcing many columns). See
 * harborRowLayout.test.ts for the reachable-domain regression check.
 */
export function harborItemSize(rows: number, per: number): number {
  const columns = Math.ceil(rows / ROWS_PER_COLUMN);
  const widthPerColumn = (WIDTH_BUDGET - (columns - 1) * COL_GAP) / columns;
  const widthMax = Math.floor((widthPerColumn - CRATE_PAD_BORDER_X - (per - 1) * ITEM_GAP) / per);
  const size = Math.min(ITEM_SIZE_DEFAULT, ITEM_SIZE_HEIGHT_CAP, widthMax);
  return Math.max(ITEM_SIZE_MIN, size);
}

/** Predicted rendered box sizes for a given item size — used by
 * harborRowLayout.test.ts to check harborItemSize's output actually clears
 * both budgets; mirrors the same box-model arithmetic screens.css encodes. */
export function predictedRowGridBox(rows: number, per: number, itemSize: number) {
  const columns = Math.ceil(rows / ROWS_PER_COLUMN);
  const crateWidth = CRATE_PAD_BORDER_X + per * itemSize + (per - 1) * ITEM_GAP;
  const crateHeight = CRATE_PAD_BORDER_Y + itemSize;
  return {
    columns,
    totalWidth: columns * crateWidth + (columns - 1) * COL_GAP,
    totalHeight: ROWS_PER_COLUMN * crateHeight + (ROWS_PER_COLUMN - 1) * ROW_GAP,
  };
}

export const HARBOR_ROW_LAYOUT_BUDGET = { WIDTH_BUDGET, ROWS_BUDGET_H };
