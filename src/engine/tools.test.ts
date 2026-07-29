// Rack-state derivation (ADR-0008). Every case here is a claim about what the
// rack renders, not about storage — toolStatus must stay a pure function of
// Progress with nothing memoized or cached between calls.

import { describe, expect, it } from 'vitest';
import { initProgress, type Progress, type SkillState } from './mastery';
import type { SkillId } from './skills';
import { TOOLS, toolApplies, toolStatus, type ToolId } from './tools';

function withSkill(p: Progress, id: SkillId, patch: Partial<SkillState>): Progress {
  return { ...p, skills: { ...p.skills, [id]: { ...p.skills[id], ...patch } } };
}

describe('TOOLS catalog', () => {
  it('every tool earns from a skill it also applies to', () => {
    for (const def of Object.values(TOOLS)) {
      expect(def.appliesTo).toContain(def.earnedFrom);
    }
  });
});

describe('toolStatus', () => {
  it('unearned: the earning skill has never been mastered', () => {
    const p = initProgress();
    expect(toolStatus(p, 'crate-grid')).toBe('unearned');
  });

  it('earned: the earning skill is currently mastered', () => {
    const p = withSkill(initProgress(), 'equal-groups', { status: 'mastered', everMastered: true });
    expect(toolStatus(p, 'crate-grid')).toBe('earned');
  });

  it('worn: everMastered but no longer mastered — demoted back to practicing', () => {
    const p = withSkill(initProgress(), 'skip-counting', { status: 'practicing', everMastered: true });
    expect(toolStatus(p, 'skip-drum')).toBe('worn');
  });

  it('a demotion never removes the tool from the rack — it goes worn, not unearned', () => {
    let p = withSkill(initProgress(), 'split', { status: 'mastered', everMastered: true });
    expect(toolStatus(p, 'splitter')).toBe('earned');
    // Two review misses would flip status back to 'practicing' in recordResult;
    // the flag this whole derivation depends on must survive that unmodified.
    p = withSkill(p, 'split', { status: 'practicing' });
    expect(toolStatus(p, 'splitter')).not.toBe('unearned');
    expect(toolStatus(p, 'splitter')).toBe('worn');
  });

  it('old-save default: everMastered absent (pre-flag save) but status is mastered -> earned, no default needed', () => {
    const p = withSkill(initProgress(), 'division', { status: 'mastered' }); // everMastered omitted
    expect(toolStatus(p, 'back-spyglass')).toBe('earned');
  });

  it('old-save default: everMastered absent AND already demoted before the flag existed -> unearned, not worn', () => {
    // Documented cosmetic exception (ADR-0008): a save whose skill was demoted
    // before this shipped shows the tool unearned until re-mastered.
    const p = withSkill(initProgress(), 'mirror', { status: 'practicing' }); // everMastered omitted
    expect(toolStatus(p, 'mirror')).toBe('unearned');
  });

  it('is a pure read — calling it twice in a row never mutates Progress', () => {
    const p = withSkill(initProgress(), 'equal-groups', { status: 'mastered', everMastered: true });
    const before = JSON.stringify(p);
    toolStatus(p, 'crate-grid');
    toolStatus(p, 'crate-grid');
    expect(JSON.stringify(p)).toBe(before);
  });
});

describe('toolApplies', () => {
  it('true only for skills in appliesTo', () => {
    expect(toolApplies('crate-grid', 'equal-groups')).toBe(true);
    expect(toolApplies('crate-grid', 'arrays')).toBe(true);
    expect(toolApplies('crate-grid', 'skip-counting')).toBe(false);
  });

  it('inert (false) for every skill outside the tool\'s appliesTo list', () => {
    const ids = Object.keys(TOOLS) as ToolId[];
    for (const id of ids) {
      for (const skill of Object.keys(initProgress().skills) as SkillId[]) {
        expect(toolApplies(id, skill)).toBe(TOOLS[id].appliesTo.includes(skill));
      }
    }
  });
});
