// Adversarial tests for ticket 5 (Splitwood Mills). Each block pins a RULE the
// ticket forbids breaking, not an example — the view model and state machine
// are the single source the component renders from, so these are tests of what
// can appear on screen.

import { describe, expect, it } from 'vitest';
import type { Problem } from '../engine/problems';
import type { Phase } from '../screens/IslandScreen';
import {
  anchorMarks,
  cut,
  defaultAnchor,
  displayedNumbers,
  isLegalCut,
  mirrorView,
  rejoin,
  splitView,
  stagingDone,
  type CutState,
} from './splitwood';

const problem = (skill: Problem['skill'], a: number, b: number): Problem => ({
  skill,
  tier: 0,
  a,
  b,
  answer: a * b,
  choices: [a * b, a * b + a, a * b - b],
});

// The generator's real ranges (problems.ts): split serves a∈3..9, b∈{6..9,11,12}.
const SPLIT_AS = [3, 4, 5, 6, 7, 8, 9];
const SPLIT_BS = [6, 7, 8, 9, 11, 12];
const PHASES_BEFORE_ANSWER: Phase[] = ['staging', 'asking', 'teaching'];

const uncut: CutState = { kind: 'uncut' };

describe('anchor marks', () => {
  it('sit at the ×5 and ×10 gaps that exist inside the stack', () => {
    expect(anchorMarks(6)).toEqual([5]);
    expect(anchorMarks(8)).toEqual([5]);
    expect(anchorMarks(11)).toEqual([5, 10]);
    expect(anchorMarks(12)).toEqual([5, 10]);
  });

  it('defaultAnchor prefers the biggest anchor', () => {
    expect(defaultAnchor(8)).toBe(5);
    expect(defaultAnchor(12)).toBe(10);
  });
});

describe('any legal cut is accepted — there is no wrong place to saw', () => {
  it('accepts EVERY gap, on-anchor and off-anchor alike', () => {
    for (const b of SPLIT_BS) {
      for (let at = 1; at < b; at++) {
        // If a future change filters cuts down to the anchor marks, the
        // off-anchor positions in this sweep fail it.
        expect(cut(uncut, b, at)).toEqual({ kind: 'cut', at });
      }
    }
  });

  it('an off-anchor cut is priced exactly like an anchor cut', () => {
    const p = problem('split', 7, 8);
    const view = splitView(p, cut(uncut, 8, 6), 'staging'); // 6 is not a mark
    expect(view.piles).not.toBeNull();
    const [left, right] = view.piles!;
    expect(left).toMatchObject({ cols: 6, fact: '7 × 6', subTotal: 42 });
    expect(right).toMatchObject({ cols: 2, fact: '7 × 2', subTotal: 14 });
  });

  it('offers every gap to the saw, not just the marks', () => {
    for (const b of SPLIT_BS) {
      const view = splitView(problem('split', 4, b), uncut, 'staging');
      expect(view.gaps).toEqual(Array.from({ length: b - 1 }, (_, i) => i + 1));
      expect(view.gaps.length).toBeGreaterThan(view.marks.length);
    }
  });
});

describe('a cut is never undone', () => {
  it('re-sawing a cut or rejoined stack changes nothing', () => {
    const cutState = cut(uncut, 8, 6);
    expect(cut(cutState, 8, 5)).toBe(cutState); // no re-cut, even onto an anchor
    const rejoined = rejoin(cutState);
    expect(cut(rejoined, 8, 5)).toBe(rejoined);
  });

  it('no transition leads back to uncut', () => {
    // Exhaustive over the state machine's operations: cut and rejoin are the
    // only transitions, and neither ever returns { kind: "uncut" } from a
    // sawn stack.
    for (const at of [1, 5, 7]) {
      const sawn: CutState[] = [cut(uncut, 8, at), rejoin(cut(uncut, 8, at))];
      for (const s of sawn) {
        expect(cut(s, 8, 3).kind).not.toBe('uncut');
        expect(rejoin(s).kind).not.toBe('uncut');
      }
    }
  });

  it('illegal positions are ignored silently — no rejection, no crash', () => {
    for (const at of [0, 8, 9, -1, 3.5, NaN]) {
      expect(cut(uncut, 8, at)).toBe(uncut);
      expect(isLegalCut(8, at)).toBe(false);
    }
  });
});

describe('onStagingDone is gated on the piles having rejoined', () => {
  it('stagingDone is false while uncut or freshly cut, true only once rejoined', () => {
    const cutState = cut(uncut, 8, 5);
    expect(stagingDone(uncut)).toBe(false);
    expect(stagingDone(cutState)).toBe(false);
    expect(stagingDone(rejoin(cutState))).toBe(true);
  });
});

describe('the final product never appears before the child answers', () => {
  it('split: no view state in any pre-answer phase shows a numeral equal to the answer', () => {
    for (const a of SPLIT_AS) {
      for (const b of SPLIT_BS) {
        const p = problem('split', a, b);
        const states: CutState[] = [uncut];
        for (let at = 1; at < b; at++) {
          states.push({ kind: 'cut', at }, { kind: 'rejoined', at });
        }
        for (const state of states) {
          for (const phase of PHASES_BEFORE_ANSWER) {
            expect(displayedNumbers(splitView(p, state, phase))).not.toContain(p.answer);
          }
        }
      }
    }
  });

  it('mirror: no orientation in any pre-answer phase shows a numeral equal to the answer', () => {
    for (let a = 2; a <= 9; a++) {
      for (let b = 2; b <= 9; b++) {
        const p = problem('mirror', a, b);
        for (const rotated of [false, true]) {
          for (const phase of PHASES_BEFORE_ANSWER) {
            expect(displayedNumbers(mirrorView(p, rotated, phase))).not.toContain(p.answer);
          }
        }
      }
    }
  });

  it('teaching shows BOTH sub-totals on their piles (they sum to the answer, unshown)', () => {
    const p = problem('split', 7, 8);
    const view = splitView(p, { kind: 'rejoined', at: 5 }, 'teaching');
    const [left, right] = view.piles!;
    expect(left.subTotal).toBe(35);
    expect(right.subTotal).toBe(21);
    expect(left.subTotal! + right.subTotal!).toBe(p.answer);
  });

  it('teaching can always repair a miss, even if no cut was recorded', () => {
    const view = splitView(problem('split', 7, 8), uncut, 'teaching');
    expect(view.piles).not.toBeNull();
    expect(view.piles![0].subTotal).toBe(7 * defaultAnchor(8));
  });

  it('sub-totals are hidden again once the piles have rejoined and the chips are out', () => {
    const view = splitView(problem('split', 7, 8), { kind: 'rejoined', at: 5 }, 'asking');
    expect(view.piles![0].subTotal).toBeNull();
    expect(view.piles![1].subTotal).toBeNull();
  });
});

describe('mirror: the turn never changes the visible quantity', () => {
  it('same tile count and same grid before and after rotation', () => {
    for (let a = 2; a <= 9; a++) {
      for (let b = 2; b <= 9; b++) {
        const p = problem('mirror', a, b);
        const before = mirrorView(p, false, 'staging');
        const after = mirrorView(p, true, 'asking');
        expect(before.tiles).toBe(a * b);
        expect(after.tiles).toBe(before.tiles);
        // The renderer rotates via CSS transform; the grid itself is identical.
        expect(after.rows).toBe(before.rows);
        expect(after.cols).toBe(before.cols);
      }
    }
  });

  it('the fact label flips — that IS the commutativity lesson', () => {
    const p = problem('mirror', 4, 7);
    expect(mirrorView(p, false, 'staging').fact).toBe('4 × 7');
    expect(mirrorView(p, true, 'staging').fact).toBe('7 × 4');
  });

  it('the mirror is tappable only during staging, before the turn', () => {
    const p = problem('mirror', 4, 7);
    expect(mirrorView(p, false, 'staging').flipActive).toBe(true);
    expect(mirrorView(p, true, 'staging').flipActive).toBe(false);
    expect(mirrorView(p, false, 'asking').flipActive).toBe(false);
  });
});
