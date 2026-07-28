// The Bottle — serialized return hook. See STORY.md §7.
// Chapters unlock by deliveries completed, never by calendar day: no streak
// pressure and no punishment for missing a day (PRD competitive stance).

export interface BottleChapter {
  /** Total lifetime deliveries required before this washes up. */
  at: number;
  text: string;
  signature: string;
}

export const BOTTLE_CHAPTERS: readonly BottleChapter[] = [
  { at: 4, text: "Found this in the water. Handwriting's shaky.", signature: 'unsigned' },
  { at: 10, text: 'He wasn’t always like this. He used to be a clerk. Junior.', signature: 'unsigned' },
  { at: 18, text: 'There was an incident at the harbor. Eight crates of seven.', signature: 'unsigned' },
  { at: 28, text: 'He counted them out loud. All of them. It got dark.', signature: 'unsigned' },
  { at: 40, text: 'People laughed. He never came back to that harbor.', signature: 'unsigned' },
  { at: 54, text: 'The Decree came three weeks later. Signed the same night.', signature: 'unsigned' },
  { at: 70, text: 'He isn’t slowing you down. He’s hiding.', signature: 'unsigned' },
  { at: 88, text: 'Nobody ever showed him. That’s all it was.', signature: 'Skip' },
];

/** The newest chapter unlocked at this delivery count, or null before the first. */
export function chapterFor(deliveries: number): BottleChapter | null {
  let found: BottleChapter | null = null;
  for (const c of BOTTLE_CHAPTERS) {
    if (deliveries >= c.at) found = c;
  }
  return found;
}

/** True exactly on the delivery that unlocks a chapter (fires the overlay once). */
export function chapterUnlockedAt(deliveries: number): BottleChapter | null {
  return BOTTLE_CHAPTERS.find((c) => c.at === deliveries) ?? null;
}
