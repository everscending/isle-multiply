// The single source of player-facing copy — see ADR-0004. Screens import
// this module and hold no literal player-facing strings themselves.
//
// Every pick is seeded from the problem's own fields, never from
// Math.random: the same problem must say the same thing on every render, or
// a customer's order silently rewords itself while a child is reading it.

import type { Problem } from '../engine/problems';
import { ISLANDS, SKILLS, type IslandDef, type IslandId, type SkillId } from '../engine/skills';
import type { MasteryEvent } from '../engine/mastery';
import { SKIP, TALLYMAN, TALLYMAN_MEMOS, PREMISE, GOAL_LINE, WHOS_WHO, line } from './characters';
import type { PremiseBeat, WhoIsEntry } from './characters';
import { pickCargo, pickContainer } from './cargo';
import { chapterUnlockedAt, type BottleChapter } from './bottle';

export type Phase = 'staging' | 'asking' | 'teaching' | 'celebrating' | 'revealed';

/* ---------------- seeding — the problem is the only source of entropy ---------------- */

/** FNV-1a — cheap, dependency-free, good enough distribution for line selection. */
function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Deterministic per-call seed. The salt keeps unrelated picks (e.g. staging
 * vs. teaching) from always landing on the same index for the same problem.
 */
function seedFrom(problem: Problem, salt: string): number {
  return fnv1a(`${problem.skill}:${problem.tier}:${problem.a}:${problem.b}:${problem.answer}:${salt}`);
}

/* ---------------- pinned interface (ADR-0004, verbatim) ---------------- */

/**
 * The cargo seed also folds in the island so the same problem, revisited on a
 * different island via spiral review, can name different goods — genuinely
 * using `island`, not just satisfying the pinned signature.
 */
export function orderLine(problem: Problem, island: IslandDef): string {
  return orderBody(problem, seedFrom(problem, `cargo:${island.id}`));
}

export function parrotLine(phase: Phase, problem: Problem): string {
  switch (phase) {
    case 'staging':
      // Silent during staging (ticket #26): the mechanic's own hint already
      // carries the instruction there, and the parrot's flavor line was
      // competing with it for the same read. The parrot's voice returns for
      // teaching/celebrating/revealed, where it has something to add.
      return '';
    case 'asking':
      return problem.skill === 'skip-counting'
        ? line(SKIP.askingSkipCount, seedFrom(problem, 'asking'))
        : line(SKIP.asking, seedFrom(problem, 'asking'));
    case 'teaching':
      // Splitwood Mills (split/mirror) has no visual running-total of its own,
      // so the parrot's line IS the teaching mechanism there — pinned text,
      // not a seeded pick. Everywhere else, the crates/posts already show the
      // worked-out running total (UX_SPEC §8), so the line here is flavor.
      if (problem.skill === 'split') return 'See the two piles? Add their prices together!';
      if (problem.skill === 'mirror')
        return 'Turned on its side it holds just the same — climb the counts!';
      return line(SKIP.teaching, seedFrom(problem, 'teaching'));
    case 'celebrating':
      return `${problem.a} × ${problem.b} = ${problem.answer}. ${line(SKIP.correct, seedFrom(problem, 'celebrating'))}`;
    case 'revealed':
      return `It was ${problem.answer}. ${line(SKIP.revealed, seedFrom(problem, 'revealed'))}`;
  }
}

/** One memo per island, chosen deterministically — never after a wrong answer;
 *  the caller decides *when* to show it (STORY.md §9 rule 3), not this function. */
export function tallymanMemo(island: IslandDef): string | null {
  if (TALLYMAN_MEMOS.length === 0) return null;
  return TALLYMAN_MEMOS[fnv1a(island.id) % TALLYMAN_MEMOS.length].text;
}

/** The chapter that unlocks on this exact delivery count, or null. Fires once
 *  per chapter, at Orders Cleared — not "the latest chapter so far". */
export function bottleChapter(lifetimeDeliveries: number): BottleChapter | null {
  return chapterUnlockedAt(lifetimeDeliveries);
}

/* ---------------- order text, one voice per skill's physical staging ---------------- */

function orderBody(p: Problem, cargoSeed: number): string {
  switch (p.skill) {
    case 'equal-groups':
      return `I need ${p.a} ${pickContainer(cargoSeed)} of ${p.b} ${pickCargo(cargoSeed)}!`;
    case 'arrays':
      return `Stack the deck: ${p.a} rows of ${p.b} ${pickCargo(cargoSeed)}!`;
    case 'skip-counting':
      return `Drum us across — count by ${p.b}s!`;
    case 'square-facts':
      return `A square order: ${p.a} × ${p.a} ${pickCargo(cargoSeed)}!`;
    case 'mirror':
      return `Flip it! ${p.b} × ${p.a} is the same trip as ${p.a} × ${p.b}.`;
    case 'split':
      // The Mills always ships planks — that's the good, not generic cargo.
      return `A big one: ${p.a} × ${p.b} planks. Split it smart!`;
    case 'division':
      return `Share ${p.a * p.b} ${pickCargo(cargoSeed)} fairly among ${p.b} customers!`;
    case 'area-model':
      return `Chart a field ${p.a} by ${p.b}!`;
  }
}

/* ---------------- island-screen chrome — still player-facing, still here ---------------- */

export const CHART_BUTTON = 'Chart';
export const RETRY_BUTTON = 'Try again!';
// Named for the moment it actually fires at (ticket #33): the boat already sailed in
// two screens ago, and this panel closes out a finished batch of deliveries, not an
// arrival. `Back to Chart` is the one option that involves travel — it stays as-is.
export const ORDERS_CLEARED_TITLE = 'Orders Cleared';
export const LOAD_UP_AGAIN_BUTTON = 'Load up again!';
export const BACK_TO_CHART_BUTTON = 'Back to Chart';
export const STEADY_SAILING_LINE = 'Steady sailing — the streak builds!';
export const TALLYMAN_LABEL = TALLYMAN.name;
export const BOTTLE_LABEL = 'A bottle washed ashore.';

/** The Title screen's tagline — the player's position, not an unattributed
 *  villain quote (ticket #30; the bare Decree is #20's defect). The Decree
 *  itself stays canon, attributed, in `PREMISE` beat 2.
 *
 *  Deliberately short (ticket #36): the Prologue (#32) states the premise on
 *  first launch, so this only needs the verb and the reward. It names
 *  grouping, because that is the player's actual edge over the one-at-a-time
 *  decree — an earlier version promised "a fast boat", which is the wrong
 *  verb entirely; nothing in the game is solved by sailing quickly.
 *
 *  Keep it under ~40 characters. It renders centered at 26px, and the boat
 *  cutout's right edge sits at x=410 on the 1280px stage, so a longer line
 *  slides underneath it (see .title-tag / .title-boat in screens.css). */
export const TITLE_TAGLINE = 'Count in groups. Wake the islands.';

/** The stated premise and goal — see STORY.md, "the premise is stated
 *  in-product". Data only; rendering is #31 (a Chart panel) and #32 (a
 *  skippable Prologue). Re-exported here, not `characters.ts`, so screens
 *  never import content data directly (ADR-0004). */
export const PREMISE_BEATS: readonly PremiseBeat[] = PREMISE;
export const GOAL = GOAL_LINE;
export const WHOS_WHO_ENTRIES: readonly WhoIsEntry[] = WHOS_WHO;

/** #31: the persistent Chart panel that renders the three constants above.
 *  A `<summary>` disclosure toggle, not a `<button>` — named `_LABEL` to
 *  match, unlike the `_BUTTON` constants above that back real buttons. */
export const CAPTAINS_ORDERS_LABEL = "Captain's Orders";
export const WHOS_WHO_LABEL = "Who's Who";

/** #32: the skippable first-launch Prologue — beat-by-beat through the same
 *  `PREMISE_BEATS`, closing on `GOAL`/`WHOS_WHO_ENTRIES`, real buttons throughout. */
export const PROLOGUE_SKIP_BUTTON = 'Skip';
export const PROLOGUE_NEXT_BUTTON = 'Next';
export const PROLOGUE_SET_SAIL_BUTTON = 'Set sail!';

/** Shown on the Chart before the player's first delivery — canon-correct
 *  replacement for the retired "islands fell asleep" premise (STORY.md §1). */
export const CHART_NO_PROGRESS_LINE =
  'Trade is stalled at every harbor. Make a delivery to wake the first island.';

/** A locked island's plate/aria-label — the reveal should still be a reveal. */
export const CHART_LOCKED_PLATE = '? ? ?';
export const CHART_LOCKED_LABEL = 'A sleeping island, hidden in fog';

/** ticket #29: the Chart's header names where the boat is actually headed,
 *  alongside the mastery tally — a tally alone isn't something a child can act on. */
export function chartNextStopLine(islandName: string): string {
  return `Next stop: ${islandName}`;
}

/** The Chart header's mastery tally. "Charted" ties the line to the screen
 *  itself and to the mapmaking fiction, leaving "awake/asleep" reserved for
 *  islands (`isAwake` in ChartScreen.tsx) rather than overloading it here. */
export function chartMasteryTallyLine(mastered: number, total: number): string {
  return `${mastered} of ${total} skills charted`;
}

/** e.g. "— Skip" — the chapter's own signature, not a screen literal. */
export function bottleAttribution(chapter: BottleChapter): string {
  return `— ${chapter.signature}`;
}

export function deliveryProgressLabel(current: number, total: number): string {
  return `Delivery ${current} of ${total}`;
}

/** ticket #34: the Chart header once the player is underway (`clock > 0`)
 *  but hasn't mastered a skill yet — the true rung tally in place of
 *  `CHART_NO_PROGRESS_LINE`, which is only accurate at `clock === 0`. */
export function chartRungsProgressLine(earned: number, total: number): string {
  return `${earned} of ${total} rungs climbed so far.`;
}

/** An island's rung tally, shown on its Chart plate (ticket #34) — e.g. "2 of 8". */
export function islandRungsLabel(earned: number, total: number): string {
  return `${earned} of ${total}`;
}

/** An open island button's full aria-label: its name plus the same rung
 *  tally the visible meter shows (ticket #34) — e.g. "Harbor of Groups, 2 of
 *  8". Composed here, not in ChartScreen, per ADR-0004. */
export function islandAriaLabel(islandName: string, earned: number, total: number): string {
  return `${islandName}, ${islandRungsLabel(earned, total)}`;
}

export function arrivalSummary(delivered: number, total: number, islandName: string): string {
  return `${delivered} of ${total} first-try deliveries at ${islandName}`;
}

export interface GrowthLine {
  text: string;
  /** CSS styling hook — the one place that knows which events read as good/bad/gold news. */
  kind: 'up' | 'down' | 'gold';
}

/** An `unlocked` event, pulled out of `MasteryEvent` so `growthLine` below can stay
 *  typed to the events that render 1:1 — `unlocked` never does (see `growthReport`). */
type UnlockedEvent = Extract<MasteryEvent, { type: 'unlocked' }>;

/** The growth-report line for one mastery event, keyed off SKILLS' player-facing name.
 *  Excludes `unlocked`: that event needs the run's current island and its sibling
 *  events (for reef-style grouping) to render correctly, so it's `growthReport`'s job. */
export function growthLine(event: Exclude<MasteryEvent, UnlockedEvent>): GrowthLine {
  const name = SKILLS[event.skill].name;
  switch (event.type) {
    case 'tier-up':
      return { text: `${name} grew stronger ▲`, kind: 'up' };
    case 'recheck-armed':
      return { text: `${name} — one more check coming…`, kind: 'up' };
    case 'mastered':
      return { text: `${name} WOKE UP!`, kind: 'gold' };
    case 'tier-down':
    case 'drop-back':
      return { text: `${name} needs supplies — we'll circle back`, kind: 'down' };
    case 'demoted':
      return { text: `${name} got rusty — quick polish soon`, kind: 'down' };
  }
}

/** The island every `unlocked` event's skill belongs to. Safe to assume non-null:
 *  `unlocked` only ever fires for REACHABLE_SKILLS (mastery.ts), which by
 *  definition all have a released island. */
function unlockedSkillIsland(skill: SkillId): IslandId {
  return SKILLS[skill].island as IslandId;
}

function unlockedSkillLine(skill: SkillId): GrowthLine {
  return { text: `${SKILLS[skill].name} ▲`, kind: 'up' };
}

/** The skill's island was already open before this unlock — name where the new
 *  order landed: the harbor the player is docked at, or another open island. */
function unlockedOnOpenIslandLine(skill: SkillId, currentIslandId: IslandId): GrowthLine {
  const island = unlockedSkillIsland(skill);
  const name = SKILLS[skill].name;
  return island === currentIslandId
    ? { text: `New order at this harbor: ${name} ▲`, kind: 'up' }
    : { text: `New order at ${ISLANDS[island].name}: ${name} ▲`, kind: 'up' };
}

/**
 * The full growth report for a run's events (ticket #33). Everything but `unlocked`
 * renders 1:1 via `growthLine`. `unlocked` needs three-way disambiguation — same
 * harbor, a different already-open island, or a brand-new island — and a newly
 * opened island's co-unlocked skills (e.g. reef's skip-counting + square-facts, which
 * unlock in the same `refreshUnlocks` pass) collapse under one grouped header instead
 * of announcing "new waters" twice for one island.
 */
export function growthReport(events: MasteryEvent[], currentIslandId: IslandId): GrowthLine[] {
  const lines: GrowthLine[] = [];
  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    if (event.type !== 'unlocked') {
      lines.push(growthLine(event));
      continue;
    }
    if (event.islandOpened === null) {
      lines.push(unlockedOnOpenIslandLine(event.skill, currentIslandId));
      continue;
    }
    lines.push({ text: `NEW WATERS OPEN: ${ISLANDS[event.islandOpened].name}`, kind: 'up' });
    lines.push(unlockedSkillLine(event.skill));
    // Sweep up any co-unlocked siblings on the same newly-opened island (their own
    // islandOpened already reads null, since this event opened it first).
    while (
      i + 1 < events.length &&
      events[i + 1].type === 'unlocked' &&
      unlockedSkillIsland((events[i + 1] as UnlockedEvent).skill) === event.islandOpened
    ) {
      i++;
      lines.push(unlockedSkillLine((events[i] as UnlockedEvent).skill));
    }
  }
  return lines;
}
