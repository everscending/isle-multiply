// Splitwood Mills staging rules — pure, no React. SplitwoodMills.tsx renders
// ONLY what these functions return, so the ticket's rules are testable as
// rules rather than as pixel assertions:
//  - any legal cut is accepted: anchors are advice, never validation
//  - a cut is never undone or re-cut; the only path is uncut → cut → rejoined
//  - the shell's onStagingDone is gated on stagingDone(), i.e. on the piles
//    having rejoined
//  - no view model ever contains the order's product before the child answers
//    (ADR-0007: nothing on screen reveals the final answer)

import type { Problem } from '../engine/problems';
import type { Phase } from '../screens/IslandScreen';

export type CutState =
  | { kind: 'uncut' }
  | { kind: 'cut'; at: number }
  | { kind: 'rejoined'; at: number };

/** Anchor marks sit at the ×5 and ×10 gaps — the cuts that price easily. */
export function anchorMarks(cols: number): number[] {
  return [5, 10].filter((m) => m >= 1 && m < cols);
}

/** Where the saw rests before the kid moves it: the biggest anchor, else mid-stack. */
export function defaultAnchor(cols: number): number {
  const marks = anchorMarks(cols);
  return marks.length > 0 ? marks[marks.length - 1] : Math.max(1, Math.floor(cols / 2));
}

/** A cut is legal at any whole gap strictly inside the stack. */
export function isLegalCut(cols: number, at: number): boolean {
  return Number.isInteger(at) && at >= 1 && at < cols;
}

/**
 * Saw the stack. Every legal gap is accepted — there is NO wrong place to cut,
 * on-anchor or off; an awkward cut still works, it is just harder to price.
 * Illegal positions and repeat cuts are silently ignored (no rejection, no
 * scolding), and nothing here can return a sawn stack to uncut.
 */
export function cut(state: CutState, cols: number, at: number): CutState {
  if (state.kind !== 'uncut' || !isLegalCut(cols, at)) return state;
  return { kind: 'cut', at };
}

/** The piles slide back together, remembering where the cut was. */
export function rejoin(state: CutState): CutState {
  return state.kind === 'cut' ? { kind: 'rejoined', at: state.at } : state;
}

/** The shell may be told staging is done ONLY once the piles have rejoined. */
export function stagingDone(state: CutState): boolean {
  return state.kind === 'rejoined';
}

export interface PileView {
  cols: number;
  /** The pile's own fact, e.g. "7 × 5" — its price tag, never the order. */
  fact: string;
  /** The pile's sub-total (35, 21…): shown while the piles sit apart and again
   *  in the teaching phase. Always a part, never the whole order's product. */
  subTotal: number | null;
}

export interface SplitViewModel {
  rows: number;
  cols: number;
  /** Anchor mark positions, rendered as flags on the whole stack. */
  marks: number[];
  /** Gaps the saw may cut: every position 1..cols-1, not just the marks. */
  gaps: number[];
  /** Piles are drawn apart only while freshly cut. */
  separated: boolean;
  sawActive: boolean;
  /** Both piles once a cut exists. Teaching falls back to the default anchor
   *  so a miss can always be repaired. Null while the stack is whole. */
  piles: [PileView, PileView] | null;
  /** "7 × 8", then "7 × 8 = ?" once the chips are out. Never the product. */
  tally: string;
}

export function splitView(p: Problem, state: CutState, phase: Phase): SplitViewModel {
  const at =
    state.kind === 'uncut' ? (phase === 'teaching' ? defaultAnchor(p.b) : null) : state.at;
  const priced = state.kind === 'cut' || phase === 'teaching';
  const pile = (cols: number): PileView => ({
    cols,
    fact: `${p.a} × ${cols}`,
    subTotal: priced ? p.a * cols : null,
  });
  return {
    rows: p.a,
    cols: p.b,
    marks: anchorMarks(p.b),
    gaps: Array.from({ length: p.b - 1 }, (_, i) => i + 1),
    separated: state.kind === 'cut',
    sawActive: phase === 'staging' && state.kind === 'uncut',
    piles: at === null ? null : [pile(at), pile(p.b - at)],
    tally: phase === 'staging' ? `${p.a} × ${p.b}` : `${p.a} × ${p.b} = ?`,
  };
}

export interface MirrorViewModel {
  rows: number;
  cols: number;
  /** Total plank count — identical before and after the turn, by construction. */
  tiles: number;
  rotated: boolean;
  flipActive: boolean;
  /** "4 × 7", and once turned "7 × 4" — the commutativity lesson in one label. */
  fact: string;
  /** Teaching: climb the turned rows — a, 2a, … with the last row left open. */
  teachCounts: (number | '?')[] | null;
  tally: string;
}

export function mirrorView(p: Problem, rotated: boolean, phase: Phase): MirrorViewModel {
  const fact = rotated ? `${p.b} × ${p.a}` : `${p.a} × ${p.b}`;
  return {
    rows: p.a,
    cols: p.b,
    tiles: p.a * p.b,
    rotated,
    flipActive: phase === 'staging' && !rotated,
    fact,
    teachCounts:
      phase === 'teaching'
        ? [...Array.from({ length: Math.max(0, p.b - 1) }, (_, i) => (i + 1) * p.a), '?']
        : null,
    tally: phase === 'staging' ? fact : `${fact} = ?`,
  };
}

/**
 * Every numeral either view can put on screen. The adversarial "never show the
 * product before the answer" tests run against THIS, so a label added anywhere
 * in a view model is automatically covered — keep it exhaustive when extending.
 */
export function displayedNumbers(view: SplitViewModel | MirrorViewModel): number[] {
  const nums: number[] = [];
  const scan = (s: string) => {
    for (const m of s.match(/\d+/g) ?? []) nums.push(Number(m));
  };
  scan(view.tally);
  if ('piles' in view) {
    nums.push(...view.marks);
    for (const pile of view.piles ?? []) {
      scan(pile.fact);
      if (pile.subTotal !== null) nums.push(pile.subTotal);
    }
  } else {
    scan(view.fact);
    for (const c of view.teachCounts ?? []) if (c !== '?') nums.push(c);
  }
  return nums;
}
