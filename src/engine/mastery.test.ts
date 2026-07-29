import { describe, expect, it } from 'vitest';
import { initProgress, nextSkill, recordResult, type Progress, type SkillState } from './mastery';
import type { SkillId } from './skills';

/** Helper: mutate a fresh Progress's skill state in place for test setup. */
function withSkill(p: Progress, id: SkillId, patch: Partial<SkillState>): Progress {
  return { ...p, skills: { ...p.skills, [id]: { ...p.skills[id], ...patch } } };
}

const constant = (v: number) => () => v;

describe('nextSkill', () => {
  it('returns the pinned skill outright, even when it is outside islandSkills', () => {
    const p = initProgress();
    // 'mirror' is not in the harbor's island set.
    expect(nextSkill(p, ['equal-groups', 'arrays'], 'mirror')).toBe('mirror');
  });

  it('rejects a pinned skill just because it is off-island — that refusal is the bug this ticket fixes', () => {
    const p = initProgress();
    const result = nextSkill(p, ['equal-groups', 'arrays'], 'division', constant(0));
    expect(result).toBe('division');
  });

  it('pin outranks spiral review', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'mastered' });
    // rng < 0.25 would normally trigger spiral review of the mastered skill.
    const result = nextSkill(p, ['arrays'], 'split', constant(0));
    expect(result).toBe('split');
  });

  it('falls through to spiral review when no pin is present', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'mastered' });
    const result = nextSkill(p, ['arrays'], null, constant(0));
    expect(result).toBe('equal-groups');
  });

  it('rejects returning a pinned skill after the pin has been cleared', () => {
    let p = initProgress();
    p = withSkill(p, 'arrays', { status: 'practicing', tier: 0 });
    // Pin cleared (null): must fall back to normal selection, never to the old pin.
    const result = nextSkill(p, ['equal-groups', 'arrays'], null, constant(0.9));
    expect(result).not.toBe('division'); // the skill that was pinned in a prior call
    expect(['equal-groups', 'arrays']).toContain(result);
  });

  it('picks the weakest active skill by lowest tier when unpinned and spiral review does not fire', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'practicing', tier: 1 });
    p = withSkill(p, 'arrays', { status: 'practicing', tier: 0 });
    const result = nextSkill(p, ['equal-groups', 'arrays'], null, constant(0.9));
    expect(result).toBe('arrays');
  });
});

describe('recordResult drop-back', () => {
  it('still emits drop-back naming the weakest unmastered prerequisite at tier 0 after 2 misses', () => {
    const p = initProgress();
    // 'arrays' prereq is 'equal-groups'; unlock arrays by satisfying its prereq's status.
    let progress = p;
    progress = withSkill(progress, 'equal-groups', { status: 'practicing', tier: 1 });
    progress = withSkill(progress, 'arrays', { status: 'practicing', tier: 0 });

    const first = recordResult(progress, 'arrays', false);
    const second = recordResult(first.progress, 'arrays', false);

    const dropBack = second.events.find((e) => e.type === 'drop-back');
    expect(dropBack).toEqual({ type: 'drop-back', skill: 'arrays', to: 'equal-groups' });
  });
});
