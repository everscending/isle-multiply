// Rendered-markup checks for HarborOfGroups, via react-dom/server (no
// component-test rig — ADR-0003). Crate-Grid's job (UX_SPEC §6.2): snap a
// loose order straight into a filled array, without giving the answer
// (ADR-0007) and without doing anything on a problem it can't help with
// (UX_SPEC §6.5).

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { HarborOfGroups } from './HarborOfGroups';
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

const html = (
  p: Problem,
  phase: MechanicProps['phase'],
  activeTool: MechanicProps['activeTool'] = null,
) => renderToString(<HarborOfGroups problem={p} phase={phase} activeTool={activeTool} onStagingDone={noop} />);

/** Numerals in the visible text (tags and their attributes stripped). */
const visibleNumbers = (markup: string): number[] =>
  (markup.replace(/<[^>]*>/g, ' ').match(/\d+/g) ?? []).map(Number);

describe('the tool never shows the product before the answer (ADR-0007)', () => {
  // Staging/asking only: `teaching` already reveals per-group running totals
  // in this mechanic regardless of any tool — a pre-existing repair-phase
  // behaviour out of this ticket's scope, not something Crate-Grid adds.
  const phases: MechanicProps['phase'][] = ['staging', 'asking'];

  it('equal-groups, with Crate-Grid active', () => {
    const p = problem('equal-groups', 3, 4);
    for (const phase of phases) {
      expect(visibleNumbers(html(p, phase, 'crate-grid'))).not.toContain(p.answer);
    }
  });
});

describe('with no tool active, staging is untouched — one manual tap per group', () => {
  it('no crate starts filled', () => {
    const p = problem('equal-groups', 3, 4);
    const markup = html(p, 'staging', null);
    expect(markup).not.toContain('harbor-crate--filled');
    expect(markup.match(/<button/g)?.length).toBe(3); // one button per group
  });

  it('exactly one crate is tappable — the next one in order', () => {
    const p = problem('equal-groups', 3, 4);
    const markup = html(p, 'staging', null);
    expect(markup.match(/harbor-crate--next/g)?.length).toBe(1);
  });
});

describe('Crate-Grid snaps an equal-groups order straight into a filled array', () => {
  it('every crate renders filled immediately, no manual taps needed', () => {
    const p = problem('equal-groups', 3, 4);
    const markup = html(p, 'staging', 'crate-grid');
    expect(markup.match(/harbor-crate--filled/g)?.length).toBe(3);
  });

  it('none are tappable — the tool has already done the staging', () => {
    const p = problem('equal-groups', 3, 4);
    const markup = html(p, 'staging', 'crate-grid');
    expect(markup).not.toContain('harbor-crate--next');
    expect(markup.match(/ disabled(=""|\s|>)/g)?.length).toBe(3);
  });

  it('lays the groups out as an array — rows, not loose crates', () => {
    const p = problem('equal-groups', 3, 4);
    const markup = html(p, 'staging', 'crate-grid');
    expect(markup).toContain('harbor-play--array');
    expect(markup).toContain('harbor-groups--rows');
  });

  it('drops the manual tap-to-pack hint — there is nothing left to tap', () => {
    const p = problem('equal-groups', 3, 4);
    const markup = html(p, 'staging', 'crate-grid');
    expect(markup).not.toContain('harbor-hint');
  });

  it('an array order stays filled and array-shaped exactly as before', () => {
    const p = problem('arrays', 3, 4);
    const markup = html(p, 'staging', 'crate-grid');
    expect(markup.match(/harbor-crate--filled/g)?.length).toBe(3);
    expect(markup).toContain('harbor-groups--rows');
  });
});

describe('Crate-Grid is inert outside equal-groups/arrays (UX_SPEC §6.5)', () => {
  it('a square-facts order stages normally — untouched, no snap', () => {
    const p = problem('square-facts', 5, 5);
    const markup = html(p, 'staging', 'crate-grid');
    expect(markup).not.toContain('harbor-crate--filled');
    expect(markup.match(/harbor-crate--next/g)?.length).toBe(1);
  });
});

describe('Skip-Drum is inert on Harbor of Groups — it has nothing here to apply to', () => {
  it('an equal-groups order with skip-drum active stages exactly as with no tool', () => {
    const p = problem('equal-groups', 3, 4);
    const markup = html(p, 'staging', 'skip-drum');
    expect(markup).not.toContain('harbor-crate--filled');
    expect(markup.match(/harbor-crate--next/g)?.length).toBe(1);
  });

  it('shakes — a held tool that cannot help here gets a small shake, nothing else (UX_SPEC §6.5)', () => {
    const p = problem('equal-groups', 3, 4);
    const markup = html(p, 'staging', 'skip-drum');
    expect(markup).toContain('shake');
  });
});

describe('no shake when nothing is held, or when the held tool applies', () => {
  it('no tool selected', () => {
    const p = problem('equal-groups', 3, 4);
    expect(html(p, 'staging', null)).not.toContain('shake');
  });

  it('Crate-Grid held on an equal-groups order it can help with', () => {
    const p = problem('equal-groups', 3, 4);
    expect(html(p, 'staging', 'crate-grid')).not.toContain('shake');
  });
});
