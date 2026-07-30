import type { IslandId } from '../engine/skills';
import { STAGE_H } from '../ui/Stage';

// Every island's stack (IslandArt svg + `.chart-island` gap + `.chart-island-plate`) must
// clear the tool rack's stage-space box — `.tool-rack--chart` is pinned to the bottom of
// this fixed-size stage independent of island position, so a `POSITIONS.<id>.y` that sits
// too low gets its name plate painted over by the rack (see ticket #17). These mirror the
// actual rule sizes in screens.css so the derived safe line stays traceable to them —
// keep both sides in sync if either changes.
const ISLAND_ART_H = 140; // IslandThumb img height, ChartScreen.tsx
const ISLAND_GAP = 6; // .chart-island { gap }, screens.css
const ISLAND_PLATE_H = 46; // .chart-island-plate padding+border+text, screens.css/tokens.css
const RACK_BOTTOM_OFFSET = 22; // .tool-rack--chart { bottom }, screens.css
const RACK_H = 96; // .tool-rack/.tool-rack--chart padding+border+peg height, screens.css
const CLEARANCE = 20; // visible gap we want between a plate and the rack, beyond touching

const RACK_TOP = STAGE_H - RACK_BOTTOM_OFFSET - RACK_H;
const ISLAND_STACK_H = ISLAND_ART_H + ISLAND_GAP + ISLAND_PLATE_H;

/** The lowest a `POSITIONS.<id>.y` may go before its name plate starts sliding under the
 * tool rack. See ChartScreen.layout.test.ts. */
export const ISLAND_BOTTOM_SAFE = RACK_TOP - CLEARANCE - ISLAND_STACK_H;

export const POSITIONS: Record<IslandId, { x: number; y: number }> = {
  harbor: { x: 250, y: 450 },
  reef: { x: 560, y: 330 },
  mills: { x: 880, y: 430 },
  cove: { x: 1060, y: 250 },
};

export const FOGGED_POS = { x: 210, y: 200 };
