// Rendered-markup checks for RhythmReef, via react-dom/server (no
// component-test rig — ADR-0003). Skip-Drum's job (UX_SPEC §6.2): count the
// whole run-up in jumps instead of the child playing it one post at a time,
// without giving the final answer (ADR-0007) and without doing anything on a
// problem it can't help with (UX_SPEC §6.5).

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { RhythmReef } from './RhythmReef';
import type { Problem } from '../engine/problems';
import type { MechanicProps } from '../screens/IslandScreen';

const skipProblem = (a: number, b: number, sequence: number[]): Problem => ({
  skill: 'skip-counting',
  tier: 0,
  a,
  b,
  answer: a * b,
  sequence,
  choices: [a * b, a * b + b, a * b - b],
});

const noop = () => {};

const html = (
  p: Problem,
  phase: MechanicProps['phase'],
  activeTool: MechanicProps['activeTool'] = null,
) => renderToString(<RhythmReef problem={p} phase={phase} activeTool={activeTool} onStagingDone={noop} />);

const visibleNumbers = (markup: string): number[] =>
  (markup.replace(/<[^>]*>/g, ' ').match(/\d+/g) ?? []).map(Number);

describe('rendered markup never contains the answer before it is revealed', () => {
  const p = skipProblem(6, 5, [5, 10, 15, 20]);

  it('staging and asking never show the goal number', () => {
    for (const phase of ['staging', 'asking'] as const) {
      expect(visibleNumbers(html(p, phase, 'skip-drum'))).not.toContain(p.answer);
    }
  });
});

describe('with no tool active, staging is untouched — the drum must be tapped', () => {
  it('no post is lit', () => {
    const p = skipProblem(6, 5, [5, 10, 15, 20]);
    const markup = html(p, 'staging', null);
    expect(markup).not.toContain('reef-post--lit');
  });

  it('the drum is tappable', () => {
    const p = skipProblem(6, 5, [5, 10, 15, 20]);
    const markup = html(p, 'staging', null);
    expect(markup).toContain('harbor-hint');
    expect(markup).not.toMatch(/ disabled(=""|\s|>)/);
  });
});

describe('Skip-Drum counts the whole run-up in one jump', () => {
  it('every run-up post lights immediately, showing its number', () => {
    const p = skipProblem(6, 5, [5, 10, 15, 20]);
    const markup = html(p, 'staging', 'skip-drum');
    expect(markup.match(/reef-post--lit/g)?.length).toBe(4);
    for (const n of [5, 10, 15, 20]) {
      expect(visibleNumbers(markup)).toContain(n);
    }
  });

  it('never lights the goal post — that still waits for the answer', () => {
    const p = skipProblem(6, 5, [5, 10, 15, 20]);
    const markup = html(p, 'staging', 'skip-drum');
    // Only the 4 run-up posts are lit, not a 5th (the goal).
    expect(markup.match(/reef-post--lit/g)?.length).toBe(4);
  });

  it('the drum is disabled — the tool already played it', () => {
    const p = skipProblem(6, 5, [5, 10, 15, 20]);
    const markup = html(p, 'staging', 'skip-drum');
    expect(markup.match(/ disabled(=""|\s|>)/g)?.length).toBe(1);
  });

  it('drops the tap-the-drum hint — there is nothing left to tap', () => {
    const p = skipProblem(6, 5, [5, 10, 15, 20]);
    const markup = html(p, 'staging', 'skip-drum');
    expect(markup).not.toContain('harbor-hint');
  });
});

describe('Skip-Drum is inert outside skip-counting (UX_SPEC §6.5)', () => {
  it('a differently-skilled problem staged here (spiral review) is untouched by the tool', () => {
    const p: Problem = { ...skipProblem(6, 5, [5, 10, 15, 20]), skill: 'equal-groups' };
    const markup = html(p, 'staging', 'skip-drum');
    expect(markup).not.toContain('reef-post--lit');
  });
});

describe('Crate-Grid is inert on Rhythm Reef — it has nothing here to apply to', () => {
  it('a skip-counting order with crate-grid active stages exactly as with no tool', () => {
    const p = skipProblem(6, 5, [5, 10, 15, 20]);
    const markup = html(p, 'staging', 'crate-grid');
    expect(markup).not.toContain('reef-post--lit');
  });

  it('shakes — a held tool that cannot help here gets a small shake, nothing else (UX_SPEC §6.5)', () => {
    const p = skipProblem(6, 5, [5, 10, 15, 20]);
    expect(html(p, 'staging', 'crate-grid')).toContain('shake');
  });
});

describe('no shake when nothing is held, or when the held tool applies', () => {
  it('no tool selected', () => {
    const p = skipProblem(6, 5, [5, 10, 15, 20]);
    expect(html(p, 'staging', null)).not.toContain('shake');
  });

  it('Skip-Drum held on a skip-counting order it can help with', () => {
    const p = skipProblem(6, 5, [5, 10, 15, 20]);
    expect(html(p, 'staging', 'skip-drum')).not.toContain('shake');
  });
});
