import type { IslandId } from '../engine/skills';

export const POSITIONS: Record<IslandId, { x: number; y: number }> = {
  harbor: { x: 250, y: 450 },
  reef: { x: 560, y: 330 },
  mills: { x: 880, y: 430 },
  cove: { x: 1060, y: 250 },
};
