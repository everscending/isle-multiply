// Rendered-markup checks for ToolRack, via react-dom/server (ADR-0003: no
// component-test rig). Behavioural logic (selection toggling) is unit-tested
// directly in toolSelection.test.ts; this file only checks what the rack
// actually paints for each derived status.

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ToolRack } from './ToolRack';
import { initProgress, type Progress, type SkillState } from '../engine/mastery';
import type { SkillId } from '../engine/skills';

function withSkill(p: Progress, id: SkillId, patch: Partial<SkillState>): Progress {
  return { ...p, skills: { ...p.skills, [id]: { ...p.skills[id], ...patch } } };
}

const noop = () => {};

const html = (p: Progress) =>
  renderToString(<ToolRack progress={p} activeTool={null} onChangeActiveTool={noop} className="tool-rack--island" />);

describe('ToolRack renders exactly one peg per tool', () => {
  it('all five tools, all unearned, on a fresh save', () => {
    const markup = html(initProgress());
    expect(markup.match(/tool-peg--unearned/g)?.length).toBe(5);
    expect(markup.match(/<button/g)?.length).toBe(5);
  });
});

describe('unearned pegs', () => {
  const markup = html(initProgress());

  it('are disabled', () => {
    expect(markup.match(/disabled=""/g)?.length ?? markup.match(/ disabled/g)?.length).toBe(5);
  });

  it('never render a lock icon or a locked label', () => {
    expect(markup.toLowerCase()).not.toContain('lock');
  });

  it('carry an aria-label that says "not yet earned", not silence', () => {
    expect(markup.match(/not yet earned/g)?.length).toBe(5);
  });
});

describe('earned pegs', () => {
  it('render full-colour, tappable, no "unearned"/"worn" class for that peg', () => {
    const p = withSkill(initProgress(), 'equal-groups', { status: 'mastered', everMastered: true });
    const markup = html(p);
    expect(markup).toContain('tool-peg--crate-grid tool-peg--earned');
    expect(markup).not.toContain('tool-peg--crate-grid tool-peg--unearned');
    expect(markup).not.toContain('tool-peg--crate-grid tool-peg--worn');
  });

  it('are not disabled', () => {
    const p = withSkill(initProgress(), 'skip-counting', { status: 'mastered', everMastered: true });
    const markup = html(p);
    // Exactly 4 disabled pegs remain (the other, still-unearned tools).
    expect(markup.match(/ disabled(=""|\s|>)/g)?.length).toBe(4);
  });
});

describe('worn pegs', () => {
  it('render dulled but stay a real, enabled button — nothing is removed from the rack', () => {
    const p = withSkill(initProgress(), 'split', { status: 'practicing', everMastered: true });
    const markup = html(p);
    expect(markup).toContain('tool-peg--splitter tool-peg--worn');
    expect(markup.match(/ disabled(=""|\s|>)/g)?.length).toBe(4); // splitter itself is NOT among them
  });

  it('demotion never drops the tool back to unearned', () => {
    let p = withSkill(initProgress(), 'division', { status: 'mastered', everMastered: true });
    expect(html(p)).toContain('tool-peg--back-spyglass tool-peg--earned');
    p = withSkill(p, 'division', { status: 'practicing' }); // demoted; everMastered untouched
    const markup = html(p);
    expect(markup).toContain('tool-peg--back-spyglass tool-peg--worn');
    expect(markup).not.toContain('tool-peg--back-spyglass tool-peg--unearned');
  });
});

describe('active selection', () => {
  it('the selected tool carries the active modifier class', () => {
    const p = withSkill(initProgress(), 'equal-groups', { status: 'mastered', everMastered: true });
    const markup = renderToString(
      <ToolRack progress={p} activeTool="crate-grid" onChangeActiveTool={noop} className="tool-rack--island" />,
    );
    expect(markup).toContain('tool-peg--active');
  });
});
