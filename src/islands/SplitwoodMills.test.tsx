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

/** Visible text only — tags and React's SSR hydration comment markers stripped. */
const visibleText = (markup: string): string =>
  markup.replace(/<!--.*?-->/g, '').replace(/<[^>]*>/g, ' ');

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

  it('split, with the Splitter active', () => {
    const p = problem('split', 7, 8);
    for (const phase of phases) {
      expect(visibleNumbers(html(p, phase, 'splitter'))).not.toContain(p.answer);
    }
  });

  it('mirror, with Mirror active', () => {
    const p = problem('mirror', 4, 7);
    for (const phase of phases) {
      expect(visibleNumbers(html(p, phase, 'mirror'))).not.toContain(p.answer);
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

describe('the Splitter saws a split order at the default anchor, instantly', () => {
  it('both piles render sub-totalled immediately — 35 and 21 for 7 × 8', () => {
    const p = problem('split', 7, 8);
    const markup = html(p, 'staging', 'splitter');
    expect(markup.match(/mill-pile/g)?.length).toBe(2);
    expect(markup.match(/mill-price/g)?.length).toBe(2);
    expect(visibleNumbers(markup)).toContain(35);
    expect(visibleNumbers(markup)).toContain(21);
  });

  it('the piles are drawn apart, not the whole stack', () => {
    const p = problem('split', 7, 8);
    expect(html(p, 'staging', 'splitter')).toContain('mill-stack--apart');
  });

  it('there is nothing left to saw — no notches, no saw, no drag hint', () => {
    const p = problem('split', 7, 8);
    const markup = html(p, 'staging', 'splitter');
    expect(markup).not.toContain('mill-notch');
    expect(markup).not.toContain('mill-saw-row');
    expect(markup).not.toContain('harbor-hint');
  });

  it('never labels a pile with the whole order — only its own anchor fact', () => {
    const p = problem('split', 7, 8);
    const text = visibleText(html(p, 'staging', 'splitter'));
    expect(text).toContain('7 × 5 = 35');
    expect(text).toContain('7 × 3 = 21');
  });
});

describe('Mirror flips a mirror order into the same stack, turned', () => {
  it('the stack renders already rotated', () => {
    const p = problem('mirror', 4, 7);
    expect(html(p, 'staging', 'mirror')).toContain('mill-mirror-stage--rotated');
  });

  it('shows the turned fact — commutativity as a label, not a number reveal', () => {
    const p = problem('mirror', 4, 7);
    expect(visibleText(html(p, 'staging', 'mirror'))).toContain('7 × 4 — the same stack!');
  });

  it('the mirror button is disabled and the tap hint is gone — nothing left to tap', () => {
    const p = problem('mirror', 4, 7);
    const markup = html(p, 'staging', 'mirror');
    expect(markup.match(/ disabled(=""|\s|>)/g)?.length).toBe(1);
    expect(markup).not.toContain('harbor-hint');
  });

  it('the plank count is untouched by the turn — same grid, same total', () => {
    const p = problem('mirror', 4, 7);
    expect(html(p, 'staging', 'mirror').match(/class="mill-log"/g)?.length).toBe(4 * 7);
  });
});

describe('the Splitter is inert outside split (UX_SPEC §6.5)', () => {
  it('a mirror order with the Splitter active is unrotated — untouched by the wrong tool', () => {
    const p = problem('mirror', 4, 7);
    const markup = html(p, 'staging', 'splitter');
    expect(markup).not.toContain('mill-mirror-stage--rotated');
    expect(markup).toContain('harbor-hint');
  });

  it('shakes — a held tool that cannot help here gets a small shake, nothing else', () => {
    const p = problem('mirror', 4, 7);
    expect(html(p, 'staging', 'splitter')).toContain('shake');
  });
});

describe('Mirror is inert outside mirror (UX_SPEC §6.5)', () => {
  it('a split order with Mirror active is uncut — untouched by the wrong tool', () => {
    const p = problem('split', 7, 8);
    const markup = html(p, 'staging', 'mirror');
    expect(markup.match(/mill-pile/g)?.length).toBe(1);
    expect(markup).toContain('harbor-hint');
  });

  it('shakes — a held tool that cannot help here gets a small shake, nothing else', () => {
    const p = problem('split', 7, 8);
    expect(html(p, 'staging', 'mirror')).toContain('shake');
  });
});

describe('Crate-Grid is inert on Splitwood Mills — it has nothing here to apply to', () => {
  it('a split order with crate-grid active is uncut and shakes', () => {
    const p = problem('split', 7, 8);
    const markup = html(p, 'staging', 'crate-grid');
    expect(markup.match(/mill-pile/g)?.length).toBe(1); // still one whole stack, not two piles
    expect(markup).toContain('shake');
  });

  it('a mirror order with crate-grid active is unrotated and shakes', () => {
    const p = problem('mirror', 4, 7);
    const markup = html(p, 'staging', 'crate-grid');
    expect(markup).not.toContain('mill-mirror-stage--rotated');
    expect(markup).toContain('shake');
  });
});

describe('no shake when nothing is held, or when the held tool applies', () => {
  it('no tool selected, on either stage', () => {
    expect(html(problem('split', 7, 8), 'staging', null)).not.toContain('shake');
    expect(html(problem('mirror', 4, 7), 'staging', null)).not.toContain('shake');
  });

  it('the Splitter held on a split order it can help with', () => {
    expect(html(problem('split', 7, 8), 'staging', 'splitter')).not.toContain('shake');
  });

  it('Mirror held on a mirror order it can help with', () => {
    expect(html(problem('mirror', 4, 7), 'staging', 'mirror')).not.toContain('shake');
  });
});
