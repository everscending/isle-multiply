// Rendered-markup checks for FairshareCove, via react-dom/server (no
// component-test rig — ADR-0003). These verify the JSX actually obeys the
// rules the pure suite (fairshare.test.ts) pins on the view model.

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { FairshareCove } from './FairshareCove';
import type { Problem } from '../engine/problems';
import type { MechanicProps } from '../screens/IslandScreen';

// a: "each gets" (== answer, per problems.ts), b: customers.
const problem = (a: number, b: number): Problem => ({
  skill: 'division',
  tier: 0,
  a,
  b,
  answer: a,
  choices: [a, a + 1, a - 1].filter((n) => n > 0),
});

const noop = () => {};

const html = (p: Problem, phase: MechanicProps['phase'], activeTool: MechanicProps['activeTool'] = null) =>
  renderToString(<FairshareCove problem={p} phase={phase} activeTool={activeTool} onStagingDone={noop} />);

/** Numerals in the visible text (tags and their attributes stripped). */
const visibleNumbers = (markup: string): number[] =>
  (markup.replace(/<[^>]*>/g, ' ').match(/\d+/g) ?? []).map(Number);

describe('staging offers an empty heap and no dealt rows yet', () => {
  it('renders `a × b` loose crates in the heap, and zero dealt rows', () => {
    const p = problem(4, 3);
    const markup = html(p, 'staging');
    expect(markup.match(/class="cove-crate"/g)?.length).toBe(4 * 3);
    expect(markup).not.toContain('cove-crate--tray');
    expect(markup).not.toContain('cove-row');
  });

  it('offers exactly one deal button, tappable only while dealActive', () => {
    const p = problem(4, 3);
    expect(html(p, 'staging').match(/cove-deal-btn/g)?.length).toBe(1);
    expect(html(p, 'asking')).toContain('disabled');
  });
});

describe('the missing factor never appears in rendered markup before the answer', () => {
  const phases: MechanicProps['phase'][] = ['staging', 'asking', 'teaching'];

  it('across a spread of factor pairs, no phase prints the answer as a round label', () => {
    for (const [a, b] of [
      [4, 3],
      [5, 4],
      [3, 5],
      [9, 4],
      [2, 7],
    ]) {
      const p = problem(a, b);
      for (const phase of phases) {
        const markup = html(p, phase);
        // Round labels are the only STAGED reveal; the tally legitimately
        // restates `customers` and may coincidentally equal the answer (see
        // fairshare.test.ts), so it is deliberately not part of this check.
        const labelNumbers = [...markup.matchAll(/cove-round-label paper-card">(\d+)</g)].map((m) =>
          Number(m[1]),
        );
        expect(labelNumbers).not.toContain(p.answer);
      }
    }
  });

  it('teaching numbers every dealt round except the last, which stays "?"', () => {
    const p = problem(4, 3);
    const markup = html(p, 'teaching');
    expect(markup).toContain('cove-round-label');
    const labels = [...markup.matchAll(/cove-round-label paper-card">([^<]+)</g)].map((m) => m[1]);
    expect(labels).toEqual(['1', '2', '3', '?']);
  });
});

describe('dealing empties the heap by exactly `customers` crates worth per row', () => {
  it('renders `dealt` rows once fully dealt, each holding `customers` crates', () => {
    const p = problem(4, 3);
    const markup = html(p, 'teaching'); // teaching only ever reached once fully dealt
    expect(markup.match(/cove-row pop-in/g)?.length).toBe(4);
    expect(markup.match(/cove-crate--tray/g)?.length).toBe(4 * 3);
    expect(markup.match(/class="cove-crate"/g)).toBeFalsy(); // heap is empty once fully dealt (no bare cove-crate spans left)
  });
});

describe('activeTool is accepted and ignored', () => {
  it('renders byte-identical markup whatever tool is active', () => {
    const p = problem(4, 3);
    expect(html(p, 'staging', 'back-spyglass')).toBe(html(p, 'staging', null));
  });
});

describe('visibleNumbers sanity — the tally is the only pre-answer text with numerals during staging', () => {
  it('a fresh staging render only shows the tally digits (customers and the product)', () => {
    const p = problem(4, 3);
    expect(visibleNumbers(html(p, 'staging'))).toEqual([3, 12]);
  });
});
