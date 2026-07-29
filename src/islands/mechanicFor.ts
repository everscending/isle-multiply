// Mechanics route by SKILL, never by island (ARCHITECTURE §7.3): spiral review
// can serve any skill anywhere, and each skill has exactly one physical staging
// that teaches it. The signature takes only the skill, so routing by island is
// unrepresentable here — a `split` problem served on any island still stages
// at the mill.

import type { ComponentType } from 'react';
import type { SkillId } from '../engine/skills';
import type { MechanicProps } from '../screens/IslandScreen';
import { FairshareCove } from './FairshareCove';
import { HarborOfGroups } from './HarborOfGroups';
import { RhythmReef } from './RhythmReef';
import { SplitwoodMills } from './SplitwoodMills';

export function mechanicFor(skill: SkillId): ComponentType<MechanicProps> {
  switch (skill) {
    case 'skip-counting':
      return RhythmReef;
    case 'split':
    case 'mirror':
      return SplitwoodMills;
    case 'division':
      return FairshareCove;
    default:
      return HarborOfGroups;
  }
}
