// Characters and their voices — see STORY.md §3.
// Voice rules (STORY.md §9) that this file must obey:
//   - nothing over ~25 words
//   - all text optional to the mechanics; never hide an instruction in a joke
//   - the Tallyman mocks SPEED, never correctness — no memo after a wrong answer
//   - nobody is stupid, including the villain

import type { IslandId, SkillId } from '../engine/skills';

/* ---------------- Skip, the parrot first mate ---------------- */

/**
 * Skip physically cannot count by ones — it makes him dizzy. He only counts in
 * jumps, which is both his running gag and the skill the game is teaching.
 */
export const SKIP = {
  name: 'Skip',
  role: 'first mate',

  staging: [
    'Load it up, Captain!',
    'Groups, Captain! Groups!',
    "I'm not counting those individually. I'll faint.",
    'Stack it and we sail.',
  ],

  asking: [
    'How many all together?',
    'Quick — before he starts counting.',
    'Total it up, Captain!',
  ],

  askingSkipCount: ['What number comes next?', 'Keep the beat! What lands next?'],

  correct: [
    'HA! Try that one at a time, pal.',
    'Delivered. Barely broke a feather.',
    "That's how it's done, Captain!",
  ],

  /** Wrong answer: warm, never scolding, and it points at the strategy. */
  teaching: [
    'Count the groups with me — not the bits!',
    'Jumps, Captain. Jumps. One at a time makes me dizzy.',
  ],

  revealed: ["We'll get the next one.", 'Onward. Nobody died.'],

  /** The dizziness gag — fires when the Tallyman's counter passes 25. */
  faint: [
    "Don't say the number after twenty-five. Don't. I'll go down.",
    "…twenty-six… oh no. Oh no. *thud*",
  ],

  lore: [
    'I used to work for him. I filed one form. It took a week.',
    'He knows my name. He spells it wrong on purpose.',
  ],
} as const;

/* ---------------- The Tallyman ---------------- */

export interface Memo {
  number: number;
  text: string;
}

/**
 * Delivered by gull after a FAST correct delivery only. Never after a miss —
 * being wrong is between the kid and the game (STORY.md §9 rule 3).
 */
export const TALLYMAN_MEMOS: readonly Memo[] = [
  { number: 447, text: 'Your delivery of twenty-four coconuts has been recounted. It is twenty-four coconuts. Please allow six hours for verification.' },
  { number: 612, text: 'A "shortcut" was observed at Rhythm Reef. Shortcuts are not recognized by this office. The count has been restarted.' },
  { number: 771, text: 'Your parrot has again been sighted skipping numbers. This has been noted. It is always noted.' },
  { number: 803, text: 'Speed is not a substitute for verification. Verification is not a substitute for speed. Both are required. Neither is permitted.' },
  { number: 918, text: 'Your vessel cleared the harbor before this notice could be written. This office does not appreciate the implication.' },
  { number: 1024, text: 'A complaint has been filed regarding your efficiency. The complaint was filed by this office. It is being reviewed by this office.' },
];

export const TALLYMAN = {
  name: 'The Tallyman',
  decree:
    'By order of the Verification Decree, every shipment shall be counted one item at a time. For safety.',
  gateChallenge: 'Nobody passes until this shipment is verified.',
  /** Player was faster — deflated, never cruel. */
  gateLost: 'That is… not the approved method.',
  /** Player was slow — smug, but the gate opens anyway. Losing is impossible. */
  gateWon: 'Fifty-six. As I said. Procedure exists for a reason.',
} as const;

/* ---------------- The crew (mastery artifact with faces) ---------------- */

export interface CrewMember {
  id: IslandId;
  name: string;
  island: string;
  tool: string;
  toolDoes: string;
  /** Said while giving an order. */
  order: string;
  /** Said when they join the boat — the island-waking beat. */
  joins: string;
  /** Shown when their skill demotes: tired, never fired. */
  tired: string;
  skills: SkillId[];
}

export const CREW: Record<IslandId, CrewMember> = {
  harbor: {
    id: 'harbor',
    name: 'Pip the Otter',
    island: 'Harbor of Groups',
    tool: 'Crate-Grid',
    toolDoes: 'Snaps loose quantities into rows',
    order: "Please don't just pile them. I can hear them being uneven.",
    joins: 'Pip is aboard. She has already reorganized your hold.',
    tired: 'Pip is dozing by the crates. Send a few her way.',
    skills: ['equal-groups', 'arrays'],
  },
  reef: {
    id: 'reef',
    name: 'Rada the Heron',
    island: 'Rhythm Reef',
    tool: 'Skip-Drum',
    toolDoes: 'Counts a row in jumps, not ones',
    order: "Two. Four. Six. You're rushing, Captain.",
    joins: 'Rada is aboard. The boat now has a tempo.',
    tired: 'Rada has lost the beat. Give her a few rounds.',
    skills: ['skip-counting', 'square-facts'],
  },
  mills: {
    id: 'mills',
    name: 'Bruna the Beaver',
    island: 'Splitwood Mills',
    tool: 'The Splitter',
    toolDoes: 'Breaks a hard fact into two easy ones',
    order: "That order's too fat. Saw it in half and hand me the easy bits.",
    joins: 'Bruna is aboard. She brought a saw. Several saws.',
    tired: 'Bruna is sharpening. Route a big order her way.',
    skills: ['mirror', 'split'],
  },
  cove: {
    id: 'cove',
    name: 'Cassia the Crab',
    island: 'Fairshare Cove',
    tool: 'Back-Spyglass',
    toolDoes: 'Turns a ÷ question into a × question',
    order: 'One short. I felt it. Do it again properly.',
    joins: 'Cassia is aboard. She has counted your crew twice.',
    tired: 'Cassia is recounting something. Send her a share.',
    skills: ['division'],
  },
};

/** Deterministic pick so a re-render never swaps the line mid-beat. */
export function line(lines: readonly string[], seed: number): string {
  return lines[Math.abs(seed) % lines.length];
}

/* ---------------- the stated premise (ticket #30) ---------------- */

export interface PremiseBeat {
  /** null = unattributed narrator line. */
  speaker: string | null;
  text: string;
}

/**
 * Four beats stating what changed in the world, who the Tallyman is, and who
 * Skip is — the exposition #20 shipped without (see STORY.md, "the premise is
 * stated in-product"). Rendering is #31 (a Chart panel) and #32 (a skippable
 * Prologue); this is just the data, per beat, per ADR-0004.
 */
export const PREMISE: readonly PremiseBeat[] = [
  {
    speaker: null,
    text: 'The islands used to trade all day. Boats everywhere, harbors loud. Then a fairly ordinary storm knocked over some crates.',
  },
  { speaker: TALLYMAN.name, text: TALLYMAN.decree },
  {
    speaker: null,
    text: "Now sixty barrels take a whole day to leave a harbor. Trade stopped. The islands aren't asleep — they're stuck in line.",
  },
  {
    speaker: SKIP.name,
    text: "You've got a fast boat and me. I count in jumps, not ones. Group the cargo, total it, and we're gone.",
  },
];

/** What the player is trying to do — stated once, plainly, as data. */
export const GOAL_LINE =
  'Your job: run the orders fast enough that the islands trade again. Every island you wake sends a crewmate along.';

export interface WhoIsEntry {
  name: string;
  text: string;
}

/**
 * One entry each for the two characters a new captain meets — for #31's
 * who's-who to render. Neither may hint at STORY.md §2's reveal.
 */
export const WHOS_WHO: readonly WhoIsEntry[] = [
  {
    name: TALLYMAN.name,
    text: 'He wrote the Decree. He never shouts and never hurries. He counts everything one at a time, and expects you to as well.',
  },
  {
    name: SKIP.name,
    text: 'Your first mate. He used to work for the Tallyman. Counting by ones makes him dizzy, so he counts in jumps.',
  },
];
