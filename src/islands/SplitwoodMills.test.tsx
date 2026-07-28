// Rendered-markup checks for SplitwoodMills, via react-dom/server (no
// component-test rig — ADR-0003). These verify the JSX actually obeys the
// rules the pure suite (splitwood.test.ts) pins on the view model.

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SplitwoodMills } from './SplitwoodMills';
import type { Problem } from '../engine/problems';
import type { MechanicProps } from '../screens/IslandScreen';

const problem = (skill: Problem['skill'], a: number, b: number): Problem => ({
  skill,
  tier: 0,
  a,
  b,
  answer: a * b,
  choices: [a * b, a * b + a, a * b - b],
});

const noop = () => {};

const html = (p: Problem, phase: MechanicProps['phase'], activeTool: MechanicProps['activeTool'] = null) =>
  renderToString(<SplitwoodMills problem={p} phase={phase} activeTool={activeTool} onStagingDone={noop} />);

/** Numerals in the visible text (tags and their attributes stripped). */
const visibleNumbers = (markup: string): number[] =>
  (markup.replace(/<[^>]*>/g, ' ').match(/\d+/g) ?? []).map(Number);

describe('rendered markup never contains the product before the answer', () => {
  const phases: MechanicProps['phase'][] = ['staging', 'asking', 'teaching'];

  it('split', () => {
    const p = problem('split', 7, 8);
    for (const phase of phases) {
      expect(visibleNumbers(html(p, phase))).not.toContain(p.answer);
    }
  });

  it('mirror', () => {
    const p = problem('mirror', 4, 7);
    for (const phase of phases) {
      expect(visibleNumbers(html(p, phase))).not.toContain(p.answer);
    }
  });
});

describe('staging offers the whole stack to the saw', () => {
  it('renders one tappable notch per gap — every position is sawable, not only anchors', () => {
    const p = problem('split', 7, 8);
    const markup = html(p, 'staging');
    expect(markup.match(/mill-notch/g)?.length).toBe(p.b - 1);
    // ...while the anchor MARKS are fewer: flags, not the only targets.
    expect(markup.match(/mill-flag/g)?.length).toBe(1); // ×5 only, for b = 8
  });

  it('stages split as ONE stack — a single pile until the kid cuts', () => {
    const markup = html(problem('split', 7, 8), 'staging');
    expect(markup.match(/mill-pile/g)?.length).toBe(1);
    expect(markup.match(/class="mill-log"/g)?.length).toBe(7 * 8);
  });
});

describe('mirror stages the full quantity as one grid', () => {
  it('renders exactly a × b planks — the turn is a transform on this same grid', () => {
    const p = problem('mirror', 4, 7);
    expect(html(p, 'staging').match(/class="mill-log"/g)?.length).toBe(4 * 7);
  });
});

describe('activeTool is accepted and ignored', () => {
  it('renders byte-identical markup whatever tool is active', () => {
    const p = problem('split', 7, 8);
    expect(html(p, 'staging', 'splitter')).toBe(html(p, 'staging', null));
    const m = problem('mirror', 4, 7);
    expect(html(m, 'staging', 'mirror')).toBe(html(m, 'staging', null));
  });
});
