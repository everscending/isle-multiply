// The skill ladder: 8 nodes of multiplicative reasoning over a prerequisite graph.
// Pedagogy notes (for the README and the tutor-minded reviewer):
//  - equal-groups: "3 bags of 4" — multiplication IS repeated grouping. The root idea.
//  - arrays: rows × columns. Same idea arranged in space; sets up area and commutativity.
//  - skip-counting: 2s/5s/10s chanting — the "anchor facts" kids derive everything else from.
//  - square-facts: 3×3, 7×7 — memorable landmarks in the times table.
//  - mirror: commutativity (4×7 = 7×4) — halves the number of facts to learn.
//  - split: distributive property (7×8 = 7×5 + 7×3) — the keystone; becomes the
//    standard algorithm for multi-digit multiplication later.
//  - division: missing factor (24 ÷ 6 as "6 × ? = 24") — division as un-multiplying.
//  - area-model: rectangle splitting — the visual bridge to multi-digit and algebra.

export type SkillId =
  | 'equal-groups'
  | 'arrays'
  | 'skip-counting'
  | 'square-facts'
  | 'mirror'
  | 'split'
  | 'division'
  | 'area-model';

export type IslandId = 'harbor' | 'reef' | 'mills' | 'cove';

export interface SkillDef {
  id: SkillId;
  /** Player-facing name (fiction voice). */
  name: string;
  prereqs: SkillId[];
  /** Number of difficulty tiers inside the skill. */
  tiers: number;
  island: IslandId | null; // null = stretch, no island yet
}

export const SKILLS: Record<SkillId, SkillDef> = {
  'equal-groups': { id: 'equal-groups', name: 'Crate Packing', prereqs: [], tiers: 3, island: 'harbor' },
  arrays: { id: 'arrays', name: 'Deck Stacking', prereqs: ['equal-groups'], tiers: 3, island: 'harbor' },
  'skip-counting': { id: 'skip-counting', name: 'Drum Hopping', prereqs: ['arrays'], tiers: 3, island: 'reef' },
  'square-facts': { id: 'square-facts', name: 'Square Sails', prereqs: ['arrays'], tiers: 2, island: 'reef' },
  mirror: { id: 'mirror', name: 'The Mirror', prereqs: ['skip-counting', 'square-facts'], tiers: 2, island: 'mills' },
  split: { id: 'split', name: 'The Split', prereqs: ['mirror'], tiers: 3, island: 'mills' },
  division: { id: 'division', name: 'Fair Sharing', prereqs: ['split'], tiers: 3, island: 'cove' },
  'area-model': { id: 'area-model', name: 'Charted Fields', prereqs: ['arrays', 'split'], tiers: 2, island: null },
};

export interface IslandDef {
  id: IslandId;
  name: string;
  skills: SkillId[];
  customer: string;
  tagline: string;
  /** false = charted but not yet sailable. Shows on the Chart as a fogged "coming soon"
   *  teaser: named, so the horizon stays honest, but unselectable. The island's own
   *  implementation stays fully wired — flip to true to release, no other change needed. */
  released: boolean;
}

export const ISLANDS: Record<IslandId, IslandDef> = {
  harbor: {
    id: 'harbor',
    name: 'Harbor of Groups',
    skills: ['equal-groups', 'arrays'],
    customer: 'Pip the Otter',
    tagline: 'Pack the crates. Stack the decks.',
    released: true,
  },
  reef: {
    id: 'reef',
    name: 'Rhythm Reef',
    skills: ['skip-counting', 'square-facts'],
    customer: 'Rada the Heron',
    tagline: 'Hop the posts to the drumbeat.',
    released: true,
  },
  mills: {
    id: 'mills',
    name: 'Splitwood Mills',
    skills: ['mirror', 'split'],
    customer: 'Bruna the Beaver',
    tagline: 'Saw big orders into easy pieces.',
    released: true,
  },
  cove: {
    id: 'cove',
    name: 'Fairshare Cove',
    skills: ['division'],
    customer: 'Cassia the Crab',
    tagline: 'Deal every shipment out fairly.',
    released: false,
  },
};

export const ISLAND_ORDER: IslandId[] = ['harbor', 'reef', 'mills', 'cove'];

/** Skills that count toward the Chart's "N of ?" header — anything with no island
 *  (`area-model`) or an unreleased one (`division`, via Cove) is excluded, so the
 *  denominator never promises progress the player can't currently reach. */
export const REACHABLE_SKILLS: SkillId[] = (Object.keys(SKILLS) as SkillId[]).filter((id) => {
  const island = SKILLS[id].island;
  return island !== null && ISLANDS[island].released;
});
