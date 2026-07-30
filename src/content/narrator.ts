// The single source of player-facing copy — see ADR-0004. Screens import
// this module and hold no literal player-facing strings themselves.
//
// Every pick is seeded from the problem's own fields, never from
// Math.random: the same problem must say the same thing on every render, or
// a customer's order silently rewords itself while a child is reading it.

import type { Problem } from '../engine/problems';
import { SKILLS, type IslandDef } from '../engine/skills';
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
 *  per chapter, at Harbor Arrival — not "the latest chapter so far". */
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
export const HARBOR_ARRIVAL_TITLE = 'Harbor Arrival';
export const KEEP_SAILING_BUTTON = 'Keep sailing!';
export const BACK_TO_CHART_BUTTON = 'Back to Chart';
export const STEADY_SAILING_LINE = 'Steady sailing — the streak builds!';
export const TALLYMAN_LABEL = TALLYMAN.name;
export const BOTTLE_LABEL = 'A bottle washed ashore.';

/** The Title screen's tagline — the player's position, not an unattributed
 *  villain quote (ticket #30; the bare Decree is #20's defect). The Decree
 *  itself stays canon, attributed, in `PREMISE` beat 2. */
/** Deliberately short: the Prologue (#32) states the premise on first launch,
 *  so the title screen only needs the verb and the reward. Names grouping,
 *  because that is the player's actual edge over the Tallyman's one-at-a-time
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

/** e.g. "— Skip" — the chapter's own signature, not a screen literal. */
export function bottleAttribution(chapter: BottleChapter): string {
  return `— ${chapter.signature}`;
}

export function deliveryProgressLabel(current: number, total: number): string {
  return `Delivery ${current} of ${total}`;
}

export function arrivalSummary(delivered: number, total: number, islandName: string): string {
  return `${delivered} of ${total} first-try deliveries at ${islandName}`;
}

export interface GrowthLine {
  text: string;
  /** CSS styling hook — the one place that knows which events read as good/bad/gold news. */
  kind: 'up' | 'down' | 'gold';
}

/** The growth-report line for one mastery event, keyed off SKILLS' player-facing name. */
export function growthLine(event: MasteryEvent): GrowthLine {
  const name = SKILLS[event.skill].name;
  switch (event.type) {
    case 'tier-up':
      return { text: `${name} grew stronger ▲`, kind: 'up' };
    case 'recheck-armed':
      return { text: `${name} — one more check coming…`, kind: 'up' };
    case 'mastered':
      return { text: `${name} WOKE UP!`, kind: 'gold' };
    case 'unlocked':
      return { text: `New waters open: ${name}`, kind: 'up' };
    case 'tier-down':
    case 'drop-back':
      return { text: `${name} needs supplies — we'll circle back`, kind: 'down' };
    case 'demoted':
      return { text: `${name} got rusty — quick polish soon`, kind: 'down' };
  }
}
