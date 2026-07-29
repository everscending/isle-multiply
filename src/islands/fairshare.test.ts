// Adversarial tests for ticket 6 (Fairshare Cove). Each block pins a RULE the
// ticket forbids breaking, not an example — the view model and state machine
// are the single source the component renders from, so these are tests of what
// can appear on screen.

import { describe, expect, it } from 'vitest';
import type { Problem } from '../engine/problems';
import type { Phase } from '../screens/IslandScreen';
import {
  coveView,
  dealRound,
  displayedNumbers,
  heapRemaining,
  initialDeal,
  stagingDone,
  totalRounds,
  type DealState,
} from './fairshare';

const problem = (a: number, b: number): Problem => ({
  skill: 'division',
  tier: 0,
  a,
  b,
  answer: a, // problems.ts: the "each gets" quotient IS the answer.
  choices: [a, a + 1, a - 1].filter((n) => n > 0),
});

// The generator's real ranges (problems.ts FACTOR_TIERS, shared by a and b).
const RANGES: [number, number][] = [
  [2, 5],
  [3, 7],
  [4, 9],
];
const PHASES_BEFORE_ANSWER: Phase[] = ['staging', 'asking', 'teaching'];

describe("problems.ts's landmine: p.a IS the answer", () => {
  it('totalRounds equals p.a, which equals p.answer — never print p.a bare', () => {
    for (const [lo, hi] of RANGES) {
      for (let a = lo; a <= hi; a++) {
        for (let b = lo; b <= hi; b++) {
          const p = problem(a, b);
          expect(totalRounds(p)).toBe(p.answer);
        }
      }
    }
  });
});

describe('dealing is fair by construction — the unit of action is a round', () => {
  it('one round adds exactly one crate to every customer at once (heap shrinks by `customers`)', () => {
    const p = problem(4, 3);
    let state = initialDeal;
    expect(heapRemaining(p, state)).toBe(4 * 3);
    state = dealRound(p, state);
    expect(heapRemaining(p, state)).toBe(4 * 3 - 3);
    state = dealRound(p, state);
    expect(heapRemaining(p, state)).toBe(4 * 3 - 6);
  });

  it('the heap empties EXACTLY at totalRounds, never before or after', () => {
    for (const [lo, hi] of RANGES) {
      for (let a = lo; a <= hi; a++) {
        for (let b = lo; b <= hi; b++) {
          const p = problem(a, b);
          let state: DealState = initialDeal;
          for (let r = 0; r < totalRounds(p); r++) {
            expect(heapRemaining(p, state)).toBeGreaterThan(0);
            expect(stagingDone(p, state)).toBe(false);
            state = dealRound(p, state);
          }
          expect(heapRemaining(p, state)).toBe(0);
          expect(stagingDone(p, state)).toBe(true);
        }
      }
    }
  });
});

describe('a round is never undealt', () => {
  it('dealing past the last round is ignored — no undo, no over-deal', () => {
    const p = problem(3, 4);
    let state: DealState = initialDeal;
    for (let i = 0; i < totalRounds(p); i++) state = dealRound(p, state);
    const full = state;
    expect(dealRound(p, full)).toEqual(full);
    expect(dealRound(p, full)).toBe(full); // same reference: no-op, not a new object
  });

  it('rounds only ever climb by exactly one, never skip or reverse', () => {
    const p = problem(5, 4);
    let state: DealState = initialDeal;
    for (let i = 0; i < totalRounds(p) + 2; i++) {
      const prev = state.dealt;
      state = dealRound(p, state);
      expect(state.dealt).toBeGreaterThanOrEqual(prev);
      expect(state.dealt - prev).toBeLessThanOrEqual(1);
    }
  });
});

describe('onStagingDone is gated on the heap having emptied', () => {
  it('stagingDone is false at every partial deal, true only once the heap is empty', () => {
    const p = problem(4, 5);
    let state: DealState = initialDeal;
    for (let i = 0; i < totalRounds(p) - 1; i++) {
      state = dealRound(p, state);
      expect(stagingDone(p, state)).toBe(false);
    }
    state = dealRound(p, state);
    expect(stagingDone(p, state)).toBe(true);
  });
});

describe('the missing factor never appears before the child answers', () => {
  it('round labels always climb 1..dealt-1 and leave the FINAL round as "?"', () => {
    for (const [lo, hi] of RANGES) {
      for (let a = lo; a <= hi; a++) {
        for (let b = lo; b <= hi; b++) {
          const p = problem(a, b);
          const full: DealState = { dealt: totalRounds(p) };
          const view = coveView(p, full, 'teaching');
          expect(view.roundLabels).not.toBeNull();
          const labels = view.roundLabels!;
          expect(labels.length).toBe(totalRounds(p));
          expect(labels[labels.length - 1]).toBe('?');
          expect(labels.slice(0, -1)).toEqual(
            Array.from({ length: totalRounds(p) - 1 }, (_, i) => i + 1),
          );
          // Every printed round label is strictly less than the missing factor.
          for (const l of labels) if (l !== '?') expect(l).toBeLessThan(p.answer);
        }
      }
    }
  });

  it("the tally's product term (`b × ? = a×b`) never coincides with the answer", () => {
    // Unlike the round labels, this is a mathematical guarantee (b >= 2 always
    // in the generator), not a masking trick: a product with a factor >= 2
    // is strictly greater than either of its factors.
    for (const [lo, hi] of RANGES) {
      for (let a = lo; a <= hi; a++) {
        for (let b = lo; b <= hi; b++) {
          const p = problem(a, b);
          expect(p.a * p.b).not.toBe(p.answer);
        }
      }
    }
  });

  it('no view in any pre-answer phase prints the missing factor via round labels', () => {
    for (const [lo, hi] of RANGES) {
      for (let a = lo; a <= hi; a++) {
        for (let b = lo; b <= hi; b++) {
          const p = problem(a, b);
          const full: DealState = { dealt: totalRounds(p) };
          for (const phase of PHASES_BEFORE_ANSWER) {
            const labels = coveView(p, full, phase).roundLabels ?? [];
            for (const l of labels) if (l !== '?') expect(l).not.toBe(p.answer);
          }
        }
      }
    }
  });
});

describe('customers displayed is given information, not a leak', () => {
  // NOTE: unlike SplitwoodMills (where the hidden answer is a PRODUCT of two
  // visible factors and so can never equal either factor), problems.ts sets
  // this skill's answer to the "each gets" factor directly. The OTHER factor
  // (`customers`) is drawn from the same range and so can coincidentally equal
  // the answer (e.g. a=4,b=4) — exactly as it already can in the order card
  // header (narrator.ts's orderLine, unconditionally on screen since staging
  // begins). That coincidence is not new information reaching the child, so
  // it is deliberately out of scope for the "never reveal the answer" guard
  // above, which instead targets the STAGED reveal unique to this mechanic:
  // the round count.
  it('the tally always shows customers, even when it coincidentally equals the answer', () => {
    const p = problem(4, 4);
    const view = coveView(p, initialDeal, 'staging');
    expect(view.tally).toBe('4 × ? = 16');
  });
});

describe('displayedNumbers', () => {
  it('reports the tally digits and every printed round label, never the masked final round', () => {
    const p = problem(4, 3);
    const view = coveView(p, { dealt: 4 }, 'teaching');
    expect(displayedNumbers(view)).toEqual([3, 12, 1, 2, 3]);
  });
});

describe('dealActive', () => {
  it('is only true during staging, before the heap has emptied', () => {
    const p = problem(3, 3);
    let state: DealState = initialDeal;
    expect(coveView(p, state, 'staging').dealActive).toBe(true);
    expect(coveView(p, state, 'asking').dealActive).toBe(false);
    for (let i = 0; i < totalRounds(p); i++) state = dealRound(p, state);
    expect(coveView(p, state, 'staging').dealActive).toBe(false);
  });
});
