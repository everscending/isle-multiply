import type { IslandId } from '../engine/skills';

// Every island's stack (art + label gap + name plate, see IslandArt/`.chart-island`/
// `.chart-island-plate` in screens.css) must clear the tool rack's stage-space box —
// `.tool-rack--chart` sits at `bottom: 22px` on this 800px stage, so its top edge is
// around y=682. ISLAND_BOTTOM_SAFE is the lowest a `POSITIONS.<id>.y` may go before its
// name plate starts sliding under the rack. See ChartScreen.layout.test.ts.
export const ISLAND_BOTTOM_SAFE = 460;

export const POSITIONS: Record<IslandId, { x: number; y: number }> = {
  harbor: { x: 250, y: 450 },
  reef: { x: 560, y: 330 },
  mills: { x: 880, y: 430 },
  cove: { x: 1060, y: 250 },
};

export const FOGGED_POS = { x: 210, y: 200 };
