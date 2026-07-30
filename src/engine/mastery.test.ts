import { describe, expect, it } from 'vitest';
import {
  chartProgress,
  initProgress,
  isAwake,
  isIslandOpen,
  islandProgress,
  nextSkill,
  recordResult,
  weakestActiveSkill,
  type MasteryEvent,
  type Progress,
  type SkillState,
} from './mastery';
import type { SkillId } from './skills';

/** Helper: mutate a fresh Progress's skill state in place for test setup. */
function withSkill(p: Progress, id: SkillId, patch: Partial<SkillState>): Progress {
  return { ...p, skills: { ...p.skills, [id]: { ...p.skills[id], ...patch } } };
}

const constant = (v: number) => () => v;

describe('isIslandOpen', () => {
  it('is false on a fresh save for every island but harbor (equal-groups starts ready)', () => {
    const p = initProgress();
    expect(isIslandOpen(p, 'harbor')).toBe(true);
    expect(isIslandOpen(p, 'reef')).toBe(false);
    expect(isIslandOpen(p, 'mills')).toBe(false);
  });

  it('is true once any one of the island’s skills is non-locked, mirroring the Chart', () => {
    let p = initProgress();
    p = withSkill(p, 'skip-counting', { status: 'ready' });
    expect(isIslandOpen(p, 'reef')).toBe(true);
  });

  it('stays false for an unreleased island even if a stale save has a skill mastered on it', () => {
    let p = initProgress();
    p = withSkill(p, 'division', { status: 'mastered' });
    expect(isIslandOpen(p, 'cove')).toBe(false);
  });
});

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

/** Ticket #29: the Chart uses this to default the boat to where work is
 *  actually waiting, across every open island — not just one. */
describe('weakestActiveSkill', () => {
  it('picks the weakest active skill by lowest tier, across skills spanning more than one island', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'mastered' });
    p = withSkill(p, 'arrays', { status: 'mastered' });
    p = withSkill(p, 'skip-counting', { status: 'mastered' });
    p = withSkill(p, 'square-facts', { status: 'practicing', tier: 0 }); // reef, weak
    p = withSkill(p, 'mirror', { status: 'ready', tier: 0 }); // mills, also tier 0 — tie
    const skills: SkillId[] = ['equal-groups', 'arrays', 'skip-counting', 'square-facts', 'mirror'];
    // A tie on tier/wins goes to whichever appears first in the input order.
    expect(weakestActiveSkill(p, skills)).toBe('square-facts');
  });

  it('never rolls spiral review — a mastered skill elsewhere is not "active"', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'mastered' });
    // Only a mastered skill is in play; nothing is ready/practicing.
    expect(weakestActiveSkill(p, ['equal-groups'])).toBeNull();
  });

  it('returns null when nothing in the given skills is active', () => {
    const p = initProgress();
    // 'arrays' is locked in a fresh Progress (its prereq isn't satisfied yet).
    expect(weakestActiveSkill(p, ['arrays'])).toBeNull();
  });
});

/** Ticket #34: see the rung-rules doc comment on `islandProgress` itself. */
describe('islandProgress', () => {
  it('is 0 earned on a fresh save, total is the sum of (tiers + 1) across the island’s skills', () => {
    const p = initProgress();
    // harbor: equal-groups (2 tiers) + arrays (2 tiers) = (2+1) + (2+1) = 6.
    expect(islandProgress(p, 'harbor')).toEqual({ earned: 0, total: 6 });
  });

  it('counts a practicing skill’s current tier as its earned rungs', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'practicing', tier: 1 });
    expect(islandProgress(p, 'harbor')).toEqual({ earned: 1, total: 6 });
  });

  it('counts a recheck-armed skill (top tier cleared) as tiers rungs, not tier', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'practicing', tier: 1, recheckAt: 5 });
    // equal-groups has 2 tiers, so top-tier-cleared-and-waiting is 2 rungs, not 1.
    expect(islandProgress(p, 'harbor')).toEqual({ earned: 2, total: 6 });
  });

  it('counts a mastered skill as the full tiers + 1 rungs', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'mastered', tier: 1 });
    expect(islandProgress(p, 'harbor')).toEqual({ earned: 3, total: 6 });
  });

  it('sums rungs across every skill on the island', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'mastered' });
    p = withSkill(p, 'arrays', { status: 'practicing', tier: 1 });
    expect(islandProgress(p, 'harbor')).toEqual({ earned: 4, total: 6 });
  });

  it('earned equals total once every skill on the island is mastered', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'mastered' });
    p = withSkill(p, 'arrays', { status: 'mastered' });
    const result = islandProgress(p, 'harbor');
    expect(result.earned).toBe(result.total);
  });
});

/** Ticket #34: extracted alongside `isIslandOpen` — the Chart's own module-local
 *  `isAwake` duplicated this and #34's spec named it for the same extraction. */
describe('isAwake', () => {
  it('is false until every skill on the island is mastered', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'mastered' });
    expect(isAwake(p, 'harbor')).toBe(false);
  });

  it('is true once every skill on a released island is mastered', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'mastered' });
    p = withSkill(p, 'arrays', { status: 'mastered' });
    expect(isAwake(p, 'harbor')).toBe(true);
  });

  it('stays false for an unreleased island even if a stale save has every skill mastered', () => {
    let p = initProgress();
    p = withSkill(p, 'division', { status: 'mastered' });
    expect(isAwake(p, 'cove')).toBe(false);
  });
});

/** Ticket #34: the Chart's one global rung line — sums `islandProgress` across
 *  open islands only, so it can never leak how much climbing a fogged island holds. */
describe('chartProgress', () => {
  it('sums islandProgress across every open island', () => {
    let p = initProgress();
    p = withSkill(p, 'equal-groups', { status: 'practicing', tier: 1 });
    expect(chartProgress(p)).toEqual({ earned: 1, total: 6 });
  });

  it('never counts a fogged island, even as more islands open', () => {
    let p = initProgress();
    p = withSkill(p, 'skip-counting', { status: 'ready' }); // opens Reef
    // Harbor (2+1)+(2+1)=6, Reef (3+1)+(2+1)=7 -> 13. Mills stays fogged, uncounted.
    expect(chartProgress(p)).toEqual({ earned: 0, total: 13 });
  });
});

/**
 * One test per `MasteryEvent` variant (ARCHITECTURE §5.2 / ADR-0003), against
 * the engine's live constants (WINDOW=5, NEEDED=4, RECHECK_GAP=5) — every
 * sequence below is a hard-coded count tied to those exact values, not a
 * self-correcting loop, so a change to any of them breaks a test here rather
 * than passing silently.
 *
 * All sequences are driven against 'equal-groups' (no prerequisites, 2 tiers
 * as of ticket #35) from a fresh Progress, chosen from ground truth captured
 * by actually running recordResult, not hand-derived arithmetic. `perCall[i]`
 * is the result of the (i + 1)-th answer in the sequence — e.g. `perCall[3]`
 * is the 4th call.
 */
describe('recordResult', () => {
  function play(skill: SkillId, results: boolean[]) {
    let progress = initProgress();
    const perCall: { events: MasteryEvent[]; state: SkillState }[] = [];
    for (const correct of results) {
      const out = recordResult(progress, skill, correct);
      progress = out.progress;
      perCall.push({ events: out.events, state: { ...progress.skills[skill] } });
    }
    return { progress, perCall };
  }

  // 4-of-4 correct reaches tier 1, the top tier at 2 tiers (call 4); 4 more at
  // the top tier arms the re-check instead of tiering up (call 8, recheckAt =
  // clock(8) + RECHECK_GAP(5) = 13); further correct answers keep the clock
  // advancing without resolving until it reaches 13, resolving on the first
  // answer at/after that (call 14).
  const reachTier1 = [true, true, true, true];
  const armRecheck = [...reachTier1, true, true, true, true];
  const approachRecheckGap = [...armRecheck, true, true, true, true, true]; // clock -> 13, still unresolved
  const resolveToMastered = [...approachRecheckGap, true]; // call 14: correct, gap elapsed

  it('tier-up: NEEDED-of-WINDOW correct at the current tier advances exactly one tier and resets the window', () => {
    const { perCall } = play('equal-groups', reachTier1);
    expect(perCall[3].events).toEqual([
      { type: 'tier-up', skill: 'equal-groups', tier: 1 },
      // harbor is already open (equal-groups itself is non-locked), so this unlock
      // does not open a new island.
      { type: 'unlocked', skill: 'arrays', islandOpened: null },
    ]);
    expect(perCall[3].state).toMatchObject({ status: 'practicing', tier: 1, window: [], missStreak: 0 });
  });

  it('rejects a false tier-up: 3-of-5 correct is not enough to advance a tier', () => {
    const { perCall } = play('equal-groups', [true, true, true, false, false]);
    expect(perCall.flatMap((c) => c.events)).toEqual([]);
    expect(perCall[4].state.tier).toBe(0);
  });

  it('unlocked: a skill whose sole prerequisite just tiered up becomes ready', () => {
    const { progress, perCall } = play('equal-groups', reachTier1);
    expect(perCall[3].events).toContainEqual({ type: 'unlocked', skill: 'arrays', islandOpened: null });
    expect(progress.skills['arrays'].status).toBe('ready');
  });

  it('unlocked: island fact — the skill that first opens an island claims it, a co-unlocked sibling on the same island does not', () => {
    // arrays -> tier 1 unlocks both skip-counting and square-facts (shared prereq) in one
    // pass. Both live on reef, which was closed before this call: skip-counting is walked
    // first (declaration order in SKILLS) and claims it; square-facts, walked next, sees
    // reef already open (skip-counting just flipped to 'ready') and reports null. This
    // ordering is load-bearing per ticket #33 — pinned here, not left implicit.
    let progress = initProgress();
    progress = withSkill(progress, 'arrays', { status: 'practicing', tier: 0 });
    let lastEvents: MasteryEvent[] = [];
    for (const correct of reachTier1) {
      const out = recordResult(progress, 'arrays', correct);
      progress = out.progress;
      lastEvents = out.events;
    }
    expect(lastEvents).toEqual([
      { type: 'tier-up', skill: 'arrays', tier: 1 },
      { type: 'unlocked', skill: 'skip-counting', islandOpened: 'reef' },
      { type: 'unlocked', skill: 'square-facts', islandOpened: null },
    ]);
  });

  it('withholds the unlocked event for skills with no reachable island (null island, unreleased island), but still flips their status to ready', () => {
    let p = initProgress();
    // area-model (island: null) needs both prereqs satisfied; division (Cove, released: false)
    // needs only split. Satisfying both ahead of time lets one refreshUnlocks pass cover both.
    // skip-counting/square-facts are pre-unlocked so arrays->mastered doesn't also fire their
    // (legitimate) unlocked events and muddy this test's assertions.
    p = withSkill(p, 'arrays', { status: 'mastered' });
    p = withSkill(p, 'skip-counting', { status: 'practicing' });
    p = withSkill(p, 'square-facts', { status: 'practicing' });
    p = withSkill(p, 'split', { status: 'practicing', tier: 0, window: [true, true, true] });
    const { progress, events } = recordResult(p, 'split', true);
    expect(events).toEqual([{ type: 'tier-up', skill: 'split', tier: 1 }]);
    expect(progress.skills['division'].status).toBe('ready');
    expect(progress.skills['area-model'].status).toBe('ready');
  });

  it('recheck-armed: reaching NEEDED-of-WINDOW at the top tier arms a spaced re-check instead of tiering up further', () => {
    const { perCall } = play('equal-groups', armRecheck);
    expect(perCall[7].events).toEqual([{ type: 'recheck-armed', skill: 'equal-groups' }]);
    expect(perCall[7].state).toMatchObject({ tier: 1, recheckAt: 13 });
  });

  it('recheck-armed does not resolve before RECHECK_GAP has elapsed, even on a correct answer', () => {
    const { perCall } = play('equal-groups', [...armRecheck, true]);
    expect(perCall[8].events).toEqual([]);
    expect(perCall[8].state).toMatchObject({ status: 'practicing', recheckAt: 13 });
  });

  it('mastered: a correct answer once the re-check gap has elapsed resolves the skill to mastered', () => {
    const { perCall } = play('equal-groups', resolveToMastered);
    expect(perCall[13].events).toEqual([{ type: 'mastered', skill: 'equal-groups' }]);
    expect(perCall[13].state).toMatchObject({ status: 'mastered', tier: 1, recheckAt: null });
  });

  it('recheck wrong: an incorrect answer once the gap has elapsed resets the window instead of demoting', () => {
    const { perCall } = play('equal-groups', [...approachRecheckGap, false]);
    expect(perCall[13].events).toEqual([]);
    expect(perCall[13].state).toMatchObject({
      status: 'practicing',
      tier: 1,
      window: [],
      missStreak: 1,
      recheckAt: null,
    });
  });

  it('tier-down: two consecutive misses above tier 0 drops exactly one tier and resets the window', () => {
    const { perCall } = play('equal-groups', [true, true, true, true, false, false]);
    expect(perCall[5].events).toEqual([{ type: 'tier-down', skill: 'equal-groups', tier: 0 }]);
    expect(perCall[5].state).toMatchObject({ tier: 0, window: [], missStreak: 0 });
  });

  it('demoted: two consecutive review misses on a mastered skill drops it back to practicing', () => {
    const { perCall } = play('equal-groups', [...resolveToMastered, false, false]);
    expect(perCall[15].events).toEqual([{ type: 'demoted', skill: 'equal-groups' }]);
    expect(perCall[15].state).toMatchObject({
      status: 'practicing',
      tier: 1,
      window: [],
      missStreak: 0,
      reviewMisses: 0,
    });
  });

  it('everMastered: set true on the mastered transition and survives a later demotion untouched', () => {
    const { perCall } = play('equal-groups', [...resolveToMastered, false, false]);
    expect(perCall[12].state.everMastered).toBeUndefined(); // not yet mastered
    expect(perCall[13].state.everMastered).toBe(true); // call 14 (index 13): mastered
    expect(perCall[15].state).toMatchObject({ status: 'practicing', everMastered: true }); // demoted, flag untouched
  });

  it('drop-back: two consecutive misses at tier 0 name the weakest unmastered prerequisite, both as an event and in state', () => {
    let progress = initProgress();
    progress = withSkill(progress, 'equal-groups', { status: 'practicing', tier: 1 });
    progress = withSkill(progress, 'arrays', { status: 'practicing', tier: 0 });

    const first = recordResult(progress, 'arrays', false);
    const second = recordResult(first.progress, 'arrays', false);

    expect(second.events).toEqual([{ type: 'drop-back', skill: 'arrays', to: 'equal-groups' }]);
    expect(second.progress.skills['arrays']).toMatchObject({ tier: 0, window: [], missStreak: 0 });
  });
});
