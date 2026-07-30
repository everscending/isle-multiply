// The mastery engine. This IS the game state — everything the player sees
// (lit islands, earned tools, problem difficulty) derives from Progress.
//
// Rules (from PRD):
//  - Advance a tier on 4-of-last-5 correct at the current tier.
//  - Passing the top tier arms a SPACED RE-CHECK: the skill must be answered
//    correctly again a few problems later (not immediately — that's the
//    difference between "just chained it" and "kept it").
//  - 2 consecutive misses drops a tier; at tier 0 it walks the prerequisite
//    graph back ("supplies from an earlier island").
//  - Mastered skills stay in spiral review; 2 consecutive review misses demote.

import { ISLAND_ORDER, ISLANDS, REACHABLE_SKILLS, SKILLS, type IslandId, type SkillId } from './skills';

export type SkillStatus = 'locked' | 'ready' | 'practicing' | 'mastered';

export interface SkillState {
  status: SkillStatus;
  tier: number;
  /** Results at the current tier, newest last, max 5 kept. */
  window: boolean[];
  missStreak: number;
  /** Global clock value after which the spaced re-check may be served. */
  recheckAt: number | null;
  reviewMisses: number;
  /**
   * Set true the first time this skill masters; never cleared. Optional and
   * defaulted on read (ADR-0008) so old saves need no storage-key bump — it
   * is how the tool rack knows a demoted skill's tool is 'worn', not gone.
   */
  everMastered?: boolean;
}

export interface Progress {
  /** Total problems answered, ever. The engine's clock. */
  clock: number;
  skills: Record<SkillId, SkillState>;
}

export type MasteryEvent =
  | { type: 'tier-up'; skill: SkillId; tier: number }
  | { type: 'recheck-armed'; skill: SkillId }
  | { type: 'mastered'; skill: SkillId }
  | { type: 'tier-down'; skill: SkillId; tier: number }
  | { type: 'drop-back'; skill: SkillId; to: SkillId }
  | { type: 'demoted'; skill: SkillId }
  /**
   * `islandOpened` is the island this unlock just made sailable — set only when no
   * other skill on that island was reachable before this flip, null otherwise
   * (ticket #33: the narrator needs this to tell "new order at the harbor you're
   * docked at" apart from "a new island just opened").
   */
  | { type: 'unlocked'; skill: SkillId; islandOpened: IslandId | null };

const WINDOW = 5;
const NEEDED = 4;
const RECHECK_GAP = 5;

const freshSkill = (status: SkillStatus): SkillState => ({
  status,
  tier: 0,
  window: [],
  missStreak: 0,
  recheckAt: null,
  reviewMisses: 0,
});

export function initProgress(): Progress {
  const skills = {} as Record<SkillId, SkillState>;
  for (const def of Object.values(SKILLS)) {
    skills[def.id] = freshSkill(def.prereqs.length === 0 ? 'ready' : 'locked');
  }
  return { clock: 0, skills };
}

/** A prerequisite is satisfied once the skill is past its first tier or mastered. */
function prereqSatisfied(s: SkillState): boolean {
  return s.status === 'mastered' || (s.status === 'practicing' && s.tier >= 1);
}

/** An island can be sailed to once it's released and any of its skills is unlocked —
 *  the single source `ChartScreen.tsx` renders from (it has no derivation of its own). */
export function isIslandOpen(p: Progress, id: IslandId): boolean {
  const island = ISLANDS[id];
  return island.released && island.skills.some((s) => p.skills[s].status !== 'locked');
}

/** An island is AWAKE (lit gold) when it's released and all its skills are mastered.
 *  Gating on `released` too keeps a stale save with an unreleased skill already
 *  mastered from rendering a gold island that refuses to open. */
export function isAwake(p: Progress, id: IslandId): boolean {
  const island = ISLANDS[id];
  return island.released && island.skills.every((s) => p.skills[s].status === 'mastered');
}

/**
 * How much of an island's climb is done, in rungs: a skill's ladder is
 * `def.tiers + 1` discrete steps (see ticket #34), summed across the
 * island's skills. Rungs earned per skill: mastered = full, a cleared top
 * tier awaiting its spaced re-check = `def.tiers`, otherwise the current tier.
 */
export function islandProgress(p: Progress, id: IslandId): { earned: number; total: number } {
  let earned = 0;
  let total = 0;
  for (const skillId of ISLANDS[id].skills) {
    const def = SKILLS[skillId];
    const s = p.skills[skillId];
    const rungs = def.tiers + 1;
    total += rungs;
    if (s.status === 'mastered') {
      earned += rungs;
    } else if (s.status === 'practicing') {
      earned += s.recheckAt !== null ? def.tiers : s.tier;
    }
  }
  return { earned, total };
}

/**
 * `islandProgress` summed across every OPEN island only — never a fogged
 * one, so this can't leak how much climbing an unrevealed island holds
 * (ticket #34's same rule for the per-island meter, applied to the Chart's
 * one global rung tally).
 */
export function chartProgress(p: Progress): { earned: number; total: number } {
  let earned = 0;
  let total = 0;
  for (const id of ISLAND_ORDER) {
    if (!isIslandOpen(p, id)) continue;
    const rungs = islandProgress(p, id);
    earned += rungs.earned;
    total += rungs.total;
  }
  return { earned, total };
}

function refreshUnlocks(p: Progress, events: MasteryEvent[]): void {
  for (const def of Object.values(SKILLS)) {
    const s = p.skills[def.id];
    if (s.status === 'locked' && def.prereqs.every((id) => prereqSatisfied(p.skills[id]))) {
      // Computed before the flip below: `s` (== p.skills[def.id]) is still 'locked' here
      // (guaranteed by the `if` above), so `isIslandOpen` naturally reads this skill as
      // closed and can't mistake itself for an already-open sibling. Declaration order is
      // load-bearing: within one pass, an island flipped open by an earlier skill in THIS
      // loop already reads as open here.
      const islandOpened = def.island !== null && !isIslandOpen(p, def.island) ? def.island : null;
      // Status still flips — the prerequisite graph stays intact and
      // drop-back can still pin this skill. Only the ANNOUNCEMENT is gated.
      s.status = 'ready';
      if (REACHABLE_SKILLS.includes(def.id)) {
        events.push({ type: 'unlocked', skill: def.id, islandOpened });
      }
    }
  }
}

/** Mutates a structured clone; returns new progress + what happened (for UI juice). */
export function recordResult(
  prev: Progress,
  id: SkillId,
  correct: boolean,
): { progress: Progress; events: MasteryEvent[] } {
  const p: Progress = structuredClone(prev);
  const events: MasteryEvent[] = [];
  const s = p.skills[id];
  const def = SKILLS[id];
  p.clock += 1;

  if (s.status === 'mastered') {
    // Spiral review of a mastered skill.
    if (correct) {
      s.reviewMisses = 0;
    } else {
      s.reviewMisses += 1;
      if (s.reviewMisses >= 2) {
        s.status = 'practicing';
        s.window = [];
        s.missStreak = 0;
        s.recheckAt = null;
        s.reviewMisses = 0;
        events.push({ type: 'demoted', skill: id });
      }
    }
    return { progress: p, events };
  }

  if (s.status === 'ready') s.status = 'practicing';

  // Spaced re-check resolution: past top tier, gap elapsed, one more answer.
  if (s.recheckAt !== null && prev.clock >= s.recheckAt) {
    if (correct) {
      s.status = 'mastered';
      s.everMastered = true;
      s.recheckAt = null;
      events.push({ type: 'mastered', skill: id });
      refreshUnlocks(p, events);
    } else {
      s.recheckAt = null; // back to earning the window at top tier
      s.window = [];
      s.missStreak = 1;
    }
    return { progress: p, events };
  }

  s.window.push(correct);
  if (s.window.length > WINDOW) s.window.shift();
  s.missStreak = correct ? 0 : s.missStreak + 1;

  if (s.missStreak >= 2) {
    s.missStreak = 0;
    s.window = [];
    if (s.tier > 0) {
      s.tier -= 1;
      events.push({ type: 'tier-down', skill: id, tier: s.tier });
    } else {
      // Walk the graph back to the weakest prerequisite still in play.
      const back = def.prereqs.find((q) => p.skills[q].status !== 'mastered') ?? def.prereqs[0];
      if (back) events.push({ type: 'drop-back', skill: id, to: back });
    }
    return { progress: p, events };
  }

  const wins = s.window.filter(Boolean).length;
  if (s.window.length >= NEEDED && wins >= NEEDED) {
    s.window = [];
    if (s.tier < def.tiers - 1) {
      s.tier += 1;
      events.push({ type: 'tier-up', skill: id, tier: s.tier });
      refreshUnlocks(p, events);
    } else if (s.recheckAt === null) {
      s.recheckAt = p.clock + RECHECK_GAP;
      events.push({ type: 'recheck-armed', skill: id });
    }
  }

  return { progress: p, events };
}

/** A skill is ACTIVE — eligible to be served — once it's unlocked and not
 *  resting on a spaced re-check gap. */
function activeSkillsIn(p: Progress, skillIds: SkillId[]): SkillId[] {
  return skillIds.filter((id) => {
    const s = p.skills[id];
    if (s.status === 'ready') return true;
    if (s.status !== 'practicing') return false;
    // Re-check armed but gap not elapsed: rest this skill so the re-check is spaced.
    return !(s.recheckAt !== null && p.clock < s.recheckAt);
  });
}

/** Weakest first: lowest tier, then fewest window wins. */
function weakestFirst(p: Progress, skillIds: SkillId[]): SkillId[] {
  return [...skillIds].sort((a, b) => {
    const sa = p.skills[a];
    const sb = p.skills[b];
    return sa.tier - sb.tier || sa.window.filter(Boolean).length - sb.window.filter(Boolean).length;
  });
}

/**
 * Pick the next skill to serve on an island.
 * A pin (from a drop-back) always wins, even for a skill outside this
 * island's own set — mechanics route by skill, so it stages wherever served.
 * Otherwise mostly the island's weakest active skill; ~1 in 4 problems is
 * spiral review of any mastered skill (invisible assessment: review hides
 * inside deliveries).
 */
export function nextSkill(
  p: Progress,
  islandSkills: SkillId[],
  pinned?: SkillId | null,
  rng: () => number = Math.random,
): SkillId {
  if (pinned != null) return pinned;

  const mastered = (Object.keys(p.skills) as SkillId[]).filter(
    (id) => p.skills[id].status === 'mastered',
  );
  if (mastered.length > 0 && rng() < 0.25) {
    return mastered[Math.floor(rng() * mastered.length)];
  }

  const active = activeSkillsIn(p, islandSkills);
  if (active.length === 0) {
    // Everything resting or mastered here — serve the first island skill anyway.
    return islandSkills[0];
  }
  return weakestFirst(p, active)[0];
}

/**
 * The weakest currently-active skill across a set of skills spanning any
 * number of islands — the same weakest-first rule `nextSkill` uses to pick a
 * problem, minus its spiral-review dice roll (a UI default isn't an actual
 * problem being served, so there's nothing to roll for). Used by the Chart
 * to default the boat to the island holding real waiting work, not the
 * farthest-unlocked one (ticket #29). Returns null if nothing in `skillIds`
 * is active (everything mastered or resting on a spaced re-check) — the
 * caller decides the fallback.
 */
export function weakestActiveSkill(p: Progress, skillIds: SkillId[]): SkillId | null {
  const active = activeSkillsIn(p, skillIds);
  return active.length === 0 ? null : weakestFirst(p, active)[0];
}
