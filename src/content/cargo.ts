// Cargo manifest — see STORY.md §8.
// Rules: always plural, always concrete, never gross, never violent, 1-3 words.
// The joke is specificity, not randomness.

export const CARGO: readonly string[] = [
  'grumpy lobsters',
  'pickled eggs',
  'extremely loud clocks',
  'very small hats',
  'confused chickens',
  'singing kettles',
  'suspicious barrels',
  "grandmother's teacups",
  'spare anchors',
  'bottled thunder',
  'unlabelled jars',
  'squeaky boots',
  'borrowed umbrellas',
  'restless coconuts',
  'secondhand telescopes',
];

/** Container words, so an order reads "4 crates of 7 grumpy lobsters". */
export const CONTAINERS: readonly string[] = ['crates', 'barrels', 'sacks', 'baskets', 'boxes'];

/**
 * Stable per-problem pick: the same (a, b, skill) always names the same goods
 * within a session, so a re-read order card doesn't silently change cargo.
 */
export function pickCargo(seed: number): string {
  return CARGO[Math.abs(seed) % CARGO.length];
}

export function pickContainer(seed: number): string {
  return CONTAINERS[Math.abs(seed) % CONTAINERS.length];
}
