// Fairshare Cove staging rules — pure, no React. FairshareCove.tsx renders
// ONLY what these functions return, so the ticket's rules are testable as
// rules rather than as pixel assertions:
//  - division is asked as "b × ? = a×b" (missing factor), never long division
//  - dealing is always fair by construction: the unit of action is a ROUND
//    (one crate to every customer at once), so no customer can ever be ahead
//    of another
//  - a round is never undealt; the only path is 0 → 1 → … → totalRounds
//  - the shell's onStagingDone is gated on stagingDone(), i.e. on the heap
//    having emptied
//  - no view model ever contains the missing factor before the child answers
//    (ADR-0007) — note that for `division`, problems.ts sets `p.a === p.answer`
//    (the "each gets" quotient IS the answer), so `p.a` itself must never be
//    rendered as a bare numeral pre-answer, only ever as part of a fact like
//    "b × ? = a×b"

import type { Problem } from '../engine/problems';
import type { Phase } from '../screens/IslandScreen';

export interface DealState {
  dealt: number;
}

export const initialDeal: DealState = { dealt: 0 };

/** Rounds needed to empty the heap. This equals p.answer by construction
 *  (problems.ts), so it must never be printed as a standalone numeral. */
export function totalRounds(p: Problem): number {
  return p.a;
}

/** Loose crates left in the heap — shrinks by `customers` every round. */
export function heapRemaining(p: Problem, state: DealState): number {
  return p.b * (totalRounds(p) - state.dealt);
}

/**
 * Deal exactly one round: one crate lands in every customer's tray at once.
 * That is what makes the dealing fair by construction — there is no action
 * that gives one customer a crate without giving one to every other customer
 * too. Dealing past the last round is silently ignored (no undo, no re-deal).
 */
export function dealRound(p: Problem, state: DealState): DealState {
  if (state.dealt >= totalRounds(p)) return state;
  return { dealt: state.dealt + 1 };
}

/** The shell may be told staging is done ONLY once the heap has emptied. */
export function stagingDone(p: Problem, state: DealState): boolean {
  return state.dealt >= totalRounds(p);
}

export interface CoveViewModel {
  customers: number;
  /** Loose crates still waiting to be dealt. */
  heap: number;
  /** Rounds dealt so far — rendered only as countable rows, never as a numeral. */
  dealt: number;
  dealActive: boolean;
  /**
   * Round-by-round labels, teaching only. Climbs 1..dealt-1 and always
   * leaves the FINAL round as '?' — the same "climb the counts, leave the
   * last one open" move as SplitwoodMills' mirror teachCounts — because the
   * final round number IS the missing factor. UX_SPEC §5.2 step 4 literally
   * says "the dealt rows are numbered" through the last one; this
   * deliberately stops one short of that, because ADR-0007 is the harder
   * rule ("a tool never produces the final answer" / nothing on screen may
   * reveal it pre-answer) and mirror's teachCounts already resolves the same
   * tension the same way.
   */
  roundLabels: (number | '?')[] | null;
  /** "6 × ? = 24" — the missing-factor framing, staged through teaching. */
  tally: string;
}

export function coveView(p: Problem, state: DealState, phase: Phase): CoveViewModel {
  // Teaching always shows the fully-dealt heap, even if no dealing was
  // recorded — the same repair guarantee as SplitwoodMills' defaultAnchor
  // fallback (splitwood.ts): a miss is always repairable by seeing the whole
  // staging, never blocked on the exact interaction history.
  const dealt = phase === 'teaching' ? totalRounds(p) : state.dealt;
  return {
    customers: p.b,
    heap: heapRemaining(p, { dealt }),
    dealt,
    dealActive: phase === 'staging' && !stagingDone(p, state),
    roundLabels:
      phase === 'teaching' && dealt > 0
        ? [...Array.from({ length: dealt - 1 }, (_, i) => i + 1), '?']
        : null,
    tally: `${p.b} × ? = ${p.a * p.b}`,
  };
}

/**
 * Every numeral printed as BODY TEXT during staging — the tally's product and
 * customer count (both given order information, restated from the header)
 * plus any teaching round labels. (The heap/tray aria-labels also carry
 * counts, but only ever restate `heap`/`customers` — the same given
 * information — for assistive tech, so they're out of scope here.) The round
 * labels are the only STAGED (derived-by-play) numerals, and they exclude
 * the final round by construction, so this can never contain the missing
 * factor.
 */
export function displayedNumbers(view: CoveViewModel): number[] {
  const nums: number[] = [];
  for (const m of view.tally.match(/\d+/g) ?? []) nums.push(Number(m));
  for (const c of view.roundLabels ?? []) if (c !== '?') nums.push(c);
  return nums;
}
