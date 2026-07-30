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
// longer order text/memos, and the running-tally card's font renders taller
// than its CSS numbers alone suggest. Every *_H constant below is a headless
// Chrome measurement against screens.css **with the real Baloo 2/Nunito
// fonts loaded** (a first pass that measured against the browser's
// fallback font — because a plain `<link>` to index.css can't resolve its
// `@fontsource` imports outside Vite — silently under-measured every
// text-driven box; system-ui renders narrower than Baloo 2, so it wrapped
// less and looked shorter). Not summed from CSS rules alone — text wrapping
// isn't statically computable from CSS, so these are measured, not derived:
//
//   HEADER_MAX_H: swept the full reachable cross product of cargo word
//   (content/cargo.ts) x container word x order template (arrays/
//   square-facts — the skills that reach high `rows`) x all six
//   TALLYMAN_MEMOS entries (content/characters.ts); true max 269px.
//   HINT_H / TALLY_H: this mechanic's hint and tally text are fixed-format
//   (single-digit rows/per), so there's no "worst case" to sweep — one
//   measurement is the real, constant value.
//   FOOTER_H: swept every SKIP line across all phases (content/characters.ts)
//   — the parrot bubble is silent during `staging` as of ticket #26, but
//   still renders during asking/teaching/celebrating/revealed, which is what
//   this sweep covers now. All of it renders under `.island-footer`'s 190px
//   min-height, so the min-height genuinely governs and 190 is exact, not a
//   measurement.
//
// This module has no DOM access and can't remeasure at render time — a
// given (rows, per) order is reachable on any island regardless of which
// island's memo/cargo roll produced the worst case, so the row grid must
// fit under these fixed constants always, not just in the common case.
import { STAGE_H } from '../ui/Stage';

const HEADER_MAX_H = 275; // measured worst case 269px, rounded up
const FOOTER_H = 190; // .island-footer { min-height } — real content never exceeds it
const RACK_H = 96; // .tool-peg { height: 68px } + .tool-rack { padding: 10px 22px,
                    // border-top/bottom: 4px } — content-driven, taller than
                    // `.tool-rack--island`'s own 88px min-height, which never governs
const SAFETY_MARGIN = 12; // cross-browser font-rendering cushion

const HINT_H = 56; // measured 55px — `.harbor-hint` grew (ticket #26: largest,
                    // highest-contrast text on screen during staging); its
                    // ink outline is a box-shadow ring, not a `border`,
                    // precisely so this stays this small (see the comment
                    // on `.harbor-hint` in screens.css)
const TALLY_H = 78; // measured 75px
// `.harbor-play`'s own gap is 22px (screens.css), but that's too much to
// afford twice over (hint→rows, rows→tally) in array mode — screens.css's
// `.harbor-play--array` overrides it to this value instead. Only array mode
// ever renders the row grid, so every budget calc below uses this gap, not
// the base 22px one equal-groups' non-array staging keeps.
const PLAY_GAP_ARRAY = 10;

const HEIGHT_BUDGET_FOR_HARBOR_PLAY = STAGE_H - HEADER_MAX_H - FOOTER_H - RACK_H - SAFETY_MARGIN;
const HEIGHT_BUDGET_FOR_ROWS = HEIGHT_BUDGET_FOR_HARBOR_PLAY - HINT_H - TALLY_H - 2 * PLAY_GAP_ARRAY;

/** Rows per grid column — fixed, not derived from `rows`. Crate chrome alone
 * (padding + border, CRATE_PAD_BORDER_Y) leaves too little of HEIGHT_BUDGET_FOR_ROWS
 * for a 3rd row at any legible item size, so wider orders always gain more
 * *columns* rather than taller columns. Mirrored in screens.css's
 * `.harbor-groups--rows { grid-template-rows: repeat(2, auto) }`. */
export const ROWS_PER_COLUMN = 2;

const CRATE_PAD_BORDER_X = 32; // .harbor-crate--row padding(12*2) + border(4*2), border-box
const CRATE_PAD_BORDER_Y = 18; // .harbor-crate--row padding(5*2) + border(4*2), border-box
const ITEM_GAP = 6; // .harbor-slots--row { gap }, screens.css — unchanged
const COL_GAP = 20; // .harbor-groups--rows column-gap, mirrored in screens.css
const ROW_GAP = 6; // .harbor-groups--rows row-gap, mirrored in screens.css
const WIDTH_BUDGET = 1150; // .harbor-groups--rows { max-width }, mirrored in screens.css —
                            // wider than equal-groups' unmodified 1050px (screens.css
                            // .harbor-groups), but still well clear of the 1280px stage

export const ITEM_SIZE_DEFAULT = 30; // today's harbor-slots--row img width
const ITEM_SIZE_NON_ARRAY = 34; // equal-groups' own (non-array) img width — untouched by
                                 // this ticket, named here so both live in one place
const ITEM_SIZE_MIN = 12; // legibility floor for the densest reachable order (9x9)

/** The largest item size (crate row height, via CRATE_PAD_BORDER_Y) that keeps
 * ROWS_PER_COLUMN stacked rows within HEIGHT_BUDGET_FOR_ROWS, regardless of `rows` or
 * `per` — the per-column height budget doesn't change with either. */
const ITEM_SIZE_HEIGHT_CAP = Math.floor(
  (HEIGHT_BUDGET_FOR_ROWS - (ROWS_PER_COLUMN - 1) * ROW_GAP) / ROWS_PER_COLUMN - CRATE_PAD_BORDER_Y,
);

/**
 * Item size (px, square) for one crate row in the array-staging grid, sized
 * so ROWS_PER_COLUMN-tall columns of `ceil(rows / ROWS_PER_COLUMN)` crates —
 * each `per` items wide — never exceed HEIGHT_BUDGET_FOR_ROWS or WIDTH_BUDGET. Always
 * shrinks height-first via ITEM_SIZE_HEIGHT_CAP (uniformly, independent of
 * `rows`, since the per-column row count is fixed); width only bites for
 * wide/dense orders (high `per` forcing many columns). Returns
 * ITEM_SIZE_NON_ARRAY unchanged when `isArray` is false — equal-groups'
 * plain crate staging is out of this ticket's scope.
 * See harborRowLayout.test.ts for the reachable-domain regression check.
 */
export function harborItemSize(rows: number, per: number, isArray: boolean): number {
  if (!isArray) return ITEM_SIZE_NON_ARRAY;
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

export const HARBOR_ROW_LAYOUT_BUDGET = { WIDTH_BUDGET, HEIGHT_BUDGET: HEIGHT_BUDGET_FOR_ROWS };
