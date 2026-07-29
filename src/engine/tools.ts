// Tool ids and the tool catalog — pure, no React import (the §3 one-way rule
// applies). Pinned verbatim in ADR-0008; identical in every ticket that
// touches the tool seam. Do not relitigate the shape here.

import type { Progress } from './mastery';
import type { SkillId } from './skills';

export type ToolId = 'crate-grid' | 'skip-drum' | 'mirror' | 'splitter' | 'back-spyglass';
export type ToolStatus = 'unearned' | 'earned' | 'worn';

export interface ToolDef {
  id: ToolId;
  /** Player-facing name (fiction voice — STORY.md is canon). */
  name: string;
  /** Mastering this skill earns the tool. */
  earnedFrom: SkillId;
  /** Skills this tool can transform; no match => inert. */
  appliesTo: SkillId[];
}

// UX_SPEC §6.2, verbatim.
export const TOOLS: Record<ToolId, ToolDef> = {
  'crate-grid': {
    id: 'crate-grid',
    name: 'Crate-Grid',
    earnedFrom: 'equal-groups',
    appliesTo: ['equal-groups', 'arrays'],
  },
  'skip-drum': {
    id: 'skip-drum',
    name: 'Skip-Drum',
    earnedFrom: 'skip-counting',
    appliesTo: ['skip-counting'],
  },
  mirror: {
    id: 'mirror',
    name: 'Mirror',
    earnedFrom: 'mirror',
    appliesTo: ['mirror'],
  },
  splitter: {
    id: 'splitter',
    name: 'The Splitter',
    earnedFrom: 'split',
    appliesTo: ['split'],
  },
  'back-spyglass': {
    id: 'back-spyglass',
    name: 'Back-Spyglass',
    earnedFrom: 'division',
    appliesTo: ['division'],
  },
};

/**
 * Derived from Progress on every read. Never stored.
 * earned = mastered; worn = everMastered and not currently mastered;
 * unearned otherwise. `everMastered` is optional and defaulted on read so an
 * old save (no key bump) never misreads.
 */
export function toolStatus(p: Progress, id: ToolId): ToolStatus {
  const s = p.skills[TOOLS[id].earnedFrom];
  const everMastered = s.everMastered ?? s.status === 'mastered';
  if (s.status === 'mastered') return 'earned';
  if (everMastered) return 'worn';
  return 'unearned';
}

/** False => tapping is inert: a shake, no effect, no penalty, no scolding. */
export function toolApplies(id: ToolId, skill: SkillId): boolean {
  return TOOLS[id].appliesTo.includes(skill);
}
